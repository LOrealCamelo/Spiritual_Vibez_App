/* Private, customizable notebook pages. Existing saved entries remain readable. */
'use strict';
const JournalNotebook = (() => {
 const key='sv_private_journal',width=800,height=1000;
 const defaultColor='#432459';
 const swatches=['#111111','#ffffff','#432459','#192341','#9a305a','#e91e63','#ff4f9a','#ff1493','#ff00ff','#d500f9','#8a2be2','#5b2cff','#304ffe','#00a8ff','#00d5ff','#00bfa5','#00c853','#76ff03','#c6ff00','#ffea00','#ffc400','#ff9100','#ff5722','#ff1744','#795548','#607d8b'];
 const stickers=['🌙','✨','⭐','🦋','🌸','🪷','💜','🪐','🧿','🌿','🔮','💫','☀️','🌈','🐚','🕯️','🍄','🪽'];
 const stickerImages=new Map();
 let draft,tool,color,message,dirty,owner,selectedSticker;
 function reset(){
  draft={id:'',date:'',text:'',strokes:[],paper:'warm',pattern:'lined',stickers:[]};
  tool='pen';color=defaultColor;message='';dirty=false;selectedSticker=null;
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
  const palette=swatches.map(c=>'<button type="button" class="journal-color-swatch" data-ink-color="'+c+'" style="--swatch:'+c+'" aria-label="Choose '+c+'" title="'+c+'"></button>').join('');
  const stickerButtons=stickers.map(value=>'<button type="button" class="journal-sticker-choice" data-sticker="'+value+'" aria-label="Add sticker '+value+'">'+value+'</button>').join('');
  return '<section class="journal-notebook" id="journal-entry" aria-labelledby="journal-notebook-title">'+
   '<header class="journal-notebook-header"><div><h2 id="journal-notebook-title">'+(draft.id?'Journal reflection':'Today’s reflection')+'</h2>'+
   '<p>'+e(draft.date||new Date().toLocaleDateString(undefined,{dateStyle:'long'}))+'</p></div><button type="button" data-notebook-action="new">New page</button></header>'+
   '<div class="journal-ink-tools" aria-label="Notebook tools">'+
   '<button type="button" data-notebook-action="pen" aria-pressed="'+(tool==='pen')+'">Pen</button>'+
   '<button type="button" data-notebook-action="eraser" aria-pressed="'+(tool==='eraser')+'">Eraser</button>'+
   '<label>Ink <input type="color" id="journal-ink-color" value="'+color+'" aria-label="Choose any pen ink color"></label>'+
   '<button type="button" data-notebook-action="undo">Undo</button><button type="button" data-notebook-action="clear">Clear ink</button></div>'+
   '<details class="journal-customize" open><summary>Paper, colors & stickers</summary>'+
   '<div class="journal-paper-options"><label>Notebook paper <select id="journal-paper"><option value="white" '+(draft.paper==='white'?'selected':'')+'>White</option><option value="black" '+(draft.paper==='black'?'selected':'')+'>Black</option><option value="warm" '+(draft.paper==='warm'?'selected':'')+'>Warm cream</option></select></label>'+
   '<label>Paper style <select id="journal-pattern"><option value="lined" '+(draft.pattern==='lined'?'selected':'')+'>Lined</option><option value="dotted" '+(draft.pattern==='dotted'?'selected':'')+'>Dotted</option><option value="plain" '+(draft.pattern==='plain'?'selected':'')+'>Unlined</option></select></label></div>'+
   '<div class="journal-color-palette" aria-label="Pen ink color presets">'+palette+'</div><p class="journal-ink-hint">Use the color picker for the full spectrum, including custom shades. Neon pink, purple, blue, green and yellow are included above.</p>'+
   '<div class="journal-sticker-palette"><strong>Stickers</strong><div>'+stickerButtons+'</div><label class="journal-upload-sticker">＋ Upload your own sticker<input type="file" id="journal-sticker-upload" accept="image/png,image/jpeg,image/webp"></label></div>'+
   '<p class="journal-ink-hint">Choose a sticker, then tap the paper to place it. Uploaded stickers are stored with this notebook entry on this device.</p></details>'+
   '<p class="journal-ink-hint">Write with a stylus, finger or mouse. To scroll on a phone, swipe outside the paper.</p>'+
   '<div class="journal-paper paper-'+(draft.paper||'warm')+' pattern-'+(draft.pattern||'lined')+'"><canvas class="journal-ink" width="'+width+'" height="'+height+'" aria-label="Handwriting page. Use a stylus, finger, or mouse."></canvas></div>'+
   '<label class="journal-typed">Your thoughts<textarea id="journal-text" rows="4" placeholder="Type here if you prefer">'+e(draft.text)+'</textarea></label>'+
   '<div class="journal-notebook-footer"><button type="button" data-action="save-note">Save reflection</button><p role="status" class="journal-notebook-status">'+e(message)+'</p></div></section>';
 }
 function segment(context,stroke,from,to){
  context.globalCompositeOperation=stroke.erase?'destination-out':'source-over';
  context.strokeStyle=stroke.color||defaultColor;context.lineWidth=stroke.erase?32:5;
  context.lineCap='round';context.beginPath();
  context.moveTo(from[0],from[1]);
  context.lineTo(to[0]===from[0]&&to[1]===from[1]?to[0]+.01:to[0],to[1]);context.stroke();
  context.globalCompositeOperation='source-over';
 }
 function drawSticker(context,sticker){
  const size=sticker.size||76,x=sticker.x-size/2,y=sticker.y-size/2;
  if(sticker.dataUrl){
   let img=stickerImages.get(sticker.dataUrl);
   if(!img){img=new Image();stickerImages.set(sticker.dataUrl,img);img.onload=()=>{const canvas=document.querySelector('#journal-entry canvas');if(canvas)draw(canvas)};img.src=sticker.dataUrl;}
   if(img.complete&&img.naturalWidth)context.drawImage(img,x,y,size,size);
  }else{
   context.save();context.font='64px system-ui, "Apple Color Emoji", "Segoe UI Emoji"';context.textAlign='center';context.textBaseline='middle';context.fillText(sticker.emoji||'✨',sticker.x,sticker.y);context.restore();
  }
 }
 function draw(canvas){
  const context=canvas.getContext('2d');if(!context)return;
  context.clearRect(0,0,width,height);
  for(const stroke of draft.strokes||[])for(let i=0;i<stroke.points.length;i++)segment(context,stroke,stroke.points[Math.max(0,i-1)],stroke.points[i]);
  for(const sticker of draft.stickers||[])drawSticker(context,sticker);
 }
 function showStatus(text){message=text;const status=document.querySelector('.journal-notebook-status');if(status)status.textContent=text;}
 function updateTools(editor){
  editor.querySelector('[data-notebook-action="pen"]').setAttribute('aria-pressed',tool==='pen');
  editor.querySelector('[data-notebook-action="eraser"]').setAttribute('aria-pressed',tool==='eraser');
  editor.querySelector('[data-notebook-action="undo"]').disabled=!(draft.strokes.length||draft.stickers.length);
  editor.querySelector('[data-notebook-action="clear"]').disabled=!(draft.strokes.length||draft.stickers.length);
  editor.querySelector('canvas').dataset.inkTool=tool;
  editor.querySelector('.journal-paper').className='journal-paper paper-'+(draft.paper||'warm')+' pattern-'+(draft.pattern||'lined');
 }
 function placeSticker(point){
  if(!selectedSticker)return;
  const item={...selectedSticker,x:point[0],y:point[1],size:76};
  draft.stickers=draft.stickers||[];draft.stickers.push(item);dirty=true;
  const canvas=document.querySelector('#journal-entry canvas');if(canvas)draw(canvas);
  showStatus('Sticker placed. Choose another sticker or switch back to Pen.');
 }
 function mount(){
  const editor=document.getElementById('journal-entry');if(!editor)return;
  const canvas=editor.querySelector('canvas');
  editor.querySelector('#journal-text').addEventListener('input',event=>{draft.text=event.target.value;dirty=true;if(message)showStatus('');});
  const context=canvas.getContext('2d');
  if(!context){showStatus('Handwriting is unavailable in this browser. You can still type your reflection.');return;}
  let activePointer=null,stroke=null;
  const point=event=>{const rect=canvas.getBoundingClientRect();return [Math.round((event.clientX-rect.left)*width/rect.width),Math.round((event.clientY-rect.top)*height/rect.height)];};
  const finish=event=>{if(event.pointerId!==activePointer)return;activePointer=null;stroke=null;};
  canvas.addEventListener('pointerdown',event=>{
   if(activePointer!==null||event.button!==0||!event.isPrimary)return;
   event.preventDefault();const at=point(event);
   if(tool==='sticker'){placeSticker(at);return;}
   activePointer=event.pointerId;canvas.setPointerCapture(activePointer);
   const first=at;stroke={color,erase:tool==='eraser',points:[first]};draft.strokes.push(stroke);dirty=true;segment(context,stroke,first,first);if(message)showStatus('');updateTools(editor);
  });
  canvas.addEventListener('pointermove',event=>{
   if(event.pointerId!==activePointer||!stroke)return;
   const samples=event.getCoalescedEvents?.();
   for(const sample of samples?.length?samples:[event]){const last=stroke.points.at(-1),next=point(sample);if(next[0]===last[0]&&next[1]===last[1])continue;stroke.points.push(next);segment(context,stroke,last,next);}
  });
  ['pointerup','pointercancel','lostpointercapture'].forEach(name=>canvas.addEventListener(name,finish));
  editor.querySelector('#journal-ink-color').addEventListener('input',event=>{color=event.target.value;tool='pen';selectedSticker=null;updateTools(editor);});
  editor.querySelectorAll('[data-ink-color]').forEach(button=>button.addEventListener('click',()=>{color=button.dataset.inkColor;editor.querySelector('#journal-ink-color').value=color;tool='pen';selectedSticker=null;updateTools(editor);}));
  editor.querySelector('#journal-paper').addEventListener('change',event=>{draft.paper=event.target.value;dirty=true;updateTools(editor);});
  editor.querySelector('#journal-pattern').addEventListener('change',event=>{draft.pattern=event.target.value;dirty=true;updateTools(editor);});
  editor.querySelectorAll('[data-sticker]').forEach(button=>button.addEventListener('click',()=>{selectedSticker={emoji:button.dataset.sticker};tool='sticker';showStatus('Tap the paper where you want to place '+button.dataset.sticker+'.');updateTools(editor);}));
  editor.querySelector('#journal-sticker-upload').addEventListener('change',event=>{
   const file=event.target.files?.[0];if(!file)return;
   if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>700*1024){showStatus('Choose a PNG, JPG or WebP sticker under 700 KB.');event.target.value='';return;}
   const reader=new FileReader();reader.onload=()=>{if(typeof reader.result!=='string')return;selectedSticker={dataUrl:reader.result};tool='sticker';showStatus('Your sticker is ready. Tap the paper to place it.');updateTools(editor);};reader.onerror=()=>showStatus('That image could not be loaded.');reader.readAsDataURL(file);event.target.value='';
  });
  editor.addEventListener('click',event=>{
   const action=event.target.closest('[data-notebook-action]')?.dataset.notebookAction;
   if(!action||activePointer!==null)return;
   if(action==='new'){open('');return;}
   if(action==='pen'||action==='eraser'){tool=action;selectedSticker=null;}
   if(action==='undo'||action==='clear'){
    if(action==='clear'&&!window.confirm('Clear the handwriting and stickers from this page?'))return;
    if(action==='undo'){if(draft.stickers?.length)draft.stickers.pop();else draft.strokes.pop();}
    else{draft.strokes=[];draft.stickers=[];}
    dirty=true;draw(canvas);showStatus('');
   }
   updateTools(editor);
  });
  draw(canvas);updateTools(editor);
 }
 function save(){
  if(!draft.text.trim()&&!draft.strokes.some(stroke=>!stroke.erase)&&!(draft.stickers||[]).length){showStatus('Write, draw or add a sticker before you save.');return;}
  try{
   const saved=entries(),index=draft.id?saved.findIndex(entry=>entry.id===draft.id):-1;
   const entry={...draft,id:draft.id||(crypto.randomUUID?.()||crypto.getRandomValues(new Uint32Array(4)).join('-')),title:'Journal reflection',date:draft.date||new Date().toLocaleDateString(),text:draft.text.trim()};
   if(index===-1)saved.push(entry);else saved[index]=entry;
   const storage=typeof Membership==='undefined'?localStorage:Membership.storage;
   storage.setItem(key,JSON.stringify(saved));draft=entry;dirty=false;message='Saved to this browser.';render();
  }catch{showStatus('This browser could not save the page. Reduce uploaded sticker size or remove an image, then try again.');}
 }
 function open(id){
  scopeDraft();if(dirty&&!window.confirm('Leave this page and discard unsaved changes?'))return;
  const entry=id?entries().find(page=>page.id===id):null;if(id&&!entry)return;
  reset();
  if(entry)draft={id:entry.id,date:entry.date,text:entry.text||'',strokes:entry.strokes||[],paper:entry.paper||'warm',pattern:entry.pattern||'lined',stickers:entry.stickers||[]};
  state.journalView='entry';render();document.getElementById('journal-entry')?.scrollIntoView({block:'start'});
 }
 return {markup,mount,open,save};
})();
