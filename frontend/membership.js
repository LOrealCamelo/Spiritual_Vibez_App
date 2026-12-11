/* Optional, server-enforced membership UI shared by desktop and mobile web/PWA.
   Session tokens stay in this tab's sessionStorage; passwords never persist. */
'use strict';
const Membership=(()=>{
 const cartIcon='<span class="checkout-cart-icon" aria-hidden="true">🛒</span>';
 let config={required:false},user=null,token='',ready=false,mode='login',message='',busy=false,adminPayments=[],adminGifts=[],adminMembers=[],oneTime='',lastPage='',checkoutStep='',selectedPlan='month',manualProvider='',manualHandle='',manualOpen=false,stripeContext=null;
 const raw=window.localStorage;
 const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const apiBase=()=>((location.hostname.endsWith('.netlify.app')||location.hostname==='app.neurospicymystic.com')?'https://spiritual-vibez-app.onrender.com/api':'/api');
 const storage={getItem(key){return raw.getItem(config.required?(user?'sv_member_'+user.id+':'+key:'sv_logged_out:'+key):key)},setItem(key,value){if(config.required&&!user)throw Error('Log in to save private entries.');raw.setItem(config.required?'sv_member_'+user.id+':'+key:key,value)}};
 function headers(){return token?{Authorization:'Bearer '+token}:{}}
 async function request(path,body){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),60000);
  try{
   const response=await fetch(apiBase()+'/account'+path,{method:body===undefined?'GET':'POST',headers:{'Content-Type':'application/json',...headers()},...(body===undefined?{}:{body:JSON.stringify(body)}),signal:controller.signal});
   const data=await response.json();
   if(!response.ok)throw Error(typeof data.detail==='string'?data.detail:'Please check your entries and try again.');
   return data;
  }finally{clearTimeout(timer)}
 }
 async function initialize(){
  try{config=await request('/config');try{token=sessionStorage.getItem('sv_session')||''}catch{}
   if(token){try{user=await request('/me')}catch{token='';try{sessionStorage.removeItem('sv_session')}catch{}}}
  }catch{config={required:true,unavailable:true};message='Account services are temporarily unavailable. Please try again.'}
  ready=true;
 }
 const blocked=()=>!ready||config.unavailable||(config.required&&!user?.active);
 const field=(name,label,type='text',extra='')=>'<label>'+label+'<input name="'+name+'" type="'+type+'" '+extra+' required></label>';
 const button=(label,action,disabled=false)=>'<button type="button" data-member-action="'+action+'" '+(busy||disabled?'disabled':'')+'>'+label+'</button>';
 const money=cents=>'$'+(cents/100).toFixed(2)+' USD';
 const dateLabel=seconds=>seconds?new Date(seconds*1000).toLocaleString():'Not recorded';
 const plans=()=>config.plans||[{id:'month',label:'Monthly',price_cents:599}];
 const planFor=id=>plans().find(p=>p.id===id)||plans()[0];
 function invitation(){
  if(!ready)return '';
  const account='<button type="button" class="home-account-link" data-member-action="open">Account</button>';
  if(!config.required||user?.active){
   return config.accounts_configured===false?'':'<div class="home-membership-account">'+account+'</div>';
  }
  checkoutStep='';
  return '<aside id="home-membership" class="membership-invitation" aria-labelledby="home-membership-title">'+
   '<h2 id="home-membership-title" tabindex="-1">Unlock access</h2><div class="home-membership-links">'+subscribeLink()+'<button type="button" class="home-login-link" data-action="nav:login">Log in</button></div></aside>';
 }
 function subscribeLink(){
  return '<a class="home-subscribe-link" href="#checkout" data-action="nav:checkout">Subscribe</a>';
 }
 const manualLabel=provider=>provider==='cashapp'?'Cash App':'Venmo';
 function manualPayment(plan){
  if(!manualProvider||!config[manualProvider])return '';
  const cash=manualProvider==='cashapp';
  const label=manualLabel(manualProvider);
  const recipient=cash?'$lvcenterprise':'@lvcenterprise';
  return '<section class="checkout-manual" aria-labelledby="checkout-manual-title">'+
   '<h3 id="checkout-manual-title" tabindex="-1">Pay '+money(plan.price_cents)+' with '+label+'</h3>'+
   '<p>Send the exact amount to <strong>'+recipient+'</strong>. Then enter the handle you paid from so we can verify your payment.</p>'+
   '<p class="checkout-account-note"><strong>Account email:</strong> '+esc(user.email)+'. This signed-in account is automatically attached to your payment request. You do not need to email us separately. Never share your password.</p>'+
   '<p><a class="membership-checkout-link" href="'+esc(config[manualProvider])+'" target="_blank" rel="noopener noreferrer">Open '+label+'</a></p>'+
   '<form data-member-form="payment"><input type="hidden" name="plan" value="'+esc(plan.id)+'"><input type="hidden" name="provider" value="'+manualProvider+'">'+
   field('handle',cash?'Your Cash App $Cashtag':'Your Venmo @username','text','autocomplete="off" maxlength="50" value="'+esc(manualHandle)+'"')+
   '<button '+(busy?'disabled':'')+'>Submit payment for verification</button></form>'+
   '<p>Access begins after the owner verifies payment. This one-time payment does not cancel an existing subscription. Keep your receipt until your request is approved.</p></section>';
 }
 function planChoices(legend,manual=false){
  const plan=planFor(selectedPlan);
  const options=plans().map(p=>{
   const term=p.id==='year'?'Save $26.88 a year':p.id==='lifetime'?'One payment':'One month';
   return '<label class="checkout-plan"><input type="radio" name="'+(manual?'manual-plan':'checkout-plan')+'" value="'+esc(p.id)+'" '+(manual?'data-member-manual-plan':'data-member-plan')+' '+(p.id===plan.id?'checked':'')+' '+(busy?'disabled':'')+'><span><strong>'+esc(p.label)+' access</strong><small>'+term+'</small></span><b>'+money(p.price_cents)+'</b></label>';
  }).join('');
  return '<fieldset class="checkout-plans"><legend>'+legend+'</legend>'+options+'</fieldset>';
 }
 function redeemForm(label){
  return '<section class="access-code"><h2>'+label+'</h2><form data-member-form="redeem">'+
   field('code','Access code','text','autocomplete="off" autocapitalize="characters" spellcheck="false" minlength="8" maxlength="200"')+
   '<button '+(busy?'disabled':'')+'>Redeem code</button></form></section>';
 }
 const manualAvailable=()=>config.owner_ready&&(config.cashapp||config.venmo);
 function manualButtons(){
  return '<div class="membership-options">'+
   (config.cashapp?button('Cash App','manual:cashapp'):'')+(config.venmo?button('Venmo','manual:venmo'):'')+'</div>';
 }
 function manualOptions(){
  if(!manualAvailable())return '';
  return '<details class="account-manual" '+(manualOpen?'open':'')+'><summary>Pay with Cash App or Venmo</summary>'+
   planChoices('Choose your access',true)+manualButtons()+manualPayment(planFor(selectedPlan))+'</details>';
 }
 function manualTerms(plan){
  const duration={month:'One month',year:'One year',lifetime:'Lifetime'}[plan.id];
  return duration+' of access for '+money(plan.price_cents)+'. No automatic renewal.';
 }
 function checkoutManual(plan){
  if(!manualAvailable())return '';
  return '<section class="checkout-payment" aria-labelledby="checkout-one-time-heading"><h2 id="checkout-one-time-heading">One-time payment</h2>'+
   '<div class="checkout-pay-choice"><p>'+manualTerms(plan)+'</p>'+manualButtons()+'</div>'+
   (user?manualPayment(plan):'')+'</section>';
 }
 function paymentTerms(plan){
  const price=money(plan.price_cents);
  return plan.id==='lifetime'?'One payment of '+price+' for access while SpiritualVibz operates.':
   price+' due today. Renews '+(plan.id==='year'?'yearly':'monthly')+' at '+price+' until you cancel.';
 }
 function checkoutGuest(plan){
  if(checkoutStep){
   const heading={code:'Redeem an access code',restore:'Restore your access',payment:'Continue to payment',manual:'Pay with '+manualLabel(manualProvider)}[checkoutStep];
   const description=checkoutStep==='code'?'Create an account or sign in before redeeming a code. The membership will be attached to that account.':
    checkoutStep==='restore'?'Log in with the email you used to unlock access.':
    checkoutStep==='manual'?'Create your Spiritual Vibez account or sign in first. Your account email will automatically be attached to your Cash App or Venmo payment request. After signing in, you will return to this payment step. You do not need to email us separately. Never share your password.':
    'Create an account or sign in so your purchase and membership are attached to your email address.';
   let html='<section class="checkout-step"><h2>'+heading+'</h2>'+
    (checkoutStep==='payment'?'<p><strong>'+esc(plan.label)+' access</strong> · '+esc(paymentTerms(plan))+'</p>':'')+
    (checkoutStep==='manual'?'<p>'+manualTerms(plan)+'</p>':'')+
    '<p>'+description+'</p>'+authForm();
   if(mode==='register')html+='<p>Already have an account? '+button('Log in','mode:login')+'</p>';
   else if(mode==='login')html+='<div class="membership-options">'+button('Create account','mode:register')+button('Forgot password','mode:forgot')+button('Reset password','mode:reset')+'</div>';
   else html+='<p>'+button('Back to login','mode:login')+(mode==='forgot'?button('Enter a reset code','mode:reset'):'')+'</p>';
   return html+'<div class="checkout-footer">'+button('Back to plans','checkout-step:plans')+'</div></section>';
  }
  return planChoices('Choose your access')+'<section class="checkout-payment" aria-labelledby="checkout-pay-heading"><h2 id="checkout-pay-heading">Debit or credit card</h2>'+
   '<div class="checkout-pay-choice"><p>'+esc(paymentTerms(plan))+'</p>'+
   (config.owner_ready?button('Continue to payment','checkout-step:payment'):'<p role="status">Checkout is temporarily unavailable.</p>')+
   '</div></section>'+checkoutManual(plan)+'<div class="checkout-footer">'+button('Already have access? Log in','checkout-step:restore')+button('Redeem an access code','checkout-step:code')+'</div>';
 }
 function checkout(){
  let html='<section class="membership-panel membership-checkout" aria-labelledby="account-heading"><h1 id="account-heading">Unlock access</h1>';
  if(message)html+='<p role="status">'+esc(message)+'</p>';
  const account='<a href="#account" data-action="nav:account">My account</a>';
  if(!user)return html+checkoutGuest(planFor(selectedPlan))+'</section>';
  if(checkoutStep==='restore'&&user.active)return html+'<p>Your access is active.</p><p><a href="#explore" data-action="nav:explore">Open your tools</a></p></section>';
  if(user.admin||user.lifetime)return html+'<p>'+(user.admin?'Your owner account already has access.':'You already have lifetime access.')+'</p><p>'+account+'</p></section>';
  if(checkoutStep==='code')return html+redeemForm('Enter your access code')+'<div class="checkout-footer">'+
   (user.active?'<a href="#explore" data-action="nav:explore">Open your tools</a>':button('Back to plans','checkout-step:plans'))+account+'</div></section>';
  const plan=planFor(selectedPlan);
  const recurring=plan.id!=='lifetime';
  const cardAvailable=config.owner_ready&&(recurring?
   Boolean(config.paypal_api_enabled&&config.paypal_card_client_id):config.paypal_lifetime_enabled);
  html+=planChoices('Choose your access');
  html+='<section class="checkout-payment" aria-labelledby="checkout-pay-heading"><h2 id="checkout-pay-heading">Debit or credit card</h2>';
  if(cardAvailable){
   html+='<div class="checkout-pay-choice"><p>'+paymentTerms(plan)+'</p>'+(recurring?
    '<div id="membership-paypal-button" data-plan="'+esc(plan.id)+'" aria-live="polite" aria-busy="true"><p>Loading card checkout…</p></div>':
    button(cartIcon+' Checkout','paypal-lifetime')+'<p>Available card options are shown on the secure payment page.</p>')+'</div>';
  }else html+='<p role="status">Card checkout is temporarily unavailable for this option.</p>';
  return html+'</section>'+checkoutManual(plan)+redeemForm('Have an access code?')+'<div class="checkout-footer">'+(user.active?'<a href="#explore" data-action="nav:explore">Open your tools</a>':'')+account+button('Refresh payment status','refresh')+'</div></section>';
 }
 function authForm(){
  let html='<form id="membership-form" data-member-form="'+mode+'">';
  if(mode==='reset')html+=field('token','Private reset code','text','autocomplete="off" minlength="20" maxlength="200"');
  else html+=field('email','Email','email','autocomplete="email" maxlength="254"');
  if(mode!=='forgot')html+=field('password',mode==='register'?'Choose a password (at least 12 characters)':'Password','password','autocomplete="'+(mode==='login'?'current-password':'new-password')+'" minlength="12" maxlength="256"');
  html+='<button '+(busy?'disabled':'')+'>'+({login:'Log in',register:'Create account',forgot:'Request recovery',reset:'Set new password'}[mode])+'</button></form>';
  if(mode==='forgot'&&!config.password_reset_email)html+='<p>Email recovery is not configured yet. Contact support for verified recovery.</p>';
  return html;
 }
 function screen(route='account'){
  if(!ready)return '<section class="membership-panel" role="status"><h1>'+(route==='checkout'?'Unlock access':'Your Spiritual Vibz account')+'</h1><p>Connecting to account services…</p></section>';
  if(route==='checkout'&&!config.unavailable&&config.accounts_configured!==false)return checkout();
  let html='<section class="membership-panel" aria-labelledby="account-heading"><h1 id="account-heading">'+(!user&&mode==='register'?'Create your account':route==='checkout'?'Unlock access':'Your Spiritual Vibz account')+'</h1>';
  if(config.accounts_configured===false)return html+'<p>Account setup is not active yet. Please contact the owner before sending payment.</p></section>';
  if(config.unavailable)return html+'<p role="alert">'+esc(message)+'</p>'+button('Retry','retry')+'</section>';
  if(message)html+='<p role="status">'+esc(message)+'</p>';
  if(!user){
   html+='<div class="membership-options">'+button('Log in','mode:login')+button('Sign up','mode:register')+button('Forgot password','mode:forgot')+button('Reset password','mode:reset')+'</div>';
   if(mode==='register')html+=route==='chat'?'<p>Create a free account to join the conversation.</p>':
    '<p>Create an account to pay for access or redeem a code.</p>';
   html+=authForm();
  }else{
   html+='<p>Signed in as '+esc(user.email)+'</p><p>Access: <strong>'+(user.admin?'Administrator':user.lifetime?'Lifetime access':user.active?'Active until '+new Date(user.expires*1000).toLocaleDateString():'Not active')+'</strong></p>'+button('Log out','logout');
   if(!user.lifetime&&!user.admin)html+='<p><a class="membership-checkout-link" href="#checkout" data-action="nav:checkout">Unlock access</a></p>'+manualOptions();
   if(!user.paypal_billing&&!user.stripe_billing&&user.active&&!user.admin&&!user.lifetime&&user.expires*1000-Date.now()<7*86400000)html+='<p role="status">Your membership expires within seven days. Renew manually if you want to continue; there will be no automatic charge.</p>';
   if(config.paypal_enabled||config.paypal_api_enabled||user.paypal_billing)html+='<p><a href="https://www.paypal.com/myaccount/autopay/" target="_blank" rel="noopener noreferrer">Manage or cancel existing PayPal billing</a></p>';
   if(user.stripe_billing)html+='<h2>Stripe billing</h2><p>Stop future renewals while keeping access through your paid period.</p>'+button('Cancel automatic Stripe renewal','stripe-cancel');
   html+=redeemForm('Redeem an access code')+button('Refresh access and payment status','refresh')+button('Download my data','export');
   if(raw.getItem('sv_private_journal')||raw.getItem('sv_moods')||raw.getItem('sv_ritual_page_bookmarks'))html+='<details><summary>Existing entries on this device</summary><p>Old browser entries remain untouched. Import them only if they belong to you. Import copies them into this account on this browser; it does not upload them or delete originals.</p>'+button('Copy my old entries into this account','import')+'</details>';
   html+='<p>New browser saves are separate for each account on this device. They do not synchronize to other devices.</p>';
   if(user.admin)html+=adminScreen();
  }
  if(config.support_email)html+='<p>Support: <a href="mailto:'+esc(config.support_email)+'">'+esc(config.support_email)+'</a></p>';
  return html+'</section>';
 }
 function adminScreen(){
  return '<section class="membership-admin"><h2>Owner dashboard</h2>'+button('Refresh owner dashboard','admin')+'<h3>Payment verification</h3><p>Open your payment app and independently verify the completed receipt for the plan and exact amount shown below, recipient, sender handle and payment date/time. A handle alone is not proof of payment. Never approve based only on this form, an email or a screenshot.</p>'+adminPayments.map(p=>'<article><p><strong>Request #'+p.id+'</strong> · '+esc(p.email)+' · '+esc(p.provider)+' · '+esc(planFor(p.plan||'month').label)+' · '+money(p.price_cents??599)+' · '+(p.sender_handle?'Sender: '+esc(p.sender_handle):'Submitted reference: '+esc(p.reference))+' · '+esc(p.status)+' · Submitted: '+dateLabel(p.created)+'</p>'+(p.note?'<p>Review note: '+esc(p.note)+'</p>':'')+(p.status==='pending'?button('Approve verified '+money(p.price_cents??599)+' receipt','approve:'+p.id)+button('Reject request','reject:'+p.id):'')+'</article>').join('')+
   '<h3>Create a unique single-use gift</h3><form data-member-form="gift"><label>Access granted<select name="kind"><option value="month">One calendar month</option><option value="lifetime">Lifetime</option></select></label><label>Code must be redeemed within (days)<input name="valid_days" type="number" min="1" max="365" value="30" required></label><button '+(busy?'disabled':'')+'>Generate new gift code</button></form>'+(oneTime?'<p>Copy and deliver privately now. This secret is shown only in this session:</p><output class="membership-secret">'+esc(oneTime)+'</output>':'')+
   '<h3>Gift status</h3>'+adminGifts.map(g=>'<article><p>'+esc(g.kind)+' · '+(g.redeemed_by?'Used':g.revoked?'Revoked':g.expires*1000<Date.now()?'Expired':'Unused')+' · Expires: '+dateLabel(g.expires)+'</p>'+(g.redeemed_by||g.revoked?'':button('Revoke unused code','revoke:'+g.hash))+'</article>').join('')+
   '<h3>Account recovery and access</h3><p>Issue a recovery code only after privately verifying the account owner. Suspending access or granting a gift does not cancel existing PayPal billing; manage that separately in PayPal.</p>'+adminMembers.map(u=>'<article><p><strong>'+esc(u.email)+'</strong> · '+(u.admin?'Administrator':u.disabled?'Suspended':u.lifetime?'Lifetime access':u.expires*1000>Date.now()?'Active':'Expired / inactive')+' · '+(u.lifetime||u.admin?'No expiry':u.expires?'Access through '+dateLabel(u.expires):'No active paid period')+'</p>'+(u.admin?'':button('Issue private recovery code','recover:'+u.id)+(u.disabled?'':button('Suspend account access','suspend:'+u.id))+(u.disabled?button('Restore account access','restore:'+u.id):''))+'</article>').join('')+'</section>';
 }
 function cleanPrivateState(){
  selectedPlan='month';checkoutStep='';manualProvider='';manualHandle='';manualOpen=false;stripeContext=null;
  if(typeof stopAudio==='function')stopAudio();
  if(typeof LovePage!=='undefined')LovePage.clear();
  window.SpiritualLoveExperience?.clear();
  if(typeof state!=='undefined'){Object.assign(state,{page:'home',tool:null,result:null,transit:null,reading:'',drawn:{},selected:null,cardDetail:null,quiz:null,answer:'',shadowAnswers:{},shadowMessage:'',cycles:null});}
  document.querySelector('.share-preview')?.remove();
  if(typeof contentItems!=='undefined')contentItems.clear();
 }
 function focusPanel(panel){
  if(!panel)return;
  const target=panel.querySelector('stripe-pricing-table')||panel.querySelector('[role="status"],[role="alert"]')||panel.querySelector('.membership-checkout #checkout-manual-title')||panel.querySelector('input')||panel.querySelector('h1');
  if(target){if(!target.matches('input,button,a'))target.tabIndex=-1;target.focus({preventScroll:true});target.scrollIntoView({block:'nearest'});}
 }
 function show(){document.querySelector('#membership-overlay')?.remove();const existing=document.querySelector('main .membership-panel');if(existing){existing.outerHTML=screen(document.body.dataset.page);mountPayments();focusPanel(document.querySelector('main .membership-panel'));return;}const overlay=document.createElement('div');overlay.id='membership-overlay';overlay.className='membership-overlay';overlay.innerHTML='<div class="membership-dialog" role="dialog" aria-modal="true" aria-label="Account and membership">'+button('Close','close')+screen()+'</div>';document.body.append(overlay);mountPayments();focusPanel(overlay.querySelector('.membership-panel'));}
 async function refresh(){user=await request('/me');}
 function accessDenied(status){if(status===403&&user)user.active=false;if(status===401){token='';user=null;try{sessionStorage.removeItem('sv_session')}catch{}cleanPrivateState();location.reload();}show();}
 async function loadAdmin(){[adminPayments,adminGifts,adminMembers]=await Promise.all([request('/admin/payments'),request('/admin/gifts'),request('/admin/members')]);}
 async function action(task){if(busy)return;const chatSignIn=!!document.querySelector('[data-chat-auth]');busy=true;message='';document.querySelectorAll('.membership-panel').forEach(panel=>{panel.setAttribute('aria-busy','true');panel.querySelectorAll('button').forEach(control=>control.disabled=true)});try{await task()}catch(error){message=error.message}finally{busy=false;if(typeof render==='function')render();if(!chatSignIn||!user)show()}}
 document.addEventListener('keydown',event=>{
  const overlay=document.querySelector('#membership-overlay');if(!overlay)return;
  if(event.key==='Escape'){overlay.remove();document.querySelector('[data-member-action="open"]')?.focus();}
  if(event.key==='Tab'){
   const controls=[...overlay.querySelectorAll('button:not([disabled]),input,select,a[href]')];
   const first=controls[0],last=controls[controls.length-1];
   if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}
   else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}
  }
 });
 async function signIn(values){
  const route=document.body.dataset.page;
  const plan=selectedPlan,step=checkoutStep,provider=manualProvider;
  const result=await request('/login',values);
  token=result.token;user=result.user;
  try{sessionStorage.setItem('sv_session',token)}catch{}
  cleanPrivateState();
  if(route==='checkout'){
   selectedPlan=plan;checkoutStep=step;message='';
   if(step==='manual')manualProvider=provider;
  }else if(['register','login'].includes(route)&&!user.active&&!user.admin){
   history.replaceState(history.state,'','#checkout');
  }else message='You are signed in.';
  if(user.admin)await loadAdmin();
  if(typeof boot==='function')await boot();
 }
 document.addEventListener('submit',event=>{
  const form=event.target.closest('[data-member-form]');if(!form)return;event.preventDefault();
  const values=Object.fromEntries(new FormData(form)),kind=form.dataset.memberForm;
  action(async()=>{
   if(kind==='login')await signIn(values);
   if(kind==='register'){
    message=(await request('/register',values)).message;mode='login';
    if(document.body.dataset.page==='checkout')await signIn(values);
   }
   if(kind==='forgot'){message=(await request('/forgot-password',values)).message;}
   if(kind==='reset'){message=(await request('/reset-password',values)).message;mode='login';}
   if(kind==='payment'){
    const result=await request('/payments',values);
    message='Payment request #'+result.id+' submitted for '+money(result.price_cents)+' ('+planFor(result.plan).label+'). It is pending owner verification and is linked to '+user.email+'. Access will be activated after the receipt is verified and approved. Keep your receipt; no separate email is needed.';
    manualHandle='';manualProvider='';
   }
   if(kind==='redeem'){message=(await request('/redeem',values)).message;await refresh();if(typeof boot==='function')await boot();}
   if(kind==='gift'){const result=await request('/admin/gifts',{...values,valid_days:Number(values.valid_days)});oneTime=result.code;await loadAdmin();message=result.message;}
  });
 });
 document.addEventListener('input',event=>{
  if(event.target.matches('.checkout-manual input[name="handle"]'))manualHandle=event.target.value;
 });
 document.addEventListener('change',event=>{
  const manual=event.target.matches('[data-member-manual-plan]');
  if((!manual&&!event.target.matches('[data-member-plan]'))||busy)return;
  if(manual)manualOpen=true;
  selectedPlan=event.target.value;manualHandle='';message='';render();
  document.querySelector(manual?'[data-member-manual-plan]:checked':'[data-member-plan]:checked')?.focus({preventScroll:true});
 });
 document.addEventListener('click',event=>{
  const control=event.target.closest('[data-member-action]');if(!control)return;
  const [name,value]=control.dataset.memberAction.split(':');
  if(name==='open'){message='';if(['checkout','login','register','sales'].includes(document.body.dataset.page))transition('account');else show();return}
  if(name==='close'){document.querySelector('#membership-overlay')?.remove();return}
  if(name==='mode'){mode=value;message='';show();return}
  if(name==='checkout-step'&&['plans','payment','code','restore'].includes(value)&&!busy){
   checkoutStep=value==='plans'?'':value;
   if(!user)manualProvider='';
   mode=value==='restore'?'login':'register';message='';show();return;
  }
  if(name==='manual'&&['cashapp','venmo'].includes(value)&&config[value]&&!busy){
   if(manualProvider!==value)manualHandle='';
   manualProvider=value;message='';
   if(!user&&document.body.dataset.page==='checkout'){
    checkoutStep='manual';mode='register';show();return;
   }
   manualOpen=true;render();
   const target=document.getElementById('checkout-manual-title');
   target?.focus({preventScroll:true});target?.scrollIntoView({block:'nearest'});
   return;
  }
  action(async()=>{
   if(name==='stripe'){stripeContext=await request('/stripe/context',{});message='Choose your plan in Stripe. Access starts after verified payment.';return;}
   if(name==='stripe-cancel'){if(!confirm('Cancel future Stripe renewals and keep access through the current paid period?'))return;message=(await request('/stripe/cancel',{})).message;await refresh();return;}
   if(name==='paypal'||name==='paypal-lifetime'){
    if(name==='paypal'&&!confirm('Continue to checkout for $5.99 USD monthly until cancelled?'))return;
    let checkout;
    try{checkout=await request(name==='paypal'?'/paypal/checkout':'/paypal/lifetime-checkout',{});}
    catch{throw Error('Checkout could not start. Please try again.');}
    if(checkout.action!=='https://www.paypal.com/cgi-bin/webscr')throw Error('Unexpected checkout address.');
    const form=document.createElement('form');form.method='POST';form.action=checkout.action;
    for(const [name,value] of Object.entries(checkout.fields)){const input=document.createElement('input');input.type='hidden';input.name=name;input.value=value;form.append(input)}
    document.body.append(form);form.submit();return;
   }
   if(name==='retry'){await initialize();if(!blocked()&&typeof boot==='function')await boot();}
   if(name==='logout'){try{await request('/logout',{})}finally{token='';user=null;adminPayments=[];adminGifts=[];adminMembers=[];oneTime='';try{sessionStorage.removeItem('sv_session')}catch{}cleanPrivateState();location.reload();message='Signed out. Your saved entries remain on this device.';}}
   if(name==='refresh'){await refresh();const payments=await request('/payments');message=payments.length?payments.map(p=>'Request #'+p.id+': '+p.status+(p.note?' · '+p.note:'')).join('; '):'No payment requests yet.';}
   if(name==='export'){const server=await request('/export');const local={};for(const key of ['sv_private_journal','sv_moods','sv_ritual_page_bookmarks'])local[key]=JSON.parse(storage.getItem(key)||'[]');const url=URL.createObjectURL(new Blob([JSON.stringify({server,local},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='spiritual-vibz-my-data.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);message='Your data download is ready.';}
   if(name==='admin'){await loadAdmin();}
   if(name==='approve'||name==='reject'){
    const payment=adminPayments.find(p=>String(p.id)===value);if(!payment)throw Error('Refresh the owner dashboard before reviewing this request.');
    const note=prompt(name==='approve'?'Verify the '+planFor(payment.plan||'month').label+' payment for '+money(payment.price_cents??599)+' in your payment app. Enter its receipt ID if available, or a unique receipt label using the sender, amount and paid date/time. Do not enter just the handle:':'Reason for rejection:');
    if(!note||note.trim().length<3)throw Error('A verification note or rejection reason is required.');
    let amount=null;
    if(name==='approve'){const input=prompt('Enter the completed receipt amount in USD (for example 45.00):');if(input===null)return;if(!/^\d+(?:\.\d{1,2})?$/.test(input.trim()))throw Error('Enter the exact completed amount in dollars and cents.');amount=Math.round(Number(input)*100);if(!Number.isSafeInteger(amount)||amount!==(payment.price_cents??599))throw Error('The completed receipt amount must match this plan exactly.');}
    await request('/admin/payments/'+value+'/review',{approve:name==='approve',note,verified_reference:name==='approve'?note:'',verified_amount_cents:amount});await loadAdmin();message='Request reviewed.';
   }
   if(name==='revoke'){await request('/admin/gifts/'+value+'/revoke',{});await loadAdmin();message='Unused gift code revoked.';}
   if(name==='suspend'||name==='restore'){const reason=prompt('Reason for this access change:');if(!reason||reason.trim().length<3)return;await request('/admin/members/'+value+'/access',{disabled:name==='suspend',reason});await loadAdmin();message='Account access updated; saved data was preserved.';}
   if(name==='recover'){if(!confirm('Have you privately verified this account owner?'))return;oneTime=(await request('/admin/members/'+value+'/reset',{})).code;message='Deliver this recovery code privately. It expires in 30 minutes.';}
   if(name==='import'){
    if(!confirm('Copy old entries from this device into this account? Only continue if they belong to you.'))return;
    const marker='sv_imported_'+user.id;
    if(raw.getItem(marker))throw Error('Old entries were already copied for this account. Originals remain unchanged.');
    for(const key of ['sv_private_journal','sv_moods','sv_ritual_page_bookmarks']){
     let existing=JSON.parse(storage.getItem(key)||'[]'),old=JSON.parse(raw.getItem(key)||'[]');
     if(!Array.isArray(existing)||!Array.isArray(old))throw Error('An old data file could not be read. Originals were preserved.');
     storage.setItem(key,JSON.stringify([...existing,...old]));
    }
    raw.setItem(marker,'1');message='Entries copied locally. Originals were preserved.';
   }
  });
 });
 function page(route){
  if(route!=='checkout')checkoutStep='';
  if(route==='sales')return '<section class="membership-panel membership-sales"><img class="membership-sales-logo" src="assets/optimized/spiritual-vibz-logo-compact.webp" alt="Spiritual Vibz" width="600" height="240"><h1>Explore your Spiritual Vibz</h1><p>Tarot, lunar guidance, birth charts, rituals and a space for your reflections.</p><ul class="membership-benefits"><li>Daily readings and Tarot</li><li>Moon cycles and lunar guidance</li><li>Birth charts and Your Metadata</li><li>Rituals and reflective practices</li><li>Love Match and shared activity ideas</li><li>Your personal Journal</li></ul><h2>Choose your access</h2><ul class="membership-benefits"><li>Monthly: $5.99 USD</li><li>Yearly: $45.00 USD — save $26.88 compared with 12 monthly payments</li><li>Lifetime: $60.00 USD once, for access while SpiritualVibz operates</li></ul><p>Monthly and yearly access renew automatically until you cancel. Lifetime access is a one-time payment. You can also redeem an access code at checkout.</p><div class="membership-options">'+subscribeLink()+'</div><p>No App Store download needed. Use the app in your browser or add it to your Home Screen.</p></section>';
  if(route!==lastPage){if(route==='register'||route==='login')mode=route;else if(route==='checkout'&&!user)mode='login';lastPage=route}
  return screen(route);
 }
 let stripeScript=null,paypalScript=null;
 function loadScript(id,src){return new Promise((resolve,reject)=>{const script=document.createElement('script');script.id=id;script.src=src;script.async=true;script.onload=resolve;script.onerror=()=>{script.remove();reject(Error('Payment checkout could not load. Please try again.'))};document.head.append(script)})}
 function mountPayments(){
  const table=document.querySelector('stripe-pricing-table');
  if(table&&!table.dataset.mounted){table.dataset.mounted='true';if(!stripeScript)stripeScript=loadScript('spiritual-stripe-table','https://js.stripe.com/v3/pricing-table.js').catch(error=>{stripeScript=null;throw error});stripeScript.catch(()=>{if(table.isConnected)table.replaceWith(document.createTextNode('Stripe checkout could not load. Refresh or choose another payment option.'))})}
  const target=document.getElementById('membership-paypal-button');
  if(!target||target.dataset.mounted)return;
  const plan=target.dataset.plan;
  target.dataset.mounted='true';
  const endLoading=text=>{
   if(!target.isConnected)return;
   target.textContent=text;
   target.setAttribute('aria-busy','false');
  };
  if(!paypalScript){
   const src='https://www.paypal.com/sdk/js?'+new URLSearchParams({
    'client-id':config.paypal_card_client_id,vault:'true',intent:'subscription',currency:'USD','enable-funding':'card'
   });
   paypalScript=new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.async=true;script.src=src;script.dataset.namespace='spiritualPayPal';script.onload=resolve;
    script.onerror=()=>{script.remove();paypalScript=null;reject(Error('Card checkout could not load.'));};
    document.head.append(script);
   });
  }
  paypalScript.then(()=>{
   if(!target.isConnected)return;
   const sdk=window.spiritualPayPal;
   const card=sdk.Buttons({
    fundingSource:sdk.FUNDING.CARD,
    style:{shape:'rect',layout:'vertical',color:'black'},
    createSubscription:async(data,actions)=>{
     const context=await request('/paypal/context',{plan});
     return actions.subscription.create({plan_id:context.plan_id,custom_id:context.custom_id});
    },
    onApprove:async(data)=>action(async()=>{
     await request('/paypal/confirm',{subscription_id:data.subscriptionID});
     message='Payment approval received. Access starts after we verify the payment.';
     await refresh();
    }),
    onCancel:()=>action(async()=>{message='Checkout cancelled.';}),
    onError:()=>action(async()=>{message='Checkout could not complete. Check your payment status before trying again.';})
   });
   if(!card.isEligible()){
    endLoading('Debit or credit card checkout is unavailable for this purchase. You can check the other payment options in My account.');
    return;
   }
   target.replaceChildren();
   return card.render(target).then(()=>{if(target.isConnected)target.setAttribute('aria-busy','false');});
  }).catch(()=>endLoading('Card checkout could not load. Refresh the page to try again.'));
 }
 return {invitation,mountPayments,page,initialize,headers,blocked,screen,show,storage,accessDenied,get user(){return user},get required(){return config.required},get chatAvailable(){return Boolean(config.chat_available)}};
})();
