const {test}=require('node:test');
const assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const path=require('node:path');
const script=path.join(__dirname,'../scripts/skip-review-deploy.mjs');
test('Netlify cancels this review branch before building, including PRs targeting main',()=>{
 for(const values of [{BRANCH:'fix/yearly-gift-access'},{BRANCH:'main',HEAD:'fix/yearly-gift-access'},{BRANCH:'fix/one-time-checkout'},{BRANCH:'main',HEAD:'fix/one-time-checkout'},{BRANCH:'fix/subscribe-entry'},{BRANCH:'main',HEAD:'fix/subscribe-entry'},{BRANCH:'fix/single-card-checkout'},{BRANCH:'main',HEAD:'fix/single-card-checkout'},{BRANCH:'fix/home-membership-footer'},{BRANCH:'main',HEAD:'fix/home-membership-footer'},{BRANCH:'fix/tool-loading-and-sky'},{BRANCH:'main',HEAD:'fix/tool-loading-and-sky'},{BRANCH:'fix/membership-trial-wording'},{BRANCH:'main',HEAD:'fix/membership-trial-wording'},{BRANCH:'fix/coordinated-membership-launch'},{BRANCH:'main',HEAD:'fix/coordinated-membership-launch'},{BRANCH:'fix/stripe-restricted-live-keys'},{BRANCH:'main',HEAD:'fix/stripe-restricted-live-keys'},{BRANCH:'release/neon-memberships-review'},{BRANCH:'main',HEAD:'release/neon-memberships-review'},{BRANCH:'feature/manual-memberships'},{BRANCH:'feature/neon-postgres-memberships'},{BRANCH:'review/prelaunch-audit'},{BRANCH:'main',HEAD:'review/prelaunch-audit'}]){
  assert.equal(spawnSync(process.execPath,[script],{env:{...process.env,BRANCH:'',HEAD:'',COMMIT_REF:'',...values}}).status,0);
 }
});
test('the review guard does not disable the normal production build policy',()=>{
 assert.equal(spawnSync(process.execPath,[script],{env:{...process.env,BRANCH:'main',HEAD:'main',COMMIT_REF:'test-sha'}}).status,1);
});
