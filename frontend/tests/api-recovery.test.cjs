const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const source=fs.readFileSync(require.resolve('../app.js'),'utf8');
const apiSource=source.slice(source.indexOf('async function api('),source.indexOf('\nconst post='));
function client(responses){let calls=0;const denied=[];const context=vm.createContext({API:'/api',AbortController,setTimeout,clearTimeout,Membership:{headers:()=>({'X-Session-Token':'private-test-session'}),accessDenied:s=>denied.push(s)},fetch:async(url,options)=>{calls++;assert.equal(options.headers['X-Session-Token'],'private-test-session');const r=responses.shift();if(r instanceof Error)throw r;return r;}});vm.runInContext(apiSource,context);return {call:options=>context.api('/tool',options),calls:()=>calls,denied};}
const response=(status,data)=>({ok:status===200,status,json:async()=>data});
test('GET recovers once from transient backend startup and network failure',async()=>{for(const failure of [response(503,{}),new TypeError('Failed to fetch')]){const c=client([failure,response(200,{ready:true})]);assert.equal((await c.call()).ready,true);assert.equal(c.calls(),2);}});
test('authorization errors are not retried or bypassed',async()=>{for(const status of [401,403]){const c=client([response(status,{detail:'Membership required'})]);await assert.rejects(c.call(),/Membership required/);assert.equal(c.calls(),1);assert.deepEqual(c.denied,[status]);}});
test('POSTs are never automatically repeated, preventing duplicate writes',async()=>{const c=client([new TypeError('Failed to fetch')]);await assert.rejects(c.call({method:'POST',body:'{}'}),/Check your connection/);assert.equal(c.calls(),1);});
test('repeated timeout gives a useful error and remains bounded',async()=>{const error=new Error('timeout');error.name='AbortError';const c=client([error,error]);await assert.rejects(c.call(),/taking longer to respond/);assert.equal(c.calls(),2);});
