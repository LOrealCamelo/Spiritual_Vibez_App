/* Spiritual Vibz — illustrated responsive frontend. Uses the existing FastAPI API when available. */
'use strict';
const $=s=>document.querySelector(s);
const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Netlify calls the Render API directly, so long-running chart calculations
// are not constrained by Netlify's reverse-proxy timeout.
// Existing local and Render-hosted copies continue to use same-origin /api.
const HOSTNAME=String(location.hostname||'');
const API=(HOSTNAME.endsWith('.netlify.app')||HOSTNAME==='app.neurospicymystic.com')
  ? 'https://spiritual-vibez-app.onrender.com/api' : '/api';
const STORE_URL='https://neurospicymystic.com/';
const signs=['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'];
const major=['The Fool','The Magician','The High Priestess','The Empress','The Emperor','The Hierophant','The Lovers','The Chariot','Strength','The Hermit','Wheel of Fortune','Justice','The Hanged Man','Death','Temperance','The Devil','The Tower','The Star','The Moon','The Sun','Judgement','The World'];
const meanings=['new beginnings, possibilities and an open mind','intentional action and creative resourcefulness','intuition, mystery and inner knowing','nurturing, growth and abundance','boundaries, stability and personal authority','tradition, teaching and values','alignment, choices and connection','determination, direction and momentum','courage, kindness and self-trust','reflection, solitude and wisdom','cycles, timing and changing circumstances','balance, fairness and accountability','a new perspective and patient surrender','endings that create room for renewal','moderation, patience and harmony','attachments, patterns and reclaiming choice','disruption, honesty and rebuilding','hope, renewal and inspiration','uncertainty, intuition and dreams','joy, clarity and confidence','awakening, evaluation and calling','completion, integration and wholeness'];
const icons=['🌱','✨','🌙','🌺','👑','📖','💞','🏇','🦁','🕯️','🎡','⚖️','🔄','🦋','🌈','🔗','⚡','⭐','🌘','🌞','📣','🌎'];
const suits=['Wands','Cups','Swords','Coins'];const ranks=['Ace','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Page','Knight','Queen','King'];
const sampleCards=[...major.map((name,id)=>({id,name,suit:'Major',upright:meanings[id],reversed:'an invitation to examine blocks around '+meanings[id],icon:icons[id],mantra:'I choose my own next step.'})),...suits.flatMap((s,si)=>ranks.map((r,ri)=>({id:22+si*14+ri,name:r+' of '+s,suit:s,icon:['🔥','💗','⚔️','🪙'][si],upright:(['creative energy and initiative','feelings and relationships','thoughts and communication','practical resources and everyday life'][si])+' viewed through '+r.toLowerCase()+' energy',reversed:'a chance to reassess '+s.toLowerCase()+' patterns',mantra:'I notice the choices available to me.'})))];
const mkSpread=(id,title,cat,qs,desc='A moment of reflection')=>({id,title,category:cat,cardCount:qs.length,desc,questions:qs.map((q,i)=>({slot:i+1,title:q,q}))});
const demoSpreads=[
 mkSpread('reset-energy','Reset Your Energy','wellbeing',['What is draining me?','What can I release?','What restores me?','One grounded next step']),
 mkSpread('trust-your-gut','Trust Your Gut','crossroads',['What do I already know?','What is clouding my intuition?','What deserves attention?','What can I set down?','What is my next step?']),
 mkSpread('stepping-into-new-timeline','The Next Phase','purpose',['What am I outgrowing?','What is becoming possible?','What supports change?','What needs patience?','What is the hidden opportunity?','What direction feels aligned?']),
 mkSpread('mindfulness-calm','Grounding','wellbeing',['What needs my attention?','Where can I slow down?','What is steady in my life?','What grounds my body?','What is one manageable action?']),
 mkSpread('daily-check','Your Daily Check-In','daily',['How am I arriving today?','What deserves care?','One intention']),
 mkSpread('love-language','Heart to Heart','love',['What do I need?','What do they need?','Where can we connect?','What conversation matters?']),
 mkSpread('shadow-light','Shadow & Light','shadow',['What am I avoiding?','What does it protect?','Where is my strength?','How can I respond gently?']),
 mkSpread('fresh-start','Fresh Start','purpose',['What is ending?','What is emerging?','What can I begin?']),
 mkSpread('career-clarity','Career Clarity','crossroads',['Where am I now?','What are my strengths?','What is limiting me?','Where is opportunity?','What is my next move?']),
 mkSpread('moon-mood','Moon Mood','spirit',['What is illuminated?','What is hidden?','What can I release?','What is my intention?']),
];
const spreadLabels={'reset-energy':'Reset Your Energy','trust-your-gut':'Trust Your Gut','at-a-crossroads':'At a Crossroads','stepping-into-new-timeline':'The Next Phase','mindfulness-calm':'Grounding'};
const normalizeSpreads=spreads=>spreads.map(s=>({...s,originalTitle:s.title,title:spreadLabels[s.id]||s.title}));
const menu=[['home','⌂','Home'],['spreads','⤨','Spreads'],['learn','▣','Learn Tarot'],['cosmos','☾','Cosmos'],['explore','✦','Explore'],['journal','▤','Digital Journal'],['chat','…','Coming Soon']];
const tools={
 'Astrology & Cosmos':[['natal','🪐','Natal Birth Chart','Planetary placements and house themes'],['moon','🌙','Natal Moon Phase','The Moon phase at your birth'],['bazi','🐲','Chinese Zodiac & BaZi','Zodiac animal and four pillars'],['houses','🏘️','Astrology Houses','The meaning of all 12 houses'],['asteroids','☄️','Asteroids','Chiron, Juno, Vesta and more'],['astro','🌍','Astrocartography','Your birth-based planetary world map'],['calendar','🗓️','13-Month Calendar','28-day months from the spring equinox']],
 'Numbers & Relationships':[['metadata','🔢','Your Metadata','Pythagorean name values, birth code & lifetime themes'],['life','🔢','Life Path Calculator','One part of the Numerology guide'],['numbers','✨','Numerology','Core numbers, Tarot numbers & master numbers'],['love','💖','Love Match','Zodiac compatibility']],
 'Wellness & Rituals':[['sound','🎶','Sound Frequencies','Solfeggio tones and binaural beats'],['rituals','🕯️','Ritual Library','Discover rituals and spiritual history'],['cycle','🌸','Period Tracker','Track your menstrual cycle month by month'],['shadow','🌗','Shadow Work Journey','Gentle guided self-reflection']],
 'Divination & More':[['runes','ᚠ','Cast the Runes','Three symbolic runes'],['pendulum','🔮','Pendulum','Reflective yes-or-no draw'],['oracle','💬','Mystic Companion','Reflective guidance'],['store','🛍️','Mystic Shop / Store','Shop and offerings']]
};
const allTools=Object.values(tools).flat();
const exploreGroups=Object.keys(tools);
const state={page:'home',selected:null,drawn:{},reading:'',spreadQuestion:'',menuOpen:false,audioPlaying:false,audioLabel:'',audioMode:'solfeggio',audioHz:528,audioBeat:10,audioCarrier:220,audioEar:'left',audioVolume:.025,ritualCountry:'',cards:sampleCards,spreads:demoSpreads,online:false,sign:'Scorpio',transit:null,category:'All',vibe:'All',searchOpen:false,search:'',filter:'all',cardDetail:null,quiz:null,answer:'',tool:null,result:null,error:'',quizProgress:0,studied:[],learningModule:null,journalView:'home',ritualBookPage:0,shadowTheme:null,shadowStep:0,shadowAnswers:{},shadowMessage:'',shadowGround:false,cycles:null};
const btn=(text,action,other='',extra='')=>'<button class="btn '+other+'" data-action="'+action+'" '+extra+'>'+text+'</button>';
const field=(label,id,type='text',value='',attrs='')=>'<label class="field">'+e(label)+'<input id="'+id+'" type="'+type+'" value="'+e(value)+'" '+attrs+'></label>';
const selector=(label,id,values,selected,labels={})=>'<label class="field">'+e(label)+'<select id="'+id+'">'+values.map(x=>'<option value="'+e(x)+'" '+(selected===x?'selected':'')+'>'+e(labels[x]||x)+'</option>').join('')+'</select></label>';
const chip=(text,action,active=false,attrs='')=>'<button class="chip '+(active?'active':'')+'" data-action="'+action+'" '+attrs+'>'+e(text)+'</button>';
const notice=(text,kind='')=>'<div class="note '+kind+'">'+e(text)+'</div>';
const heading=(h,desc)=>'<header class="page-head"><div class="kicker">SPIRITUAL VIBZ · ZODIAC, TAROT & MORE ✦</div><h1 class="page-title">'+h+'</h1><p class="page-desc">'+desc+'</p></header>';
function pageChoices(label,action,selected,options){
 return '<div class="page-choices" role="group" aria-label="'+e(label)+'">'+
  options.map(([value,title])=>'<button type="button" data-action="'+action+'" data-view="'+e(value)+'" aria-pressed="'+(value===selected)+'">'+e(title)+'</button>').join('')+'</div>';
}
function showPageChoice(control){
 const {action,view}=control.dataset;
 render();
 document.querySelector('[data-action="'+CSS.escape(action)+'"][data-view="'+CSS.escape(view)+'"]')?.focus({preventScroll:true});
}
function catalogPage(items,requested,pageSize){
 const pages=Math.max(1,Math.ceil(items.length/pageSize));
 const index=Math.max(0,Math.min(requested||0,pages-1));
 return {items:items.slice(index*pageSize,(index+1)*pageSize),index,pages};
}
function catalogControls(label,action,page){
 if(page.pages<2)return '';
 return '<div class="catalog-controls" role="group" aria-label="'+label+'">'+
  btn('← Previous',action,'','data-step="-1" '+(page.index===0?'disabled':''))+
  '<span role="status">Page '+(page.index+1)+' of '+page.pages+'</span>'+
  btn('Next →',action,'','data-step="1" '+(page.index===page.pages-1?'disabled':''))+'</div>';
}
async function api(path,options){
 const {timeoutMs=60000,...requestOptions}=options||{};
 const canRetry=!requestOptions.method||requestOptions.method==='GET';
 for(let attempt=0;attempt<(canRetry?2:1);attempt++){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeoutMs);
  try{
   const r=await fetch(API+path,{...requestOptions,headers:{...requestOptions.headers,...(typeof Membership!=='undefined'?Membership.headers():{})},signal:controller.signal});
   if(!r.ok){
    if([502,503,504].includes(r.status)&&canRetry&&attempt===0)continue;
    if(typeof Membership!=='undefined'&&[401,403].includes(r.status))Membership.accessDenied(r.status);
    let data;try{data=await r.json()}catch{}
    const error=Error(typeof data?.detail==='string'?data.detail:'This service is temporarily unavailable. Please try again.');error.status=r.status;throw error;
   }
   return await r.json();
  }catch(error){
   if(error.status)throw error;
   if(canRetry&&attempt===0)continue;
   throw Error(error.name==='AbortError'?'The server is taking longer to respond. Please try again.':'Could not reach the service. Check your connection and try again.');
  }finally{clearTimeout(timer)}
 }
}

