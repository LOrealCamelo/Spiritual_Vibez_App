'use strict';
const ChatRoom=(()=>{
 const base='/account/chat';
 let ctx=null,rooms=[],activeRoom='general',loadingRooms=false;
 const themes={cosmic:'COSMIC',neon:'NEON',sunset:'SUNSET',ocean:'OCEAN',lavender:'LAVENDER',custom:'CUSTOM'};
 function roomCard(room){
  const selected=room.id===activeRoom;
  return '<button type="button" class="community-room-choice'+(selected?' is-active':'')+'" data-chat-select="'+e(room.id)+'" aria-pressed="'+selected+'"><span class="community-room-icon" aria-hidden="true">'+e(room.icon)+'</span><span><strong>'+e(room.title)+'</strong><small>'+e(room.description)+'</small></span><span class="community-room-arrow" aria-hidden="true">›</span></button>';
 }
 function markup(){
  const header=heading('Spiritual Vibz Community','Find your people, share what you are learning, and join a topic room.');
  if(!Membership.chatAvailable)return header+notice('Community Chat is temporarily unavailable.');
  if(!Membership.user)return header+'<div data-chat-auth><p>Log in or create an account to join the community.</p>'+Membership.screen('chat')+'</div>';
  return header+'<div class="community-root" data-community-root>'+
   '<section class="community-welcome"><div class="community-welcome-orbit" aria-hidden="true">✦</div><div><span class="community-eyebrow">YOUR PEOPLE • YOUR INTERESTS • YOUR SPACE</span><h2>Welcome to the Vibez community</h2><p>Meet members, personalize your profile, and jump into conversations about the things you love.</p></div><div class="community-welcome-count">✧<small>CREATE<br>YOUR VIBE</small></div></section>'+
   '<div class="community-layout"><aside class="community-sidebar">'+
   '<section class="community-panel community-member-card"><div class="community-panel-heading"><h2>Your profile</h2><span class="community-status-pill">MEMBER</span></div><div class="community-member-identity"><div class="community-profile-avatar" data-my-avatar>✦</div><div><strong data-my-name>Loading your profile…</strong><small data-my-tagline>Make this space yours.</small></div></div><div class="community-member-actions"><button type="button" data-social-action="my-profile">View profile</button><button type="button" data-social-action="edit-profile">Customize</button></div></section>'+
   '<section class="community-panel"><div class="community-panel-heading"><h2>Explore rooms</h2><span data-room-count>12 topics</span></div><div class="community-room-list" data-chat-rooms><p class="community-muted">Loading topic rooms…</p></div></section>'+
   '<section class="community-panel community-social-links"><h2>Your connections</h2><button type="button" data-social-action="friends">♡ Friends & Top 8 <span>›</span></button><button type="button" data-social-action="bulletins">✦ Friends’ bulletins <span>›</span></button><button type="button" data-social-action="inbox">✉ Private messages <span>›</span></button></section>'+
   '</aside><section class="community-room" aria-label="Selected community chat room" data-chat-room>'+
   '<div class="community-room-heading"><div><span class="community-eyebrow">NOW IN</span><h2 data-chat-title>General Spiritual Vibz</h2><p data-chat-description>Introductions and conversations across the app.</p></div><span class="community-live-dot"><i></i> LIVE COMMUNITY</span></div>'+
   '<p class="community-room-status" role="status">Connecting to chat…</p><div class="community-messages" role="log" aria-label="Recent messages" tabindex="0"></div>'+
   '<form class="community-compose"><label>Display name<input name="display_name" maxlength="24" minlength="2" required placeholder="Your community name"></label><label>Message<textarea name="body" rows="3" maxlength="1000" placeholder="Share something helpful with this room…" required></textarea></label><div class="community-compose-footer"><span>Keep it kind, respectful and on topic. Community safety rules apply to every room.</span><button type="submit">Send message ↗</button></div></form></section></div>'+
   '<section class="community-stage" data-community-stage hidden aria-live="polite"></section></div>';
 }
 function current(c){return ctx===c&&c.root.isConnected;}
 function currentRoom(){return rooms.find(r=>r.id===activeRoom)||rooms.find(r=>r.id==='general')||{id:'general',title:'General Spiritual Vibz',description:'Introductions and conversations across the app.',icon:'💜'};}
 function paintRoom(c){const room=currentRoom();c.title.textContent=room.title;c.description.textContent=room.description;c.roomList.innerHTML=rooms.map(roomCard).join('');c.roomCount.textContent=rooms.length+' topics';}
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
    const avatar=message.avatar_url?'<img class="community-message-avatar" src="'+e(message.avatar_url)+'" alt="">':'<span class="community-message-avatar community-avatar-fallback">✦</span>';
    const html='<div class="community-message-byline">'+avatar+'<strong><button type="button" class="community-name-link" data-open-profile="'+e(message.profile_id)+'">'+e(message.display_name)+'</button></strong>'+(message.owner?' <span class="community-owner-tag">Owner</span>':'')+'<time datetime="'+date.toISOString()+'">'+e(time)+'</time></div><p>'+e(message.body)+'</p>'+(message.can_remove?'<button type="button" data-chat-remove="'+e(message.id)+'" aria-label="Remove message">Remove</button>':'');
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
 async function selectRoom(id){if(!rooms.some(r=>r.id===id)||id===activeRoom)return;activeRoom=id;if(ctx){ctx.previous=null;ctx.messages.innerHTML='<p class="community-empty">Loading messages…</p>';paintRoom(ctx);refresh(ctx);}}
 async function send(c,event){
  event.preventDefault();if(c.writing||!c.form.reportValidity())return;
  const body=c.text.value.trim(),display_name=c.name.value.trim();if(!body){c.status.textContent='Write a message before sending.';return;}
  c.writing=true;c.writeError=false;c.send.disabled=true;c.status.textContent='Checking message…';
  try{await post(base+'/messages',{display_name,body,room_id:activeRoom},10000);if(!current(c))return;if(c.text.value.trim()===body)c.text.value='';c.status.textContent='Message sent.';c.messages.scrollTop=c.messages.scrollHeight;}
  catch(error){if(current(c)){c.writeError=true;c.status.textContent=error.message;}}
  finally{c.writing=false;if(current(c)){c.send.disabled=false;refresh(c);}}
 }
 async function loadRooms(c){if(loadingRooms)return;loadingRooms=true;try{const result=await api(base+'/rooms',{timeoutMs:10000});if(!current(c))return;rooms=result.rooms||[];if(!rooms.some(r=>r.id===activeRoom))activeRoom='general';paintRoom(c);refresh(c);}catch(error){if(current(c))c.status.textContent='Topic rooms could not load: '+error.message;}finally{loadingRooms=false;}}
 function avatar(url,name){return url?'<img class="community-profile-photo" src="'+e(url)+'" alt="'+e(name)+'">':'<span class="community-profile-photo community-avatar-fallback">✦</span>';}
 function stage(c,html){if(!current(c))return;c.stage.innerHTML=html;c.stage.hidden=false;c.stage.scrollIntoView({behavior:'smooth',block:'start'});const audio=c.stage.querySelector('[data-profile-audio]');if(audio){audio.play().catch(()=>{const note=c.stage.querySelector('.community-audio-note');if(note)note.textContent='Tap play to hear this profile’s selected track. Your browser blocked automatic sound.';});}}
 function hideStage(c){c.stage.hidden=true;c.stage.innerHTML='';}
 function profileMarkup(p,comments){
  const self=p.is_self,theme=themes[p.profile_theme]||'COSMIC';
  const top=p.top_friends||[];
  const interests=Object.entries(p.interests||{}).map(([k,v])=>'<tr><th>'+e(k)+'</th><td>'+e(v)+'</td></tr>').join('');
  const friends=top.length?top.map((f,i)=>'<a class="community-top-friend" href="#" data-open-profile="'+e(f.id)+'"><span>'+avatar(f.avatar_url,f.display_name)+'</span><b>'+e(f.display_name)+'</b><small>'+(f.rank?'TOP '+f.rank:'FRIEND')+'</small></a>').join(''):'<p class="community-muted">Your top friends will appear here as you connect.</p>';
  const song=p.song_url?'<div class="community-profile-song"><div class="community-song-art">'+(p.song_art_url?'<img src="'+e(p.song_art_url)+'" alt="">':'♫')+'</div><div class="community-song-meta"><small>PROFILE SOUNDTRACK</small><b>'+e(p.song_title||'Selected track')+'</b><span>'+e(p.song_artist||'')+'</span></div><audio controls autoplay preload="auto" data-profile-audio><source src="'+e(p.song_url)+'"></audio><small class="community-audio-note">Tap play to hear this profile’s selected track. Your browser may block automatic sound.</small></div>':'';
  const relation=self?'<button type="button" data-social-action="edit-profile">✦ Customize profile</button>':p.friend_status==='incoming'?'<button type="button" data-friend-action="accept" data-target="'+e(p.id)+'">Accept friend request</button>':p.friend_status==='accepted'?'<button type="button" data-social-action="message" data-target="'+e(p.id)+'">✉ Send private message</button><button type="button" class="is-secondary" data-friend-action="remove" data-target="'+e(p.id)+'">Remove friend</button>':'<button type="button" data-friend-action="add" data-target="'+e(p.id)+'">＋ Add friend</button>';
  const favoriteAction=self?'':p.is_favorite?'<button type="button" class="is-secondary" data-social-action="unfavorite" data-target="'+e(p.id)+'">★ Remove favorite</button>':'<button type="button" class="is-secondary" data-social-action="favorite" data-target="'+e(p.id)+'">☆ Add to favorites</button>';
  const commentsHtml=(comments||[]).map(c=>'<article class="community-wall-comment">'+avatar(c.avatar_url,c.display_name)+'<div><header><button type="button" data-open-profile="'+e(c.profile_id)+'">'+e(c.display_name)+'</button><time>'+e(new Date(c.created_at).toLocaleString())+'</time></header><p>'+e(c.body)+'</p>'+(c.can_remove?'<button type="button" class="community-remove-link" data-comment-remove="'+e(c.id)+'">Remove</button>':'')+'</div></article>').join('');
  return '<article class="community-profile-page" data-profile-owner="'+e(p.id)+'" data-profile-theme="'+e(p.profile_theme)+'" style="'+e(p.profile_custom_css||'')+'"><header class="community-profile-banner"><span class="community-profile-badge">'+theme+' PROFILE</span><div class="community-profile-banner-content">'+avatar(p.avatar_url,p.display_name)+'<div><h2>'+e(p.display_name)+'</h2><p>'+e(p.tagline||p.bio||'Making my own kind of magic.')+'</p><small>'+e(p.location||'')+(p.mood?' · Feeling '+e(p.mood):'')+'</small></div></div><div class="community-profile-actions">'+relation+favoriteAction+(!self?'<button type="button" class="is-secondary" data-social-action="block" data-target="'+e(p.id)+'">Block</button>':'')+'</div></header>'+
   '<div class="community-profile-columns"><aside class="community-profile-left"><section class="community-profile-module"><h3>About this member</h3><p>'+e(p.bio||'No short bio added yet.')+'</p><div class="community-profile-stat"><b>'+e(p.friends_count||0)+'</b><span>connections</span></div></section>'+
   '<section class="community-profile-module"><h3>Interests</h3>'+(interests?'<table class="community-interest-table">'+interests+'</table>':'<p class="community-muted">Interests have not been added yet.</p>')+'</section>'+song+
   '<section class="community-profile-module"><h3>Member details</h3><p><b>Mood:</b> '+e(p.mood||'Not set')+'</p><p><b>Location:</b> '+e(p.location||'Not shared')+'</p></section></aside>'+
   '<div class="community-profile-right"><section class="community-profile-module"><h3>About me</h3><p class="community-profile-copy">'+e(p.about_me||'This member has not added an About Me section yet.')+'</p><h3>Who I’d like to meet</h3><p class="community-profile-copy">'+e(p.who_to_meet||'New people with good energy and shared interests.')+'</p></section>'+
   '<section class="community-profile-module"><h3>Top friends <small>✦ '+e(p.friends_count||0)+' connections</small></h3><div class="community-top-grid">'+friends+'</div></section>'+
   '<section class="community-profile-module"><h3>Comments wall</h3>'+(p.can_comment?'<form class="community-comment-form" data-comment-form="'+e(p.id)+'"><label>Leave a comment<textarea name="body" maxlength="1000" required placeholder="Say something kind…"></textarea></label><button type="submit">Post comment ↗</button></form>':'<p class="community-muted">Only accepted friends can leave comments on this profile.</p>')+(commentsHtml||'<p class="community-muted">No comments yet. This wall is ready for its first note.</p>')+'</section></div></div></article>';
 }
 async function openMyProfile(c){try{const own=await api(base+'/profile');const p=await api(base+'/profiles/'+own.id);const comments=await api(base+'/profiles/'+own.id+'/comments');c.myProfile=p;c.myName.textContent=p.display_name;c.myTagline.textContent=p.tagline||p.bio||'Make this space yours.';c.myAvatar.innerHTML=avatar(p.avatar_url,p.display_name);stage(c,'<div class="community-stage-heading"><div><span class="community-eyebrow">YOUR PROFILE</span><h2>Your corner of the community</h2></div><button type="button" data-stage-close>Close ×</button></div>'+profileMarkup(p,comments.comments));}catch(error){stage(c,notice(error.message));}}
 async function openProfile(c,id){try{const p=await api(base+'/profiles/'+encodeURIComponent(id));const comments=await api(base+'/profiles/'+encodeURIComponent(id)+'/comments');stage(c,'<div class="community-stage-heading"><div><span class="community-eyebrow">MEMBER PROFILE</span><h2>Get to know '+e(p.display_name)+'</h2></div><button type="button" data-stage-close>Close ×</button></div>'+profileMarkup(p,comments.comments));}catch(error){stage(c,notice(error.message));}}
 function interestsValue(interests){return Object.entries(interests||{}).map(([k,v])=>k+': '+v).join('\n');}
 async function editProfile(c){try{const p=await api(base+'/profile');c.myProfile=p;c.myName.textContent=p.display_name;c.myTagline.textContent=p.tagline||p.bio||'Make this space yours.';c.myAvatar.innerHTML=avatar(p.avatar_url,p.display_name);
  stage(c,'<div class="community-stage-heading"><div><span class="community-eyebrow">PROFILE STUDIO</span><h2>Make your profile yours</h2><p>Update your details, colors, soundtrack and personal sections.</p></div><button type="button" data-stage-close>Close ×</button></div>'+
  '<form class="community-editor" data-profile-editor><div class="community-editor-grid">'+
  field('Display name','display_name',p.display_name,24,true)+field('Tagline','tagline',p.tagline,120)+field('Profile photo URL','avatar_url',p.avatar_url,500)+field('Location','location',p.location,80)+field('Current mood','mood',p.mood,40)+
  '<label>Short bio<textarea name="bio" maxlength="240">'+e(p.bio)+'</textarea></label><label>About me<textarea name="about_me" maxlength="2000">'+e(p.about_me)+'</textarea></label><label>Who I’d like to meet<textarea name="who_to_meet" maxlength="1000">'+e(p.who_to_meet)+'</textarea></label><label>Interests <small>One per line: Category: your interests</small><textarea name="interests" maxlength="1600">'+e(interestsValue(p.interests))+'</textarea></label>'+
  '<label>Profile look<select name="profile_theme">'+Object.keys(themes).map(t=>'<option value="'+t+'" '+(p.profile_theme===t?'selected':'')+'>'+themes[t]+'</option>').join('')+'</select></label><label>Custom style declarations <small>Colors, fonts, borders and simple backgrounds only. No HTML or scripts.</small><textarea name="profile_custom_css" maxlength="1200" placeholder="color: #ffffff; background-color: #25143d; border-radius: 22px">'+e(p.profile_custom_css)+'</textarea></label>'+
  '<label>Profile song URL <small>Direct HTTPS audio file URL</small><input name="song_url" maxlength="500" value="'+e(p.song_url)+'" placeholder="https://…/track.mp3"></label>'+field('Song title','song_title',p.song_title,120)+field('Artist','song_artist',p.song_artist,120)+field('Song artwork URL','song_art_url',p.song_art_url,500)+
  '</div><p class="community-editor-note">Sound may require the visitor to press play because browsers and phones restrict automatic audio. Only use music you have permission to share.</p><div class="community-editor-actions"><button type="submit">Save my profile</button><button type="button" class="is-secondary" data-stage-close>Cancel</button></div><p class="community-room-status" data-editor-status role="status"></p></form>');
 }catch(error){stage(c,notice(error.message));}}
 function field(label,name,value,max,required=false){return '<label>'+label+'<input name="'+name+'" maxlength="'+max+'" value="'+e(value||'')+'" '+(required?'required':'')+'></label>';}
 async function saveProfile(c,form){const fd=new FormData(form),interests={};for(const line of String(fd.get('interests')||'').split('\n')){const i=line.indexOf(':');if(i>0)interests[line.slice(0,i).trim()]=line.slice(i+1).trim();}
  const data={display_name:fd.get('display_name'),avatar_url:fd.get('avatar_url'),tagline:fd.get('tagline'),location:fd.get('location'),mood:fd.get('mood'),bio:fd.get('bio'),about_me:fd.get('about_me'),who_to_meet:fd.get('who_to_meet'),interests,profile_theme:fd.get('profile_theme'),profile_custom_css:fd.get('profile_custom_css'),song_url:fd.get('song_url'),song_title:fd.get('song_title'),song_artist:fd.get('song_artist'),song_art_url:fd.get('song_art_url')};
  const status=form.querySelector('[data-editor-status]');try{const p=await api(base+'/profile',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});c.myProfile=p;c.myName.textContent=p.display_name;c.myTagline.textContent=p.tagline||p.bio||'Make this space yours.';c.myAvatar.innerHTML=avatar(p.avatar_url,p.display_name);status.textContent='Your profile has been saved.';}catch(error){status.textContent=error.message;}}
 async function friends(c){try{const result=await api(base+'/friends');const items=result.friends||[];stage(c,'<div class="community-stage-heading"><div><span class="community-eyebrow">YOUR CONNECTIONS</span><h2>Friends & Top 8</h2><p>Accept requests and choose up to eight featured friends.</p></div><button type="button" data-stage-close>Close ×</button></div><div class="community-friend-list">'+(items.length?items.map(f=>'<article class="community-friend-row">'+avatar(f.avatar_url,f.display_name)+'<div><button type="button" data-open-profile="'+e(f.id)+'">'+e(f.display_name)+'</button><small>'+e(f.direction==='incoming'?'Friend request received':f.status==='pending'?'Request sent':'Connected')+'</small></div>'+(f.direction==='incoming'&&f.status==='pending'?'<button type="button" data-friend-action="accept" data-target="'+e(f.id)+'">Accept</button>':f.status==='accepted'?'<select data-rank-friend="'+e(f.id)+'" aria-label="Top 8 rank"><option value="">Not in Top 8</option>'+Array.from({length:8},(_,i)=>'<option value="'+(i+1)+'" '+(f.top_8_rank===i+1?'selected':'')+'>Top '+(i+1)+'</option>').join('')+'</select>':'')+'</article>').join(''):'<p class="community-muted">Your connections will appear here. Visit member profiles to send a friend request.</p>')+'</div>');}catch(error){stage(c,notice(error.message));}}
 async function bulletins(c){try{const result=await api(base+'/bulletins');stage(c,'<div class="community-stage-heading"><div><span class="community-eyebrow">FRIENDS’ UPDATES</span><h2>Bulletins</h2><p>Short updates shared with accepted friends. Posts expire after seven days.</p></div><button type="button" data-stage-close>Close ×</button></div><form class="community-bulletin-form" data-bulletin-form><label>Share a bulletin<textarea name="body" maxlength="1000" required placeholder="What would you like your friends to know?"></textarea></label><button type="submit">Post bulletin</button></form><div class="community-bulletin-list">'+((result.bulletins||[]).map(b=>'<article><div>'+avatar(b.avatar_url,b.display_name)+'<b>'+e(b.display_name)+'</b><time>'+e(new Date(b.created_at).toLocaleString())+'</time></div><p>'+e(b.body)+'</p></article>').join('')||'<p class="community-muted">No active bulletins from your friends yet.</p>')+'</div>');}catch(error){stage(c,notice(error.message));}}
 async function inbox(c){try{const result=await api(base+'/inbox');stage(c,'<div class="community-stage-heading"><div><span class="community-eyebrow">PRIVATE CONVERSATIONS</span><h2>Inbox</h2><p>Private messages are available between accepted friends.</p></div><button type="button" data-stage-close>Close ×</button></div><div class="community-inbox-list">'+((result.messages||[]).map(m=>'<article><b>'+e(m.sender_name)+'</b><time>'+e(new Date(m.created_at).toLocaleString())+'</time><p>'+e(m.body)+'</p></article>').join('')||'<p class="community-muted">Your inbox is clear.</p>')+'</div>');}catch(error){stage(c,notice(error.message));}}
 async function messageForm(c,id){stage(c,'<div class="community-stage-heading"><div><span class="community-eyebrow">PRIVATE MESSAGE</span><h2>Send a message</h2></div><button type="button" data-stage-close>Close ×</button></div><form class="community-direct-form" data-direct-form="'+e(id)+'"><label>Message<textarea name="body" maxlength="1000" required></textarea></label><button type="submit">Send privately</button><p role="status"></p></form>');}
 async function socialAction(c,action,target){try{
  if(action==='my-profile')return openMyProfile(c);if(action==='edit-profile')return editProfile(c);if(action==='friends')return friends(c);if(action==='bulletins')return bulletins(c);if(action==='inbox')return inbox(c);if(action==='message')return messageForm(c,target);
  if(action==='favorite'){await post(base+'/favorites/'+encodeURIComponent(target),{});return openProfile(c,target);}
  if(action==='unfavorite'){await api(base+'/favorites/'+encodeURIComponent(target),{method:'DELETE'});return openProfile(c,target);}
  if(action==='block'){if(!confirm('Block this member? They will no longer be able to contact or view your profile.'))return;await post(base+'/block/'+encodeURIComponent(target),{});return stage(c,notice('Member blocked.'));}
 }catch(error){stage(c,notice(error.message));}}
 async function friendAction(c,action,target){try{if(action==='add')await post(base+'/friends/'+encodeURIComponent(target),{});else if(action==='accept')await api(base+'/friends/'+encodeURIComponent(target)+'/accept',{method:'PUT'});else if(action==='remove'){if(!confirm('Remove this friend connection?'))return;await api(base+'/friends/'+encodeURIComponent(target),{method:'DELETE'});}await openProfile(c,target);}catch(error){stage(c,notice(error.message));}}
 async function submitStage(c,event){const form=event.target;
  if(form.matches('[data-profile-editor]')){event.preventDefault();return saveProfile(c,form);}
  if(form.matches('[data-comment-form]')){event.preventDefault();const id=form.dataset.commentForm,body=form.elements.body.value.trim();try{await post(base+'/profiles/'+encodeURIComponent(id)+'/comments',{body});await openProfile(c,id);}catch(error){stage(c,notice(error.message));}}
  if(form.matches('[data-bulletin-form]')){event.preventDefault();try{await post(base+'/bulletins',{body:form.elements.body.value.trim()});await bulletins(c);}catch(error){stage(c,notice(error.message));}}
  if(form.matches('[data-direct-form]')){event.preventDefault();try{await post(base+'/messages/'+encodeURIComponent(form.dataset.directForm),{body:form.elements.body.value.trim()});stage(c,notice('Private message sent.'));}catch(error){stage(c,notice(error.message));}}
 }
 async function loadRooms(c){if(loadingRooms)return;loadingRooms=true;try{const result=await api(base+'/rooms',{timeoutMs:10000});if(!current(c))return;rooms=result.rooms||[];if(!rooms.some(r=>r.id===activeRoom))activeRoom='general';paintRoom(c);refresh(c);}catch(error){if(current(c))c.status.textContent='Topic rooms could not load: '+error.message;}finally{loadingRooms=false;}}
 async function loadMyCard(c){try{const p=await api(base+'/profile');if(!current(c))return;c.myProfile=p;c.myName.textContent=p.display_name;c.myTagline.textContent=p.tagline||p.bio||'Make this space yours.';c.myAvatar.innerHTML=avatar(p.avatar_url,p.display_name);}catch(error){if(current(c))c.myTagline.textContent=error.message;}}
 function mount(){
  const root=document.querySelector('[data-community-root]');if(ctx?.root===root)return;
  if(ctx)clearInterval(ctx.timer);ctx=null;if(!root||!Membership.user)return;
  const chat=root.querySelector('[data-chat-room]'),form=chat.querySelector('form');
  const c={root,form,name:form.elements.display_name,text:form.elements.body,send:form.querySelector('[type="submit"]'),
   messages:root.querySelector('.community-messages'),status:root.querySelector('.community-room-status'),
   roomList:root.querySelector('[data-chat-rooms]'),roomCount:root.querySelector('[data-room-count]'),title:root.querySelector('[data-chat-title]'),
   description:root.querySelector('[data-chat-description]'),stage:root.querySelector('[data-community-stage]'),
   myAvatar:root.querySelector('[data-my-avatar]'),myName:root.querySelector('[data-my-name]'),myTagline:root.querySelector('[data-my-tagline]'),
   account:Membership.user.id,named:false,previous:null};
  ctx=c;c.name.addEventListener('input',()=>{c.named=true;});form.addEventListener('submit',event=>send(c,event));
  root.addEventListener('click',async event=>{
   const room=event.target.closest('[data-chat-select]');if(room)return selectRoom(room.dataset.chatSelect);
   const remove=event.target.closest('[data-chat-remove]');if(remove){if(!window.confirm('Remove this message from the room?'))return;remove.disabled=true;try{await api(base+'/messages/'+encodeURIComponent(remove.dataset.chatRemove),{method:'DELETE'});if(current(c))refresh(c);}catch(error){if(current(c)){c.writeError=true;c.status.textContent=error.message;remove.disabled=false;}}return;}
   const profile=event.target.closest('[data-open-profile]');if(profile){event.preventDefault();return openProfile(c,profile.dataset.openProfile);}
   const action=event.target.closest('[data-social-action]');if(action)return socialAction(c,action.dataset.socialAction,action.dataset.target);
   const friend=event.target.closest('[data-friend-action]');if(friend)return friendAction(c,friend.dataset.friendAction,friend.dataset.target);
   const close=event.target.closest('[data-stage-close]');if(close)return hideStage(c);
   const comment=event.target.closest('[data-comment-remove]');if(comment){if(!confirm('Remove this profile comment?'))return;try{await api(base+'/comments/'+encodeURIComponent(comment.dataset.commentRemove),{method:'DELETE'});const page=root.querySelector('[data-profile-owner]');if(page){const id=page.dataset.profileOwner;if(id)await openProfile(c,id);}}catch(error){stage(c,notice(error.message));}}
  });
  root.addEventListener('submit',event=>submitStage(c,event));
  root.addEventListener('change',async event=>{const select=event.target.closest('[data-rank-friend]');if(!select)return;try{await api(base+'/friends/'+encodeURIComponent(select.dataset.rankFriend)+'/top8',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({rank:select.value?Number(select.value):null})});select.style.outline='2px solid #76e0c1';}catch(error){stage(c,notice(error.message));}});
  loadMyCard(c);loadRooms(c);c.timer=setInterval(()=>refresh(c),4000);
 }
 document.addEventListener('visibilitychange',()=>{if(ctx&&!document.hidden)refresh(ctx);});
 return {markup,mount};
})();