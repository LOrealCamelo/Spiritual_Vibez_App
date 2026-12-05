/* Browser-local notebook pages use the same private storage as saved readings. */
'use strict';
const JournalNotebook = (() => {
 const key='sv_private_journal';
 const width=800;
 const height=1000;
 const colors={plum:'#432459',ink:'#192341',rose:'#9a305a'};
 let draft, tool, color, message, dirty, owner;

 function reset(){
  draft={id:'',date:'',text:'',strokes:[]};
  tool='pen';color='plum';message='';dirty=false;
 }
 reset();

 function scopeDraft(){
  const account=typeof Membership==='undefined'?null:Membership.user?.id??null;
  if(account!==owner){reset();owner=account;}
 }

 function entries(){
  const storage=typeof Membership==='undefined'?localStorage:Membership.storage;
  const saved=JSON.parse(storage.getItem(key)||'[]');
  if(!Array.isArray(saved))throw new Error('Saved journal data is unavailable.');
  return saved;
 }

 function markup(){
  scopeDraft();
  return '<section class="journal-notebook" id="journal-entry" aria-labelledby="journal-notebook-title">'+
   '<header class="journal-notebook-header"><div><h2 id="journal-notebook-title">'+(draft.id?'Journal reflection':'Today’s reflection')+'</h2>'+
   '<p>'+e(draft.date||new Date().toLocaleDateString(undefined,{dateStyle:'long'}))+'</p></div>'+
   '<button type="button" data-notebook-action="new">New page</button></header>'+
   '<div class="journal-ink-tools" aria-label="Handwriting tools">'+
   '<button type="button" data-notebook-action="pen" aria-pressed="'+(tool==='pen')+'">Pen</button>'+
   '<button type="button" data-notebook-action="eraser" aria-pressed="'+(tool==='eraser')+'">Eraser</button>'+
   '<label>Ink <select name="journal-ink"><option value="plum" '+(color==='plum'?'selected':'')+'>Plum</option>'+
   '<option value="ink" '+(color==='ink'?'selected':'')+'>Midnight</option>'+
   '<option value="rose" '+(color==='rose'?'selected':'')+'>Rose</option></select></label>'+
   '<button type="button" data-notebook-action="undo">Undo</button>'+
   '<button type="button" data-notebook-action="clear">Clear ink</button></div>'+
   '<p class="journal-ink-hint">Write on the paper with a stylus, finger, or mouse. To scroll on a phone, swipe outside the paper.</p>'+
   '<div class="journal-paper"><canvas class="journal-ink" width="'+width+'" height="'+height+'" '+
   'aria-label="Handwriting page. Use a stylus, finger, or mouse. You can type in the field below."></canvas></div>'+
   '<label class="journal-typed">Your thoughts<textarea id="journal-text" rows="4" placeholder="Type here if you prefer">'+
   e(draft.text)+'</textarea></label>'+
   '<div class="journal-notebook-footer"><button type="button" data-action="save-note">Save reflection</button>'+
   '<p role="status" class="journal-notebook-status">'+e(message)+'</p></div></section>';
 }

 function segment(context,stroke,from,to){
  context.globalCompositeOperation=stroke.erase?'destination-out':'source-over';
  context.strokeStyle=colors[stroke.color]||colors.plum;
  context.lineWidth=stroke.erase?32:5;
  context.lineCap='round';
  context.beginPath();
  context.moveTo(from[0],from[1]);
  context.lineTo(to[0]===from[0]&&to[1]===from[1]?to[0]+.01:to[0],to[1]);
  context.stroke();
  context.globalCompositeOperation='source-over';
 }

 function draw(canvas){
  const context=canvas.getContext('2d');
  if(!context)return;
  context.clearRect(0,0,width,height);
  for(const stroke of draft.strokes){
   for(let i=0;i<stroke.points.length;i++)segment(context,stroke,stroke.points[Math.max(0,i-1)],stroke.points[i]);
  }
 }

 function showStatus(text){
  message=text;
  const status=document.querySelector('.journal-notebook-status');
  if(status)status.textContent=text;
 }

 function updateTools(editor){
  editor.querySelector('[data-notebook-action="pen"]').setAttribute('aria-pressed',tool==='pen');
  editor.querySelector('[data-notebook-action="eraser"]').setAttribute('aria-pressed',tool==='eraser');
  const canUndo=draft.strokes.length>0;
  editor.querySelector('[data-notebook-action="undo"]').disabled=!canUndo;
  editor.querySelector('[data-notebook-action="clear"]').disabled=!canUndo;
  editor.querySelector('canvas').dataset.inkTool=tool;
 }

 function mount(){
  const editor=document.getElementById('journal-entry');
  if(!editor)return;
  const canvas=editor.querySelector('canvas');
  editor.querySelector('#journal-text').addEventListener('input',event=>{
   draft.text=event.target.value;dirty=true;
   if(message)showStatus('');
  });
  const context=canvas.getContext('2d');
  if(!context){
   showStatus('Handwriting is unavailable in this browser. You can still type your reflection.');
   return;
  }
  let activePointer=null;
  let stroke=null;
  const point=event=>{
   const rect=canvas.getBoundingClientRect();
   return [Math.round((event.clientX-rect.left)*width/rect.width),Math.round((event.clientY-rect.top)*height/rect.height)];
  };
  const finish=event=>{
   if(event.pointerId!==activePointer)return;
   activePointer=null;stroke=null;
  };
  canvas.addEventListener('pointerdown',event=>{
   if(activePointer!==null||event.button!==0||!event.isPrimary)return;
   event.preventDefault();
   activePointer=event.pointerId;
   canvas.setPointerCapture(activePointer);
   const first=point(event);
   stroke={color,erase:tool==='eraser',points:[first]};
   draft.strokes.push(stroke);dirty=true;
   segment(context,stroke,first,first);
   if(message)showStatus('');
   updateTools(editor);
  });
  canvas.addEventListener('pointermove',event=>{
   if(event.pointerId!==activePointer||!stroke)return;
   const samples=event.getCoalescedEvents?.();
   for(const sample of samples?.length?samples:[event]){
    const last=stroke.points.at(-1),next=point(sample);
    if(next[0]===last[0]&&next[1]===last[1])continue;
    stroke.points.push(next);
    segment(context,stroke,last,next);
   }
  });
  ['pointerup','pointercancel','lostpointercapture'].forEach(name=>canvas.addEventListener(name,finish));
  editor.querySelector('[name="journal-ink"]').addEventListener('change',event=>{
   color=event.target.value;tool='pen';updateTools(editor);
  });
  editor.addEventListener('click',event=>{
   const action=event.target.closest('[data-notebook-action]')?.dataset.notebookAction;
   if(!action||activePointer!==null)return;
   if(action==='new'){open('');return;}
   if(action==='pen'||action==='eraser')tool=action;
   if(action==='undo'||action==='clear'){
    if(action==='clear'&&!window.confirm('Clear the handwriting from this page?'))return;
    if(action==='undo')draft.strokes.pop();
    else draft.strokes=[];
    dirty=true;draw(canvas);showStatus('');
   }
   updateTools(editor);
  });
  draw(canvas);updateTools(editor);
 }

 function save(){
  if(!draft.text.trim()&&!draft.strokes.some(stroke=>!stroke.erase)){
   showStatus('Write or type something before you save.');
   return;
  }
  try{
   const saved=entries();
   const index=draft.id?saved.findIndex(entry=>entry.id===draft.id):-1;
   const entry={...draft,id:draft.id||(crypto.randomUUID?.()||crypto.getRandomValues(new Uint32Array(4)).join('-')),title:'Journal reflection',
    date:draft.date||new Date().toLocaleDateString(),text:draft.text.trim()};
   if(index===-1)saved.push(entry);
   else saved[index]=entry;
   const storage=typeof Membership==='undefined'?localStorage:Membership.storage;
   storage.setItem(key,JSON.stringify(saved));
   draft=entry;dirty=false;message='Saved to this browser.';
   render();
  }catch{
   showStatus('This browser could not save the page. Your draft is still open.');
  }
 }

 function open(id){
  scopeDraft();
  if(dirty&&!window.confirm('Leave this page and discard unsaved changes?'))return;
  const entry=id?entries().find(page=>page.id===id):null;
  if(id&&!entry)return;
  reset();
  if(entry)draft={id:entry.id,date:entry.date,text:entry.text||'',strokes:entry.strokes||[]};
  state.journalView='entry';
  render();
  document.getElementById('journal-entry')?.scrollIntoView({block:'start'});
 }

 return {markup,mount,open,save};
})();
