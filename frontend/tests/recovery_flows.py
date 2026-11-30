"""A failed Tarot startup must not disable independent tools or birthplace retry."""
import json


def exercise_recovery(context,base):
 page=context.new_page()
 page.set_viewport_size({'width':390,'height':844})
 errors=[];page.on('pageerror',lambda error:errors.append(str(error)))
 page.route('**/api/tarot/cards',lambda route:route.fulfill(status=503,content_type='application/json',body='{"detail":"Temporary catalog outage"}'))
 page.goto(base+'/#explore/life',wait_until='networkidle')
 assert page.evaluate('state.online') is False
 for tool in ['life','bazi','love']:
  page.evaluate('(tool)=>transition("explore",tool)',tool)
  if tool!='love':page.locator('#birth-date').fill('1977-09-09')
  page.locator('[data-action="tool-run"]').click()
  page.wait_for_function('state.result!==null||state.error!==""')
  assert not page.evaluate('state.error'),tool
  assert page.evaluate('state.result!==null'),tool
 assert page.evaluate('state.online') is False
 # The first two country requests exhaust the bounded GET retry. Explicit retry recovers.
 attempts=[]
 def countries(route):
  attempts.append(1)
  if len(attempts)<=2:route.fulfill(status=503,content_type='application/json',body='{"detail":"Directory unavailable"}')
  else:route.continue_()
 page.route('**/api/astrology/locations/countries',countries)
 page.evaluate('transition("explore","moon")')
 page.wait_for_function('!birthLocations.loading&&birthLocations.error!==""')
 assert len(attempts)==2
 page.locator('#birth-date').fill('1977-09-09')
 page.locator('[data-action="birth-search"]').click()
 page.wait_for_selector('#birth-country option[value="US"]',state='attached')
 assert page.locator('#birth-date').input_value()=='1977-09-09'
 assert 'birth moment' in page.locator('.natal-moon-explanation').inner_text()
 page.evaluate('transition("explore","rituals")')
 page.locator('#ritual-country-query').fill('Japan')
 assert page.locator('.sv-ritual-country').count()==1
 assert page.locator('.sv-ritual-country').inner_text().startswith('Japan')
 page.locator('#ritual-country-query').fill('<unlisted>')
 assert 'No matching countries' in page.locator('.sv-ritual-countries').inner_text()
 assert page.locator('.sv-ritual-countries script').count()==0
 page.locator('#ritual-country-query').fill('')
 assert page.locator('.sv-ritual-country').count()>1
 page.evaluate('transition("explore","sound")')
 assert 'sound-sanctuary.webp' in page.evaluate('getComputedStyle(document.body).backgroundImage')
 assert 'hertz (Hz)' in page.locator('.sound-explanation').inner_text()
 for width in [320,375,390,430,1440]:
  page.set_viewport_size({'width':width,'height':900})
  assert not page.evaluate('document.documentElement.scrollWidth>innerWidth'),width
  page.locator('[data-action="audio-stop"]').scroll_into_view_if_needed()
  if width<960:
   assert page.locator('[data-action="audio-stop"]').bounding_box()['y']<page.locator('.bottomdock').bounding_box()['y']
 page.screenshot(path='/tmp/sv-sound-mobile.png',full_page=True)
 page.evaluate('transition("home")')
 assert 'sound-sanctuary.webp' not in page.evaluate('getComputedStyle(document.body).backgroundImage')
 assert not errors,errors
 page.close()
 print(json.dumps({'startup_recovery':'Life Path, BaZi and Love work despite Tarot outage','birth_directory':'bounded retry plus explicit recovery preserve entered date','world_library':'typed country search and empty-state handling','sound':'scoped artwork, readable explanation and 5 viewport widths'}))


if __name__=='__main__':
 import browser_flows
 from playwright.sync_api import sync_playwright
 import os
 def exercise(base,screenshots):
  with sync_playwright() as playwright:
   browser=playwright.chromium.launch(executable_path=os.getenv('BROWSER_EXECUTABLE','/usr/bin/chromium'),headless=True,args=['--no-sandbox'])
   context=browser.new_context()
   exercise_recovery(context,base)
   browser.close()
 browser_flows.exercise=exercise
 browser_flows.main()
