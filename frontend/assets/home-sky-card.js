'use strict';
const HomeSkyCard=(()=>{
 let requestId=0,loading=false,lastLoaded=0,timer=null;
 const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const markup=()=>'<button type="button" class="home-sky-card" data-action="nav:cosmos" aria-label="Open the full Cosmos and Transits page"><span class="home-sky-head"><span class="home-sky-art"><img src="assets/scenes/moon.webp" alt="" loading="eager"><span class="home-sky-star star-one">✦</span><span class="home-sky-star star-two">✧</span><span class="home-sky-orbit"><i></i></span></span><span class="home-sky-heading"><span class="home-sky-eyebrow">YOUR CURRENT NIGHT SKY</span><strong>Daily Moon & Planetary Alignments</strong><span class="home-sky-date" data-home-sky-date>Loading today’s sky…</span></span><span class="home-sky-arrow" aria-hidden="true">↗</span></span><span class="home-sky-live" data-home-sky-live><span class="home-sky-moon-art" data-home-sky-moon-art></span><span class="home-sky-moon-info"><b data-home-sky-phase>Current lunar phase</b><span data-home-sky-moon-details>Moon phase and illumination</span><span data-home-sky-next>Next lunar phase</span></span></span><span class="home-sky-planet-title">CURRENT PLANETARY POSITIONS</span><span class="home-sky-planets" data-home-sky-planets>Loading planetary placements…</span><span class="home-sky-foot">Tap anywhere to explore the full sky, planetary details & Moon calendar <span aria-hidden="true">→</span></span></button>';
 function schedule(delay){
  clearTimeout(timer);
  timer=setTimeout(()=>{if(!document.hidden&&document.querySelector('.home-sky-card')){lastLoaded=0;mount()}},delay);
 }
 async function mount(){
  const card=document.querySelector('.home-sky-card');
  if(!card||loading||Date.now()-lastLoaded<60000)return;
  loading=true;const id=++requestId;
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),90000);
  try{
   const timezone=Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC';
   // This endpoint is intentionally public. Do not attach Membership headers,
   // trigger account access checks, or make the homepage preview depend on login.
   const apiBase=(typeof API==='string'&&API)?API:'/api';
   const response=await fetch(apiBase+'/astrology/daily-transits?'+new URLSearchParams({timezone,zodiac:'tropical'}),{
    method:'GET',headers:{Accept:'application/json'},credentials:'omit',cache:'no-store',signal:controller.signal
   });
   if(!response.ok)throw Error('Sky service returned '+response.status);
   const data=await response.json();
   if(id!==requestId||!card.isConnected)return;
   const moon=data.moon||{},phase=data.moon_phase||'Current lunar phase';
   const illumination=Number(data.illumination_percent);
   card.querySelector('[data-home-sky-date]').textContent='Today · '+new Date(data.as_of||Date.now()).toLocaleDateString(undefined,{timeZone:timezone,dateStyle:'full'});
   card.querySelector('[data-home-sky-phase]').textContent=(data.moon_emoji||'☾')+' '+phase;
   card.querySelector('[data-home-sky-moon-details]').textContent=(Number.isFinite(illumination)?Math.round(illumination)+'% illuminated':'')+' · '+(moon.waxing?'Waxing':'Waning');
   const moonPlanet=(data.planets||[]).find(p=>p.planet==='Moon');
   const degree=moonPlanet?.degree_formatted||moonPlanet?.formatted||'';
   card.querySelector('[data-home-sky-moon-details]').textContent+=' · '+(moonPlanet?.sign?'Moon in '+moonPlanet.sign:'')+(degree?' '+degree:'');
   const next=moon.next_phase?('Next '+moon.next_phase+' · '+(moon.next_phase_at?new Date(moon.next_phase_at).toLocaleString(undefined,{timeZone:timezone,dateStyle:'medium',timeStyle:'short'}):'')):'Moon calendar available on the full page';
   card.querySelector('[data-home-sky-next]').textContent=next;
   const art=card.querySelector('[data-home-sky-moon-art]');
   if(moon.image_svg)art.innerHTML=moon.image_svg;else art.textContent=data.moon_emoji||'☾';
   card.querySelector('[data-home-sky-planets]').innerHTML=(data.planets||[]).map(p=>'<span class="home-sky-planet"><b>'+esc(p.glyph)+' '+esc(p.planet)+'</b><small>'+esc(p.sign)+' · '+esc(p.degree_formatted||p.formatted||'')+(p.retrograde?' · Retrograde':'')+'</small></span>').join('');
   card.setAttribute('aria-label','Open full Cosmos and Transits page. '+phase+', '+(Number.isFinite(illumination)?Math.round(illumination)+' percent illuminated':'')+'.');
   lastLoaded=Date.now();
   schedule(60000);
  }catch(error){
   if(card.isConnected){card.querySelector('[data-home-sky-date]').textContent='Live sky temporarily unavailable · retrying';card.querySelector('[data-home-sky-planets]').textContent='The public sky service is reconnecting. You do not need an account.';}
   // Render can take time to wake after inactivity. Retry without requiring
   // the visitor to sign in, navigate away, or refresh the homepage.
   schedule(8000);
  }finally{
   clearTimeout(timeout);loading=false;
  }
 }
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&document.querySelector('.home-sky-card')){lastLoaded=0;mount()}});
 return {markup,mount,refresh:()=>{lastLoaded=0;return mount()}};
})();