const post=(path,data,timeoutMs=60000)=>api(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),timeoutMs});
function hashRouteParts(){try{return decodeURIComponent(location.hash.slice(1).split('?')[0]).split('/')}catch{return []}}
function revealHomeMembership(){
 if(state.page!=='home'||typeof Membership==='undefined'||!Membership.required||!Membership.blocked())return false;
 const invitation=document.getElementById('home-membership');
 if(!invitation)return false;
 invitation.querySelector('h2').focus({preventScroll:true});
 invitation.scrollIntoView({block:'center',behavior:'instant'});
 return true;
}
function transition(page,sub=null){if(['spreads','learn','cosmos','explore','journal'].includes(page)&&revealHomeMembership())return;state.menuOpen=false;state.page=page;state.tool=page==='explore'&&allTools.some(t=>t[0]===sub)?sub:null;state.error='';state.result=null;state.toolView='result';window.location.hash=page+(sub?'/'+sub:'');render();if(page==='cosmos')fetchDailySky();window.scrollTo({top:0,behavior:'instant'});}
const artButton=(file,label,action,attrs='',extra='')=>'<button class="art-button '+panelClasses(file)+'" data-panel="'+file+'" data-action="'+action+'" aria-label="'+e(label)+'" '+attrs+'>'+panelContents(file,extra)+'</button>';
const artHeader=(file,label)=>'<section class="art-header '+panelClasses(file)+'" data-panel="'+file+'" aria-label="'+e(label)+'">'+panelContents(file)+'</section>';
const studiedCount=cards=>cards.filter(c=>state.studied.includes(c.id)).length;
function progressMarkup(completed,total){const percent=Math.min(100,Math.round(completed/Math.max(total,1)*100));return '<span class="panel-progress"><meter min="0" max="'+Math.max(total,1)+'" value="'+completed+'" aria-label="Cards studied"></meter><span>'+completed+' / '+total+' cards</span></span>'}
function studyArt(file,label,module,cards){return artButton(file,label,'learn-module','data-module="'+module+'"',progressMarkup(studiedCount(cards),cards.length))}
function matchesVibe(spread,vibe){if(vibe==='All')return true;const text=[spread.title,spread.originalTitle,spread.category].join(' ').toLowerCase();const terms={Love:/love|relationship|partner|romance|heart|dating|soulmate|breakup/,Career:/career|work|job|business|money|financ|abundance|wealth|profession/,Growth:/growth|change|purpose|shadow|healing|wellbeing|crossroads|timeline|self|spirit|transform|mindfulness/};return !!terms[vibe]?.test(text)}
function vibeFilter(){return '<section class="vibe-filter fresh-filter" data-panel="spreads_filters" role="group" aria-label="Filter by Vibe"><h3>Filter by Vibe</h3><div>'+['All','Love','Career','Growth'].map((v,i)=>'<button class="vibe-target'+(state.vibe===v?' is-selected':'')+'" data-action="vibe" data-vibe="'+v+'" aria-label="Filter by '+v+'" aria-pressed="'+(state.vibe===v)+'">'+e(v)+' <span aria-hidden="true">'+['✦','♡','💼','🌱'][i]+'</span></button>').join('')+'</div></section>'}
function spreadCaption(file,count){return '<span class="panel-meta">'+count+' cards · '+e(CARD_PANELS[file].description)+'</span>'}

function heroWordmark(){return '<div class="hero-wordmark brand-wordmark" role="img" aria-label="Spiritual Vibz"><img src="'+optimizedAsset('assets/spiritual-vibz-logo-compact.png',900)+'" width="1984" height="793" alt="" aria-hidden="true"></div>'}
function homeFlourish(moons=false){return '<div class="home-flourish'+(moons?' home-flourish--moons':'')+'" aria-hidden="true"><span></span><svg viewBox="0 0 180 32" focusable="false"><defs><linearGradient id="home-gold-'+(moons?'moons':'star')+'" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff5c7"/><stop offset=".55" stop-color="#e5aa46"/><stop offset="1" stop-color="#b86c27"/></linearGradient></defs><g fill="url(#home-gold-'+(moons?'moons':'star')+')" stroke="#d49a43" stroke-width=".5">'+(moons?'<path d="M54 2a14 14 0 1 1 0 28a17 17 0 0 0 0-28z"/><circle cx="90" cy="16" r="14"/><path d="M126 2a14 14 0 1 0 0 28a17 17 0 0 1 0-28z"/><path d="m20 7 2 7 7 2-7 2-2 7-2-7-7-2 7-2zM160 7l2 7 7 2-7 2-2 7-2-7-7-2 7-2z"/>':'<path d="m90 1 4 11 12 4-12 4-4 11-4-11-12-4 12-4z"/><path d="M0 12c26-14 47 16 73 5M107 17c26 11 47-19 73-5" fill="none" stroke-width="1.5"/>')+'</g></svg><span></span></div>';}
function homePortal(){
 const feats=[['daily','home_daily_card','Daily Card','daily-card'],['spreads','home_shuffle_spread','Shuffle a Spread','nav:spreads'],['learn','home_learn_tarot','Learn Tarot','nav:learn'],['birth','home_birth_chart','Birth Chart','tool:natal']];
 const fave=[['Reset Your Energy','me_reset_your_energy.png'],['Trust Your Gut','spread_trust_your_gut.png'],['The Next Phase','me_the_next_phase.png'],['Grounding','grounding_ui_card.png']];
 const more=[['cosmos','journal_moon_phase','Moon Phase','nav:cosmos'],['life','journal_numerology','Numerology','tool:numbers'],['journal','journal_saved_readings','Saved Readings','nav:journal'],['rituals','journal_rituals','Rituals','tool:rituals']];
 return '<section class="home-light-portal" aria-label="Your original portal features"><div class="hero-actions home-quick-actions">'+btn('<span class="hero-button-icon">'+navIcon('spreads')+'</span><span>Try a spread</span>','nav:spreads')+btn('<span class="hero-button-icon">'+navIcon('learn')+'</span><span>Learn tarot</span>','nav:learn','cream')+'</div>'+
 '<div class="section-heading"><h2>Pick your adventure 💫</h2></div><div class="feature-grid">'+feats.map(([id,file,title,action])=>'<button class="picture-tile '+panelClasses(file)+'" data-panel="'+file+'" data-action="'+action+'" aria-label="Open '+title+'">'+panelContents(file)+'</button>').join('')+'</div>'+
 '<div class="section-heading"><h2>Fan-favorite spreads ♡</h2><a href="#spreads" data-action="nav:spreads">See all →</a></div><div class="favorite-grid">'+fave.map(([name,file])=>'<button class="favorite-card" data-action="favorite" data-name="'+e(name)+'" aria-label="Open '+e(name)+' spread"><img src="'+optimizedAsset('assets/'+file,640)+'" alt="'+e(name)+' illustrated spread" loading="lazy" decoding="async"></button>').join('')+'</div>'+
 '<div class="section-heading section-heading--more"><h2>More to explore ✨</h2></div><div class="more-grid">'+more.map(([id,file,title,action])=>'<button class="extra-card '+panelClasses(file)+'" data-panel="'+file+'" data-action="'+action+'" aria-label="Open '+title+'">'+panelContents(file)+'</button>').join('')+'</div><p class="home-explore">'+btn('Explore all features','nav:explore','cream')+'</p></section>';
}
function home(){
 return '<div class="home-responsive"><section class="mystic-home" aria-label="Spiritual Vibz home"><div class="mystic-intro"><div class="mystic-copy">'+heroWordmark()+'<h1>'+e(HOME_DESIGN.heading)+'</h1>'+homeFlourish()+'<p>'+e(HOME_DESIGN.description)+'</p></div><img class="mystic-tarot-art" src="'+optimizedAsset('assets/home-tarot-moon.png',1100)+'" width="1635" height="962" loading="eager" decoding="async" fetchpriority="high" alt="Purple and gold sun and Moon tarot cards, a glowing crescent and amethyst crystals on lavender clouds"></div>'+HomeSkyCard.markup()+'<section class="mystic-features" aria-labelledby="home-feature-heading"><h2 id="home-feature-heading"><span>'+e(HOME_DESIGN.sectionHeading)+'</span></h2><div class="home-feature-grid">'+HOME_DESIGN.features.map(f=>'<button type="button" class="home-feature" data-home-feature="'+f.id+'" data-action="'+f.action+'" aria-label="'+e(f.label)+'"><span class="home-feature-icon" aria-hidden="true"><img src="'+optimizedAsset('assets/home-feature-icons.png',720)+'" alt="" style="left:-'+(f.icon%3)*100+'%;top:-'+Math.floor(f.icon/3)*100+'%"></span><span class="home-feature-label">'+f.lines.map(e).join('<br>')+'</span></button>').join('')+'</div>'+homeFlourish(true)+'</section></section><div class="home-room-scene mystic-room-continuation" role="img" aria-label="Your tarot guide in her mystical reading room"></div></div>'+homePortal()+(typeof Membership!=='undefined'?Membership.invitation():'');
}

function tarotImage(card,cls='',reversed=false){const name=card.name.replaceAll('Coins','Pentacles');const file=String(card.id).padStart(2,'0')+'-'+name.toLowerCase().replace(/[^a-z0-9]+/g,'-')+'.png';return '<img class="tarot-image '+cls+(reversed?' tarot-reversed':'')+'" src="'+e(optimizedAsset(card.image_url||'/assets/tarot/'+file,640))+'" alt="'+e(name)+(reversed?' — reversed':'')+'" loading="lazy">'}
function spreadsPage(){
 let out=artHeader('spreads_header','Spreads — discover and shuffle tarot spreads');
 if(state.selected){const s=state.selected,qs=s.questions||[];
  out+=btn('← All spreads','back-spreads','cream')+'<div class="reading-board"><h3>✦ '+e(s.title)+' ✦</h3><div class="slots">'+qs.map(q=>{const d=state.drawn[q.slot];return '<button class="slot '+(d?'opened':'')+'" data-action="draw" data-slot="'+q.slot+'" aria-label="'+(d?'Revealed ':'Reveal ')+e(q.title)+'" '+(d?'disabled':'')+'>'+(d?tarotImage(d.card,'spread-tarot',d.card.orientation==='Reversed'):'<span class="card-back" aria-hidden="true">✦ ☾ ✦</span>')+'<strong>'+e(d?d.card.name:'CARD '+q.slot)+'</strong><small>'+e(d?d.card.orientation:'TAP TO REVEAL')+'</small></button>'}).join('')+'</div></div>';
  out+='<details class="glass spread-meanings"><summary>Card prompts & meanings</summary><div class="list">'+
   qs.map(q=>'<div class="glass"><b>'+q.slot+'. '+e(q.title)+'</b><p>'+e(q.q)+'</p>'+(state.drawn[q.slot]?'<p><b>'+e(state.drawn[q.slot].card.name)+' ('+e(state.drawn[q.slot].card.orientation)+')</b><br>'+e(state.drawn[q.slot].card.meaning)+'</p>':'')+'</div>').join('')+'</div></details>';
  out+=notice('Readings are for self-reflection, not certain predictions.');
  out+='<label class="field spread-question-field">What would you like this reading to help you reflect on? <textarea id="spread-question" rows="2" maxlength="1000" placeholder="Add your question or intention (optional)">'+e(state.spreadQuestion)+'</textarea></label>';
  out+=btn('✨ Interpret all my cards','interpret','',Object.keys(state.drawn).length===qs.length?'':'disabled')+' '+btn('🔀 Start again','reset-spread','cream');
  if(state.reading)out+='<div class="glass"><h3>💗 Your combined reading</h3><p style="white-space:pre-wrap">'+e(state.reading)+'</p></div>';
  return out;
 }
 out+=artButton('spreads_randomize','Randomize a Spread','random-spread');
 const cats=['All',...new Set(state.spreads.map(x=>x.category))];
 out+=vibeFilter();
 out+='<details class="glass spread-search"'+(state.searchOpen?' open':'')+'><summary>Search the full spread library</summary><label class="field">Search spreads<input id="spread-search" value="'+e(state.search)+'" placeholder="Try love, clarity, career, shadow..."></label><div class="chips">'+cats.map(c=>chip(c,'category',state.category===c,'data-category="'+e(c)+'"')).join('')+'</div>'+(state.online?'':notice('Preview mode: built-in sample spreads are active. Connect the existing backend for the full spread library.'))+'</details>';
 const matches=state.spreads.filter(s=>(state.category==='All'||s.category===state.category)&&matchesVibe(s,state.vibe)&&s.title.toLowerCase().includes(state.search.toLowerCase()));
 out+=[['Trust Your Gut','spreads_trust_gut'],['At a Crossroads','spreads_crossroads'],['The Next Phase','spreads_next_phase']].map(([title,file])=>{const spread=matches.find(x=>x.title===title);return spread?artButton(file,title,'select-spread','data-id="'+e(spread.id)+'"',spreadCaption(file,spread.cardCount)):''}).join('');
 const page=catalogPage(matches,state.spreadPage,6);
 out+='<section id="spread-results" aria-label="Spread library">'+catalogControls('Spread library pages','spread-page',page)+
  (page.items.length?'<div class="list">'+page.items.map(s=>'<button class="listbutton illustrated-spread" data-action="select-spread" data-id="'+e(s.id)+'">'+spreadIllustration(s.category)+'<span><strong>'+e(s.title)+'</strong><small>'+s.cardCount+' cards · '+e(s.category)+'</small><small>'+e(s.desc||'Your reflective reading')+'</small></span></button>').join('')+'</div>':notice('No spreads match your filters.'))+'</section>';
 return out;
}
function learningPage(){
 const total=state.cards.length,n=studiedCount(state.cards),percent=Math.round(n/Math.max(1,total)*100);
 let out=artHeader('learn_header','Learn Tarot — choose a lesson');
 out+='<section class="learn-menu-panel"><h2>Choose what you want to learn</h2><p>'+n+' of '+total+' cards studied · '+percent+'% complete</p>';
 if(!state.learningModule){
  out+='<div class="learning-modules">';
  out+=studyArt('learn_major_arcana','Major Arcana','Major',state.cards.filter(c=>c.suit==='Major'));
  out+=studyArt('learn_minor_arcana','Minor Arcana','minor',state.cards.filter(c=>c.suit!=='Major'));
  out+=studyArt('learn_card_meanings','Card Meanings','all',state.cards);
  out+=studyArt('learn_reversed_cards','Reversed Cards','reversed',state.cards);
  out+=artButton('learn_progress','Your Learning Journey','learn-module','data-module="all"',progressMarkup(n,total));
  return out+artButton('learn_quiz_me','Quiz Me','quiz')+'</div></section>';
 }
 out+='</section>'+btn('← Learning modules','learn-back','cream');
 if(state.learningModule==='quiz'){
  if(!state.quiz)return out+notice('Loading your question…');
  const q=state.quiz;return out+'<div class="glass"><h3>🎯 '+e(q.card_name)+'</h3>'+tarotImage(state.cards.find(c=>c.id===q.card_id)||{id:q.card_id,name:q.card_name},'study-tarot')+'<p>'+e(q.prompt||'What can this card represent?')+'</p><div class="chips">'+q.options.map(x=>'<button class="chip" data-action="quiz-answer" data-answer="'+e(x)+'" '+(state.answer?'disabled':'')+'>'+e(x)+'</button>').join('')+'</div>'+(state.answer?notice(state.answer,state.answer.startsWith('Correct')?'ok':''):'')+btn('Next question','quiz')+'</div>';
 }
 if(state.cardDetail){const c=state.cardDetail;return out+'<div class="glass" id="selected-card"><h3>'+e(c.icon)+' '+e(c.name)+'</h3>'+tarotImage(c,'study-tarot',state.learningModule==='reversed')+'<p><strong>Upright:</strong> '+e(c.description_upright||c.upright)+'</p><p><strong>Reversed:</strong> '+e(c.description_reversed||c.reversed)+'</p><p><strong>Mantra:</strong> '+e(c.mantra||'Reflect on what resonates.')+'</p>'+btn('Close card','close-card','cream')+'</div>'}
 const cards=state.cards.filter(c=>state.filter==='all'||(state.filter==='minor'?c.suit!=='Major':c.suit===state.filter));
 const page=catalogPage(cards,state.cardPage,8);
 out+='<div class="chips">'+['all','Major','Wands','Cups','Swords','Coins'].map(f=>chip(f==='all'?'All cards':f,'learn-filter',state.filter===f,'data-filter="'+f+'"')).join('')+'</div><section id="card-results" aria-label="Tarot card library">'+catalogControls('Tarot card pages','card-page',page)+'<div class="deck-cards">'+page.items.map(c=>'<button class="deck-card" data-action="card" data-card="'+c.id+'">'+tarotImage(c,'deck-tarot',state.learningModule==='reversed')+''+e(c.name)+'<small>'+e(c.suit)+'</small></button>').join('')+'</div></section>';
 return out;
}
function cosmosPage(){return dailySkyPage()}
function getTool(id){return allTools.find(t=>t[0]===id)}

