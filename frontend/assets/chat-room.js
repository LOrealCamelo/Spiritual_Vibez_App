'use strict';
const ChatRoom=(()=>{
 const messagesPath='/account/chat/messages';
 let room;

 function markup(){
  const header=heading('Community Chat','Anyone with an app account can join. Messages show your display name.');
  if(!Membership.chatAvailable)return header+notice('Community Chat is temporarily unavailable.');
  if(!Membership.user)return header+'<div data-chat-auth><p>Log in or create a free account to join the room.</p>'+
   Membership.screen('chat')+'</div>';
  return header+'<section class="community-room" aria-label="Community chat" data-chat-room>'+
   '<p class="community-room-status" role="status">Connecting to chat…</p>'+
   '<div class="community-messages" role="log" aria-label="Recent messages" tabindex="0"></div>'+
   '<form class="community-compose"><label>Display name<input name="display_name" maxlength="24" minlength="2" required></label>'+
   '<label>Message<textarea name="body" rows="2" maxlength="1000" placeholder="Write a message to the room" required></textarea></label>'+
   '<button type="submit">Send</button></form></section>';
 }

 function current(ctx){return room===ctx&&ctx.root.isConnected;}

 function showMessages(ctx,result){
  if(!ctx.named&&result.display_name&&!ctx.name.value)ctx.name.value=result.display_name;
  const next=JSON.stringify(result.messages);
  if(next===ctx.previous)return;
  const list=ctx.messages;
  const atBottom=list.scrollHeight-list.scrollTop-list.clientHeight<64;
  const oldTop=list.scrollTop;
  const existing=new Map([...list.children].map(node=>[node.dataset.messageId,node]));
  if(!result.messages.length)list.innerHTML='<p class="community-empty">Be the first to say hello.</p>';
  else{
   const placeholder=list.querySelector('.community-empty');
   placeholder?.remove();
   const keep=new Set();
   let position=list.firstElementChild;
   for(const message of result.messages){
    const label=message.mine?'Your message':'Message from '+message.display_name;
    const date=new Date(message.created_at);
    const time=date.toLocaleString(undefined,{dateStyle:'short',timeStyle:'short'});
    const html='<div class="community-message-byline"><strong>'+e(message.display_name)+'</strong>'+
     (message.owner?' <span>Owner</span>':'')+'<time datetime="'+date.toISOString()+'">'+e(time)+'</time></div>'+
     '<p>'+e(message.body)+'</p>'+
     (message.can_remove?'<button type="button" data-chat-remove="'+e(message.id)+'" aria-label="Remove '+e(label)+'">Remove</button>':'');
    let node=existing.get(message.id);
    if(!node){
     node=document.createElement('article');node.dataset.messageId=message.id;
    }
    if(node!==position)list.insertBefore(node,position);
    position=node.nextElementSibling;
    node.className=message.mine?'community-message community-message-mine':'community-message';
    if(node.innerHTML!==html)node.innerHTML=html;
    keep.add(message.id);
   }
   for(const [id,node] of existing)if(!keep.has(id))node.remove();
  }
  list.scrollTop=atBottom?list.scrollHeight:oldTop;
  ctx.previous=next;
 }

 async function refresh(ctx){
  if(!current(ctx)||ctx.polling||document.hidden)return;
  ctx.polling=true;
  try{
   const result=await api(messagesPath,{timeoutMs:10000});
   if(!current(ctx))return;
   showMessages(ctx,result);
   if(!ctx.writing&&!ctx.writeError)ctx.status.textContent='Connected';
  }catch(error){
   if(current(ctx)&&!ctx.writing&&!ctx.writeError)ctx.status.textContent=error.message;
  }finally{ctx.polling=false;}
 }

 async function send(ctx,event){
  event.preventDefault();
  if(ctx.writing||!ctx.form.reportValidity())return;
  const body=ctx.text.value.trim(),display_name=ctx.name.value.trim();
  if(!body){ctx.status.textContent='Write a message before sending.';return;}
  ctx.writing=true;ctx.writeError=false;ctx.send.disabled=true;
  ctx.status.textContent='Sending…';
  try{
   await post(messagesPath,{display_name,body},10000);
   if(!current(ctx))return;
   if(ctx.text.value.trim()===body)ctx.text.value='';
   ctx.status.textContent='Message sent.';
   ctx.messages.scrollTop=ctx.messages.scrollHeight;
  }catch(error){
   if(current(ctx)){ctx.writeError=true;ctx.status.textContent=error.message;}
  }finally{
   ctx.writing=false;
   if(current(ctx)){ctx.send.disabled=false;refresh(ctx);}
  }
 }

 function mount(){
  const root=document.querySelector('[data-chat-room]');
  if(room?.root===root)return;
  const previous=room;
  if(previous)clearInterval(previous.timer);
  room=null;
  if(!root||!Membership.user)return;
  const form=root.querySelector('form');
  const ctx={root,form,account:Membership.user.id,name:form.elements.display_name,text:form.elements.body,
   send:form.querySelector('[type="submit"]'),messages:root.querySelector('.community-messages'),
   status:root.querySelector('.community-room-status'),named:false,previous:null};
  if(previous?.account===ctx.account){
   ctx.name.value=previous.name.value;ctx.text.value=previous.text.value;ctx.named=previous.named;
  }
  room=ctx;
  ctx.name.addEventListener('input',()=>{ctx.named=true;});
  form.addEventListener('submit',event=>send(ctx,event));
  ctx.messages.addEventListener('click',async event=>{
   const button=event.target.closest('[data-chat-remove]');
   if(!button||!window.confirm('Remove this message from the room?'))return;
   button.disabled=true;
   try{
    await api(messagesPath+'/'+encodeURIComponent(button.dataset.chatRemove),{method:'DELETE',timeoutMs:10000});
    if(current(ctx))refresh(ctx);
   }catch(error){if(current(ctx)){ctx.writeError=true;ctx.status.textContent=error.message;button.disabled=false;}}
  });
  refresh(ctx);
  ctx.timer=setInterval(()=>refresh(ctx),3000);
 }

 document.addEventListener('visibilitychange',()=>{if(room&&!document.hidden)refresh(room);});
 return {markup,mount};
})();
