const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const frontend=path.resolve(__dirname,'..');
function setup(){
 const window={localStorage:{getItem:()=>null},SV_RITUAL_COUNTRIES:[]};
 const context=vm.createContext({window,document:{addEventListener:()=>{}}});
 vm.runInContext(fs.readFileSync(path.join(frontend,'ritual-world-data.js'),'utf8'),context);
 vm.runInContext(fs.readFileSync(path.join(frontend,'ritual-library.js'),'utf8'),context);
 return window;
}
const features=['Love & Self-Love','Moon & Manifestation','Dark & Shadow Work','Celtic & Irish Traditions','Demonology & Spirit Lore','Women in Spiritual History'].map(title=>({title,subtitle:'Explore this theme',practice:'Original reflection',body:'A gentle modern practice.'}));
const book=[{title:'Start Here',text:'Your first page.'},{title:'Continue',text:'Your next page.'},{title:'Reflect',text:'Your closing page.'}];
test('all three ritual artwork files are real, non-empty binary assets',()=>{
 for(const filename of ['ritual-featured-six.webp','ritual-garden-circle.webp','ritual-enchanted-bookshelf.webp']){
  const file=path.join(frontend,'assets',filename);
  assert.ok(fs.existsSync(file),filename);
  assert.ok(fs.statSync(file).size>1000,filename);
 }
});
test('six unique illustrated collections render in the approved order',()=>{
 const window=setup();
 const html=window.SpiritualRitualLibrary.render({features,book,position:0,letter:'A'});
 assert.equal((html.match(/class="sv-ritual-card"/g)||[]).length,6);
 let previous=-1;
 for(const feature of features){
  const escaped=feature.title.replace(/&/g,'&amp;');
  const index=html.indexOf('<strong>'+escaped+'</strong>');
  assert.ok(index>previous,feature.title+' renders in order');previous=index;
 }
 for(const artPosition of ['--sv-art-x:0%;--sv-art-y:0%','--sv-art-x:50%;--sv-art-y:0%','--sv-art-x:100%;--sv-art-y:0%','--sv-art-x:0%;--sv-art-y:100%','--sv-art-x:50%;--sv-art-y:100%','--sv-art-x:100%;--sv-art-y:100%'])assert.ok(html.includes(artPosition));
 assert.ok(html.includes('ritual-garden-circle.webp')===false,'hero background belongs in CSS');
 assert.ok(html.includes('ritual-enchanted-bookshelf.webp'));
});
test('book page navigation controls and private save action render',()=>{
 const html=setup().SpiritualRitualLibrary.render({features,book,position:1,letter:'A'});
 for(const action of ['ritual-book-prev','ritual-book-next','ritual-bookmark','ritual-page-journal'])assert.ok(html.includes('data-action="'+action+'"'));
 assert.ok(html.includes('Page 2 of 3'));
 assert.ok(html.includes('Continue'));
});
test('country browse is clickable and opens researched ritual guides where available',()=>{
 const window=setup();
 assert.equal(window.SV_RITUAL_COUNTRIES.length,249);
 assert.equal(window.SV_RITUAL_COUNTRIES[0],'Afghanistan');
 assert.equal(window.SV_RITUAL_COUNTRIES.at(-1),'Zimbabwe');
 const html=window.SpiritualRitualLibrary.render({features,book,letter:'Z'});
 assert.ok(html.includes('Zimbabwe'));
 assert.ok(!html.includes('Afghanistan</span>'));
 assert.ok(html.includes('data-action="ritual-country"'));
 assert.ok(html.includes('Country research guide'));
 assert.ok(html.includes('Indigenous nations'));
});


test('researched country entries show cultural context and source links',()=>{
 const window=setup();
 const html=window.SpiritualRitualLibrary.render({features,book,letter:'M',country:'Mexico'});
 assert.ok(html.includes('Día de los Muertos'));
 assert.ok(html.includes('Indigenous communities'));
 assert.ok(html.includes('https://ich.unesco.org/es/RL/la-fiesta-indigena-dedicada-a-los-muertos-en-mexico-00054'));
 assert.ok(html.includes('data-action="ritual-country-close"'));
});


test('additional researched country guides open from their A-Z letter',()=>{
 const window=setup();
 const thailand=window.SpiritualRitualLibrary.render({features,book,letter:'T',country:'Thailand'});
 assert.ok(thailand.includes('Songkran, traditional Thai New Year festival'));
 assert.ok(thailand.includes('https://ich.unesco.org/en/RL/songkran-in-thailand-traditional-thai-new-year-festival-01719'));
 const peru=window.SpiritualRitualLibrary.render({features,book,letter:'P',country:'Peru'});
 assert.ok(peru.includes('Pilgrimage to the sanctuary of the Lord of Qoyllurit'));
});

test('each of the six Manifest collections offers five detailed selectable manifestations',()=>{
 const html=setup().SpiritualRitualLibrary.render({features,book,letter:'A'});
 assert.equal((html.match(/data-action="ritual-manifest-select"/g)||[]).length,30);
 for(let collection=0;collection<6;collection++){
  const choices=html.match(new RegExp('data-collection="'+collection+'" data-choice="\\d+"','g'))||[];
  assert.equal(choices.length,5,'collection '+collection+' has five choices');
 }
 for(const phrase of ['What you may need:','When to do it:','Choose this','I deserve care','I approach unfamiliar history'])assert.ok(html.includes(phrase),phrase);
});
test('every listed country or territory opens a non-empty cultural guide',()=>{
 const window=setup();
 const details=window.SV_RITUAL_COUNTRY_DETAILS;
 for(const country of window.SV_RITUAL_COUNTRIES){
  assert.ok(Array.isArray(details[country])&&details[country].length>0,'missing '+country);
  const item=details[country][0];
  for(const field of ['title','region','summary','context','source'])assert.ok(item[field],country+' missing '+field);
 }
});
