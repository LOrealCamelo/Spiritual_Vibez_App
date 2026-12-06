"""Connected browser checks for every tool route, illustrated actions and desktop/phone layouts.

Run after installing frontend/tests/requirements.txt. Uses an installed Chrome or
Chromium; starts FastAPI with a temporary database unless --base-url is supplied.
"""
import argparse
import json
import os
import shutil
import socket
import subprocess
import sys
import tempfile
import time
import urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright
from share_flows import exercise_sharing
from homepage_flows import exercise_homepage
from icon_flows import exercise_icons
from portal_flows import exercise_portal
from audit_flows import exercise_audit
from recovery_flows import exercise_recovery


def assert_clear_surfaces(page):
 """Inspect computed colors, so a more-specific legacy selector cannot slip by."""
 issues=page.locator('.fresh-panel,.tooltile,.listbutton,.glass,.reading-board,.result:not(.birth-report),.result:not(.birth-report) .result-item,.btn,.chip,.deck-card,.bottomdock,.nav,.fresh-filter,.vibe-target').evaluate_all('''(nodes)=>nodes.flatMap(n=>{
  const s=getComputedStyle(n);if(s.display==='none')return [];
  const colors=(s.backgroundColor+' '+s.backgroundImage).match(/rgba?\\([^)]+\\)/g)||[];
  const opaque=colors.some(c=>{const parts=c.slice(c.indexOf('(')+1,-1).split(',');return parts.length<4||Number(parts[3])>.3});
  return opaque||s.backdropFilter.includes('blur(')?[{label:n.getAttribute('aria-label')||n.textContent.trim().slice(0,60),classes:n.className,background:s.backgroundImage,color:s.backgroundColor}]:[];
 })''')
 assert not issues,issues


def choose_birth_city(page):
 page.wait_for_selector('#birth-country option[value="US"]',state='attached')
 page.locator('#birth-country').select_option('US')
 page.wait_for_selector('#birth-region option[value="NY"]',state='attached')
 page.locator('#birth-region').select_option('NY')
 page.wait_for_function('birthLocations.key.includes("US|NY|")&&!birthLocations.loading')
 page.locator('#birth-city').fill('Utica');page.locator('[data-action="birth-search"]').click()
 page.wait_for_selector('#birth-city-select option[value="5142056"]',state='attached')
 page.locator('#birth-city-select').select_option('5142056')
 assert 'America/New_York' in page.locator('#birth-place-results').inner_text()