const RITUAL_STARTER_BOOK=[
 {title:'An Invitation to Begin',text:'Rituals can be simple, intentional moments. Some belong to specific living religious traditions, while others are modern personal practices. This short original guide offers gentle reflection exercises; it does not claim to reproduce a traditional ceremony.'},
 {title:'Make a Small, Peaceful Space',text:'Choose a comfortable place. Set out a notebook, a glass of water, or a flower if you like. Take a few unhurried breaths. Notice what you hope to nurture today. Your attention—not special supplies—is the heart of this exercise.'},
 {title:'Close With a Reflection',text:'Write one intention and one action that you can realistically take. Notice how you feel. Return to this page whenever you wish; there is no promise of a supernatural outcome and no single correct way to reflect.'}
];
const RITUAL_FEATURES=[
 {icon:'🌸',title:'Love & Self-Love',subtitle:'Gentle care and connection',practice:'A five-minute kindness ritual',body:'Write down three things you appreciate about yourself. Place a flower or small keepsake nearby, then choose one kind action for today.'},
 {icon:'🌙',title:'Moon & Manifestation',subtitle:'Cycles and intentions',practice:'Moonlight intention journal',body:'Look at the night sky or picture the moon. Write one hope and one practical next step; review what changes over the coming month.'},
 {icon:'🗝️',title:'Dark & Shadow Work',subtitle:'Boundaries and self-reflection',practice:'Name and release a worry',body:'On paper, name one fear or burden. Beside it, note what you can control and whom you can ask for support. Keep or recycle the paper—no fire is needed.'},
 {icon:'🌿',title:'Celtic & Irish Traditions',subtitle:'Seasonal stories and history',practice:'A seasonal gratitude walk',body:'Take a quiet nature walk and notice three changes in the season. This is a modern-inspired reflection, not a reconstruction of a historical Irish ceremony.'},
 {icon:'📜',title:'Demonology & Spirit Lore',subtitle:'History, symbols and interpretations',practice:'Study an old symbol',body:'Choose a historic illustration or manuscript image. Record what is actually documented, what remains uncertain, and what modern interpretations suggest. No invocation is required.'},
 {icon:'👑',title:'Women in Spiritual History',subtitle:'People, knowledge and traditions',practice:'Remember a woman’s story',body:'Read about a documented female religious leader, artist, or healer. Write one question to research further and note the source you used.'}
];
function ritualLibrary(){
 return window.SpiritualRitualLibrary.render({features:RITUAL_FEATURES,book:RITUAL_STARTER_BOOK,position:state.ritualBookPage||0,letter:state.ritualLetter||'A',country:state.ritualCountry||''});
}

const SHADOW_THEMES=[
 {id:'patterns',icon:'🔍',title:'Understand a Pattern',summary:'Notice what keeps coming up, without judging yourself.',prompts:['What situation or reaction have I noticed more than once?','What feeling or need might be underneath it?','What small response could I try next time?']},
 {id:'kindness',icon:'💗',title:'Practice Self-Compassion',summary:'Make room for your imperfect, human side.',prompts:['What part of myself have I been judging lately?','If a friend felt this way, what would I say to them?','What is one kind thing I can offer myself today?']},
 {id:'boundaries',icon:'🗝️',title:'Find My Boundaries',summary:'Listen to discomfort and protect what matters.',prompts:['When did I feel uncomfortable or stretched too thin?','What need or value might that feeling be pointing to?','What respectful boundary could I communicate?']},
 {id:'release',icon:'🍂',title:'Release What I Can',summary:'Separate what you can influence from what you cannot.',prompts:['What feels heavy on my mind right now?','Which part of this situation is within my control?','What is one manageable next step or thing I can set down?']}
];
function shadowWork(){
 const theme=SHADOW_THEMES.find(t=>t.id===state.shadowTheme);
 const step=Math.max(0,Math.min(2,state.shadowStep||0));
 const answers=theme?(state.shadowAnswers[theme.id]||[]):[];
 const cards=SHADOW_THEMES.map(t=>'<button type="button" class="shadow-theme '+(t.id===state.shadowTheme?'is-active':'')+'" data-action="shadow-theme" data-theme="'+t.id+'" aria-pressed="'+(t.id===state.shadowTheme?'true':'false')+'"><span class="shadow-theme-icon" aria-hidden="true">'+t.icon+'</span><strong>'+e(t.title)+'</strong><small>'+e(t.summary)+'</small></button>').join('');
 return '<style>'+
 '.shadow-journey{border-radius:26px;padding:clamp(18px,3.5vw,36px);background:radial-gradient(ellipse at 85% 0%,#8d617a88 0%,transparent 47%),linear-gradient(145deg,#231c38,#42304e 63%,#493247);border:1px solid #d7ad9e;color:#fff8f3;box-shadow:0 18px 55px #1f112d5c;max-width:1060px;margin:15px auto 36px;position:relative;isolation:isolate}.shadow-journey *{box-sizing:border-box}.shadow-journey h2,.shadow-journey h3,.shadow-journey strong{color:#fff7ef}.shadow-heading{text-align:center;max-width:720px;margin:8px auto 26px}.shadow-heading .eyebrow{text-transform:uppercase;letter-spacing:.19em;font-size:.75rem;color:#eac5a9}.shadow-heading h2{font-family:Georgia,serif;font-size:clamp(2rem,4vw,3.25rem);margin:9px 0 13px}.shadow-heading p{line-height:1.65;color:#f4dfe8}.shadow-theme-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}.shadow-theme{display:flex;flex-direction:column;align-items:flex-start;gap:9px;text-align:left;border:1px solid #d5adab;background:linear-gradient(145deg,#76546ba8,#3d3053de);border-radius:19px;padding:21px;cursor:pointer;min-width:0;min-height:150px;color:#fff}.shadow-theme-icon{font-size:2rem;line-height:1}.shadow-theme strong{font-size:1.1rem}.shadow-theme small{color:#f1dce6;font-size:.9rem;line-height:1.45}.shadow-theme.is-active{outline:2px solid #ffe2ad;background:linear-gradient(145deg,#8a6382,#553855)}.shadow-theme:focus-visible,.shadow-controls button:focus-visible,.shadow-ground-toggle:focus-visible{outline:3px solid #ffe7a0;outline-offset:3px}.shadow-guide{margin-top:24px;padding:clamp(17px,3vw,28px);border-radius:18px;border:1px solid #d4b19d;background:#fff4eb;color:#402d40}.shadow-guide h3{font-size:clamp(1.25rem,2.4vw,1.65rem);color:#482f49}.shadow-guide p{color:#58465a;line-height:1.6}.shadow-guide .shadow-step-label{font-size:.81rem;font-weight:800;color:#7d5071;letter-spacing:.06em}.shadow-progress{height:7px;background:#e8d3dc;border-radius:99px;overflow:hidden;margin:12px 0 19px}.shadow-progress span{display:block;height:100%;background:linear-gradient(90deg,#a95d94,#dbac82);border-radius:inherit}.shadow-guide label{display:block;font-weight:750;color:#482f49;margin:13px 0}.shadow-guide textarea{display:block;width:100%;min-height:150px;resize:vertical;padding:14px;border-radius:13px;border:1px solid #ae88ad;background:#fffdfb;color:#332337;font:inherit;line-height:1.6;box-shadow:none}.shadow-guide textarea:focus-visible{outline:3px solid #be83a9;outline-offset:2px}.shadow-controls{display:flex;flex-wrap:wrap;gap:10px;margin-top:15px;align-items:center}.shadow-controls button,.shadow-ground-toggle{padding:11px 17px;border-radius:22px;border:1px solid #6a4664;background:#573650;color:#fff;font:inherit;font-weight:700;cursor:pointer}.shadow-controls button.alt,.shadow-ground-toggle{background:#fff7ee;color:#49314b;border:1px solid #b997a7}.shadow-controls button:disabled{opacity:.45;cursor:default}.shadow-success{margin:14px 0 0;padding:12px;border-radius:12px;color:#315443;background:#ddf0e6;font-weight:700}.shadow-gentle{font-size:.9rem;color:#efdae3;line-height:1.55;margin:17px 0 2px}.shadow-ground{margin-top:14px;border:1px solid #e0bed1;border-radius:14px;padding:16px;background:#563b59;color:#fff5ed}.shadow-ground p{margin:7px 0;color:#f6e4ec;line-height:1.6}.shadow-mini-note{font-size:.86rem;color:#684e64!important}.shadow-guide .shadow-controls button{background:#573650;color:#fff}.shadow-guide .shadow-controls button.alt{background:#fff7ee;color:#49314b}.shadow-journey .shadow-ground-toggle{margin-top:12px}.shadow-journey .shadow-preview-note{font-size:.84rem;line-height:1.5;color:#eed9e4}.shadow-journey .shadow-theme:hover{filter:brightness(1.08)}'+
 '@media(max-width:590px){.shadow-theme-grid{grid-template-columns:1fr}.shadow-theme{min-height:100px;padding:17px}.shadow-journey{border-radius:16px;padding:16px}.shadow-guide{padding:16px}.shadow-guide textarea{min-height:120px}.shadow-controls button{flex:1}}'+
 '</style><section class="shadow-journey" aria-label="Shadow Work Journey"><header class="shadow-heading"><div class="eyebrow">🌗 A quiet moment for yourself</div><h2>Meet Yourself With Curiosity</h2><p>Shadow work means noticing feelings, habits and reactions we sometimes avoid. You do not need to relive painful experiences. Choose a theme, respond at your own pace, and skip anything that does not feel right.</p></header><section class="shadow-guide" aria-label="An example of shadow work" style="margin:0 0 22px"><h3>✦ How does shadow work help?</h3><p>Imagine wanting to try something new, but hearing a thought like “I am not good enough” and talking yourself out of it. You can gently explore that pattern without blaming yourself.</p><ol style="line-height:1.7;padding-left:24px"><li><strong style="color:#482f49">Notice:</strong> What do I keep doing that holds me back?</li><li><strong style="color:#482f49">Understand:</strong> What fear or belief might be behind it?</li><li><strong style="color:#482f49">Question:</strong> Is that belief actually true?</li><li><strong style="color:#482f49">Choose:</strong> What small, kinder response could I try?</li></ol><p>Some barriers are outside our control. Shadow work is about finding choices where we have them, not blaming ourselves for everything.</p></section><h3>Choose a path to explore</h3><div class="shadow-theme-grid">'+cards+'</div>'+
 (theme?'<section class="shadow-guide" id="shadow-guide"><div class="shadow-step-label">'+e(theme.title)+' · Question '+(step+1)+' of '+theme.prompts.length+'</div><div class="shadow-progress" role="progressbar" aria-label="Reflection progress" aria-valuenow="'+(step+1)+'" aria-valuemin="1" aria-valuemax="3"><span style="width:'+((step+1)/3*100)+'%"></span></div><h3>'+e(theme.prompts[step])+'</h3><label for="shadow-answer">Your private reflection (optional)</label><textarea id="shadow-answer" maxlength="4000" placeholder="Write what feels helpful, or leave this blank to skip.">'+e(answers[step]||'')+'</textarea><p class="shadow-mini-note">Your writing is not saved until you choose Save to Journal. You can change themes or stop at any time.</p><div class="shadow-controls"><button type="button" data-action="shadow-prev" class="alt" '+(step===0?'disabled':'')+'>← Previous</button><button type="button" data-action="shadow-next" '+(step===2?'disabled':'')+'>Next / Skip →</button><button type="button" data-action="shadow-save">💗 Save to Journal</button><button type="button" data-action="shadow-reset" class="alt">Clear my answers</button></div>'+(state.shadowMessage?'<p class="shadow-success" role="status">'+e(state.shadowMessage)+'</p>':'')+'</section>':'')+
 '<p class="shadow-gentle">✦ It is okay to pause. This is an optional journaling exercise, not therapy, diagnosis, or a test. If reflection feels overwhelming, stop and connect with someone you trust.</p><button type="button" class="shadow-ground-toggle" data-action="shadow-ground" aria-expanded="'+(state.shadowGround?'true':'false')+'">🌿 '+(state.shadowGround?'Hide grounding pause':'Take a grounding pause')+'</button>'+
 (state.shadowGround?'<div class="shadow-ground"><strong>Come back to the present</strong><p>Feel your feet on the ground. Look around and name three things you can see. Take a comfortable breath, and choose whether to continue or finish for today.</p></div>':'')+
 '<p class="shadow-preview-note">Reflections saved to your Journal remain in this browser; they do not automatically sync between devices. Nothing is posted publicly.</p></section>';
}
function shadowCaptureAnswer(){
 const t=SHADOW_THEMES.find(x=>x.id===state.shadowTheme),el=document.getElementById('shadow-answer');
 if(!t||!el)return;
 const arr=(state.shadowAnswers[t.id]||[]).slice();arr[state.shadowStep||0]=el.value;
 state.shadowAnswers[t.id]=arr;
}
function shadowSaveToJournal(){
 shadowCaptureAnswer();
 const t=SHADOW_THEMES.find(x=>x.id===state.shadowTheme);if(!t)return;
 const arr=state.shadowAnswers[t.id]||[];
 const meaningful=t.prompts.map((q,i)=>({q,a:(arr[i]||'').trim()})).filter(x=>x.a);
 if(!meaningful.length){state.shadowMessage='Write at least one reflection before saving. Skipping is always okay.';render();return;}
 const entry=meaningful.map(x=>x.q+'\n'+x.a).join('\n\n');
 try{save('Shadow Work · '+t.title,entry);state.shadowMessage='Saved privately to your Journal on this browser.';}
 catch{state.shadowMessage='Could not save here. Please check your browser storage settings.';}
 render();
}

