'use strict';
const HomeSkyCard=(()=>{
 let requestId=0,loading=false,lastLoaded=0,timer=null;
 const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const markup=()=>'<button type="button" class="home-sky-card" data-action="nav:cosmos" aria-label="Open the full Cosmos and Transits page"><span class="home-sky-head"><span class="home-sky-art"><span class="home-sky-moon">☾</span><span class="home-sky-star star-one">✦</span><span class="home-sky-star star-two">✧</span><span class="home-sky-star star-three">·</span><span class="home-sky-orbit"><i></i></span></span><span class="home-sky-heading"><span class="home-sky-eyebrow">YOUR CURRENT NIGHT SKY</span><strong>Daily Moon & Planetary Alignments</strong><span class="home-sky-date" data-home-sky-date>Loading today’s sky…</span></span><span class="home-sky-arrow" aria-hidden="true">↗</span></span><span class="home-sky-live" data-home-sky-live><span class="home-sky-moon-art" data-home-sky-moon-art></span><span class="home-sky-moon-info"><b data-home-sky-phase>Current lunar phase</b><span data-home-sky-moon-details>Moon phase and illumination</span><span data-home-sky-next>Next lunar phase</span></span></span><span class="home-sky-planet-title">CURRENT PLANETARY POSITIONS</span><span class="home-sky-planets" data-home-sky-planets>Loading planetary placements…</span><span class="home-sky-foot">Tap anywhere to explore the full sky, planetary details & Moon calendar <span aria-hidden="true">→</span></span></button>';
 async function mount(){
  if(!timer)timer=setInterval(()=>{if(!document.hidden&&document.querySelector('.home-sky-card')){lastLoaded=0;mount()}},60000);
  const card=document.querySelector('.home-sky-card');if(!card||loading||Date.now()-lastLoaded<60000)return;
  loading=true;const id=++requestId;
  try{
   const timezone=Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC';
   const data=await api('/astrology/daily-transits?'+new URLSearchParams({timezone,zodiac:'tropical'}));
   if(id!==requestId||!card.isConnected)return;
   const moon=data.moon||{},phase=data.moon_phase||'Current lunar phase';
   const illumination=Number(data.illumination_percent);
   card.querySelector('[data-home-sky-date]').textContent='Today · '+new Date(data.as_of||Date.now()).toLocaleDateString(undefined,{timeZone:timezone,dateStyle:'full'});
   card.querySelector('[data-home-sky-phase]').textContent=(data.moon_emoji||'☾')+' '+phase;
   card.querySelector('[data-home-sky-moon-details]').textContent=(Number.isFinite(illumination)?Math.round(illumination)+'% illuminated':'')+' · '+(moon.waxing?'Waxing':'Waning');
   const moonPlanet=(data.planets||[]).find(p=>p.planet==='Moon');
   const degree=moonPlanet?.degree_formatted||moonPlanet?.formatted||'';
   card.querySelector('[data-home-sky-moon-details]').textContent+=' · '+(moonPlanet?.sign?'Moon in '+moonPlanet.sign:'')+(degree?' '+degree:'');
   const next=moon.next_phase?('Next '+moon.next_phase+' · '+new Date(moon.next_phase_at).toLocaleString(undefined,{timeZone:timezone,dateStyle:'medium',timeStyle:'short'})):'Moon calendar available on the full page';
   card.querySelector('[data-home-sky-next]').textContent=next;
   const art=card.querySelector('[data-home-sky-moon-art]');
   if(moon.image_svg)art.innerHTML=moon.image_svg;else art.textContent=data.moon_emoji||'☾';
   card.querySelector('[data-home-sky-planets]').innerHTML=(data.planets||[]).map(p=>'<span class="home-sky-planet"><b>'+esc(p.glyph)+' '+esc(p.planet)+'</b><small>'+esc(p.sign)+' · '+esc(p.degree_formatted||p.formatted||'')+(p.retrograde?' · Retrograde':'')+'</small></span>').join('');
   card.setAttribute('aria-label','Open full Cosmos and Transits page. '+phase+', '+(Number.isFinite(illumination)?Math.round(illumination)+' percent illuminated':'')+'.');
   lastLoaded=Date.now();
  }catch(error){if(card.isConnected)card.querySelector('[data-home-sky-date]').textContent='Current sky data temporarily unavailable'}
  finally{loading=false;}
 }
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&document.querySelector('.home-sky-card')){lastLoaded=0;mount()}});
 return {markup,mount};
})();