def exercise(base_url, screenshots):
 browser_path=os.environ.get('BROWSER_EXECUTABLE') or shutil.which('google-chrome') or shutil.which('chromium')
 if not browser_path:raise RuntimeError('Install Chrome/Chromium or set BROWSER_EXECUTABLE')
 screenshots.mkdir(parents=True,exist_ok=True)
 for folder in ['web/desktop','web/phone']:(screenshots/folder).mkdir(parents=True,exist_ok=True)
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path=browser_path,headless=True,args=['--no-sandbox'])
  page=b.new_page(viewport={'width':1448,'height':1086})
  failures=[];requests=[];errors=[]
  page.on('response',lambda r: failures.append((r.url,r.status)) if '/api/' in r.url and r.status>=400 else None)
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(base_url,wait_until='networkidle')
  page.on('dialog',lambda d:d.accept())
  page.wait_for_function('state.online===true')
  exercise_icons(page,screenshots)
  exercise_homepage(page,screenshots)
  exercise_portal(page,screenshots)
  page.set_viewport_size({'width':1448,'height':1086})
  for title,spread_id in [('Reset Your Energy','reset-energy'),('Trust Your Gut','trust-your-gut'),('The Next Phase','stepping-into-new-timeline'),('Grounding','mindfulness-calm')]:
   page.evaluate('transition("spreads")')
   page.locator('[data-action="select-spread"][data-id="'+spread_id+'"]').first.click()
   assert page.evaluate('state.selected.id')==spread_id,(title,spread_id)
   page.get_by_role('button',name='← All spreads',exact=True).click()
  page.get_by_role('group',name='Spread library pages').get_by_role('button',name='Next →').click()
  assert page.locator('#spread-results .listbutton').count()==6
  assert 'Page 2' in page.locator('#spread-results [role=status]').inner_text()
  page.get_by_role('group',name='Spread library pages').get_by_role('button',name='← Previous').click()
  page.evaluate('transition("spreads")');page.get_by_role('button',name='Filter by Career',exact=True).click()
  assert page.locator('[data-action="vibe"][data-vibe="Career"]').get_attribute('aria-pressed')=='true'
  assert page.locator('[data-action="select-spread"][data-id="career-shift"]').count()==1
  page.get_by_role('button',name='Filter by All',exact=True).click()
  page.locator('.spread-search summary').click();page.locator('#spread-search').fill('career');page.locator('#spread-search').press('Backspace')
  assert page.locator('.spread-search').get_attribute('open') is not None
  assert page.locator('#spread-search').input_value()=='caree'
  page.locator('#spread-search').fill('');page.locator('.spread-search summary').click()
  for tool in ['natal','moon','bazi','houses','asteroids','astro','calendar','life','numbers','love','rituals','shadow','runes','pendulum','oracle']:
   page.evaluate('(tool)=>transition("explore",tool)',tool)
   if page.locator('#birth-date').count():page.locator('#birth-date').fill('1996-11-05')
   if tool=='rituals':
    assert page.locator('.sv-ritual-card').count()==6
    assert page.locator('.sv-ritual-bookshelf-art img').count()==1
    assert page.locator('.sv-ritual-country').count()>0
    page.locator('.sv-ritual-card summary').first.click()
    assert page.locator('.sv-ritual-card').first.get_attribute('open') is not None
    page.locator('[data-action="ritual-book-next"]').click()
    assert 'Page 2 of 3' in page.locator('#ritual-reader').inner_text()
    page.locator('[data-action="ritual-letter"][data-letter="Z"]').click()
    assert 'Zimbabwe' in page.locator('#sv-ritual-world').inner_text()
    assert page.locator('.ritual-search-original').count()==1
    page.screenshot(path=str(screenshots/'web/desktop/ritual-library-illustrated.png'),full_page=True)
    requests.append(tool);continue
   if tool=='shadow':
    assert page.locator('.shadow-journey').count()==1
    page.get_by_text('How to use this tool',exact=True).click()
    assert 'What is shadow work?' in page.locator('main').inner_text()
    requests.append(tool);continue
   if tool=='runes':
    assert page.locator('.rune-sanctuary').count()==1
    page.locator('.rune-history summary').click()
    assert '24 Elder Futhark' in page.locator('.rune-history').inner_text()
    page.locator('.rune-history summary').click()
    page.locator('[data-action="rune-layout"][data-layout="cross"]').click()
    page.locator('[data-action="rune-cast"]').click()
    page.wait_for_selector('.rune-result-head',timeout=10000)
    assert page.locator('.rune-bone').count()==5
    reading=page.evaluate('RuneCasting.getState().result')
    assert reading is not None and len(reading['cast'])==5
    assert len(set(x['rune']['name'] for x in reading['cast']))==5
    assert page.locator('.complete-reading-share [data-action="content-share"]').count()==1
    requests.append(tool);continue
   if tool=='houses':
    assert page.locator('.learning-reference .reference-grid').count()>0
    assert 'These are general house meanings' in page.locator('main').inner_text()
    assert page.locator('[data-action="tool-run"]').count()==0
    requests.append(tool);continue
   if tool in ['natal','moon','asteroids','astro']:
    page.locator('#birth-name').fill('Sample Mystic');page.locator('#birth-hour').select_option('02 PM');page.locator('#birth-minute').select_option('30')
    choose_birth_city(page)
    assert page.locator('#birth-lat').count()==0 and page.locator('#birth-lon').count()==0
    if tool=='natal':
     page.evaluate('window.scrollTo(0,0)');page.screenshot(path=str(screenshots/'web/desktop/birth-time-form.png'),full_page=True)
   if tool=='calendar':page.locator('#calendar-date').fill('2026-11-12')
   if tool=='asteroids':
    page.wait_for_function('asteroidUI.loaded&&!asteroidUI.loading')
    assert page.evaluate('asteroidUI.total')>10000
    page.locator('#asteroid-query').fill('1008');page.locator('[data-action="asteroid-search"]').click()
    page.wait_for_selector('#asteroid-add option[value="1008"]',state='attached')
    page.locator('#asteroid-add').select_option('1008')
    assert page.evaluate('birthFormState.asteroids.includes(1008)')
   if page.locator('#search').count():page.locator('#search').fill('clarity')
   page.locator('[data-action="tool-run"]').click()
   page.wait_for_function('state.result!==null||state.error!==""')
   error=page.evaluate('state.error');assert not error,(tool,error)
   if tool=='asteroids':
    assert len(page.evaluate('state.result.asteroids'))==5
    assert 'NASA/JPL Horizons' in page.locator('.asteroid-report').inner_text()
    page.locator('.asteroid-report').screenshot(path=str(screenshots/'web/desktop/asteroid-report.png'))
   if tool=='calendar':
    assert page.locator('.equinox-day').count()==28
    assert 'Month 9, Day 14' in page.locator('.equinox-calendar h2').inner_text()
    page.locator('.equinox-months [data-month="13"]').click();page.wait_for_function('state.result?.month_number===13')
    assert page.locator('.equinox-day').count()==28
    assert 'Year Day' in page.locator('.equinox-calendar').inner_text()
    page.screenshot(path=str(screenshots/'web/desktop/equinox-calendar.png'),full_page=True)
   if tool=='astro':
    assert page.locator('.astro-line').count()==40
    assert page.locator('.astro-crossing').count()>100
    assert 'three passes' in page.locator('.astro-guide h2').first.inner_text()
    page.locator('[data-action="astro-place"][data-place-index="0"]').click()
    assert 'Every line within 500 km' in page.locator('#astro-inspection').inner_text()
    page.locator('#astro-city-query').fill('Paris');page.locator('[data-action="astro-search"]').click()
    page.wait_for_selector('[data-action="astro-city"]')
    paris=page.locator('[data-action="astro-city"]').filter(has_text='France').first
    paris.click();assert 'France' in page.locator('#astro-inspection h3').inner_text()
    page.locator('.astro-crossing').first.dispatch_event('click')
    assert 'Crossing:' in page.locator('#astro-inspection h3').inner_text()
    assert page.locator('.astro-pin').count()==1
    assert len(page.evaluate('state.result.places'))==8
    page.locator('[data-action="astro-layer"][data-planet="Sun"]').click()
    page.locator('[data-action="astro-angle"][data-angle="IC"]').click()
    assert 'Sun' in page.locator('#astro-active-line').inner_text() and 'home' in page.locator('#astro-active-line').inner_text()
    assert page.locator('.astro-map g[data-planet="Venus"]').evaluate('(n)=>getComputedStyle(n).opacity')=='0.12'
    page.locator('[data-action="astro-zoom"][data-step="1"]').click()
    assert page.locator('.astro-map-canvas').evaluate('(n)=>n.style.width')=='150%'
    page.locator('[data-action="astro-zoom"][data-step="-1"]').click()
    page.locator('[data-action="astro-layer"][data-planet="All"]').click()
    page.locator('[data-action="astro-angle"][data-angle="All"]').click()
    page.locator('.astro-map').screenshot(path=str(screenshots/'web/desktop/astrocartography-map.png'))
    for phone in [320,390,430]:
     page.set_viewport_size({'width':phone,'height':844})
     assert not page.evaluate('document.documentElement.scrollWidth>innerWidth'),('astro map',phone)
    page.locator('.astro-map').screenshot(path=str(screenshots/'web/phone/astrocartography-map.png'))
    page.set_viewport_size({'width':1448,'height':1086})
   if tool in ['natal']:
    assert page.locator('.chart-wheel svg').count()==1
    assert page.evaluate('state.result.placements.length')==10 and page.evaluate('state.result.houses.length')==12
    assert page.evaluate('state.result.birth_utc')=='1996-11-05T19:30:00+00:00'
    assert page.locator('#birth-hour optgroup').count()==2
    assert page.locator('#birth-hour option').count()==25  # placeholder + 24 hours
    assert page.locator('#birth-hour optgroup').evaluate_all('(groups)=>groups.map(g=>g.label)')==['AM','PM']
    assert page.locator('#birth-hour optgroup').evaluate_all('(groups)=>groups.map(g=>g.children.length)')==[12,12]
    assert page.locator('#birth-minute option').count()==60
    pm=page.evaluate('state.result')
    page.get_by_role('button',name='Details',exact=True).click()
    assert not page.locator('.chart-wheel').is_visible()
    page.locator('#birth-hour').select_option('02 AM');page.locator('[data-action="tool-run"]').click()
    page.wait_for_function('state.result?.birth_utc==="1996-11-05T07:30:00+00:00"')
    am=page.evaluate('state.result')
    assert am['ascendant']!=pm['ascendant'] and am['houses']!=pm['houses']
    assert am['placements'][1]['longitude']!=pm['placements'][1]['longitude']
    assert 'AM' in page.locator('.birth-report>p').inner_text()
    for choice,utc in [('12 AM','05:30'),('12 PM','17:30'),('02 PM','19:30')]:
     page.get_by_role('button',name='Details',exact=True).click()
     page.locator('#birth-hour').select_option(choice);page.locator('[data-action="tool-run"]').click()
     page.wait_for_function('(utc)=>state.result?.birth_utc==="1996-11-05T"+utc+":00+00:00"',arg=utc)
    assert 'PM' in page.locator('.birth-report>p').inner_text()
    assert page.evaluate('state.result.houses.every(h=>h.ruler_placement&&Array.isArray(h.occupants))')
    assert page.evaluate('state.result.angles.length')==4
    assert page.locator('.birth-sidebar table').count()==3
    assert '☉' in page.locator('.birth-sidebar').inner_text() and '♏' in page.locator('.birth-sidebar').inner_text()
    assert page.locator('#report-zodiac').input_value()=='tropical'
    if tool=='natal':
     page.locator('.birth-report').scroll_into_view_if_needed();page.screenshot(path=str(screenshots/'web/desktop/birth-report-sidebar.png'))
     page.locator('.chart-wheel').screenshot(path=str(screenshots/'web/desktop/birth-chart.png'))
     page.pdf(path=str(screenshots/'web/desktop/birth-chart-report.pdf'),format='A4',print_background=True,margin={'top':'12mm','bottom':'12mm','left':'12mm','right':'12mm'})
     page.get_by_role('link',name='Houses',exact=True).click();assert page.locator('#chart-houses').is_visible()
     page.get_by_role('button',name='Details',exact=True).click()
     page.locator('#birth-rulership').select_option('traditional');page.locator('[data-action="tool-run"]').click();page.wait_for_function('state.result?.rulership==="traditional"')
     assert page.evaluate('state.result.houses[0].ruling_planet')=='Jupiter'
     before=page.evaluate('state.result.placements[0].longitude')
     page.locator('#report-zodiac').select_option('sidereal');page.wait_for_function('state.result?.zodiac==="sidereal"')
     assert before!=page.evaluate('state.result.placements[0].longitude')
   requests.append(tool)
  page.evaluate('transition("explore","store")')
  assert page.get_by_role('link',name='Visit my store ↗',exact=True).get_attribute('href')=='https://neurospicymystic.com/'
  assert page.locator('[data-action="tool-run"]').count()==0
  # Cycle is intentionally local and sound is synthesized locally.
  page.evaluate('transition("explore","cycle")');page.locator('#period-date').fill('2026-10-22');page.locator('[data-action="tool-run"]').click();assert page.locator('.result').count()==1
  page.evaluate('transition("learn")');page.get_by_role('button',name='Major Arcana',exact=True).click()
  first_card=page.locator('[data-action="card"]').first.get_attribute('data-card')
  page.get_by_role('group',name='Tarot card pages').get_by_role('button',name='Next →').click()
  assert page.locator('[data-action="card"]').count()==8
  assert page.locator('[data-action="card"]').first.get_attribute('data-card')!=first_card
  page.get_by_role('group',name='Tarot card pages').get_by_role('button',name='← Previous').click()
  page.locator('[data-action="card"]').first.click();assert page.locator('#selected-card').count()==1;assert page.locator('#selected-card img.tarot-image').count()==1
  page.locator('[data-action="learn-back"]').click();page.get_by_role('button',name='Quiz Me',exact=True).click();page.wait_for_selector('[data-action="quiz-answer"]');correct=page.evaluate('state.quiz.correct_answer');page.get_by_role('button',name=correct,exact=True).click();assert page.locator('.ok').count()==1
  page.evaluate('transition("spreads")');page.get_by_role('button',name='Randomize a Spread',exact=True).click()
  for index in range(page.locator('.slot').count()):
   page.locator('.slot').nth(index).click();page.wait_for_function('(n)=>Object.keys(state.drawn).length>=n',arg=index+1)
  assert page.locator('.slot.opened img.tarot-image').count()==page.locator('.slot').count()
  page.locator('img.tarot-image').evaluate_all('(imgs)=>imgs.forEach(i=>i.loading="eager")');page.wait_for_function('Array.from(document.querySelectorAll(".slot img")).every(i=>i.complete&&i.naturalWidth>0)')
  page.screenshot(path=str(screenshots/'web/desktop/tarot-reading.png'))
  page.locator('[data-action="interpret"]').click();page.wait_for_function('Boolean(state.reading)');page.locator('.complete-reading-share [data-action="content-journal"]').click();assert page.evaluate('JSON.parse(localStorage.getItem("sv_private_journal")).at(-1).text.includes(state.reading)')
  page.evaluate('transition("journal")');page.get_by_role('button',name="Today's Journal",exact=True).click();page.locator('#journal-text').fill('Connected flow verification');page.locator('[data-action="save-note"]').click();assert page.locator('#journal-text').input_value()=='Connected flow verification'
  page.get_by_role('button',name='New page',exact=True).click()
  paper=page.locator('canvas.journal-ink')
  paper.evaluate('(canvas)=>canvas.scrollIntoView({block:"center"})')
  paper.click(position={'x':60,'y':70})
  page.get_by_role('button',name='Save reflection',exact=True).click()
  assert page.evaluate('JSON.parse(localStorage.getItem("sv_private_journal")).at(-1).strokes.length')==1
  page.reload(wait_until='networkidle');page.wait_for_function('state.online===true')
  page.get_by_role('button',name='Saved Readings',exact=True).click()
  assert not page.locator('#journal-entry').is_visible()
  assert 'Connected flow verification' in page.locator('main').inner_text()
  page.get_by_role('button',name='Open handwritten page',exact=True).click()
  assert page.get_by_role('button',name='Undo',exact=True).is_enabled()
  page.get_by_role('button',name='Mood Check-In',exact=True).click();page.get_by_role('button',name='Log mood 😊').click();assert 'Latest check-in' in page.locator('main').inner_text()
  page.evaluate('transition("cosmos")');page.wait_for_function('state.transit!==null&&!skyUI.loading')
  page.get_by_role('button',name='Today’s sky',exact=True).click()
  assert page.evaluate('state.transit.planets.length')==10
  assert page.locator('.cosmos-overview').evaluate('(panel)=>getComputedStyle(panel).display')=='grid'
  page.get_by_role('button',name='Planets',exact=True).click()
  assert not page.locator('.cosmos-overview').is_visible()
  assert page.get_by_role('region',name='Current planetary placements').locator('.cosmos-planet').count()==10
  page.wait_for_function('moonUI.data!==null&&!moonUI.loading')
  page.get_by_role('button',name='Moon calendar',exact=True).click()
  page.locator('#moon-month').fill('2026-11');page.locator('#moon-month').dispatch_event('change');page.wait_for_function('moonUI.data?.month===11&&!moonUI.loading')
  assert page.locator('.moon-calendar-grid [data-action="moon-day"]').count()==30
  page.get_by_role('button',name='2026-11-09 New Moon',exact=True).click();page.wait_for_function('moonUI.selectedDate==="2026-11-09"&&!skyUI.loading')
  assert page.locator('.lunar-daily-table tbody tr').count()==30
  assert page.locator('.lunar-daily-table svg').count()==30
  assert page.locator('.moon-calendar-grid .moon-day-emoji svg').count()==30
  assert 'not established medical effects' in page.locator('.lunar-health-note').inner_text()
  assert 'At start of day' in page.locator('.lunar-daily-table').inner_text()
  page.locator('#moon-calendar').screenshot(path=str(screenshots/'web/desktop/moon-calendar.png'))
  page.set_viewport_size({'width':390,'height':844});page.locator('#moon-calendar').scroll_into_view_if_needed()
  assert not page.evaluate('document.documentElement.scrollWidth>innerWidth')
  page.screenshot(path=str(screenshots/'web/phone/moon-calendar.png'))
  page.set_viewport_size({'width':1448,'height':1086})
  page.get_by_role('button',name='Next year →',exact=True).click();page.wait_for_function('moonUI.data?.year===2027&&!moonUI.loading')
  page.get_by_role('button',name='← Previous year',exact=True).click();page.wait_for_function('moonUI.data?.year===2026&&!moonUI.loading')
  page.get_by_role('button',name='Next month →',exact=True).click();page.wait_for_function('moonUI.data?.month===12&&!moonUI.loading');assert page.locator('.moon-calendar-grid [data-action="moon-day"]').count()==31
  page.get_by_role('button',name='← Previous month',exact=True).click();page.wait_for_function('moonUI.data?.month===11&&!moonUI.loading')
  assert page.locator('#sky-date,#sky-zodiac,#transit-sign').count()==0
  page.get_by_role('button',name='Today’s sky',exact=True).click()
  page.locator('[data-action="get-transit"]').click()
  page.wait_for_function('state.transit?.date&&!skyUI.loading')
  assert page.evaluate('state.transit.date')==page.evaluate('new Date().toLocaleDateString("en-CA",{timeZone:skyUI.timezone})')
  assert page.locator('.current-moon-sign').inner_text().startswith('Moon in ')
  assert page.evaluate('state.transit.forecast===undefined&&state.transit.selected_sign===undefined')
  page.screenshot(path=str(screenshots/'web/desktop/daily-sky.png'))
  assert not failures,failures
  assert not errors,errors
  for width,height,label in [(1448,1086,'desktop'),(390,844,'mobile')]:
   page.set_viewport_size({'width':width,'height':height})
   for name in ['home','spreads','learn','journal','explore','cosmos']:
    page.evaluate('(name)=>{state.selected=null;state.learningModule=null;transition(name)}',name)
    page.locator('img').evaluate_all('(imgs)=>imgs.forEach(i=>i.loading="eager")');page.wait_for_function('Array.from(document.images).every(i=>i.complete&&i.naturalWidth>0)');page.evaluate('document.fonts.ready')
    assert not page.evaluate('document.documentElement.scrollWidth>innerWidth'),(label,name)
    if name=='home':
     assert 'optimized/cartoon_me_transparent1.webp' in page.locator('.brand.portrait-brand img').get_attribute('src')
     assert page.locator('.home-room-scene').evaluate('(n)=>getComputedStyle(n).backgroundImage.includes("optimized/home-mystic-room-arabic.webp")'),(label,name,'room backdrop')
     assert page.locator('.mystic-tarot-art').count()==1,(label,name,'new tarot artwork')
    else:
     assert 'scenes/home-guide.webp' in page.locator('.brand.portrait-brand img').get_attribute('src')
     backdrop={'cosmos':'cosmos-northern-lights.webp','explore':'scenes/explore.webp'}.get(name,'scenes/'+name+'.webp')
     assert page.evaluate('(file)=>getComputedStyle(document.body,"::before").backgroundImage.includes(file)',backdrop),(label,name,'scenic backdrop')
    if name not in ['cosmos','home']:assert page.locator('.fresh-panel').count()>0,(label,name)
    assert_clear_surfaces(page)
    assert page.locator('.bottomdock button').count()==6
    assert page.locator('.bottomdock [data-action="nav:explore"]').is_visible()==(label=='mobile')
    assert page.locator('.topbar .nav').is_visible()==(label=='desktop')
    if name=='home':
     assert page.locator('.scenic').count()==0
     assert page.locator('.brand-wordmark img').count()==1
     assert 'Daily spiritual tools' in page.locator('.mystic-copy').inner_text()
     assert page.locator('.home-feature').count()==6
    if name=='explore':
     assert page.locator('.explore-card').count()==19
     assert page.locator('.explore-card .panel-illustration img').count()==19
     assert page.locator('.tooltile .emoji,.explore-card .emoji').count()==0
     scenes=set()
     for group,tool in page.evaluate('Object.entries(tools).flatMap(([group,items])=>items.map(([id])=>[group,id]))'):
      page.get_by_role('group',name='Explore categories').get_by_role('button',name=group,exact=True).click()
      page.locator('[data-action="tool:'+tool+'"]').click();assert page.evaluate('state.tool')==tool
      scene=page.evaluate(r'''()=>[document.querySelector('main'),document.body].map(node=>getComputedStyle(node).backgroundImage)
       .concat(getComputedStyle(document.body,'::before').backgroundImage)
       .map(value=>value.match(/url\("([^"]+)"\)/)?.[1]).find(Boolean)''')
      assert scene and 'cosmos-night-sky.png' not in scene and scene not in scenes,(tool,scene)
      scenes.add(scene)
      page.get_by_role('button',name='← All features',exact=True).click()
    if name=='spreads':
     assert page.locator('.listbutton .glyph').count()==0
     assert page.locator('.listbutton .panel-illustration').count()==page.locator('.listbutton').count()
    assert page.locator('.fresh-panel,.glass,.listbutton,.bottomdock').evaluate_all('(nodes)=>nodes.every(n=>!getComputedStyle(n).backdropFilter.includes("blur"))'),(label,name,'frosted glass')
    # Returning from a tool renders new lazy images. Load that current DOM before
    # measuring source density, rather than inspecting pending image requests.
    page.locator('img').evaluate_all('(imgs)=>imgs.forEach(i=>i.loading="eager")')
    page.wait_for_function('Array.from(document.images).every(i=>i.complete&&i.naturalWidth>0)')
    assert page.locator('.panel-illustration img').evaluate_all('(imgs)=>imgs.every(i=>i.naturalWidth>=1200&&i.naturalWidth>=6*i.parentElement.clientWidth)'),(label,name,'illustration density')
    assert page.locator('.panel-copy').evaluate_all('(nodes)=>nodes.every(n=>n.getBoundingClientRect().right<=n.closest(".fresh-panel").getBoundingClientRect().right+1)'),(label,name,'clipped copy')
    page.screenshot(path=str(screenshots/'web'/('phone' if label=='mobile' else 'desktop')/f'{name}.png'),full_page=True)
    if name=='explore':page.screenshot(path=str(screenshots/'web'/('phone' if label=='mobile' else 'desktop')/'explore-viewport.png'))
  retina=b.new_context(viewport={'width':390,'height':844},device_scale_factor=3)
  retina_page=retina.new_page();retina_page.goto(base_url,wait_until='networkidle');retina_page.evaluate('document.fonts.ready')
  # Full-page verification includes lazy images below the phone viewport,
  # including the creator logo. Load them before waiting on every image.
  retina_page.locator('img').evaluate_all('(imgs)=>imgs.forEach(i=>i.loading="eager")')
  retina_page.wait_for_function('Array.from(document.images).every(i=>i.complete&&i.naturalWidth>0)')
  retina_page.locator('.home-feature-grid').screenshot(path=str(screenshots/'web/phone/panels-3x.png'))
  retina.close()
  page.set_viewport_size({'width':390,'height':844});page.evaluate('transition("explore","natal")')
  page.locator('#birth-name').fill('Sample Mystic');page.locator('#birth-date').fill('1996-11-05');page.locator('#birth-hour').select_option('02 PM');page.locator('#birth-minute').select_option('30')
  choose_birth_city(page)
  page.evaluate('window.scrollTo(0,0)');page.screenshot(path=str(screenshots/'web/phone/birth-time-form.png'),full_page=True)
  page.locator('[data-action="tool-run"]').click();page.wait_for_selector('.chart-wheel svg')
  assert not page.evaluate('document.documentElement.scrollWidth>innerWidth')
  page.locator('.chart-wheel').scroll_into_view_if_needed();page.screenshot(path=str(screenshots/'web/phone/birth-chart.png'))
  exercise_sharing(page,screenshots)
  exercise_audit(page,base_url)
  requests += ['store','cycle','sound','metadata']
  assert set(requests)==set(page.evaluate('allTools.map(t=>t[0])'))
  assert not failures,failures
  assert not errors,errors
  recovery_context=b.new_context()
  exercise_recovery(recovery_context,base_url)
  recovery_context.close()
  print(json.dumps({'passedTools':requests,'extraFlows':['cycle','learn module','quiz','complete spread','synthesis','save reading','journal note','mood','transits'],'apiErrors':failures,'jsErrors':errors}))
  b.close()