const TOOL_EXPLAINERS={"natal":["What is a birth chart?","A birth chart is an astrology map of where the Sun, Moon and planets appeared at the moment you were born. People use it to reflect on personality, strengths and life themes.","Enter your birth date, time and place, then explore what each placement traditionally symbolizes.","Astrology is a symbolic tradition, not a scientific way to predict your future."],"moon":["What is a natal Moon phase?","The Moon changes appearance as it moves through its roughly monthly cycle. Your natal Moon phase is the phase that appeared when you were born.","Enter your birth details and learn about the Moon phase and its traditional symbolism.","You can enjoy the symbolism without treating it as a rule about who you are."],"bazi":["What are Chinese Zodiac and BaZi?","The Chinese zodiac uses a repeating twelve-animal cycle. BaZi, also called the Four Pillars of Destiny, is a traditional Chinese system based on birth year, month, day and hour.","Enter your birth details to explore the traditional animal and element themes.","These are traditions with their own history, not guarantees about personality or destiny."],"houses":["What are astrology houses?","Astrologers divide a birth chart into twelve houses, representing different life areas such as home, relationships, work and community.","Browse each house to see what part of life it traditionally describes.","The houses are an interpretive astrology framework, not a scientific assessment."],"asteroids":["What are asteroids in astrology?","Beyond the familiar planets, some astrologers also study asteroids such as Ceres, Juno and Vesta. Each is assigned symbolic themes.","Explore their placements and the stories attached to their names.","These interpretations are symbolic; they do not determine events or relationships."],"astro":["What is astrocartography?","Astrocartography is an astrology technique that draws your birth-chart planet lines across a world map. People use it to explore the symbolic meaning of places.","Enter your birth date, accurate birth time and birthplace, then explore the lines on the map.","These lines are not scientific evidence that a city will bring love, money or success."],"calendar":["What is a 13-month calendar?","This is an alternative way of organizing a year into thirteen periods. Our version uses an equinox-based structure for reflection and planning.","Open the calendar and compare its dates and themes with the familiar calendar.","It is an optional calendar system, not a replacement for legal or official dates."],"life":["What is a Life Path number?","In numerology, a Life Path number is calculated from your birth date and given a symbolic meaning.","Enter your birthday, see the calculation and read about the themes linked to the result.","Numerology is a reflective tradition, not a measurement of your abilities."],"numbers":["What is numerology?","Numerology explores the meanings people traditionally assign to numbers. You may see Life Path numbers, master numbers and Tarot number correspondences.","Start with your birthday or browse the meanings at your own pace.","Numbers do not control your worth or your future."],"love":["What is zodiac compatibility?","Zodiac compatibility compares the traditional qualities of two astrology Sun signs. It can offer fun conversation starters about connection and differences.","Choose both signs, then explore emotional, communication and trust themes together.","No sign combination can tell you whether a real relationship will succeed."],"sound":["What are sound frequencies?","A sound frequency measures how fast a tone vibrates, in hertz (Hz). Some spiritual communities give certain frequencies symbolic meanings.","Choose a gentle tone and listen at a comfortable volume if audio is available.","Specific frequencies have not been established as cures or guaranteed healing treatments."],"rituals":["What is a ritual?","A ritual is an intentional sequence of actions that carries meaning. Some rituals belong to living religions and cultures; others are modern personal reflections.","Open a collection or the little e-book to learn about the practice and its context.","We distinguish documented traditions from modern adaptations and respect community boundaries."],"cycle":["What is a cycle tracker?","Period Tracker is a monthly clickable calendar for recording period days and noticing cycle patterns over time. Log period starts, adjust your usual cycle and period lengths, and review estimated upcoming dates.","Enter a recent period start date and average cycle length for a rough estimate.","Dates are estimates only. Do not rely on them for birth control or a medical diagnosis."],"shadow":["What is shadow work?","Shadow work means exploring the beliefs, fears and automatic habits that may hold you back. It can help you notice a pattern, understand its origins, question an old belief and choose a healthier response.","Start with a gentle theme, answer a question at a time, and skip anything that feels too personal.","It is not self-blame or therapy. Many obstacles are external, and you are free to stop."],"runes":["What is divination with runes?","Divination is using symbols, cards or other traditional tools to explore questions and possibilities. Runes are letters from historical Germanic alphabets that some modern practitioners use symbolically.","Draw runes and reflect on which themes connect with your question.","A rune draw is for reflection, not proof of what will happen."],"pendulum":["What is pendulum divination?","A pendulum is a small weight suspended from a cord or chain. In some spiritual practices, its movements are interpreted symbolically when asking questions.","Ask a question and use the response as a starting point for your own reflection.","Real pendulum motion can be influenced by small unconscious movements; do not use it for major safety or medical decisions."],"oracle":["What is an oracle?","An oracle is a message or symbol used for contemplation. Here, Mystic Companion offers reflective responses to the questions you ask.","Type a question about a feeling, decision or intention and consider the response thoughtfully.","It is not a supernatural certainty, professional advice or a substitute for your judgment."],"store":["What is the Creator Store?","The Creator Store is a place to explore SpiritualVibz and NeuroSpicy Mystic products and offerings.","Browse what interests you and check product details and prices before purchasing.","Payments should take place through a clearly identified, secure checkout."]};
function toolIntroduction(id){
 const info=TOOL_EXPLAINERS[id];if(!info)return '';
 return '<style>.sv-tool-intro{margin:16px 0 24px;padding:clamp(17px,2.5vw,26px);border:1px solid #edc7d7;border-radius:21px;background:linear-gradient(145deg,#fff5f0f5,#ffe6f5f2);color:#442b4a;box-shadow:0 6px 20px #2a103533}.sv-tool-intro h2{color:#482b50;font-size:clamp(1.25rem,2.4vw,1.55rem);margin:8px 0}.sv-tool-intro p{line-height:1.6;color:#513850}.sv-tool-intro .sv-intro-tag{color:#87517b;font-size:.78rem;font-weight:800;letter-spacing:.11em;text-transform:uppercase}.sv-tool-intro .sv-intro-detail{border-left:3px solid #bb76a5;padding:2px 0 2px 13px;margin-top:13px}.sv-tool-intro strong{color:#583461}.sv-tool-intro .sv-intro-note{font-size:.88rem;color:#694c69}.sv-explore-welcome{padding:18px 21px;margin-bottom:18px;border-radius:18px;border:1px solid #f5daec;background:#fff7f2ee;color:#48304f}.sv-explore-welcome p{margin:7px 0;line-height:1.5;color:#48304f}</style>'+
 '<details class="sv-tool-intro"><summary>How to use this tool</summary><h2>'+e(info[0])+'</h2><p>'+e(info[1])+'</p><div class="sv-intro-detail"><p><strong>How to try it:</strong> '+e(info[2])+'</p><p class="sv-intro-note"><strong>Good to know:</strong> '+e(info[3])+'</p></div></details>';
}

