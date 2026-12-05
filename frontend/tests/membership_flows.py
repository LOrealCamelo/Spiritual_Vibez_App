"""Customer and owner flows against an isolated, enforced membership backend."""
import os
import sys
import tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
import browser_flows


def exercise(base, screenshots):
 with sync_playwright() as playwright:
  browser=playwright.chromium.launch(executable_path=os.getenv('BROWSER_EXECUTABLE','/usr/bin/chromium'),headless=True,args=['--no-sandbox'])
  owner=browser.new_page(viewport={'width':1440,'height':1000})
  errors=[];owner.on('pageerror',lambda error:errors.append(str(error)))
  owner.goto(base+'/#login',wait_until='networkidle')
  def login(page,email):
   form=page.locator('[data-member-form="login"]');form.locator('[name="email"]').fill(email);form.locator('[name="password"]').fill('cloud garden test password 88');form.get_by_role('button',name='Log in',exact=True).click();page.wait_for_function("Membership.user && !document.querySelector('[data-member-form=login]')")
  login(owner,'owner@example.test')
  assert owner.get_by_role('heading',name='Owner dashboard').count()==1
  assert owner.locator('[data-member-form="gift"] select option').all_text_contents()==['1 month access','1 year access','Lifetime access']
  customer=browser.new_context(viewport={'width':390,'height':844}).new_page()
  customer.on('pageerror',lambda error:errors.append(str(error)))
  customer.goto(base+'/#checkout',wait_until='networkidle')
  assert customer.locator('[data-member-form="register"]').count()==0
  one_time=customer.get_by_role('region',name='One-time payment')
  assert 'One month of access for $5.99 USD. No automatic renewal.' in one_time.inner_text()
  assert one_time.get_by_role('button',name='Venmo',exact=True).is_visible()
  one_time.get_by_role('button',name='Cash App',exact=True).click()
  assert customer.get_by_role('heading',name='Pay with Cash App',exact=True).is_visible()
  form=customer.locator('[data-member-form="register"]');form.locator('[name="email"]').fill('buyer@example.test');form.locator('[name="password"]').fill('cloud garden test password 88');form.get_by_role('button',name='Create account').click()
  customer.wait_for_selector('[data-member-form="payment"]')
  assert customer.locator('[data-member-form="login"]').count()==0
  assert not customer.evaluate('Membership.user.active')
  assert customer.evaluate('location.hash')=='#checkout'
  assert customer.locator('[data-member-form="redeem"]').is_visible()
  assert customer.locator('[data-member-action="export"],[data-member-action="logout"]').count()==0
  assert one_time.get_by_role('link',name='Open Cash App').get_attribute('href')=='https://cash.app/$lvcenterprise'
  form=customer.locator('[data-member-form="payment"]');form.locator('[name="handle"]').fill('$testbuyer');form.get_by_role('button',name='Submit payment for verification').click()
  customer.wait_for_function('document.body.innerText.includes("Access begins only after")')
  assert not customer.evaluate('Membership.user.active')
  owner.locator('[data-member-action="admin"]').click();owner.wait_for_selector('[data-member-action^="approve:"]')
  receipt={'amount':'5.99','reference':'TEST-VERIFIED-RECEIPT'}
  owner.on('dialog',lambda dialog:dialog.accept(receipt['amount'] if 'amount in USD' in dialog.message else receipt['reference']))
  owner.locator('[data-member-action^="approve:"]').click();owner.wait_for_function('document.body.innerText.includes("Request reviewed")')
  customer.locator('[data-member-action="refresh"]').click();customer.wait_for_function('Membership.user.active===true')
  for plan,amount,reference in [('year','45.00','TEST-YEAR-RECEIPT'),('lifetime','60.00','TEST-LIFETIME-RECEIPT')]:
   previous=customer.evaluate('Membership.user.expires')
   customer.locator(f'[data-member-plan][value="{plan}"]').check()
   duration='One year' if plan=='year' else 'Lifetime'
   assert f'{duration} of access for ${amount} USD. No automatic renewal.' in one_time.inner_text()
   one_time.get_by_role('button',name='Venmo',exact=True).click()
   form=customer.locator('[data-member-form="payment"]')
   assert amount in customer.locator('#checkout-manual-title').inner_text()
   assert 'Save $26.88' in customer.locator('.checkout-plans').inner_text()
   assert one_time.get_by_role('link',name='Open Venmo').get_attribute('href')=='https://venmo.com/lvcenterprise'
   form.locator('[name="handle"]').fill('@testbuyer')
   form.get_by_role('button',name='Submit payment for verification').click()
   customer.wait_for_function('document.body.innerText.includes("Access begins only after")')
   receipt.update(amount=amount,reference=reference)
   owner.locator('[data-member-action="admin"]').click();owner.wait_for_selector('[data-member-action^="approve:"]')
   pending=owner.locator('.membership-admin article').filter(has=owner.locator('[data-member-action^="approve:"]')).first
   assert amount in pending.inner_text()
   pending.locator('[data-member-action^="approve:"]').click()
   owner.wait_for_function('document.body.innerText.includes("Request reviewed")')
   customer.locator('[data-member-action="refresh"]').click()
   if plan=='year':
    customer.wait_for_function('Membership.user.expires>'+str(previous+364*86400))
   else:
    customer.wait_for_function('Membership.user.lifetime===1')
    customer.wait_for_selector('[data-member-form="payment"]',state='detached')
    assert customer.locator('[data-member-form="payment"]').count()==0

  customer.locator('[data-member-action="close"]').click() if customer.locator('[data-member-action="close"]').count() else None
  for width in [320,375,390,430,1440]:
   customer.set_viewport_size({'width':width,'height':900});customer.evaluate('transition("home")');assert customer.locator('.home-feature').count()==6
   assert not customer.evaluate('document.documentElement.scrollWidth>innerWidth'),width
  assert customer.locator('#home-membership').count()==0
  customer.get_by_role('button',name='Account',exact=True).click()
  customer.locator('[data-member-action="close"]').click()
  customer.locator('.topbar .nav [data-action="nav:explore"]').click()
  assert customer.locator('body').get_attribute('data-page')=='explore'
  customer.evaluate('transition("explore","love")')
  customer.wait_for_selector('#love-city-query')
  assert customer.locator('.love-experience').count()==1
  for select in customer.locator('.love-question select').all():select.select_option('0')
  customer.locator('[data-love=analyze]').click();customer.locator('[data-love=save]').click()
  assert 'Our connection reflections' in customer.evaluate('Membership.storage.getItem("sv_private_journal")')
  assert 'Our connection reflections' not in (customer.evaluate('localStorage.getItem("sv_private_journal")') or '')
  customer.set_viewport_size({'width':390,'height':844});customer.evaluate('transition("explore","metadata")');assert customer.locator('#metadata-name').is_visible()
  customer.get_by_role('button',name='Account',exact=True).click()
  customer.evaluate('Membership.storage.setItem("sv_private_journal", JSON.stringify([{title:"Private buyer note",text:"Keep this safe"}]))')
  form=owner.locator('[data-member-form="gift"]');form.locator('[name="kind"]').select_option('lifetime');form.get_by_role('button',name='Generate new gift code').click();owner.wait_for_selector('.membership-secret');code=owner.locator('.membership-secret').inner_text()
  form=customer.locator('[data-member-form="redeem"]');form.locator('[name="code"]').fill(code);form.get_by_role('button',name='Redeem code').click();customer.wait_for_function('Membership.user.lifetime===1')
  customer.locator('[data-member-action="logout"]').click();customer.wait_for_function('typeof Membership!=="undefined" && Membership.user===null');customer.wait_for_load_state('networkidle')
  assert customer.evaluate('sessionStorage.getItem("sv_session")') is None
  customer.get_by_role('button',name='Account',exact=True).click();login(customer,'buyer@example.test')
  assert 'Keep this safe' in customer.evaluate('Membership.storage.getItem("sv_private_journal")')
  form=owner.locator('[data-member-form="gift"]')
  form.locator('[name="kind"]').select_option('year')
  form.get_by_role('button',name='Generate new gift code').click()
  owner.wait_for_function('(old)=>document.querySelector(".membership-secret")?.textContent!==old',arg=code)
  guest_code=owner.locator('.membership-secret').inner_text()
  guest=browser.new_page(viewport={'width':390,'height':844})
  guest.goto(base+'/#checkout',wait_until='networkidle')
  guest.get_by_role('button',name='Redeem an access code',exact=True).click()
  form=guest.locator('[data-member-form="register"]')
  form.locator('[name="email"]').fill('gift-buyer@example.test');form.locator('[name="password"]').fill('cloud garden test password 88')
  form.get_by_role('button',name='Create account').click()
  guest.wait_for_selector('[data-member-form=redeem]')
  assert guest.locator('[data-member-form=login],#membership-paypal-button').count()==0
  assert guest.evaluate('location.hash')=='#checkout'
  form=guest.locator('[data-member-form="redeem"]');form.locator('[name="code"]').fill(guest_code)
  form.get_by_role('button',name='Redeem code').click()
  guest.wait_for_function('Membership.user.active===true')
  assert guest.evaluate('!Membership.user.lifetime && Membership.user.expires * 1000 - Date.now() >= 364 * 86400000')
  guest.get_by_role('link',name='Open your tools').click()
  assert guest.locator('body').get_attribute('data-page')=='explore'
  guest.close()
  returning=browser.new_page(viewport={'width':390,'height':844})
  returning.goto(base+'/#checkout',wait_until='networkidle')
  returning.get_by_role('button',name='Already have access? Log in',exact=True).click()
  login(returning,'gift-buyer@example.test')
  returning.get_by_role('link',name='Open your tools').click()
  assert returning.locator('body').get_attribute('data-page')=='explore'
  returning.close()
  screenshots.mkdir(parents=True,exist_ok=True)
  for width in [320,390,1440]:
   customer.set_viewport_size({'width':width,'height':900});customer.screenshot(path=str(screenshots/f'account-{width}.png'),full_page=True)
  customer.goto(base+'/#sales',wait_until='networkidle')
  assert '$45.00' in customer.locator('.membership-sales').inner_text()
  assert '$60.00' in customer.locator('.membership-sales').inner_text()
  assert '$26.88' in customer.locator('.membership-sales').inner_text()
  assert not errors,errors
  browser.close()
  print('PASS: inline Cash App signup, all three one-time plans on checkout, Venmo, exact-price owner approval, yearly extension, lifetime access, yearly gift redemption, private saves, logout and responsive paid tools.')


if __name__=='__main__':
 with tempfile.TemporaryDirectory(prefix='sv-membership-browser-') as temporary:
  os.environ.update(MEMBERSHIP_REQUIRED='true',MEMBERSHIP_DB_PATH=str(Path(temporary)/'members.db'),MEMBERSHIP_USER_DATA_DIR=str(Path(temporary)/'users'),MEMBERSHIP_PUBLIC_URL='https://example.test',MEMBERSHIP_SUPPORT_EMAIL='owner@example.test')
  from backend.services import memberships as m
  with m.database() as db:db.execute('INSERT INTO members(email,password,admin,created) VALUES(?,?,1,?)',('owner@example.test',m.password_hash('cloud garden test password 88'),m.now()))
  browser_flows.exercise=exercise
  browser_flows.main()