def main():
 parser=argparse.ArgumentParser()
 parser.add_argument('--base-url')
 parser.add_argument('--screenshots',type=Path,default=Path('work/browser-evidence'))
 args=parser.parse_args()
 if args.base_url:
  exercise(args.base_url,args.screenshots)
  return
 root=Path(__file__).resolve().parents[2]
 with tempfile.TemporaryDirectory(prefix='sv-browser-') as temporary:
  with socket.socket() as sock:
   sock.bind(('127.0.0.1',0));port=sock.getsockname()[1]
  base=f'http://127.0.0.1:{port}'
  env={**os.environ,'AURAMYSTIC_DB_PATH':str(Path(temporary)/'browser.db')}
  with open(Path(temporary)/'server.log','w+') as log:
   server=subprocess.Popen([sys.executable,'-m','uvicorn','backend.main:app','--host','127.0.0.1','--port',str(port),'--log-level','warning'],cwd=root,env=env,stdout=log,stderr=log)
   try:
    for _ in range(100):
     try:
      with urllib.request.urlopen(base+'/api/health',timeout=1):break
     except OSError:time.sleep(.1)
    else:
     log.seek(0);raise RuntimeError(log.read())
    exercise(base,args.screenshots)
   finally:
    server.terminate();server.wait(timeout=10)

if __name__=='__main__':main()