function toolResultViews(form,result){
 if(!result)return form;
 const view=state.toolView||'result';
 return pageChoices('Tool sections','tool-view',view,[['input','Details'],['result','Reading']])+
  '<div class="section-content" '+(view==='input'?'':'hidden')+'>'+form+'</div>'+
  '<div class="section-content" '+(view==='result'?'':'hidden')+'>'+result+'</div>';
}
function periodStore(){
 const storage=typeof Membership!=='undefined'?Membership.storage:localStorage;
 try{const saved=JSON.parse(storage.getItem('sv_period_tracker_v1')||'{}');return {starts:Array.isArray(saved.starts)?saved.starts.filter(x=>/^\d{4}-\d{2}-\d{2}$/.test(x)):[],days:Array.isArray(saved.days)?saved.days.filter(x=>/^\d{4}-\d{2}-\d{2}$/.test(x)):[],cycleLength:Math.max(20,Math.min(45,Number(saved.cycleLength)||28)),periodLength:Math.max(1,Math.min(10,Number(saved.periodLength)||5))}}catch{return {starts:[],days:[],cycleLength:28,periodLength:5}}
}
function savePeriodStore(data){const storage=typeof Membership!=='undefined'?Membership.storage:localStorage;storage.setItem('sv_period_tracker_v1',JSON.stringify(data));}
function periodTrackerPage(){
 const data=periodStore();
 if(!state.periodMonth)state.periodMonth=new Date().toISOString().slice(0,7);
 if(!state.periodSelected)state.periodSelected=new Date().toISOString().slice(0,10);
 const [year,month]=state.periodMonth.split('-').map(Number),first=new Date(Date.UTC(year,month-1,1)),daysInMonth=new Date(Date.UTC(year,month,0)).getUTCDate();
 const pad=n=>String(n).padStart(2,'0'),iso=(y,m,d)=>y+'-'+pad(m)+'-'+pad(d),latest=data.starts.slice().sort().at(-1);
 const predicted=latest?(()=>{const [y,m,d]=latest.split('-').map(Number),next=new Date(Date.UTC(y,m-1,d+data.cycleLength));return iso(next.getUTCFullYear(),next.getUTCMonth()+1,next.getUTCDate())})():null;
 const predictedDays=new Set();if(predicted){const [y,m,d]=predicted.split('-').map(Number);for(let i=0;i<data.periodLength;i++){const dt=new Date(Date.UTC(y,m-1,d+i));predictedDays.add(iso(dt.getUTCFullYear(),dt.getUTCMonth()+1,dt.getUTCDate()))}}
 const cells=Array(first.getUTCDay()).fill('<span class="period-calendar-blank" aria-hidden="true"></span>');
 for(let day=1;day<=daysInMonth;day++){const date=iso(year,month,day),logged=data.days.includes(date),start=data.starts.includes(date),forecast=predictedDays.has(date),selected=state.periodSelected===date;cells.push('<button type="button" class="period-day '+(logged?'is-period ':'')+(start?'is-start ':'')+(forecast&&!logged?'is-predicted ':'')+(selected?'is-selected':'')+'" data-action="period-select" data-date="'+date+'" aria-pressed="'+selected+'" aria-label="'+date+(start?', period start':logged?', period day':forecast?', predicted period':'')+'"><span>'+day+'</span>'+(start?'<small>Start</small>':logged?'<small>Period</small>':forecast?'<small>Est.</small>':'')+'</button>')}
 const selected=state.periodSelected,selectedStart=data.starts.includes(selected),selectedLogged=data.days.includes(selected);
 const recorded=Array.from(new Set(data.days.concat(data.starts))).sort(),episodes=[];
 recorded.forEach(date=>{const prev=episodes[episodes.length-1];if(!prev){episodes.push([date,date]);return;}const [y,m,d]=prev[1].split('-').map(Number),next=new Date(Date.UTC(y,m-1,d+1)),nextIso=iso(next.getUTCFullYear(),next.getUTCMonth()+1,next.getUTCDate());if(date===nextIso)prev[1]=date;else episodes.push([date,date]);});
 const history=episodes.length?episodes.slice().reverse().map(([from,to])=>{const count=Math.round((Date.parse(to+'T00:00:00Z')-Date.parse(from+'T00:00:00Z'))/86400000)+1,label=from===to?from:from+' – '+to;return '<li><button type="button" class="period-history-date" data-action="period-view-date" data-date="'+from+'"><strong>'+e(label)+'</strong><span>'+count+' '+(count===1?'day':'days')+'</span></button></li>'}).join(''):'<li class="period-history-empty">Your logged period dates will appear here. They stay listed when you move to another month.</li>';
 return '<section class="period-tracker"><header class="period-hero"><span class="period-eyebrow">YOUR CYCLE, YOUR RECORD</span><h2>Your period calendar</h2><p>Track your period month by month, with your recorded dates always available in one quick list.</p></header>'+
 '<div class="period-main-grid"><section class="period-calendar-card" aria-label="Monthly menstrual cycle calendar"><div class="period-month-heading"><button type="button" data-action="period-month" data-step="-1" aria-label="Previous month">‹</button><h3>'+e(first.toLocaleDateString(undefined,{month:'long',year:'numeric',timeZone:'UTC'}))+'</h3><button type="button" data-action="period-month" data-step="1" aria-label="Next month">›</button></div><div class="period-weekdays">'+['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(x=>'<span>'+x+'</span>').join('')+'</div><div class="period-calendar-grid">'+cells.join('')+'</div><div class="period-legend"><span><i class="legend-period"></i>Logged period</span><span><i class="legend-start"></i>Start day</span><span><i class="legend-predicted"></i>Estimated</span></div></section>'+
 '<aside class="period-history-card" aria-labelledby="period-history-title"><div class="period-history-heading"><span>YOUR RECORD</span><h3 id="period-history-title">Period dates</h3><p>All logged dates, newest first.</p></div><ol class="period-history-list">'+history+'</ol></aside></div>'+
 '<section class="period-entry-card"><h3>Selected date: '+e(selected)+'</h3><div class="period-actions"><button type="button" data-action="period-log-start">Log period start</button><button type="button" data-action="period-toggle-day">'+(selectedLogged?'Remove period day':'Mark as period day')+'</button></div><p class="period-status">'+(selectedStart?'This date is recorded as a period start.':selectedLogged?'This date is recorded as a period day.':'Select a date, then choose how you want to record it.')+'</p><div class="period-settings"><label>Average cycle length (days)<input id="period-cycle-length" type="number" min="20" max="45" value="'+data.cycleLength+'"></label><label>Usual period length (days)<input id="period-duration" type="number" min="1" max="10" value="'+data.periodLength+'"></label><button type="button" data-action="period-save-settings">Save cycle settings</button></div><p class="period-estimate">'+(predicted?'Next period estimate: <strong>'+e(predicted)+'</strong>':'Log your first period start to see an estimated next date.')+'</p><p class="period-disclaimer">Cycle estimates are approximate and can vary from month to month. This tracker is not contraception or a medical diagnostic tool.</p></section></section>';
}
function explorePage(){
 if(!state.tool){
  const selected=state.exploreGroup||exploreGroups[0];
  return '<div class="explore-heading">'+heading('Explore More ✨','Choose a category to find a tool.')+
   '<div class="explore-portrait" role="img" aria-label="The Spiritual Vibz tarot guide with her original tattoos"></div></div>'+
   pageChoices('Explore categories','explore-group',selected,exploreGroups.map(name=>[name,name]))+
   Object.entries(tools).map(([name,items])=>'<section class="tool-group section-content" '+(name===selected?'':'hidden')+'>'+
    '<h2>'+e(name)+'</h2><div class="tiles">'+items.map(([id,ico,title,detail])=>toolCard(id,title,detail)).join('')+'</div></section>').join('')+
   '<details class="sv-explore-welcome"><summary>✨ No experience needed</summary><p>Curious about astrology, divination, rituals or Tarot? Every feature explains what the words mean and how to begin. Explore at your own pace; there are no silly questions here.</p></details>';
 }
 const t=getTool(state.tool);if(!t)return '';const [id,ico,title,detail]=t;
 if(id==='cycle')return btn('← All features','tool-back','cream')+'<div class="tool-heading">'+heading('Period Tracker','A monthly clickable calendar to track your menstrual cycle.')+'</div>'+periodTrackerPage();
 let out=btn('← All features','tool-back','cream')+'<div class="'+(id==='natal'?'natal-tool-heading':'tool-heading')+'">'+heading(ico+' '+e(title),e(detail))+'</div>'+toolIntroduction(id);
 if(id==='shadow')return out+shadowWork();
 if(id==='runes')return out+RuneCasting.markup();
 if(id==='rituals')return out+ritualLibrary()+
  '<details class="ritual-search-original" '+(state.result||state.error?'open':'')+'><summary>🔎 Use the original Ritual Finder search</summary><div class="controls">'+field('Search intentions','search','search')+selector('Category','ritual-category',['all','money','love','protection'],'all')+'</div>'+btn('Find rituals ✨','tool-run')+(state.error?notice(state.error,'error'):'')+'</details>'+(state.result?renderResult(state.result):'');
 if(id==='store')return out+'<div class="glass"><p>All products and checkout are on the NeuroSpicy Mystic website.</p><a class="btn" href="'+STORE_URL+'" target="_blank" rel="noopener noreferrer">Visit my store ↗</a></div>';
 if(id==='houses')return out+housesGuide();
 if(id==='metadata')return out+toolResultViews(metadataForm(),state.result?metadataReport(state.result):'');
 if(id==='calendar')return out+toolResultViews('<div class="glass">'+equinoxForm()+(state.error?notice(state.error,'error'):'')+'</div>',
  state.result?equinoxResult(state.result):'');
 if(['life','numbers'].includes(id))return out+numerologyGuide();
 if(['natal','moon','asteroids','astro'].includes(id))return out+toolResultViews((id==='moon'?btn('Current Moon & monthly calendar','nav:cosmos','cream'):'')+birthForm(),
  state.result?(id==='asteroids'?asteroidReport(state.result):id==='astro'?astroReport(state.result):state.result.wheel_svg?birthReport(state.result):renderResult(state.result)):'');
 const birth=['moon','natal','bazi','life'].includes(id);
 let form='';if(birth)form+='<div class="controls">'+field('Birth date','birth-date','date')+(id==='life'?'':field('Birth time (local)','birth-time','time','12:00'))+'</div>';


 if(id==='love')form+='<div class="controls">'+selector('Your zodiac sign','sign-a',signs,'Scorpio')+selector('Their zodiac sign','sign-b',signs,'Taurus')+'</div>';
 if(id==='rituals')form+='<div class="controls">'+field('Search intentions','search','search')+selector('Category','ritual-category',['all','money','love','protection'],'all')+'</div>';
 if(id==='oracle'||id==='pendulum')form+=field('Your question','search','text');
 if(id==='cycle')form+='<div class="controls">'+field('First day of last period','period-date','date')+field('Average cycle length','period-length','number','28','min="20" max="45"')+'</div>'+notice('This preview stores period information locally only. Cycle predictions are rough estimates and cannot establish fertility or safe contraception days.');
 if(id==='sound')form=renderSoundFrequencies();

 if(id==='shadow')form+=notice('Journal reflections are saved locally in the Journal tab; public server-side storage is disabled until authentication is built.');
 if(id==='oracle')form+=notice('Rule-based interpretations require no paid AI API. The backend is not a large language model.');
 out+=toolResultViews(id==='sound'?'<section class="sound-frequency-shell">'+form+(state.error?notice(state.error,'error'):'')+'</section>':'<div class="glass"><h3>'+ico+' '+e(title)+'</h3>'+form+btn('Calculate','tool-run')+(state.error?notice(state.error,'error'):'')+'</div>',state.result?renderResult(state.result):'');
 if(id==='love')out+=(window.SpiritualLoveExperience?.render()||'');
 return out;
}
function renderSoundFrequencies(){
 const bowls=[[174,'Grounding','Deep earth'],[285,'Renewal','Gentle reset'],[396,'Release','Let go'],[417,'Change','Fresh start'],[432,'Balance','Reference tone'],[528,'Transformation','Heart of the collection'],[639,'Connection','Harmony'],[741,'Clarity','Clear focus'],[852,'Intuition','Inner listening'],[963,'Contemplation','Quiet awareness']];
 const bowlCards=bowls.map(([hz,name,desc],i)=>{const playing=state.audioPlaying&&state.audioMode==='solfeggio'&&state.audioHz===hz;return '<button type="button" class="sound-bowl '+(playing?'is-playing':'')+'" data-action="audio-bowl" data-hz="'+hz+'" aria-pressed="'+playing+'"><span class="sound-bowl-art" aria-hidden="true"><svg viewBox="0 0 180 118"><defs><linearGradient id="bowlMetal'+i+'" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#fff0bd"/><stop offset=".24" stop-color="#b77a42"/><stop offset=".52" stop-color="#f8d98a"/><stop offset=".78" stop-color="#80502f"/><stop offset="1" stop-color="#f7dca0"/></linearGradient></defs><ellipse cx="90" cy="103" rx="70" ry="12" fill="#d18cff" opacity=".28"/><path d="M24 48 Q90 66 156 48 L143 91 Q90 112 37 91Z" fill="url(#bowlMetal'+i+')" stroke="#ffe9b6" stroke-width="3"/><ellipse cx="90" cy="48" rx="66" ry="14" fill="#f4d48e" stroke="#fff0c7" stroke-width="3"/><ellipse cx="90" cy="48" rx="54" ry="8" fill="#49304d" stroke="#b77b53" stroke-width="2"/><path d="M39 74 Q90 91 141 74 M52 94 Q90 105 128 94" fill="none" stroke="#fff1c8" stroke-opacity=".75" stroke-width="2"/></svg></span><strong>'+hz+' Hz</strong><span class="sound-bowl-name">'+name+'</span><small>'+desc+'</small><span class="sound-bowl-action">'+(playing?'Playing now':'Tap bowl to play')+'</span></button>';}).join('');
 const beats=[[2,'Delta','Deep rest'],[6,'Theta','Dreamy calm'],[10,'Alpha','Relaxed focus'],[18,'Beta','Active focus'],[40,'Gamma','Alert awareness']];
 const beatButtons=beats.map(([hz,name,desc])=>'<button type="button" class="sound-beat '+(state.audioBeat===hz?'active':'')+'" data-action="audio-beat" data-beat="'+hz+'" aria-pressed="'+(state.audioBeat===hz)+'"><strong>'+name+'</strong><span>'+hz+' Hz</span><small>'+desc+'</small></button>').join('');
 const headphones='<svg class="sound-headphones" viewBox="0 0 420 300" role="img" aria-label="Over-ear headphones with left and right ear cups"><defs><linearGradient id="headband" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ffe9bb"/><stop offset=".45" stop-color="#c38bff"/><stop offset="1" stop-color="#7c39c9"/></linearGradient><linearGradient id="earcup" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f6c8ff"/><stop offset=".5" stop-color="#8740c6"/><stop offset="1" stop-color="#34135d"/></linearGradient></defs><path d="M77 167 V128 C77 48 136 20 210 20 C284 20 343 48 343 128 V167" fill="none" stroke="url(#headband)" stroke-width="27" stroke-linecap="round"/><path d="M91 164 V127 C91 65 142 40 210 40 C278 40 329 65 329 127 V164" fill="none" stroke="#fff0d7" stroke-opacity=".55" stroke-width="5"/><rect x="47" y="139" width="83" height="130" rx="35" fill="url(#earcup)" stroke="#ffe6b8" stroke-width="5"/><rect x="290" y="139" width="83" height="130" rx="35" fill="url(#earcup)" stroke="#ffe6b8" stroke-width="5"/><rect x="62" y="154" width="53" height="100" rx="24" fill="#24123e" stroke="#d6a0ff" stroke-width="3"/><rect x="305" y="154" width="53" height="100" rx="24" fill="#24123e" stroke="#d6a0ff" stroke-width="3"/><path d="M73 175 Q88 164 103 175 M316 175 Q331 164 346 175" fill="none" stroke="#fce7ff" stroke-width="3" opacity=".8"/></svg>';
 return '<div class="sound-frequency-intro"><span class="sound-kicker">SPIRITUAL VIBZ · SOUND SANCTUARY</span><h2>Sound Frequencies</h2><p>Choose a singing bowl to play a single tone, or select a binaural beat and tap an ear.</p></div>'+
 '<section class="sound-bowl-section"><div class="sound-section-heading"><div><span class="sound-eyebrow">01 · SOLFEGGIO COLLECTION</span><h3>Choose your singing bowl</h3><p>Each bowl plays its own pure tone when tapped.</p></div><span class="sound-live-label">'+(state.audioPlaying&&state.audioMode==='solfeggio'?'♪ '+state.audioLabel:'10 tones')+'</span></div><div class="sound-bowl-grid">'+bowlCards+'</div></section>'+
 '<section class="sound-binaural-section"><div class="sound-section-heading"><div><span class="sound-eyebrow">02 · STEREO LISTENING</span><h3>Binaural beats</h3><p>Choose a beat, then tap the left or right ear to choose which side receives the higher tone.</p></div><span class="sound-live-label">'+(state.audioPlaying&&state.audioMode==='binaural'?'♪ '+state.audioLabel:'Headphones recommended')+'</span></div><div class="sound-binaural-layout"><div class="sound-headphones-wrap">'+headphones+'<button type="button" class="sound-ear-hit sound-ear-left '+(state.audioEar==='left'?'selected':'')+'" data-action="audio-ear" data-ear="left" aria-pressed="'+(state.audioEar==='left')+'"><strong>LEFT EAR</strong><span>'+(state.audioEar==='left'?'Higher tone':'Tap to assign')+'</span></button><button type="button" class="sound-ear-hit sound-ear-right '+(state.audioEar==='right'?'selected':'')+'" data-action="audio-ear" data-ear="right" aria-pressed="'+(state.audioEar==='right')+'"><strong>RIGHT EAR</strong><span>'+(state.audioEar==='right'?'Higher tone':'Tap to assign')+'</span></button><p class="sound-ear-hint">Tap either ear to start the selected beat with the higher tone on that side.</p></div><div class="sound-beat-picker"><span class="sound-eyebrow">SELECT A BEAT FREQUENCY</span><div class="sound-beat-grid">'+beatButtons+'</div><label class="sound-volume-control" for="sound-volume">Listening level <output id="sound-volume-value">'+(state.audioVolume*100).toFixed(1)+'%</output><input id="sound-volume" type="range" min="0.005" max="0.1" step="0.005" value="'+state.audioVolume+'"></label><p class="sound-carrier-note">Carrier tone: 220 Hz · Stereo headphones required</p></div></div></section>'+
 '<div class="sound-player-status" role="status" aria-live="polite"><span class="sound-player-pulse '+(state.audioPlaying?'playing':'')+'"></span><span>'+(state.audioPlaying?'Now playing · '+state.audioLabel:'Nothing playing · Choose a bowl or binaural beat')+'</span>'+(state.audioPlaying?'<button type="button" data-action="audio-stop">Stop audio</button>':'')+'</div>'+
 '<p class="sound-safety-note">Listen at a comfortable, low volume. Binaural beats require stereo headphones. Spiritual associations are reflective traditions, not proven treatments. Stop if listening feels uncomfortable.</p>';
}
function readableResult(value){
 if(value===null||value===undefined)return '';
 if(Array.isArray(value))return value.map(x=>'<div class="result-item">'+readableResult(x)+'</div>').join('');
 if(typeof value==='object')return Object.entries(value).filter(([key])=>!['id','session_id','user_id','brand'].includes(key)).map(([key,v])=>'<div class="result-field"><strong>'+e(key.replaceAll('_',' '))+'</strong>'+readableResult(v)+'</div>').join('');
 if(typeof value==='string'&&/^https?:\/\//.test(value))return '<a class="link" href="'+e(value)+'" target="_blank" rel="noopener noreferrer">'+e(value)+' ↗</a>';
 return '<p>'+e(value)+'</p>';
}
function renderResult(o){let s='';if(o.oracle_response)s='<p>'+e(o.oracle_response).replace(/\n/g,'<br>')+'</p>';
 else if(o.placements)s='<p><b>Ascendant:</b> '+e(o.ascendant)+'</p>'+o.placements.map(x=>'<p><b>'+e(x.planet)+'</b> · '+e(x.sign)+' · '+e(x.house)+'</p>').join('');
 else if(o.natal_moon_phase)s='<h3>'+(o.moon_image_svg||'')+' '+e(o.natal_moon_phase)+'</h3><p>'+e(o.moon_position)+' · '+e(o.illumination_percentage)+'% illuminated</p><p>'+e(o.description)+'</p><p>'+e(o.birth_local_time)+' · '+e(o.location?.label)+'</p>';
 else if(o.life_path_number)s='<h3>Life Path '+e(o.life_path_number)+'</h3><p>'+e(o.description)+'</p>';
 else if(o.lessons)s=o.lessons.map(x=>'<p><b>'+e(x.number)+' · '+e(x.title)+'</b><br>'+e(x.lesson)+'</p>').join('');
 else if(o.rituals)s=o.rituals.length?o.rituals.map(x=>'<p><b>🕯️ '+e(x.title)+'</b><br>'+e(x.tools||'')+'<br>'+e(x.steps||'')+'</p>').join(''):notice('No rituals match this search. Try another intention.');
 else if(o.houses)s=o.houses.map(x=>'<p><b>'+e(x.name||x.title||'House')+'</b><br>'+e(x.desc||x.meaning||x.description||'')+'</p>').join('');
 else if(o.cycle_day)s='<p>Cycle day '+e(o.cycle_day)+'</p><p>Next estimated period: '+e(o.next_period)+'</p>';
 else s=readableResult(o);
 return '<div class="result"><h3>✨ Your '+e(getTool(state.tool)?.[2]||'cosmic')+' result</h3>'+s+'</div>';
}
function journalPage(){let saved=[],moods=[];try{saved=JSON.parse((typeof Membership!=='undefined'?Membership.storage:localStorage).getItem('sv_private_journal')||'[]');moods=JSON.parse((typeof Membership!=='undefined'?Membership.storage:localStorage).getItem('sv_moods')||'[]')}catch{}
 let out=artHeader('journal_header','My Journal — reflect, track your journey and explore more spiritual tools');
 const writing=['home','entry'].includes(state.journalView);
 out+='<div class="journal-choices" role="group" aria-label="Journal sections">'+
  artButton('journal_today',"Today's Journal",'journal-entry','aria-pressed="'+writing+'"')+
  artButton('journal_saved_readings','Saved Readings','journal-saved','aria-pressed="'+(state.journalView==='saved')+'"')+
  artButton('journal_mood_checkin','Mood Check-In','journal-mood','aria-pressed="'+(state.journalView==='mood')+'"')+'</div>';
 if(writing)out+=JournalNotebook.markup();
 if(state.journalView==='mood')out+='<div class="glass"><h3>How are you feeling?</h3><div class="mood-options">'+['😊','🥰','😐','😔','😴'].map(m=>'<button data-action="save-mood" data-mood="'+m+'" aria-label="Log mood '+m+'">'+m+'</button>').join('')+'</div>'+(moods[0]?'<p>Latest check-in: '+e(moods[0].mood)+' · '+e(moods[0].date)+'</p>':'')+'</div>';
 if(state.journalView==='saved')out+='<div class="glass" id="saved-reflections"><h3>Saved reflections & readings</h3>'+
  (saved.length?saved.slice().reverse().map(entry=>'<article class="journal-saved-entry"><p><b>'+e(entry.title)+'</b> <small> · '+e(entry.date)+'</small>'+
   (entry.text?'<br>'+e(entry.text):'')+'</p>'+
   (entry.id&&Array.isArray(entry.strokes)?btn(entry.strokes.length?'Open handwritten page':'Open notebook page','journal-open','',
    'data-page-id="'+e(entry.id)+'"'):'')+'</article>').join(''):notice('No saved reflections yet.'))+'</div>';
 return out+'<details class="journal-shortcuts"><summary>Journal shortcuts</summary><div class="art-grid">'+
  artButton('journal_moon_phase','Moon Phase','nav:cosmos')+artButton('journal_numerology','Numerology','tool:numbers')+
  artButton('journal_rituals','Ritual Finder','tool:rituals')+'</div></details>'+
  notice('Your reflections are saved in this browser. Clearing site data removes them; entries do not sync between devices.');
}
function dailyCard(){if(state.cards.length){const card=state.cards[Math.floor(Math.random()*state.cards.length)];state.cardDetail=card;state.learningModule='all';transition('learn');document.querySelector('#selected-card')?.scrollIntoView({behavior:'smooth'});}}
function navIcon(id){const paths={home:'<path d="m3 10 9-7 9 7v11H3z"/><path d="M9 21v-8h6v8"/>',spreads:'<path d="M3 5h3c5 0 7 14 12 14h3m-4-4 4 4-4 4M3 19h3c2 0 4-3 6-7m4-7h5m-4-4 4 4-4 4"/>',learn:'<path d="M12 5C8 2 4 3 2 4v16c3-2 7-1 10 1 3-2 7-3 10-1V4c-2-1-6-2-10 1zM12 5v16"/>',explore:'<path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z"/>',cosmos:'<path d="M20 16A9 9 0 0 1 8 4a9 9 0 1 0 12 12z"/>',chat:'<path d="M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9l-5 4v-4a2 2 0 0 1-1-2V6a2 2 0 0 1 2-2z"/><path d="M7 9h10M7 13h6"/>',journal:'<rect x="5" y="3" width="15" height="19" rx="2"/><path d="M3 7h4M3 12h4M3 17h4M10 8h6M10 12h6M10 16h4"/>'};return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(paths[id]||paths.journal)+'</svg>'}
function menuMarkup(){
 const main=[['account','Account','member'],['register','Create profile','nav'],['login','Log in','nav'],['journal','Digital journal','nav'],['cosmos','Cosmos','nav'],['learn','Learn Tarot','nav'],['spreads','Tarot spreads','nav'],['home','Home','nav']];
 const mainHtml=main.map(([id,label,kind])=>kind==='member'?'<button type="button" data-member-action="open">'+label+'</button>':'<button type="button" data-action="nav:'+id+'">'+label+'</button>').join('');
 const groups=Object.entries(tools).map(([name,items])=>'<section><h3>'+e(name)+'</h3><div>'+items.map(([id,icon,title])=>'<button type="button" data-action="tool:'+id+'"><span>'+icon+'</span>'+e(title)+'</button>').join('')+'</div></section>').join('');
 return '<aside class="sv-feature-menu" aria-label="All Spiritual Vibz features"><div class="sv-feature-menu-head"><div><strong>Spiritual Vibz</strong><small>All features, one clear menu</small></div><button type="button" data-action="menu-close" aria-label="Close menu">×</button></div><section class="sv-feature-menu-primary"><h3>Home & account</h3><div>'+mainHtml+'</div></section>'+groups+'</aside>';
}
function render(){
 if(document.body){document.body.dataset.page=state.page;document.body.dataset.tool=state.page==='explore'?(state.tool||''):'';document.body.dataset.exploreGroup=state.page==='explore'?(state.exploreGroup||exploreGroups[0]):'';}
 if(document.documentElement)document.documentElement.dataset.page=state.page;
 const guidePortrait=state.page==='home'?optimizedAsset('assets/cartoon_me_transparent1.png',240):optimizedAsset('assets/scenes/home-guide.webp',240);
 const guidePortraitAlt=state.page==='home'?'Your tarot guide, shown from her headphones down to her hips.':'Your tattooed Spiritual Vibz guide.';
 const tabs=menu;
 const nav=tabs.slice(0,6).map(([id,icon,label])=>'<button class="'+(state.page===id?'selected':'')+'" data-action="nav:'+id+'"><span class="navicon">'+navIcon(id)+'</span>'+label+'</button>').join('');
 const dock=tabs.map(([id,icon,label])=>'<button class="'+(state.page===id?'current':'')+'" data-action="nav:'+id+'"><span>'+navIcon(id)+'</span>'+label+'</button>').join('');
 const pageContent={home,spreads:spreadsPage,learn:learningPage,cosmos:cosmosPage,explore:explorePage,journal:journalPage,chat:()=>'<section class="glass sv-coming-soon"><h1>Coming Soon</h1><p>Community spaces are being prepared. Chat features are not available yet.</p></section>',sales:()=>Membership.page('sales'),register:()=>Membership.page('register'),login:()=>Membership.page('login'),checkout:()=>Membership.page('checkout'),account:()=>Membership.page('account')}[state.page]||home;
 $('#app').innerHTML=clearGlassFilter()+'<header class="topbar"><div class="topbar__inner"><div class="header-identity"><a href="#home" class="brand portrait-brand" aria-label="Spiritual Vibz Home"><img src="'+guidePortrait+'" width="1254" height="1254" alt="'+guidePortraitAlt+'"></a></div>'+(state.page!=='home'?'<button class="sv-back-top" type="button" data-action="nav:home" aria-label="Back to main menu">← Back</button>':'')+ '<div class="top-actions"><button class="sound-top-link" data-action="tool:sound">♫ Sound Frequencies</button><button class="sv-menu-toggle" data-action="menu-toggle" aria-expanded="'+(state.menuOpen?'true':'false')+'">☰ Menu</button><button class="membership-account-button" data-member-action="open">Account</button>'+(state.audioPlaying?'<span class="sv-audio-persistent" role="status">♫ '+e(state.audioLabel)+' <button type="button" data-action="audio-stop">Stop tone</button></span>':'')+'</div><nav class="nav" aria-label="Primary">'+nav+'</nav></div></header>'+(state.menuOpen?menuMarkup():'')+'<main class="container '+(state.page==='home'?'':'main-page')+'">'+(['spreads','learn','journal'].includes(state.page)?'<div class="art-page">'+(typeof Membership!=='undefined'&&Membership.blocked()?Membership.screen():pageContent())+'</div>':(typeof Membership!=='undefined'&&Membership.blocked()&&!['home','chat','sales','register','login','checkout','account'].includes(state.page)?Membership.screen():pageContent()))+'</main><footer class="footer"><img class="creator-logo" src="'+optimizedAsset('assets/neurospicy-mystic-logo.png',400)+'" alt="NeuroSpicy Mystic" loading="lazy" decoding="async"></footer>'+(state.page!=='home'?'<button class="sv-back-bottom" type="button" data-action="nav:home">← Back to main menu</button>':'')+'<nav class="bottomdock" aria-label="Mobile navigation">'+dock+'</nav>';
 if(document.body){Membership.mountPayments();installContentActions();RuneCasting.sync();if(state.page==='journal')JournalNotebook.mount();HomeSkyCard.mount();window.requestAnimationFrame(syncHomeLayout);document.fonts?.ready.then(syncHomeLayout)}
 if((typeof Membership==='undefined'||!Membership.blocked())&&['natal','moon','asteroids','astro'].includes(state.tool)){loadBirthDropdowns();if(!['moon','astro'].includes(state.tool))loadCurrentBirthSky();if(state.tool==='asteroids')loadAsteroidCatalog()}
}
function syncHomeLayout(){
 if(!document.body||state.page!=='home')return;
 const scene=document.querySelector('.home-room-scene'),container=document.querySelector('main.container');
 if(!scene||!container)return;
 const bottom=scene.getBoundingClientRect().bottom+window.scrollY;
 document.body.style.setProperty('--home-desk-edge',bottom+'px');
 container.style.setProperty('--portal-top',(bottom-container.getBoundingClientRect().top-window.scrollY-70)+'px');
}
function val(id){return document.getElementById(id)?.value??''}
function save(title,text){let arr=[];try{arr=JSON.parse((typeof Membership!=='undefined'?Membership.storage:localStorage).getItem('sv_private_journal')||'[]')}catch{}arr.push({title,text,date:new Date().toLocaleDateString()});(typeof Membership!=='undefined'?Membership.storage:localStorage).setItem('sv_private_journal',JSON.stringify(arr.slice(-100)));}
let ac=null,oscillators=[],audioGains=[];
function stopAudio(){
 const old=oscillators;oscillators=[];audioGains=[];const context=ac;ac=null;
 old.forEach(osc=>{try{osc.stop()}catch{}});
 try{context?.close()?.catch(()=>{})}catch{}
 state.audioPlaying=false;state.audioLabel='';
}
async function startAudio(){
 stopAudio();
 try{
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio)throw Error('This browser does not support Web Audio.');
  const context=new Audio();ac=context;
  if(context.state==='suspended')await context.resume();
  if(ac!==context)return;
  const rawLevel=Number(state.audioVolume);const level=Math.max(0,Math.min(.1,Number.isFinite(rawLevel)?rawLevel:.025));
  const mode=state.audioMode||'solfeggio';
  if(mode==='binaural'){
   const beat=Math.max(.5,Math.min(50,Number(state.audioBeat)||10));
   const carrier=Math.max(80,Math.min(500,Number(state.audioCarrier)||220));
   const left=context.createOscillator(),right=context.createOscillator();
   const leftGain=context.createGain(),rightGain=context.createGain();
   const leftPan=context.createStereoPanner(),rightPan=context.createStereoPanner();
   left.type=right.type='sine';
   const higherOnLeft=state.audioEar==='left';
   left.frequency.value=higherOnLeft?carrier+beat/2:Math.max(40,carrier-beat/2);
   right.frequency.value=higherOnLeft?Math.max(40,carrier-beat/2):carrier+beat/2;
   leftGain.gain.value=rightGain.gain.value=level/2;audioGains=[leftGain,rightGain];
   leftPan.pan.value=-1;rightPan.pan.value=1;
   left.connect(leftGain);leftGain.connect(leftPan);leftPan.connect(context.destination);
   right.connect(rightGain);rightGain.connect(rightPan);rightPan.connect(context.destination);
   left.start();right.start();oscillators=[left,right];
   const label=({2:'Delta',6:'Theta',10:'Alpha',18:'Beta',40:'Gamma'})[beat]||'Binaural';
   state.audioLabel=label+' · '+beat+' Hz beat';
  }else{
   const tone=Math.max(20,Math.min(20000,Number(state.audioHz)||528));
   const oscillator=context.createOscillator(),gain=context.createGain();
   oscillator.type='sine';oscillator.frequency.value=tone;gain.gain.value=level;
   oscillator.connect(gain);gain.connect(context.destination);oscillator.start();audioGains=[gain];
   oscillators=[oscillator];state.audioLabel=tone+' Hz';
  }
  state.audioPlaying=true;render();
 }catch(ex){stopAudio();render();alert('Audio could not start: '+ex.message)}
}
window.addEventListener('pagehide',stopAudio);

function pickSpread(s){state.selected=s;state.drawn={};state.reading='';state.spreadQuestion='';transition('spreads')}
async function draw(slot){if(state.drawn[slot])return;let card;try{if(!state.online)throw Error('offline');const d=await post('/tarot/spreads/deal-slot',{spread_id:state.selected.id,slot_num:slot,exclude_card_ids:Object.values(state.drawn).map(x=>x.card.id)});state.drawn[slot]=d;}catch{const available=state.cards.filter(c=>!Object.values(state.drawn).some(x=>x.card.id===c.id));card=available[Math.floor(Math.random()*available.length)];const reversed=Math.random()<.2;state.drawn[slot]={slot,card:{...card,orientation:reversed?'Reversed':'Upright',meaning:reversed?card.reversed:card.upright}};}render()}
async function interpret(){state.spreadQuestion=val('spread-question').trim();try{if(!state.online)throw Error('offline');const d=await post('/tarot/spreads/synthesize',{spread_id:state.selected.id,question:state.spreadQuestion,drawn_cards:Object.values(state.drawn).map(x=>({slot:x.slot,card_id:x.card.id,orientation:x.card.orientation})),save_to_journal:false});state.reading=d.synthesis||'';}catch{const positions=Object.entries(state.drawn).map(([slot,item])=>{const prompt=(state.selected.questions||[]).find(q=>String(q.slot)===String(slot));return (prompt?.title||('Position '+slot))+': '+item.card.name+' ('+item.card.orientation+') — '+item.card.meaning;});state.reading=state.selected.title+' — combined reflection'+(state.spreadQuestion?'\nYour question: '+state.spreadQuestion:'')+'\n\n'+positions.join('\n\n')+'\n\nRead the cards as a connected sequence: the opening position describes where you are starting, the middle positions add context and tension, and the final position offers a possible next step. Which card feels most relevant, and what practical action does its meaning suggest?';}render()}
function fallbackLifePath(year,month,day){let num=(v)=>{let x=v;while(x>9&&![11,22,33].includes(x))x=String(x).split('').reduce((a,b)=>a+Number(b),0);return x};return num(num(year)+num(month)+num(day))}
async function runTool(){if(['natal','moon','asteroids','astro'].includes(state.tool))return calculateBirth();const id=state.tool;if(id==='metadata')return calculateMetadata();if(id==='calendar')return loadEquinoxCalendar();const dob=val('birth-date'),birthTime=val('birth-time')||'12:00',[y,m,d]=(dob||'').split('-').map(Number);state.error='';state.result=null;
 if(['natal','moon','bazi','life','numbers'].includes(id)&&(!dob||Number.isNaN(Date.parse(dob)))){state.error='Please enter a valid birth date.';render();return}
 if(id==='cycle'){const last=val('period-date');if(!last){state.error='Please enter your last period start date.';render();return}const length=Number(val('period-length'));if(length<20||length>45){state.error='Cycle length must be between 20 and 45 days.';render();return}const days=Math.floor((new Date().getTime()-new Date(last+'T12:00:00').getTime())/86400000);const step=Math.max(0,days);const next=new Date(last+'T12:00:00');next.setDate(next.getDate()+(Math.floor(step/length)+1)*length);state.result={cycle_day:step%length+1,next_period:next.toLocaleDateString(),note:'Estimates only; not a diagnosis or fertility tool.'};render();return}
 if(id==='shadow'){state.result={suggestions:['What is one boundary I need today?','Where could I show myself compassion?','What belief am I ready to question?','What might restore my energy?']};render();return}
 const routes={bazi:()=>post('/astrology/bazi',{birth_year:y,birth_month:m,birth_day:d,birth_hour:Number(birthTime.slice(0,2))}),houses:()=>api('/astrology/houses'),asteroids:()=>api('/astrology/asteroids'),life:()=>post('/synastry/life-path',{birth_year:y,birth_month:m,birth_day:d}),numbers:()=>post('/synastry/life-path',{birth_year:y,birth_month:m,birth_day:d}),love:()=>post('/synastry/compatibility',{partner_a_sign:val('sign-a'),partner_b_sign:val('sign-b')}),rituals:()=>api('/rituals/search?category='+encodeURIComponent(val('ritual-category'))+'&query='+encodeURIComponent(val('search'))),runes:()=>post('/divination/runes/cast',{rune_count:3}),pendulum:()=>post('/divination/pendulum',{question:val('search')||'What matters next?'}),oracle:()=>post('/oracle/chat',{message:val('search')||'What is a useful reflection today?'})};
 try{state.result=await routes[id]()}catch(ex){state.error=ex.message}render();}
function quizFallback(){const c=state.cards[Math.floor(Math.random()*state.cards.length)];const good=c.upright.split(',')[0].trim();state.quiz={card_id:c.id,card_name:c.name,correct_answer:good,options:[good,'Stagnation','Certainty','Avoidance'].sort(()=>Math.random()-.5)};}
async function askQuiz(){state.answer='';state.learningModule='quiz';try{if(!state.online)throw Error('offline');state.quiz=await api('/tarot/study/quiz')}catch{quizFallback()}render()}
async function transitFetch(){return fetchDailySky()}
document.addEventListener('click',async ev=>{const b=ev.target.closest('[data-action]');if(!b)return;ev.preventDefault();const a=b.dataset.action;if(a==='content-share')return previewContentShare(contentItems.get(b.dataset.content));if(a==='content-journal')return addContentToJournal(contentItems.get(b.dataset.content));if(a==='content-send')return sendContentPreview();if(a==='content-copy')return copyContentPreviewText();if(a==='content-close')return closeContentPreview();if(a.startsWith('nav:'))return transition(a.slice(4));if(a.startsWith('tool:'))return transition('explore',a.slice(5));if(a.startsWith('rune-'))return RuneCasting.action(a,b);
 if(a==='shadow-theme'){shadowCaptureAnswer();const t=SHADOW_THEMES.find(x=>x.id===b.dataset.theme);if(t){state.shadowTheme=t.id;state.shadowStep=0;state.shadowMessage='';render();document.querySelector('#shadow-guide')?.scrollIntoView({block:'nearest'});}return;}
 if(a==='shadow-prev'||a==='shadow-next'){shadowCaptureAnswer();state.shadowStep=Math.max(0,Math.min(2,(state.shadowStep||0)+(a==='shadow-next'?1:-1)));state.shadowMessage='';render();document.querySelector('#shadow-guide')?.scrollIntoView({block:'nearest'});return;}
 if(a==='shadow-save')return shadowSaveToJournal();
 if(a==='shadow-reset'){const ok=window.confirm('Clear answers for this theme? Answers you already saved in your Journal will stay there.');if(ok){delete state.shadowAnswers[state.shadowTheme];state.shadowStep=0;state.shadowMessage='';render();}return;}
 if(a==='shadow-ground'){shadowCaptureAnswer();state.shadowGround=!state.shadowGround;render();return;}

 if(a==='ritual-book-prev'||a==='ritual-book-next'){const delta=a==='ritual-book-next'?1:-1;state.ritualBookPage=Math.max(0,Math.min(RITUAL_STARTER_BOOK.length-1,(state.ritualBookPage||0)+delta));render();document.querySelector('#ritual-reader')?.scrollIntoView({block:'nearest'});return;}

 if(a==='ritual-reader-scroll'){document.getElementById('ritual-reader')?.scrollIntoView({block:'start',behavior:'smooth'});return;}
 if(a==='ritual-letter'){const letter=b.dataset.letter;if(letter&&/^[A-Z]$/.test(letter)){state.ritualLetter=letter;state.ritualCountry='';render();document.getElementById('sv-ritual-world')?.scrollIntoView({block:'start'});}return;}if(a==='ritual-country'){state.ritualCountry=b.dataset.country||'';render();document.querySelector('.sv-ritual-country-detail')?.scrollIntoView({block:'nearest',behavior:'smooth'});return;}if(a==='ritual-country-close'){state.ritualCountry='';render();document.getElementById('sv-ritual-world')?.scrollIntoView({block:'start'});return;}
 if(a==='ritual-bookmark'){const page=state.ritualBookPage||0;let pages=[];try{pages=JSON.parse((typeof Membership!=='undefined'?Membership.storage:localStorage).getItem('sv_ritual_page_bookmarks')||'[]');if(!Array.isArray(pages))pages=[];}catch{}const next=pages.includes(page)?pages.filter(x=>x!==page):pages.concat(page);try{(typeof Membership!=='undefined'?Membership.storage:localStorage).setItem('sv_ritual_page_bookmarks',JSON.stringify(next))}catch{alert('Your browser could not store a bookmark.')}render();document.getElementById('ritual-reader')?.scrollIntoView({block:'nearest'});return;}
 if(a==='ritual-page-journal'){const chapter=RITUAL_STARTER_BOOK[state.ritualBookPage||0];if(!chapter)return;try{save('Rituals for Reflection · '+chapter.title,chapter.text);alert('This complete page was saved privately to your Journal on this browser.');}catch{alert('Unable to save to your Journal in this browser.')}return;}


 if(a==='favorite'){if(revealHomeMembership())return;const s=state.spreads.find(x=>x.title.toLowerCase()===b.dataset.name.toLowerCase());if(s)pickSpread(s);else{transition('spreads');alert('Please choose an available spread from the complete list.')}return}
 if(a==='random-spread')return pickSpread(state.spreads[Math.floor(Math.random()*state.spreads.length)]);
 if(a==='learn-module'){state.learningModule=b.dataset.module;state.filter=['all','reversed'].includes(b.dataset.module)?'all':b.dataset.module;state.cardPage=0;state.cardDetail=null;return render()}
 if(a==='learn-back'){state.learningModule=null;state.cardDetail=null;return render()}
 if(a==='journal-entry'||a==='journal-saved'||a==='journal-mood'){
  state.journalView=a.slice('journal-'.length);
  render();
  document.querySelector('[data-action="'+a+'"]')?.focus({preventScroll:true});
  return;
 }
 if(a==='journal-open')return JournalNotebook.open(b.dataset.pageId);
 if(a==='explore-group'&&exploreGroups.includes(b.dataset.view)){state.exploreGroup=b.dataset.view;return showPageChoice(b)}
 if(a==='cosmos-view'&&['today','planets','calendar'].includes(b.dataset.view)){state.cosmosView=b.dataset.view;return showPageChoice(b)}
 if(a==='tool-view'&&['input','result'].includes(b.dataset.view)){state.toolView=b.dataset.view;return showPageChoice(b)}
 if(a==='numerology-view'&&['calculator','core','master','tarot'].includes(b.dataset.view)){state.numerologyView=b.dataset.view;return showPageChoice(b)}
 if(a==='save-mood'){let moods=[];try{moods=JSON.parse((typeof Membership!=='undefined'?Membership.storage:localStorage).getItem('sv_moods')||'[]')}catch{}moods.unshift({mood:b.dataset.mood,date:new Date().toLocaleDateString()});(typeof Membership!=='undefined'?Membership.storage:localStorage).setItem('sv_moods',JSON.stringify(moods.slice(0,100)));return render()}
 if(a==='daily-card'){if(revealHomeMembership())return;return dailyCard()}
 if(a==='back-spreads'){state.selected=null;state.drawn={};return render()}
 if(a==='select-spread'){return pickSpread(state.spreads.find(x=>x.id===b.dataset.id))}
 if(a==='vibe'){state.vibe=b.dataset.vibe;state.spreadPage=0;return render()}
 if(a==='category'){state.category=b.dataset.category;state.spreadPage=0;return render()}
 if(a==='spread-page'||a==='card-page'){
  const isDeck=a==='card-page',step=Number(b.dataset.step);
  if(step!==-1&&step!==1)return;
  const key=isDeck?'cardPage':'spreadPage';
  state[key]=Math.max(0,(state[key]||0)+step);
  render();
  document.querySelector('[data-action="'+a+'"]:not([disabled])')?.focus({preventScroll:true});
  return;
 }
 if(a==='draw'){return draw(Number(b.dataset.slot))}
 if(a==='interpret'){return interpret()}
 if(a==='reset-spread'){state.drawn={};state.reading='';return render()}

 if(a==='learn-filter'){state.filter=b.dataset.filter;state.cardPage=0;return render()}
 if(a==='card'){state.cardDetail=state.cards.find(x=>String(x.id)===b.dataset.card);if(!state.studied.includes(state.cardDetail.id))state.studied.push(state.cardDetail.id);render();document.querySelector('#selected-card')?.scrollIntoView({behavior:'smooth',block:'start'});return}
 if(a==='close-card'){state.cardDetail=null;return render()}
 if(a==='quiz'){return askQuiz()}
 if(a==='quiz-answer'){if(state.answer)return;state.answer=b.dataset.answer===state.quiz.correct_answer?'Correct! ✨ You got it!':'Keep learning! The answer is '+state.quiz.correct_answer;state.quizProgress++;if(b.dataset.answer===state.quiz.correct_answer){const card=state.cards.find(c=>c.name===state.quiz.card_name);if(card&&!state.studied.includes(card.id))state.studied.push(card.id)}return render()}
 if(a==='period-select'){state.periodSelected=b.dataset.date;return render()}
 if(a==='period-view-date'){state.periodSelected=b.dataset.date;state.periodMonth=b.dataset.date.slice(0,7);return render()}
 if(a==='period-month'){const [y,m]=state.periodMonth.split('-').map(Number),next=new Date(Date.UTC(y,m-1+Number(b.dataset.step),1));state.periodMonth=next.toISOString().slice(0,7);state.periodSelected=state.periodMonth+'-01';return render()}
 if(a==='period-log-start'){const data=periodStore(),date=state.periodSelected;data.starts=Array.from(new Set(data.starts.concat(date))).sort();const [y,m,d]=date.split('-').map(Number);for(let i=0;i<data.periodLength;i++){const dt=new Date(Date.UTC(y,m-1,d+i)),day=dt.getUTCFullYear()+'-'+String(dt.getUTCMonth()+1).padStart(2,'0')+'-'+String(dt.getUTCDate()).padStart(2,'0');data.days=Array.from(new Set(data.days.concat(day))).sort()}savePeriodStore(data);return render()}
 if(a==='period-toggle-day'){const data=periodStore(),date=state.periodSelected;data.days=data.days.includes(date)?data.days.filter(x=>x!==date):data.days.concat(date).sort();savePeriodStore(data);return render()}
 if(a==='period-save-settings'){const data=periodStore();data.cycleLength=Math.max(20,Math.min(45,Number(val('period-cycle-length'))||28));data.periodLength=Math.max(1,Math.min(10,Number(val('period-duration'))||5));savePeriodStore(data);return render()}
 if(a==='get-transit')return transitFetch()
 if(a==='share-transit')return previewContentShare(currentContent())
 if(a==='tool-back')return transition('explore')
 if(a==='tool-run'){state.toolView='result';return runTool()}
 if(a==='share-result')return previewContentShare(currentContent())
 if(a==='save-note')return JournalNotebook.save();
 if(a==='audio-bowl'){state.audioMode='solfeggio';state.audioHz=Math.max(20,Math.min(20000,Number(b.dataset.hz)||528));return startAudio();}
 if(a==='audio-beat'){state.audioBeat=Math.max(.5,Math.min(50,Number(b.dataset.beat)||10));render();return;}
 if(a==='audio-ear'){state.audioEar=b.dataset.ear==='right'?'right':'left';state.audioMode='binaural';return startAudio();}
 if(a==='audio-play')return startAudio();if(a==='audio-stop'){stopAudio();render();return;}if(a==='menu-toggle'){state.menuOpen=!state.menuOpen;render();return;}if(a==='menu-close'){state.menuOpen=false;render();return;}});
document.addEventListener('toggle',ev=>{if(ev.target.matches?.('.spread-search'))state.searchOpen=ev.target.open},true);
document.addEventListener('input',ev=>{if(ev.target.id==='sound-volume'){state.audioVolume=Math.max(.005,Math.min(.1,Number(ev.target.value)||.025));const output=$('#sound-volume-value');if(output)output.textContent=(state.audioVolume*100).toFixed(1)+'%';audioGains.forEach(g=>{try{g.gain.setTargetAtTime(state.audioVolume/(state.audioMode==='binaural'?2:1),ac.currentTime,.04)}catch{}});return;}if(ev.target.id==='birth-date'&&['life','numbers'].includes(state.tool))state.numerologyDate=ev.target.value;if(ev.target.id==='spread-question')state.spreadQuestion=ev.target.value;if(ev.target.id==='spread-search'){state.searchOpen=$('.spread-search')?.open||false;state.search=ev.target.value;state.spreadPage=0;const pos=ev.target.selectionStart;render();const inp=$('#spread-search');inp?.focus();inp?.setSelectionRange(pos,pos)}});
window.addEventListener('hashchange',()=>{const [p,sub]=hashRouteParts(),tool=p==='explore'&&allTools.some(t=>t[0]===sub)?sub:null;if(['home','spreads','learn','cosmos','explore','journal','chat','sales','register','login','checkout','account'].includes(p)&&(p!==state.page||tool!==state.tool)){stopAudio();state.page=p;state.tool=tool;state.result=null;state.error='';state.toolView='result';render();if(p==='cosmos')fetchDailySky()}});
window.addEventListener('resize',syncHomeLayout);
window.addEventListener('beforeunload',stopAudio);
async function boot(){const [p,sub]=hashRouteParts();if(['home','spreads','learn','cosmos','explore','journal','chat','sales','register','login','checkout','account'].includes(p)){state.page=p;state.tool=p==='explore'&&allTools.some(t=>t[0]===sub)?sub:null}render();if(typeof Membership!=='undefined'&&Membership.blocked())return;try{const data=await Promise.all([api('/tarot/cards'),api('/tarot/spreads')]);if(data[0].cards?.length===78&&data[1].spreads?.length){state.cards=data[0].cards;state.spreads=normalizeSpreads(data[1].spreads);state.online=true}}catch{/* Local preview fallback is intentionally usable. */}render();if(state.page==='cosmos')fetchDailySky()}
window.addEventListener('online',()=>{if(!state.online&&['home','spreads','learn'].includes(state.page)&&(typeof Membership==='undefined'||!Membership.blocked()))boot()});
if(typeof Membership!=='undefined'){boot();Membership.initialize().then(boot)}else boot();
