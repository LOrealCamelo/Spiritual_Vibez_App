/* Birth charts and daily sky: shared API data, accessible browser controls. */
'use strict';
const zodiacLabels={tropical:'Tropical',sidereal:'Sidereal (Lahiri)'};
const houseLabels={placidus:'Placidus',whole_sign:'Whole Sign',equal:'Equal'};
const birthFormState={name:'',date:'',hour:'',minute:'00',city:'',country:'US',region:'',place:null,places:[],zodiac:'tropical',houses:'placidus',rulership:'modern',fold:'',busy:false,manual:false,latitude:'',longitude:'',timezone:'',manualCity:'',asteroids:[1,2,3,4],aspectMode:'major',asteroidSort:'group',astroFocus:'home'};
const skyUI={date:'',timezone:Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC',zodiac:'tropical',loading:false,error:'',request:0,lastFetch:0};
function birthInput(label,key,type='text',attrs=''){
 const id=key==='date'?'birth-date':'birth-'+key;
 return '<label class="field">'+e(label)+'<input id="'+id+'" data-birth-key="'+key+'" type="'+type+'" value="'+e(birthFormState[key])+'" '+attrs+'></label>';
}
const birthLocations={countries:[],regions:[],cities:[],timezones:[],key:'',pending:'',request:0,loading:false,error:'',total:0};
const birthSky={zodiac:'tropical',data:null,key:'',loading:false,error:'',lastFetch:0};
function birthSelect(label,id,options,value,placeholder,extra=''){
 return '<label class="field">'+e(label)+'<select id="'+id+'" '+extra+'><option value="">'+e(placeholder)+'</option>'+options.map(o=>'<option value="'+e(o.code||o.place_id)+'" '+((o.code||o.place_id)===value?'selected':'')+'>'+e(o.name||o.label)+'</option>').join('')+'</select></label>';
}
function birthForm(){const b=birthFormState;
 const locations='<div class="controls">'+birthSelect('Country','birth-country',birthLocations.countries,b.country,'Choose country','data-birth-key="country"')+birthSelect('State / province','birth-region',birthLocations.regions,b.region,'All states / provinces','data-birth-key="region"')+'</div><div class="controls">'+birthInput('Filter city list (optional)','city','search','placeholder="Type any part of your city name"')+btn(birthLocations.loading?'Loading cities…':'Search cities','birth-search','cream',birthLocations.loading?'disabled':'')+'</div>'+birthSelect('City of birth','birth-city-select',birthLocations.cities,b.place?.place_id||'','Choose your birth city')+'<p class="muted">'+birthLocations.total+' matching places. '+(birthLocations.total>300?'Showing the first 300; type a city name to narrow the list.':'Choose the correct state and city from the lists.')+'</p>'+(birthLocations.error?notice(birthLocations.error,'error'):'')+'<div id="birth-place-results" aria-live="polite">'+birthPlaceResults()+'</div>';
 const manual='<details class="manual-birth-location" '+(b.manual?'open':'')+'><summary>Birthplace missing from the list?</summary><p>The directory includes cities and towns with population 500+. For an unlisted location, enter its exact coordinates and historical IANA timezone.</p><label><input id="birth-manual" type="checkbox" '+(b.manual?'checked':'')+'> Use an exact location instead of the city list</label>'+(b.manual?birthInput('Birthplace label','manualCity','text')+'<div class="controls">'+birthInput('Latitude (−90 to 90)','latitude','number','step="any" min="-90" max="90"')+birthInput('Longitude (−180 to 180)','longitude','number','step="any" min="-180" max="180"')+'</div>'+birthSelect('Birthplace timezone','birth-timezone',birthLocations.timezones.map(z=>({code:z,name:z})),b.timezone,'Choose an IANA timezone','data-birth-key="timezone"'):'')+'</details>';
 const options=state.tool==='asteroids'?asteroidOptions():'';
 return (state.tool==='moon'?'<div class="glass natal-moon-explanation"><h3>The Moon on the day you were born</h3><p>This calculates the Moon’s phase at your birth moment—not today’s phase. Your birth date, local time and birthplace let us convert that moment correctly, including historical daylight-saving time.</p></div>':'')+'<div class="birth-input-layout"><div class="glass birth-form"><h3>Your birth details</h3>'+birthInput('Name (optional)','name','text','autocomplete="name" maxlength="80"')+'<div class="controls">'+birthInput('Date of birth','date','date','min="1900-01-01" max="2100-12-31"')+birthClockSelectors()+'</div>'+locations +manual+(state.tool==='astro'?'<p>Use the exact recorded birth time; even a few minutes can move your lines. Birthplace determines the historical timezone.</p>'+selector('What would you like to explore?','astro-focus',['home','relationships','career','growth','retreat','reinvention'],b.astroFocus,{home:'Home & belonging',relationships:'Relationships',career:'Career & visibility',growth:'Growth & exploration',retreat:'Rest & reflection',reinvention:'Reinvention'}):'<div class="controls">'+selector('Zodiac','birth-zodiac',['tropical','sidereal'],b.zodiac,zodiacLabels)+(state.tool==='moon'?'':selector('House system','birth-houses',['placidus','whole_sign','equal'],b.houses,houseLabels)+selector('House rulers','birth-rulership',['modern','traditional'],b.rulership,{modern:'Modern (10 planets)',traditional:'Traditional (7 planets)'}))+'</div><p class="muted">Your local birth time is converted using the selected location’s historical timezone. Sidereal uses Lahiri.</p>')+options+(state.error.includes('occurred twice')?'<label class="field">Repeated clock time<select id="birth-fold"><option value="">Choose an occurrence</option><option value="0" '+(b.fold==='0'?'selected':'')+'>First occurrence</option><option value="1" '+(b.fold==='1'?'selected':'')+'>Second occurrence</option></select></label>':'')+btn(b.busy?'Calculating…':state.tool==='moon'?'Find my natal Moon':state.tool==='asteroids'?'Calculate asteroids':state.tool==='astro'?'Create my astrocartography map':'Create my birth chart','tool-run','',b.busy?'disabled':'')+(state.error?notice(state.error,'error'):'')+'</div>'+currentBirthSky()+'</div>';
}
async function loadBirthDropdowns(force=false){
 const b=birthFormState,key=[b.country,b.region,b.city,b.manual].join('|');
 if((birthLocations.key===key&&!force)||birthLocations.pending===key)return;
 const request=++birthLocations.request;birthLocations.pending=key;birthLocations.loading=true;birthLocations.error='';if(['natal','moon','asteroids','astro'].includes(state.tool))render();
 try{
  const [countries,regions,cities,zones]=await Promise.all([
   birthLocations.countries.length?{countries:birthLocations.countries}:api('/astrology/locations/countries'),
   api('/astrology/locations/regions?'+new URLSearchParams({country:b.country})),
   api('/astrology/locations/cities?'+new URLSearchParams({country:b.country,state:b.region,query:b.city})),
   b.manual&&!birthLocations.timezones.length?api('/astrology/locations/timezones'):{timezones:birthLocations.timezones}
  ]);
  if(request!==birthLocations.request)return;
  Object.assign(birthLocations,{countries:countries.countries,regions:regions.regions,cities:cities.places,total:cities.total,timezones:zones.timezones,key});
 }catch(ex){if(request!==birthLocations.request)return;birthLocations.key=key;birthLocations.error='Could not load the birthplace directory. Use Search cities to retry. '+ex.message}
 birthLocations.pending='';birthLocations.loading=false;if(['natal','moon','asteroids','astro'].includes(state.tool))render();
}
function currentBirthSky(){if(['moon','astro'].includes(state.tool))return '';
 const d=birthSky.data?.zodiac===birthSky.zodiac?birthSky.data:null;
 return '<aside class="glass current-planets"><h3>Current planets</h3>'+selector('Current sky zodiac','current-sky-zodiac',['tropical','sidereal'],birthSky.zodiac,zodiacLabels)+'<p class="muted">The sky now. Your birth placements appear after calculation.</p>'+(d?'<p>'+e(new Date(d.as_of).toLocaleString())+'</p><table><thead><tr><th>Planet</th><th>Position</th></tr></thead><tbody>'+d.planets.map(p=>'<tr><td>'+e(p.glyph+' '+p.planet)+'</td><td>'+symbolicPosition(p)+(p.retrograde?' R':'')+'</td></tr>').join('')+'</tbody></table>':birthSky.error?notice(birthSky.error,'error'):'<p>Loading current sky…</p>')+'</aside>';
}
async function loadCurrentBirthSky(){const key=birthSky.zodiac;if(birthSky.loading||(birthSky.key===key&&Date.now()-birthSky.lastFetch<60000))return;birthSky.loading=true;birthSky.key=key;
 try{birthSky.data=await api('/astrology/daily-transits?'+new URLSearchParams({zodiac:key,timezone:skyUI.timezone}));birthSky.error=''}catch(ex){birthSky.data=null;birthSky.error=ex.message}
 birthSky.loading=false;birthSky.lastFetch=Date.now();if(['natal','asteroids'].includes(state.tool))render();
}
function birthClockSelectors(){const b=birthFormState;
 const hours=['AM','PM'].map(period=>'<optgroup label="'+period+'">'+Array.from({length:12},(_,i)=>{const hour=String(i||12).padStart(2,'0'),value=hour+' '+period;return '<option value="'+value+'" '+(b.hour===value?'selected':'')+'>'+Number(hour)+' '+period+(i===0?(period==='AM'?' (midnight)':' (noon)'):'')+'</option>'}).join('')+'</optgroup>').join('');
 return '<label class="field">Hour (AM/PM)<select id="birth-hour" data-birth-key="hour"><option value="" '+(!b.hour?'selected':'')+'>Choose your birth hour</option>'+hours+'</select></label><label class="field">Minutes<select id="birth-minute" data-birth-key="minute">'+Array.from({length:60},(_,i)=>{const value=String(i).padStart(2,'0');return '<option value="'+value+'" '+(b.minute===value?'selected':'')+'>'+value+'</option>'}).join('')+'</select></label><p class="birth-time-hint">Use the local time on your birth record. 12 AM is midnight; 12 PM is noon.</p>';
}
function birthPlaceResults(){const p=birthFormState.place;return p?'<p class="selected-place">✓ '+e(p.label)+' · '+e(p.timezone)+'</p>':''}
async function searchBirthCity(){return loadBirthDropdowns(true)}
async function calculateBirth(){const requestedTool=state.tool,b=birthFormState;state.error='';state.result=null;
 if(!b.place&&!b.manual){state.error='Choose your birth city from the dropdown first.';render();return}
 if(b.manual&&(!b.latitude||!b.longitude||!b.timezone)){state.error='Enter the exact latitude, longitude and IANA timezone for your birthplace.';render();return}
 if(!b.date||!/^(?:0[1-9]|1[0-2]) (?:AM|PM)$/.test(b.hour)||!/^\d{2}$/.test(b.minute)||Number(b.minute)>59){state.error='Enter a valid birth date, choose an AM or PM birth hour, and minutes (00–59).';render();return}
 if(state.tool==='asteroids'&&!b.asteroids.length){state.error='Select at least one asteroid.';render();return}
 const [hour,period]=b.hour.split(' ');
 b.busy=true;render();try{const result=await post('/astrology/'+(state.tool==='moon'?'moon-phase':state.tool==='asteroids'?'asteroids/natal-chart':state.tool==='astro'?'astrocartography':'natal-chart'),{
 ...(state.tool==='astro'?{focus:b.astroFocus}:{}),name:b.name,birth_date:b.date,birth_time:hour+':'+b.minute,birth_period:period,...(b.manual?{latitude:Number(b.latitude),longitude:Number(b.longitude),timezone:b.timezone,city:b.manualCity}:{place_id:b.place.place_id}),
 ...(state.tool==='asteroids'?{asteroid_ids:b.asteroids,aspect_mode:b.aspectMode}:{}),
 zodiac:b.zodiac,house_system:b.houses,rulership:b.rulership,chart_system:'natal',time_fold:b.fold===''?null:Number(b.fold)
 },state.tool==='asteroids'?90000:60000);if(state.tool===requestedTool)state.result=result;}catch(ex){if(state.tool===requestedTool)state.error=ex.message}b.busy=false;if(state.tool===requestedTool){render();document.querySelector('.birth-report')?.scrollIntoView({behavior:'smooth',block:'start'});}}
function birthLocalLabel(o){try{return new Date(o.birth_local_time).toLocaleString(undefined,{timeZone:o.location.timezone,year:'numeric',month:'long',day:'numeric',hour:'numeric',minute:'2-digit',hour12:true,timeZoneName:'short'})}catch{return o.birth_local_time}}
function aspectLine(a){return e(a.planet_a)+' '+e(a.aspect)+' '+e(a.planet_b)+' · '+e(a.orb_formatted||a.orb.toFixed(2)+'°')+(a.motion?' · '+e(a.motion):'')}
function symbolicPosition(p){return e(p.display_sign_glyph||p.sign_glyph||'')+' '+e(p.degree_formatted||p.formatted)+' <small>'+e(p.display_sign||p.sign)+'</small>'}
function chartPositionTables(o){return selector('Zodiac','report-zodiac',['tropical','sidereal'],o.zodiac,zodiacLabels)+'<nav class="report-jumps" aria-label="Birth report sections"><a href="#chart-wheel">Chart</a><a href="#chart-angles">Angles</a><a href="#chart-planets">Planets</a><a href="#chart-houses">Houses</a><a href="#chart-aspects">Aspects</a></nav><h3>Planet positions</h3><table><thead><tr><th>Planet</th><th>Position</th><th>House</th></tr></thead><tbody>'+o.placements.map(p=>'<tr><td>'+e(p.glyph||'')+' '+e(p.planet)+'</td><td>'+symbolicPosition(p)+(p.retrograde?' R':'')+'</td><td>'+p.house+'</td></tr>').join('')+'</tbody></table><h3>Angles</h3><table><tbody>'+(o.angles||[]).map(a=>'<tr><th>'+e(a.code)+'</th><td>'+symbolicPosition(a)+'</td></tr>').join('')+'</tbody></table><h3>House cusps</h3><table><tbody>'+o.houses.map(h=>'<tr><th>'+h.number+'</th><td>'+symbolicPosition(h)+'</td></tr>').join('')+'</tbody></table>'}
function birthReport(o){return '<article class="result birth-report"><h2>'+e(o.name?o.name+'’s '+o.title:o.title)+'</h2><p>'+e(o.location?.label)+' · '+e(birthLocalLabel(o))+'<br>'+e(o.zodiac_label)+' · '+e(houseLabels[o.house_system]||o.house_system)+' houses · '+e(o.rulership||'modern')+' rulership</p><div class="birth-chart-layout"><div class="birth-narrative">'+
 '<div class="chart-wheel" id="chart-wheel" role="img" aria-label="Birth chart wheel showing the twelve zodiac signs, houses and planet positions">'+o.wheel_svg+'</div><p><b>Ascendant:</b> '+e(o.ascendant)+' · <b>Midheaven:</b> '+e(o.midheaven)+'</p><p>'+e(o.report_note)+'</p>'+
 '<div class="report-mobile-summary planet-summary">'+o.placements.map(p=>'<div><b>'+e(p.glyph||'')+' '+e(p.planet)+'</b><span>'+symbolicPosition(p)+' · House '+p.house+(p.retrograde?' · Retrograde':'')+'</span></div>').join('')+'</div>'+
 '<h2 id="chart-angles">Ascendant, Midheaven & chart angles</h2>'+(o.angles||[]).map(a=>'<section class="report-section"><h3>'+e(a.name)+' ('+e(a.code)+') in '+e(a.sign)+'</h3><p><b>'+e(a.topic)+' · '+e(a.formatted)+'</b></p>'+a.paragraphs.map(t=>'<p>'+e(t)+'</p>').join('')+'<h4>'+e(a.code)+' aspects</h4>'+(a.aspects.length?a.aspects.map(x=>'<p>'+aspectLine(x)+'</p>').join(''):'<p>No major aspects within the selected orb.</p>')+'</section>').join('')+
 '<h2 id="chart-planets">Your planets: signs & houses</h2>'+o.placements.map(p=>'<section class="report-section"><h3>'+e(p.planet)+' in '+e(p.sign)+' · House '+p.house+'</h3><p>'+e(p.formatted)+' · '+e(p.motion)+'</p>'+p.paragraphs.map(t=>'<p>'+e(t)+'</p>').join('')+'</section>').join('')+
 '<h2 id="chart-houses">Your twelve houses</h2>'+o.houses.map(h=>'<section class="report-section"><h3>House '+h.number+' · '+e(h.title)+' · '+e(h.formatted)+'</h3><p>'+e(h.description)+'</p>'+(h.ruler_placement?'<h4>Ruler of house '+h.number+': '+e(h.ruling_planet)+'</h4>'+h.ruler_paragraphs.map(t=>'<p>'+e(t)+'</p>').join(''):'')+'<h4>Planets in house '+h.number+'</h4><p>'+e(h.occupants?.length?h.occupants.join(', '):'No planets in this house.')+'</p></section>').join('')+
 '<h2 id="chart-aspects">Major planetary aspects</h2>'+(o.aspects.length?o.aspects.map(a=>'<section class="report-section"><h3>'+aspectLine(a)+'</h3><p>'+e(a.description)+'</p></section>').join(''):'<p>No major aspects fall within the selected orbs.</p>')+
 '<p>'+e(o.aspect_motion_note||'')+'</p>'+(o.aspect_settings?'<p>Orb limits (degrees): '+e(Object.entries(o.aspect_settings).map(([k,v])=>k+': '+v).join(' · '))+'</p>':'')+
 '<h2>Element & modality balance</h2><p>'+e(Object.entries(o.elements).map(([k,v])=>k+': '+v).join(' · '))+'</p><p>'+e(Object.entries(o.modalities).map(([k,v])=>k+': '+v).join(' · '))+'</p><p>These counts include all ten planets equally. Slow planets describe shared generational themes.</p>'+btn('Print / save report as PDF','print-chart','cream')+'</div><aside class="birth-sidebar" aria-label="Birth chart positions">'+chartPositionTables(o)+'</aside></div></article>';}
const moonUI={month:'',pinned:false,data:null,key:'',loading:false,error:'',request:0,selectedDate:''};
function moonCalendar(){
 const c=moonUI.data;const selected=c?.days.find(d=>d.date===(moonUI.selectedDate||skyUI.date||state.transit?.date))||c?.days[0];
 let html='<section class="glass moon-calendar" id="moon-calendar"><h2>Monthly Moon Phases</h2><div class="moon-month-nav">'+btn('← Previous year','moon-prev-year','cream',moonUI.month.startsWith('1900')?'disabled':'')+btn('← Previous month','moon-prev','cream',moonUI.month==='1900-01'?'disabled':'')+field('Month','moon-month','month',moonUI.month,'min="1900-01" max="2100-12"')+btn('Next month →','moon-next','cream',moonUI.month==='2100-12'?'disabled':'')+btn('Next year →','moon-next-year','cream',moonUI.month.startsWith('2100')?'disabled':'')+'</div>';
 if(moonUI.loading)return html+'<p role="status">Loading Moon calendar…</p></section>';
 if(moonUI.error)return html+notice(moonUI.error,'error')+btn('Retry calendar','moon-retry')+'</section>';
 if(!c)return html+'<p>The monthly calendar loads with your daily sky.</p></section>';
 html+='<h3>'+e(c.title)+'</h3><p>'+e(c.timezone)+'</p><div class="moon-calendar-grid">'+c.weekdays.map(d=>'<div class="moon-weekday">'+d+'</div>').join('')+Array(c.first_weekday).fill('<div class="moon-calendar-blank" aria-hidden="true"></div>').join('')+c.days.map(d=>{
  const event=d.events[0];const label=event?.phase||d.phase||'Skipped date';const emoji=d.moon_image_svg||'—';
  return '<button class="moon-calendar-day '+(event?'moon-event-day ':'')+(selected?.date===d.date?'moon-day-selected':'')+'" data-action="moon-day" data-date="'+d.date+'" aria-label="'+d.date+' '+e(label)+'" '+(!d.available?'disabled':'')+'><b>'+d.day+'</b><span class="moon-day-emoji">'+emoji+'</span><small>'+e(d.moon_sign?.slice(0,3)||'—')+'</small></button>';
 }).join('')+'</div>';
 if(selected)html+='<div class="moon-selected-day"><h3>'+e(selected.date)+' · '+e(selected.phase||'Skipped date')+'</h3>'+(selected.available?'<p>'+selected.illumination_percent+'% illuminated at local noon · '+e(selected.moon_position)+'</p>':'<p>'+e(selected.note)+'</p>')+selected.events.map(x=>'<p><b>'+e(x.emoji+' '+x.phase)+'</b> · '+e(new Date(x.at_local).toLocaleString(undefined,{timeZone:c.timezone,dateStyle:'long',timeStyle:'short'}))+'</p>').join('')+'</div>';
 return html+lunarDailyTable(c)+'<h3>This month’s principal phases</h3><ul class="moon-events">'+c.events.map(x=>'<li><b>'+e(x.emoji+' '+x.phase)+'</b><span>'+e(new Date(x.at_local).toLocaleString(undefined,{timeZone:c.timezone,dateStyle:'long',timeStyle:'short'}))+'</span></li>').join('')+'</ul><p class="muted">'+e(c.note)+'</p></section>';
}
function lunarDailyTable(c){
 const time=value=>new Date(value).toLocaleTimeString(undefined,{timeZone:c.timezone,hour:'2-digit',minute:'2-digit'});
 const date=d=>new Date(d.date+'T12:00:00Z').toLocaleDateString(undefined,{timeZone:'UTC',weekday:'long',month:'long',day:'numeric'});
 return '<h3>Day-by-day lunar calendar</h3><p class="muted">Sign changes and phase events use '+e(c.timezone)+'. Body correspondences below are traditional astrology lore.</p><div class="lunar-table-wrap" role="region" aria-label="Day-by-day lunar calendar" tabindex="0"><table class="lunar-daily-table"><thead><tr><th>Date</th><th>Lunar phase</th><th>Moon sign & changes</th><th>Traditional body associations</th><th>Surgery</th></tr></thead><tbody>'+c.days.map(d=>'<tr class="'+(d.events.length?'lunar-principal-row':'')+'"><th><button data-action="moon-day" data-date="'+d.date+'" '+(!d.available?'disabled':'')+'>'+e(date(d))+'</button></th><td><span class="moon-day-emoji" role="img" aria-label="'+e(d.phase||'Skipped date')+'">'+(d.moon_image_svg||e(d.emoji||'—'))+'</span> '+e(d.events[0]?.phase||d.phase||'Skipped date')+(d.available?'<small>'+d.illumination_percent+'% at noon</small>':'')+d.events.map(x=>'<small>'+e(x.phase)+' at '+e(time(x.at_local))+'</small>').join('')+'</td><td>'+(d.sign_intervals||[]).map((x,i)=>'<div><b>'+e(x.glyph+' '+x.sign)+'</b><small>'+(i?'From '+e(time(x.from_local)):'At start of day')+'</small></div>').join('')+'</td><td>'+(d.sign_intervals||[]).map(x=>'<p><b>'+e(x.sign)+':</b> '+e(x.traditional_body_associations)+'</p>').join('')+'</td><td>Ask your surgical team</td></tr>').join('')+'</tbody></table></div><p class="lunar-health-note">'+e(c.health_note||'')+'</p>';
}
async function loadMoonCalendar(force=false){
 if(!moonUI.month)moonUI.month=state.transit?.date?.slice(0,7)||new Date().toISOString().slice(0,7);
 const key=[moonUI.month,skyUI.timezone,skyUI.zodiac].join('|');if(!force&&moonUI.key===key&&moonUI.data)return;
 const request=++moonUI.request;moonUI.loading=true;moonUI.error='';if(moonUI.key!==key)moonUI.data=null;if(state.page==='cosmos')render();
 try{const [year,month]=moonUI.month.split('-');const data=await api('/astrology/moon-calendar?'+new URLSearchParams({year,month,timezone:skyUI.timezone,zodiac:skyUI.zodiac}));if(request!==moonUI.request)return;moonUI.data=data;moonUI.key=key;}
 catch(ex){if(request!==moonUI.request)return;moonUI.data=null;moonUI.error='Unable to load Moon calendar: '+ex.message}
 moonUI.loading=false;if(state.page==='cosmos')render();
}
function changeMoonMonth(step){const [y,m]=moonUI.month.split('-').map(Number);const date=new Date(Date.UTC(y,m-1+step,1));const value=date.toISOString().slice(0,7);if(value<'1900-01'||value>'2100-12')return;moonUI.month=value;moonUI.pinned=true;moonUI.selectedDate='';loadMoonCalendar();}
function dailySkyPage(){const d=state.transit;
 const today=new Date().toLocaleDateString(undefined,{timeZone:skyUI.timezone,dateStyle:'full'});
 const view=d?(state.cosmosView||'today'):'today';
 let out='<div class="cosmos-page">'+heading('Cosmos & Transits 🌙','The current Moon phase, Moon sign and planetary positions.');
 if(d)out+=pageChoices('Cosmos sections','cosmos-view',view,[['today','Today’s sky'],['planets','Planets'],['calendar','Moon calendar']]);
 out+='<section class="cosmos-overview section-content" '+(view==='today'?'':'hidden')+
  ' aria-labelledby="cosmos-today-title"><div class="cosmos-today">'+
  '<h2 id="cosmos-today-title">Daily Moon & Planetary Alignments</h2><p>Today: <b>'+e(today)+'</b></p>'+
  '<p>The sky updates automatically for your timezone.</p>'+
  btn(skyUI.loading?'Loading current sky…':'Refresh current sky','get-transit','',skyUI.loading?'disabled':'')+
  (skyUI.error?notice(skyUI.error,'error'):'')+'</div>';
 if(d)out+=cosmosMoon(d);
 out+='</section>';
 if(d)out+='<div class="section-content" '+(view==='planets'?'':'hidden')+'>'+cosmosPlacements(d.planets)+'</div>'+
  '<div class="cosmos-calendar section-content" '+(view==='calendar'?'':'hidden')+'>'+moonCalendar()+'</div>';
 return out+'<div class="cosmos-actions">'+btn('Create my birth chart','tool:natal')+' '+
  btn('Explore astrology tools','nav:explore','cream')+'</div></div>';
}
function cosmosMoon(sky){
 const moon=sky.planets.find(p=>p.planet==='Moon');
 const updated=new Date(sky.as_of).toLocaleString(undefined,{timeZone:sky.timezone,dateStyle:'long',timeStyle:'short'});
 const nextPhaseAt=new Date(sky.moon.next_phase_at).toLocaleString();
 return '<div class="cosmos-moon moon-detail"><div class="cosmos-moon-portrait" aria-hidden="true">'+
  (sky.moon.image_svg||'')+'</div><div class="cosmos-moon-copy">'+
  '<h2>'+e(sky.moon_phase)+'</h2><p>'+sky.illumination_percent+'% illuminated · '+(sky.moon.waxing?'Waxing':'Waning')+'</p>'+
  (moon?'<p class="current-moon-sign"><b>Moon in '+e(moon.sign)+'</b> · '+e(moon.degree_formatted||moon.formatted)+'</p>':'')+
  '<div class="cosmos-moon-dates"><p>Updated '+e(updated)+'</p><p>Next '+e(sky.moon.next_phase)+': '+e(nextPhaseAt)+'</p></div></div></div>';
}
function cosmosPlacements(planets){
 return '<section class="cosmos-placements" aria-labelledby="cosmos-placements-title">'+
  '<h2 id="cosmos-placements-title">Current planetary placements</h2><ul class="cosmos-planet-list" role="list">'+
  planets.map(planet=>'<li class="cosmos-planet"><span class="cosmos-planet-symbol" aria-hidden="true">'+e(planet.glyph)+'</span>'+
   '<div class="cosmos-planet-copy"><h3>'+e(planet.planet)+'</h3><p>'+e(planet.planet)+' in '+e(planet.sign)+'</p></div>'+
   '<div class="cosmos-planet-status"><p>'+e(planet.degree_formatted||planet.formatted)+'</p>'+
   '<span class="cosmos-motion'+(planet.retrograde?' cosmos-motion-retrograde':'')+'">'+e(planet.motion)+'</span></div></li>').join('')+
  '</ul></section>';
}
async function fetchDailySky(){const request=++skyUI.request;skyUI.loading=true;skyUI.error='';if(state.page==='cosmos')render();
 try{const data=await api('/astrology/daily-transits?'+new URLSearchParams({timezone:skyUI.timezone,zodiac:'tropical'}));if(request!==skyUI.request)return;delete data.forecast;delete data.selected_sign;state.transit=data;skyUI.lastFetch=Date.now();if(!moonUI.pinned)moonUI.month=data.date.slice(0,7);loadMoonCalendar();}
 catch(ex){if(request!==skyUI.request)return;state.transit=null;skyUI.error='Unable to load the current sky: '+ex.message;}
 skyUI.loading=false;if(state.page==='cosmos')render();}
function refreshSkyIfNeeded(force=false){if(typeof state==='undefined')return;if(state.page==='cosmos'&&!skyUI.loading&&(force||!state.transit||Date.now()-skyUI.lastFetch>60000))fetchDailySky();}
function updateBirthField(ev){const key=ev.target.dataset?.birthKey;if(key){const previous=birthFormState[key];birthFormState[key]=ev.target.value;if(key==='country'&&previous!==ev.target.value){birthFormState.region='';birthLocations.regions=[];birthLocations.cities=[];}if(['date','hour','minute','timezone'].includes(key))birthFormState.fold='';if(['city','country','region'].includes(key)){birthFormState.place=null;birthFormState.places=[];birthFormState.fold='';const results=document.querySelector('#birth-place-results');if(results)results.innerHTML='';}}}
document.addEventListener('input',updateBirthField);
document.addEventListener('input',ev=>{if(ev.target.id==='asteroid-query')asteroidUI.query=ev.target.value});
document.addEventListener('change',updateBirthField);
document.addEventListener('change',ev=>{const id=ev.target.id;
 if(['birth-country','birth-region'].includes(id)){state.result=null;loadBirthDropdowns(true)}
 if(id==='birth-city-select'){birthFormState.place=birthLocations.cities.find(p=>p.place_id===ev.target.value)||null;birthFormState.manual=false;birthFormState.fold='';state.result=null;render()}
 if(id==='birth-manual'){birthFormState.manual=ev.target.checked;birthFormState.fold='';state.result=null;render();loadBirthDropdowns(true)}
 if(id==='current-sky-zodiac'){birthSky.zodiac=ev.target.value;birthSky.data=null;loadCurrentBirthSky()}
 if(id==='asteroid-sort'){birthFormState.asteroidSort=ev.target.value;render()}
 if(id==='asteroid-aspects')birthFormState.aspectMode=ev.target.value;
 if(id==='asteroid-add'&&ev.target.value){const value=Number(ev.target.value);if(birthFormState.asteroids.length>=10){state.error='Choose up to 10 asteroids.';render();return}if(!birthFormState.asteroids.includes(value))birthFormState.asteroids.push(value);state.error='';state.result=null;render()}
if(id==='report-zodiac'){birthFormState.zodiac=ev.target.value;calculateBirth();}if(id==='birth-zodiac')birthFormState.zodiac=ev.target.value;if(id==='birth-houses')birthFormState.houses=ev.target.value;if(id==='birth-rulership')birthFormState.rulership=ev.target.value;if(id==='birth-fold')birthFormState.fold=ev.target.value;if(id==='astro-focus')birthFormState.astroFocus=ev.target.value;
 if(id==='moon-month'&&/^\d{4}-\d{2}$/.test(ev.target.value)){moonUI.month=ev.target.value;moonUI.pinned=true;moonUI.selectedDate='';loadMoonCalendar();}
 if(id==='sky-date')moonUI.pinned=false;
});
document.addEventListener('click',ev=>{const b=ev.target.closest('[data-action]');if(!b)return;const a=b.dataset.action;
 if(a==='asteroid-search'){ev.preventDefault();loadAsteroidCatalog(true)}
 if(a==='asteroid-next'){ev.preventDefault();loadAsteroidCatalog(true,asteroidUI.offset+100)}
 if(a==='asteroid-prev'){ev.preventDefault();loadAsteroidCatalog(true,Math.max(0,asteroidUI.offset-100))}
 if(a==='asteroid-remove'){birthFormState.asteroids=birthFormState.asteroids.filter(id=>id!==Number(b.dataset.asteroidId));state.error='';state.result=null;render()}
 if(a==='birth-search'){ev.preventDefault();searchBirthCity()}
 if(a==='birth-place'){ev.preventDefault();birthFormState.place=birthFormState.places.find(p=>p.place_id===b.dataset.placeId);birthFormState.places=[];birthFormState.fold='';render()}
 if(a==='moon-prev-year'){ev.preventDefault();changeMoonMonth(-12)}
 if(a==='moon-next-year'){ev.preventDefault();changeMoonMonth(12)}
 if(a==='moon-prev'){ev.preventDefault();changeMoonMonth(-1)}
 if(a==='moon-next'){ev.preventDefault();changeMoonMonth(1)}
 if(a==='moon-retry'){ev.preventDefault();loadMoonCalendar(true)}
 if(a==='moon-day'){ev.preventDefault();moonUI.selectedDate=b.dataset.date;moonUI.pinned=true;render();}
 if(a==='print-chart')window.print();});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')refreshSkyIfNeeded(true)});
window.addEventListener('focus',()=>refreshSkyIfNeeded(true));
window.addEventListener('hashchange',()=>{if(typeof state!=='undefined'&&location.hash==='#cosmos')setTimeout(()=>refreshSkyIfNeeded(true),0)});
if(typeof setInterval!=='undefined')setInterval(()=>{if(typeof state!=='undefined')refreshSkyIfNeeded()},60000);
const asteroidUI={catalog:[],records:{},total:0,offset:0,more:false,query:'',loading:false,error:'',loaded:false};
async function loadAsteroidCatalog(force=false,offset=0){if((asteroidUI.loaded&&!force)||asteroidUI.loading)return;asteroidUI.loading=true;asteroidUI.error='';
 try{const data=await api('/astrology/asteroids?'+new URLSearchParams({query:asteroidUI.query,offset:String(offset)}),{timeoutMs:30000});asteroidUI.catalog=data.asteroids;asteroidUI.total=data.total;asteroidUI.offset=offset;asteroidUI.more=data.has_more;asteroidUI.loaded=true;(data.defaults||[]).concat(data.asteroids).forEach(a=>asteroidUI.records[a.id]=a)}catch(ex){asteroidUI.error=ex.message;asteroidUI.loaded=true}asteroidUI.loading=false;if(state.tool==='asteroids')render();
}
function asteroidOptions(){const b=birthFormState;const items=[...asteroidUI.catalog];if(b.asteroidSort==='name')items.sort((a,b)=>a.name.localeCompare(b.name));if(b.asteroidSort==='group')items.sort((a,b)=>a.group.localeCompare(b.group)||a.id-b.id);
 return '<fieldset class="asteroid-picker"><legend>Select asteroids (up to 10)</legend><p>Search the full NASA/JPL numbered-asteroid catalog by name or number. The four major asteroids are defaults, not the complete list.</p><div class="controls"><label class="field">Find an asteroid<input id="asteroid-query" type="search" value="'+e(asteroidUI.query)+'" placeholder="Try Eros, Psyche, Eris, or a catalog number"></label>'+btn(asteroidUI.loading?'Searching…':'Search asteroids','asteroid-search','cream',asteroidUI.loading?'disabled':'')+'</div><p>'+Number(asteroidUI.total).toLocaleString()+' catalog matches · '+b.asteroids.length+' / 10 selected</p><label class="field">Add an asteroid<select id="asteroid-add"><option value="">Choose from the catalog</option>'+items.map(a=>'<option value="'+a.id+'" '+(b.asteroids.includes(a.id)?'disabled':'')+'>'+e(a.name)+' ('+a.id+')'+(b.asteroids.includes(a.id)?' — selected':'')+'</option>').join('')+'</select></label><div class="chips">'+b.asteroids.map(id=>'<button class="chip" data-action="asteroid-remove" data-asteroid-id="'+id+'" aria-label="Remove '+e(asteroidUI.records[id]?.name||String(id))+'">'+e(asteroidUI.records[id]?.name||String(id))+' ×</button>').join('')+'</div><div class="controls">'+(asteroidUI.offset?btn('Previous 100','asteroid-prev','cream'):'')+(asteroidUI.more?btn('Next 100','asteroid-next','cream'):'')+selector('Sort dropdown','asteroid-sort',['group','name','number'],b.asteroidSort,{group:'Thematic groups',name:'Alphabetical',number:'Catalog number'})+selector('Asteroid aspects','asteroid-aspects',['major','hide'],b.aspectMode,{major:'Show major aspects',hide:'Hide aspects'})+'</div><p class="muted">Positions use NASA/JPL Horizons. Only target IDs and your UTC birth instant are sent to JPL; your name and birthplace are not.</p>'+(asteroidUI.error?notice(asteroidUI.error,'error'):'')+'</fieldset>';
}
function asteroidReport(o){return '<article class="glass asteroid-report birth-report"><h2>Asteroids in your natal chart</h2><p>'+e(o.location.label)+' · '+e(birthLocalLabel(o))+'<br>'+e(o.zodiac_label)+' · '+e(houseLabels[o.house_system])+' houses</p><div class="chart-wheel">'+o.wheel_svg+'</div><h2>Your selected asteroids</h2><div class="reference-grid">'+o.asteroids.map(a=>'<section class="glass"><h3>'+e(a.glyph+' '+a.name)+'</h3><p><b>'+symbolicPosition(a)+' · House '+a.house+' · '+e(a.motion)+'</b></p>'+a.paragraphs.map(p=>'<p>'+e(p)+'</p>').join('')+'</section>').join('')+'</div>'+(o.aspect_mode==='major'?'<h2>Major asteroid aspects</h2>'+(o.asteroid_aspects.length?o.asteroid_aspects.map(a=>'<section class="glass"><h3>'+aspectLine(a)+'</h3><p>'+e(a.description)+'</p></section>').join(''):'<p>No major aspects within the selected orbs.</p>'):'')+'<p>'+e(o.ephemeris_source)+'</p><p>'+e(o.ephemeris_note)+'</p><a class="btn" href="https://ssd.jpl.nasa.gov/horizons/" target="_blank" rel="noopener noreferrer">Ephemeris source</a> '+btn('Print / save asteroid report','print-chart','cream')+'</article>'}
