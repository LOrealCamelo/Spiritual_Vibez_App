"""Real account UI and callback endpoints; provider SDKs/APIs are fixtures, no charges."""
import copy
import hashlib
import hmac
import json
import os
from pathlib import Path
import socket
import sys
import tempfile
import threading
import time
from datetime import datetime,timezone
from urllib.parse import parse_qs,urlencode

import httpx
import uvicorn
from playwright.sync_api import sync_playwright


def main():
 with tempfile.TemporaryDirectory(prefix='sv-online-browser-') as temp:
  os.environ.update(MEMBERSHIP_REQUIRED='true',MEMBERSHIP_DB_PATH=temp+'/members.db',MEMBERSHIP_USER_DATA_DIR=temp+'/users',
   AURAMYSTIC_DB_PATH=temp+'/legacy.db',MEMBERSHIP_PUBLIC_URL='https://example.test',MEMBERSHIP_SUPPORT_EMAIL='owner@example.test',
   STRIPE_CHECKOUT_ENABLED='true',STRIPE_SECRET_KEY='sk_live_fixture',STRIPE_WEBHOOK_SECRET='whsec_fixture',
   STRIPE_MONTH_PRICE_ID='price_month',STRIPE_YEAR_PRICE_ID='price_year',STRIPE_LIFETIME_PRICE_ID='price_lifetime',
   PAYPAL_API_ENABLED='true',PAYPAL_CLIENT_SECRET='private-fixture',PAYPAL_WEBHOOK_ID='WH-fixture',
   PAYPAL_SUBSCRIPTIONS_ENABLED='true',PAYPAL_LIFETIME_ENABLED='true',PAYPAL_IPN_URL='https://example.test/api/account/paypal/ipn')
  from backend.main import app
  from backend.services import memberships as m,online_payments as o,paypal_memberships as old
  from backend.tests.test_online_payments import price
  password='cloud garden test password 88'
  with m.database() as db:db.execute('INSERT INTO members(email,password,admin,created) VALUES(?,?,1,?)',('owner@example.test',m.password_hash(password),m.now()))
  objects={}
  async def stripe_request(method,path,data=None,params=None):
   if path.startswith('prices/'):return price(path.removeprefix('prices/price_'))
   return copy.deepcopy(objects[path])
  async def paypal_request(method,path,data=None):
   if path=='/v1/notifications/verify-webhook-signature':return {'verification_status':'SUCCESS'}
   if path.startswith('/v1/billing/plans/'):
    plan=next(k for k,v in o.PAYPAL_PLANS.items() if path.endswith(v))
    return {'status':'ACTIVE','billing_cycles':[{'tenure_type':'REGULAR','total_cycles':0,'frequency':{'interval_unit':'MONTH' if plan=='month' else 'YEAR','interval_count':1},'pricing_scheme':{'fixed_price':{'value':str(m.PLANS[plan]['price_cents']/100),'currency_code':'USD'}}}]}
   return copy.deepcopy(objects[path])
  async def verify_ipn(raw):return True
  o.stripe_request=stripe_request;o.paypal_request=paypal_request;old.verify=verify_ipn
  with socket.socket() as probe:probe.bind(('127.0.0.1',0));port=probe.getsockname()[1]
  base=f'http://127.0.0.1:{port}'
  server=uvicorn.Server(uvicorn.Config(app,host='127.0.0.1',port=port,log_level='warning'))
  thread=threading.Thread(target=server.run,daemon=True);thread.start()
  try:
   for _ in range(100):
    if server.started:break
    time.sleep(.1)
   else:raise RuntimeError('Local test server failed to start')
   with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('BROWSER_EXECUTABLE','/usr/bin/chromium'),headless=True,args=['--no-sandbox'])
    errors=[]
    ineligible_sdk="window.spiritualPayPal={FUNDING:{CARD:'card'},Buttons:opts=>{if(opts.fundingSource!=='card')throw Error('Wrong funding type');return {isEligible:()=>false,render:()=>{throw Error('Ineligible card button rendered')}}}}"
    def customer(email,width,sdk=ineligible_sdk,contexts=None,plan="month"):
     page=browser.new_context(viewport={'width':width,'height':900}).new_page()
     page.route('https://www.paypal.com/sdk/js?*',lambda r:r.fulfill(content_type='text/javascript',body=sdk))
     if contexts is not None:
      page.on('request',lambda r:contexts.append(r.post_data_json) if r.method=='POST' and r.url.endswith('/paypal/context') else None)
     page.on('pageerror',lambda e:errors.append(str(e)))
     page.goto(base+'/#checkout',wait_until='networkidle')
     assert page.locator('[data-member-form]').count()==0
     page.locator(f'[data-member-plan][value="{plan}"]').check()
     page.get_by_role('button',name='Continue to payment',exact=True).click()
     form=page.locator('[data-member-form=register]');form.locator('[name=email]').fill(email);form.locator('[name=password]').fill(password);form.locator('button').click()
     page.wait_for_selector('.checkout-payment[aria-labelledby="checkout-pay-heading"]')
     assert page.evaluate('location.hash')=='#checkout'
     assert page.locator('[data-member-form=login]').count()==0
     assert page.locator(f'[data-member-plan][value="{plan}"]').is_checked()
     return page
    visitor=browser.new_page(viewport={'width':390,'height':844},reduced_motion='reduce')
    for width in [320,375,390,430,1280,1440,1920]:
     visitor.set_viewport_size({'width':width,'height':844})
     visitor.goto(base+'/#home',wait_until='networkidle')
     visitor.evaluate('document.fonts.ready')
     visitor.evaluate('window.scrollTo({top:0,behavior:"instant"})')
     invitation=visitor.locator('#home-membership')
     assert visitor.locator('.topbar [data-member-action="open"]').count()==0
     assert visitor.locator('.home-feature').count()==6
     assert invitation.evaluate('el=>el.getBoundingClientRect().top')>844
     if width>=960:
      assert visitor.evaluate('Math.abs(document.querySelector(".topbar").getBoundingClientRect().bottom-document.querySelector(".home-room-scene").getBoundingClientRect().top)')<=1
     nav=visitor.locator('.topbar .nav' if width>=960 else '.bottomdock')
     targets=['spreads','learn','cosmos','explore','journal'] if width in [390,1440] else ['explore']
     for route in targets:
      nav.locator(f'[data-action="nav:{route}"]').click()
      assert visitor.evaluate('location.hash')=='#home'
      assert visitor.evaluate('document.activeElement.id')=='home-membership-title'
     assert invitation.evaluate('getComputedStyle(document.querySelector("#home-membership")).backgroundImage')=='none'
     assert invitation.get_by_role('link').all_text_contents()==['Subscribe']
     link=invitation.get_by_role('link',name='Subscribe',exact=True)
     visitor.wait_for_function('''()=>{const link=document.querySelector('#home-membership a'),dock=document.querySelector('.bottomdock');const bounds=link.getBoundingClientRect(),limit=getComputedStyle(dock).display==='none'?innerHeight:dock.getBoundingClientRect().top;return bounds.top>=0&&bounds.bottom<=limit}''')
     bounds=link.bounding_box()
     limit=visitor.locator('.bottomdock').bounding_box()['y'] if width<960 else 844
     assert bounds['y']>=0 and bounds['y']+bounds['height']<=limit,(width,bounds,limit)
     assert not visitor.evaluate('document.documentElement.scrollWidth>innerWidth'),width
    visitor.locator('#home-membership').get_by_role('link',name='Subscribe',exact=True).click()
    visitor.wait_for_selector('.checkout-plans')
    assert visitor.evaluate('location.hash')=='#checkout'
    plan_text=visitor.locator('.checkout-plans').inner_text()
    assert all(price in plan_text for price in ['$5.99','$45.00','$60.00'])
    assert visitor.locator('[data-member-form]').count()==0
    visitor.get_by_role('button',name='Already have access? Log in',exact=True).click()
    visitor.wait_for_selector('[data-member-form=login]')
    visitor.get_by_role('button',name='Back to plans',exact=True).click()
    assert visitor.locator('[data-member-form]').count()==0
    for width in [390,1440]:
     visitor.set_viewport_size({'width':width,'height':900})
     for route in ['register','login','checkout']:
      visitor.goto(base+'/#'+route,wait_until='networkidle')
      visitor.wait_for_selector('main .checkout-plans' if route=='checkout' else 'main .membership-panel input[name=email]')
      assert 'unlock-key-and-lock.webp' in visitor.evaluate('getComputedStyle(document.body,"::before").backgroundImage')
      assert visitor.locator('main .membership-panel').evaluate('el=>{const style=getComputedStyle(el);return style.backgroundColor==="rgba(0, 0, 0, 0)"&&style.backgroundImage==="none"&&style.borderTopWidth==="0px"}')
      assert not visitor.evaluate('document.documentElement.scrollWidth>innerWidth'),(route,width)

    print('PASS: membership-free hero, keyboard focus on footer, protected tabs, and one Subscribe link at mobile and desktop widths.')
    visitor.close()
    page=customer('stripe-buyer@example.test',390)
    assert page.locator('[data-member-action=stripe]').count()==0
    assert 'No free trials' not in page.locator('body').inner_text()
    assert page.locator('[data-member-plan][value="month"]').is_checked()
    plan_text=page.locator('.checkout-plans').inner_text()
    assert all(price in plan_text for price in ['$5.99','$45.00','$60.00'])
    assert page.get_by_role('button',name='Checkout',exact=True).count()==0
    card=page.get_by_role('region',name='Debit or credit card')
    assert card.is_visible()
    assert 'PayPal' not in page.locator('.membership-checkout').inner_text()
    assert 'subscription' not in page.locator('.membership-checkout').inner_text().lower()
    assert 'Renews monthly at $5.99' in card.inner_text()
    assert page.locator('[data-member-action=export],[data-member-form=payment]').count()==0
    assert page.locator('[data-member-form=redeem]').is_visible()
    assert 'unlock-key-and-lock.webp' in page.evaluate('getComputedStyle(document.body,"::before").backgroundImage')
    page.get_by_text('Debit or credit card checkout is unavailable for this purchase.',exact=False).wait_for()
    switches=['STRIPE_CHECKOUT_ENABLED','PAYPAL_API_ENABLED','PAYPAL_SUBSCRIPTIONS_ENABLED']
    for switch in switches:os.environ[switch]='false'
    page.reload(wait_until='networkidle')
    assert page.locator('[data-member-action=stripe],[data-member-action^=paypal-api]').count()==0
    assert page.locator('[data-member-form=redeem]').is_visible()
    page.get_by_role('link',name='My account').click()
    page.get_by_text('Pay with Cash App or Venmo',exact=True).click()
    page.get_by_role('button',name='Cash App',exact=True).click()
    assert page.get_by_role('link',name='Open Cash App').is_visible()
    page.get_by_role('button',name='Venmo',exact=True).click()
    assert page.get_by_role('link',name='Open Venmo').is_visible()
    for switch in switches:os.environ[switch]='true'
    page.goto(base+'/#checkout',wait_until='networkidle')
    page.reload(wait_until='networkidle')
    # Preserve existing Stripe payment verification without advertising new Stripe checkout.
    context=page.evaluate("""async()=>{const response=await fetch('/api/account/stripe/context',{method:'POST',headers:{'Content-Type':'application/json',...Membership.headers()},body:'{}'});if(!response.ok)throw Error('Fixture checkout context failed');return response.json()}""")
    token=context['client_reference_id']
    assert context['table_id']==o.STRIPE_TABLE and context['publishable_key']==o.STRIPE_PUBLIC
    assert token and not page.evaluate('Membership.user.active')
    for width in [320,375,390,430,1280,1440,1920]:
     page.set_viewport_size({'width':width,'height':900});assert not page.evaluate('document.documentElement.scrollWidth>innerWidth'),width
     page.locator('[data-member-action=refresh]').scroll_into_view_if_needed()
     assert page.locator('[data-member-action=refresh]').evaluate('''node=>{const b=node.getBoundingClientRect(),dock=document.querySelector('.bottomdock');return b.bottom<=(getComputedStyle(dock).display==='none'?innerHeight:dock.getBoundingClientRect().top)}'''),width
    objects['checkout/sessions/cs_browser']={'id':'cs_browser','livemode':True,'client_reference_id':token,'mode':'payment','payment_status':'paid','created':m.now(),
      'currency':'usd','amount_subtotal':6000,'amount_total':6000,'payment_intent':'pi_browser','line_items':{'data':[{'quantity':1,'price':price('lifetime')}]}}
    event={'id':'evt_browser','object':'event','type':'checkout.session.completed','livemode':True,'data':{'object':{'id':'cs_browser'}}}
    raw=json.dumps(event).encode();timestamp=m.now();signature=hmac.new(b'whsec_fixture',str(timestamp).encode()+b'.'+raw,hashlib.sha256).hexdigest()
    r=httpx.post(base+'/api/account/stripe/webhook',content=raw,headers={'stripe-signature':f't={timestamp},v1={signature}'});assert r.status_code==200,r.text
    page.locator('[data-member-action=refresh]').click();page.wait_for_function('Membership.user.lifetime===1 && Membership.user.active===true')
    print('PASS: Stripe checkout is absent from customer UI; existing signed fulfillment remains valid; 7 viewport widths.',flush=True)
    contexts=[]
    sdk="window.spiritualPayPal={FUNDING:{CARD:'card'},Buttons:opts=>({isEligible:()=>opts.fundingSource==='card',render:async target=>{const b=document.createElement('button');b.textContent='Debit or Credit Card';b.onclick=async()=>{const id=await opts.createSubscription({}, {subscription:{create:window.recordPaypalFixture}});await opts.onApprove({subscriptionID:id})};target.append(b)}})}"
    page=customer('paypal-year-buyer@example.test',1440,sdk,contexts,plan='year')
    def created(data):
     objects['/v1/billing/subscriptions/I-BROWSER']={'id':'I-BROWSER','custom_id':data['custom_id'],'plan_id':data['plan_id'],'create_time':datetime.now(timezone.utc).isoformat(),'status':'ACTIVE'}
     return 'I-BROWSER'
    page.expose_function('recordPaypalFixture',created)
    pay=page.get_by_role('button',name='Debit or Credit Card',exact=True)
    pay.wait_for()
    assert contexts==[]
    assert page.locator('[data-member-plan][value=year]').is_checked()
    assert contexts==[] and page.get_by_role('region',name='Debit or credit card').get_by_role('button').count()==1
    pay.click()
    page.wait_for_function('document.body.innerText.includes("Payment approval received")')
    assert contexts==[{'plan':'year'}]
    assert objects['/v1/billing/subscriptions/I-BROWSER']['plan_id']==o.PAYPAL_PLANS['year']
    assert not page.evaluate('Membership.user.active')
    event={'event_type':'PAYMENT.SALE.COMPLETED','resource':{'id':'BROWSER123','billing_agreement_id':'I-BROWSER','state':'completed','create_time':datetime.now(timezone.utc).isoformat(),'amount':{'total':'45.00','currency':'USD'}}}
    r=httpx.post(base+'/api/account/paypal/webhook',json=event,headers={'paypal-auth-algo':'SHA256withRSA','paypal-cert-url':'https://api.paypal.com/v1/notifications/certs/fixture','paypal-transmission-id':'fixture','paypal-transmission-sig':'fixture','paypal-transmission-time':datetime.now(timezone.utc).isoformat()});assert r.status_code==200,r.text
    page.locator('[data-member-action=refresh]').click();page.wait_for_function('Membership.user.active===true')
    page.get_by_role('link',name='My account',exact=True).click()
    assert page.get_by_role('link',name='Manage or cancel existing PayPal billing').count()==1
    assert page.locator('[data-member-form=redeem]').count()==1
    print('PASS: yearly SDK uses confirmed plan ID and opaque account binding; browser approval alone stays unpaid; verified sale activates yearly access.',flush=True)
    page=customer('paypal-lifetime-buyer@example.test',390)
    dialogs=[]
    page.on('dialog',lambda d:(dialogs.append(d.type),d.dismiss()))
    posted={}
    def form(route):
     posted.update({key:value[0] for key,value in parse_qs(route.request.post_data).items()})
     route.fulfill(content_type='text/html',body='<h1>Fixture PayPal checkout</h1>')
    page.route('https://www.paypal.com/cgi-bin/webscr',form)
    page.locator('[data-member-plan][value=lifetime]').check()
    page.locator('[data-member-action=paypal-lifetime]').click();page.wait_for_url('https://www.paypal.com/cgi-bin/webscr')
    assert posted['hosted_button_id']==o.LIFETIME_BUTTON and posted['custom']
    assert not dialogs,dialogs
    event={'receiver_id':old.MERCHANT,'receiver_email':old.EMAIL,'txn_type':'web_accept','txn_id':'LIFEBROWSER','custom':posted['custom'],'payment_status':'Completed','mc_currency':'USD','mc_gross':'60.00','payment_date':datetime.now(timezone.utc).isoformat()}
    r=httpx.post(base+'/api/account/paypal/ipn',content=urlencode(event),headers={'content-type':'application/x-www-form-urlencoded'});assert r.status_code==200,r.text
    page.goto(base+'/#account',wait_until='networkidle');page.wait_for_function('Membership.user.lifetime===1 && Membership.user.active===true')
    assert not errors,errors
    print('PASS: lifetime Buy Now uses supplied button and account reference; verified $60 IPN grants access. No live provider payment was made.',flush=True)
    browser.close()
  finally:
   server.should_exit=True;thread.join(timeout=10)


if __name__=='__main__':main()
