'use strict';
const ChatRoom=(()=>{
 const base='/account/chat';
 let ctx=null,rooms=[],activeRoom='general',loadingRooms=false;
 function roomCard(room){
  const selected=room.id===activeRoom;
  return '<button type="button" class="community-room-choice'+(selected?' is-active':'')+'" data-chat-select="'+e(room.id)+'" aria-pressed="'+selected+'"><span class="community-room-icon" aria-hidden="true">'+e(room.icon)+'</span><span><strong>'+e(room.title)+'</strong><small>'+e(room.description)+'</small></span><span class="community-room-arrow" aria-hidden="true">›</span></button>';
 }
 function markup(){
  const header=heading('Spiritual Vibz Community','Find your people, share what you are learning, and join a topic room.');
  if(!Membership.chatAvailable)return header+notice('Community Chat is temporarily unavailable.');
  if(!Membership.user)return header+'<div data-chat-auth><p>Log in or create a free account to join the community.</p>'+Membership.screen('chat')+'</div>';
  return header+
   '<section class="community-welcome" aria-label="Community profile"><div class="community-profile-avatar" aria-hidden="true">✦</div><div><span class="community-eyebrow">YOUR COMMUNITY SPACE</span><h2>Welcome to Spiritual Vibz</h2><p>Astrology, tarot, moon cycles and more — all in their own rooms.</p></div></section>'+
   '<div class="community-layout"><aside class="community-sidebar"><section class="community-panel"><div class="community-panel-heading"><h2>Choose a room</h2><span>'+rooms.length+' topics</span></div><div class="community-room-list" data-chat-rooms>'+(rooms.length?rooms.map(roomCard).join(''):'<p class="community-muted">Loading topic rooms…</p>')+'</div></section>'+
   '<section class="community-panel community-profile-panel"><span class="community-eyebrow">MYSPACE-INSPIRED PROFILE</span><h3>Your Spiritual Vibz profile</h3><p>Use your display name to introduce yourself in each room. Your email address stays private.</p><div class="community-interests"><span>✦ Tarot</span><span>☾ Moon</span><span>♈ Astrology</span><span>🪐 Cosmos</span></div></section></aside>'+
   '<section class="community-room" aria-label="Selected community chat room" data-chat-room><div class="community-room-heading"><div><span class="community-eyebrow">NOW IN</span><h2 data-chat-title>General Spiritual Vibz</h2><p data-chat-description>Introductions and conversations across the app.</p></div><span class="community-live-dot">COMMUNITY</span></div>'+
   '<p class="community-room-status" role="status">Connecting to chat…</p><div class="community-messages" role="log" aria-label="Recent messages" tabindex="0"></div>'+
   '<form class="community-compose"><label>Display name<input name="display_name" maxlength="24" minlength="2" required placeholder="Choose a community name"></label>'+
   '<label>Message<textarea name="body" rows="3" maxlength="1000" placeholder="Share something helpful with this room…" required></textarea></label>'+
   '<div class="community-compose-footer"><span>Be kind. Keep it on topic. No hate, harassment or prohibited discussions.</span><button type="submit">Send message ↗</button></div></form></section></div>';
 }
 function current(c){return ctx===c&&c.root.isConnected;}
 function currentRoom(){return rooms.find(r=>r.id===activeRoom)||rooms.find(r=>r.id==='general')||{id:'general',title:'General Spiritual Vibz',description:'Introductions and conversations across the app.',icon:'💜'};}
 function paintRoom(c){
  const room=currentRoom();
  c.title.textContent=room.title;c.description.textContent=room.description;
  c.roomList.innerHTML=rooms.map(roomCard).join('');
 }
 function showMessages(c,result){
  if(!c.named&&result.display_name&&!c.name.value)c.name.value=result.display_name;
  const next=JSON.stringify(result.messages);if(next===c.previous)return;
  const list=c.messages,atBottom=list.scrollHeight-list.scrollTop-list.clientHeight<64,oldTop=list.scrollTop;
  const existing=new Map([...list.children].map(node=>[node.dataset.messageId,node]));
  if(!result.messages.length)list.innerHTML='<p class="community-empty">This room is waiting for its first message. Start the conversation!</p>';
  else{
   list.querySelector('.community-empty')?.remove();const keep=new Set();let position=list.firstElementChild;
   for(const message of result.messages){
    const date=new Date(message.created_at),time=date.toLocaleString(undefined,{dateStyle:'short',timeStyle:'short'});
    const html='<div class="community-message-byline"><strong>'+e(message.display_name)+'</strong>'+(message.owner?' <span class="community-owner-tag">Owner</span>':'')+'<time datetime="'+date.toISOString()+'">'+e(time)+'</time></div><p>'+e(message.body)+'</p>'+(message.can_remove?'<button type="button" data-chat-remove="'+e(message.id)+'" aria-label="Remove message">Remove</button>':'');
    let node=existing.get(message.id);if(!node){node=document.createElement('article');node.dataset.messageId=message.id;}
    if(node!==position)list.insertBefore(node,position);position=node.nextElementSibling;
    node.className=message.mine?'community-message community-message-mine':'community-message';
    if(node.innerHTML!==html)node.innerHTML=html;keep.add(message.id);
   }
   for(const [id,node] of existing)if(!keep.has(id))node.remove();
  }
  list.scrollTop=atBottom?list.scrollHeight:oldTop;c.previous=next;
 }
 async function refresh(c){
  if(!current(c)||c.polling||document.hidden)return;c.polling=true;
  try{const result=await api(base+'/messages?room_id='+encodeURIComponent(activeRoom),{timeoutMs:10000});if(!current(c))return;showMessages(c,result);if(!c.writing&&!c.writeError)c.status.textContent='Connected to '+currentRoom().title;}
  catch(error){if(current(c)&&!c.writing&&!c.writeError)c.status.textContent=error.message;}
  finally{c.polling=false;}
 }
 async function selectRoom(id){
  if(!rooms.some(r=>r.id===id)||id===activeRoom)return;activeRoom=id;
  if(ctx){ctx.previous=null;ctx.messages.innerHTML='<p class="community-empty">Loading messages…</p>';paintRoom(ctx);refresh(ctx);}
 }
 async function send(c,event){
  event.preventDefault();if(c.writing||!c.form.reportValidity())return;
  const body=c.text.value.trim(),display_name=c.name.value.trim();if(!body){c.status.textContent='Write a message before sending.';return;}
  c.writing=true;c.writeError=false;c.send.disabled=true;c.status.textContent='Checking message…';
  try{await post(base+'/messages',{display_name,body,room_id:activeRoom},10000);if(!current(c))return;if(c.text.value.trim()===body)c.text.value='';c.status.textContent='Message sent.';c.messages.scrollTop=c.messages.scrollHeight;}
  catch(error){if(current(c)){c.writeError=true;c.status.textContent=error.message;}}
  finally{c.writing=false;if(current(c)){c.send.disabled=false;refresh(c);}}
 }
 async function loadRooms(c){
  if(loadingRooms)return;loadingRooms=true;
  try{const result=await api(base+'/rooms',{timeoutMs:10000});if(!current(c))return;rooms=result.rooms||[];if(!rooms.some(r=>r.id===activeRoom))activeRoom='general';paintRoom(c);refresh(c);}
  catch(error){if(current(c))c.status.textContent='Topic rooms could not load: '+error.message;}
  finally{loadingRooms=false;}
 }
 function mount(){
  const root=document.querySelector('[data-chat-room]');if(ctx?.root===root)return;
  if(ctx)clearInterval(ctx.timer);ctx=null;if(!root||!Membership.user)return;
  const form=root.querySelector('form');
  const c={root,form,name:form.elements.display_name,text:form.elements.body,send:form.querySelector('[type="submit"]'),
   messages:root.querySelector('.community-messages'),status:root.querySelector('.community-room-status'),
   roomList:document.querySelector('[data-chat-rooms]'),title:root.querySelector('[data-chat-title]'),
   description:root.querySelector('[data-chat-description]'),account:Membership.user.id,named:false,previous:null};
  ctx=c;c.name.addEventListener('input',()=>{c.named=true;});form.addEventListener('submit',event=>send(c,event));
  c.roomList?.addEventListener('click',event=>{const button=event.target.closest('[data-chat-select]');if(button)selectRoom(button.dataset.chatSelect);});
  c.messages.addEventListener('click',async event=>{const button=event.target.closest('[data-chat-remove]');if(!button||!window.confirm('Remove this message from the room?'))return;button.disabled=true;try{await api(base+'/messages/'+encodeURIComponent(button.dataset.chatRemove),{method:'DELETE',timeoutMs:10000});if(current(c))refresh(c);}catch(error){if(current(c)){c.writeError=true;c.status.textContent=error.message;button.disabled=false;}}});
  loadRooms(c);c.timer=setInterval(()=>refresh(c),4000);
 }
 document.addEventListener('visibilitychange',()=>{if(ctx&&!document.hidden)refresh(ctx);});
 return {markup,mount};
})();