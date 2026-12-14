'use strict';
const HomeSkyCard=(()=>{
 let requestId=0,loading=false,lastLoaded=0,timer=null;
 const markup=()=>'<button type="button" class="home-sky-card" data-action="nav:cosmos" aria-label="Open the full Cosmos and Transits page"><span class="home-sky-art" aria-hidden="true"><span class="home-sky-moon">☾</span><span class="home-sky-star star-one">✦</span><span class="home-sky-star star-two">✧</span><span class="home-sky-star star-three">·</span><span class="home-sky-orbit"><i></i></span></span><span class="home-sky-copy"><span class="home-sky-eyebrow">TONIGHT’S SKY</span><strong>Daily Moon & Planetary Alignments</strong><span class="home-sky-summary" data-home-sky-summary>Loading current sky…</span><span class="home-sky-planets" data-home-sky-planets>Moon · planets · lunar calendar</span></span><span class="home-sky-arrow" aria-hidden="true">›</span></button>';
 async function mount(){
  if(!timer)timer=setInterval(()=>{if(!document.hidden&&document.querySelector('.home-sky-card')){lastLoaded=0;mount()}},60000);
  const card=document.querySelector('.home-sky-card');if(!card||loading||Date.now()-lastLoaded<60000)return;
  loading=true;const id=++requestId;
  try{
   const timezone=Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC';
   const data=await api('/astrology/daily-transits?'+new URLSearchParams({timezone,zodiac:'tropical'}));
   if(id!==requestId||!card.isConnected)return;
   const phase=data.moon_phase||'Current lunar phase',illumination=Number(data.illumination_percent);
   card.querySelector('[data-home-sky-summary]').textContent=phase+(Number.isFinite(illumination)?' · '+Math.round(illumination)+'% illuminated':'');
   const planets=(data.planets||[]).slice(0,4).map(p=>(p.glyph||'')+' '+p.planet+(p.sign?' in '+p.sign:'')).join('  ·  ');
   card.querySelector('[data-home-sky-planets]').textContent=planets||'Explore the current sky and Moon calendar';
   const moon=card.querySelector('.home-sky-moon');if(data.moon_emoji)moon.textContent=data.moon_emoji;
   card.setAttribute('aria-label','Open Cosmos and Transits. '+phase+(Number.isFinite(illumination)?', '+Math.round(illumination)+' percent illuminated':''));
   lastLoaded=Date.now();
  }catch(error){
   if(card.isConnected)card.querySelector('[data-home-sky-summary]').textContent='Sky data temporarily unavailable';
  }finally{loading=false;}
 }
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&document.querySelector('.home-sky-card')){lastLoaded=0;mount()}});
 return {markup,mount};
})();