/** Spiritual Vibz • Bare React Native CLI app. No Expo. */
import React,{useContext,useEffect,useState,useRef} from 'react';
import {Image,ScrollView,Text,View,TouchableOpacity,TextInput,ActivityIndicator,Alert,Linking,useWindowDimensions,StyleSheet,StatusBar,Animated} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import {SafeAreaView,useSafeAreaInsets} from 'react-native-safe-area-context';
import {NavigationContainer,NavigationContext} from '@react-navigation/native';
import {BottomTabBar,BottomTabBarProps,createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {Home,Shuffle,BookOpen,Moon,Star,BookText,ChevronRight,ArrowRight,MessageCircle} from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {API_BASE_URL} from './src/api/spiritualVibezClient';
import {IllustratedCard,IllustratedToolCard,SpreadIllustration,UI_PANELS,CardArtName,HomePaletteContext} from './src/components/IllustratedCard';

import {normalizeSpreads,matchesVibe} from './src/api/spreads';
import {ContentActions,ContentLocationContext} from './src/components/ContentActions';
import {subscribeJournal} from './src/content/journal';
import {ClearGlassSurface} from './src/components/ClearGlassSurface';
import {RuneCastingExperience} from './src/components/RuneCastingExperience';
import {MetadataChart} from './src/components/MetadataChart';
import {EquinoxCalendar} from './src/components/EquinoxCalendar';
import {RITUAL_COUNTRIES,RITUAL_GUIDES} from './src/data/ritualWorld';
import {ReferenceHome} from './src/components/ReferenceHome';
import {LearningCard} from './src/components/LearningCard';
import {VibeFilter} from './src/components/VibeFilter';
import {NativeBirthChart,NativeDailySky,NativeDailySkyMini} from './src/components/CosmicTools';
import {HouseLessons,NumerologyLessons,PlanetLessons,TarotNumberLessons} from './src/components/LearningReference';
import {TAROT_IMAGES} from './src/data/tarotImages';
import tarotCards from './src/data/tarotCards.json';

const BACKEND = API_BASE_URL;
const STORE_URL='https://neurospicymystic.com/';
const SCENIC_BACKGROUND=require('./assets/night-sky-background.png');
const SPREAD_ART={
 'spread-trust-your-gut-illustrated.png':require('./assets/spread-trust-your-gut-illustrated.png'),
 'spread-next-phase-illustrated.png':require('./assets/spread-next-phase-illustrated.png'),
 'spread-reset-energy-illustrated.png':require('./assets/spread-reset-energy-illustrated.png'),
 'spread-grounding-illustrated.png':require('./assets/spread-grounding-illustrated.png'),
} as const;
const C={purple:'#6522B4',plum:'#3A156B',pink:'#F71C9F',lilac:'#BE6DEC',peach:'#FFD0AE',cream:'#FFF1FC',aqua:'#84EAE6',ink:'#291345',white:'#FFFFFF'};
const SIGNS=['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'];
const Tab=createBottomTabNavigator();
const exampleSpreads=[
 {id:'reset-energy',title:'Reset Your Energy',category:'wellbeing',cardCount:4,questions:['What drains me?','What can I release?','What can restore me?','One small step forward'].map((q,i)=>({slot:i+1,title:'Position '+(i+1),q}))},
 {id:'trust-your-gut',title:'Trust Your Gut',category:'crossroads',cardCount:5,questions:['What do I know?','What causes doubt?','What deserves care?','What can I let go?','My next step'].map((q,i)=>({slot:i+1,title:'Position '+(i+1),q}))},
 {id:'at-a-crossroads',title:'At a Crossroads',category:'decisions',cardCount:5,questions:['The choice before me','What pulls me one way','What pulls me another','What matters most','My next decision'].map((q,i)=>({slot:i+1,title:'Position '+(i+1),q}))},
 {id:'stepping-into-new-timeline',title:'The Next Phase',category:'purpose',cardCount:6,questions:['An ending','A new opportunity','A resource','What I can release','My direction','The first action'].map((q,i)=>({slot:i+1,title:'Position '+(i+1),q}))},
 {id:'mindfulness-calm',title:'Grounding',category:'wellbeing',cardCount:5,questions:['Body','Mind','Emotion','Support','Next action'].map((q,i)=>({slot:i+1,title:'Position '+(i+1),q}))}
];
const extendedCards=tarotCards;
const exploreGroups=[
 {title:'Account & Community',items:[['account','👤','Account'],['register','✍️','Create Profile'],['login','🔐','Log In'],['chat','💬','Chat Rooms'],['space','🌐','Visit My Space']]},
 {title:'Astrology & Charts',items:[['moon','🌒','Natal Moon Phase'],['natal','🪐','Natal Birth Chart'],['bazi','🐲','Chinese Zodiac & BaZi'],['houses','🏡','Astrology Houses'],['asteroids','☄️','Asteroids'],['astro','🌍','Astrocartography'],['calendar','🗓️','13-Month Calendar']]},
 {title:'Numbers & Love',items:[['metadata','🔢','Your Metadata'],['life','🔢','Life Path Calculator'],['numbers','✨','Numerology'],['love','💖','Love Match']]},
 {title:'Wellness & Rituals',items:[['sound','🎵','Sound Frequencies'],['rituals','🕯️','Ritual Library'],['cycle','🌸','Moon & Fairy Tracker'],['shadow','🌗','Shadow Work Journey']]},
 {title:'Divination & More',items:[['runes','ᚠ','Cast the Runes'],['pendulum','🔮','Pendulum'],['oracle','💬','Mystic Companion'],['store','🛍️','Mystic Shop / Store']]}
];

async function get(path:string){const r=await fetch(BACKEND+path);if(!r.ok)throw Error('Backend unavailable ('+r.status+')');return r.json()}
async function post(path:string,payload:any){const r=await fetch(BACKEND+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});if(!r.ok)throw Error('Backend unavailable ('+r.status+')');return r.json()}
function BrandWordmark(){const {width}=useWindowDimensions();const logoWidth=Math.min(348,width-48);return <Image accessibilityRole="image" accessibilityLabel="Spiritual Vibz" source={require('./assets/spiritual-vibz-logo-compact.png')} resizeMode="contain" style={{width:logoWidth,height:logoWidth*793/1984,marginBottom:7}}/>}
function Header({label='Spiritual Vibz',subtitle='ZODIAC, TAROT & MORE'}:{label?:string,subtitle?:string}){
 return <View style={st.header}>{label==='Spiritual Vibz'?<BrandWordmark/>:<Text style={st.brand}>☾ {label} ✦</Text>}<Text style={st.tagline}>{subtitle}</Text></View>;
}
function Screen({children,home=false,header,route='home'}:{children:React.ReactNode,home?:boolean,header?:React.ReactNode,route?:string,title?:string,value?:any,imageSource?:any}){const {width,height}=useWindowDimensions();const insets=useSafeAreaInsets();const navigation:any=useContext(NavigationContext)||{canGoBack:()=>false,goBack:()=>{},navigate:()=>{}};const mobileHome=home&&width<960;const back=()=>navigation.canGoBack()?navigation.goBack():navigation.navigate('Home');return <ContentLocationContext.Provider value={route}><View style={{flex:1,backgroundColor:home?'#eee5f7':'#0b0718'}}>{!home?<Image source={SCENIC_BACKGROUND} resizeMode="cover" style={{position:'absolute',right:0,bottom:0,width:Math.max(width,height*1672/941),height}} accessible={false}/>:<LinearGradient colors={['#edddfa','#f5ddf4','#dfcaf0']} start={{x:0,y:0}} end={{x:1,y:1}} style={StyleSheet.absoluteFillObject}/>}<SafeAreaView edges={['top']} style={st.safe}>{!home?<View style={st.screenActionBar}><TouchableOpacity accessibilityRole="button" accessibilityLabel="Back to previous page" onPress={back}><Text style={st.screenActionText}>← Back</Text></TouchableOpacity><TouchableOpacity accessibilityRole="button" accessibilityLabel="Sound Frequencies" onPress={()=>navigation.navigate('Menu',{tool:'sound'})}><Text style={st.screenActionText}>♫ Sound Frequencies</Text></TouchableOpacity></View>:null}{header}<ScrollView keyboardShouldPersistTaps="handled" scrollIndicatorInsets={mobileHome?{bottom:88+insets.bottom}:undefined} contentContainerStyle={[st.page,home?{maxWidth:'100%',paddingHorizontal:0,...(mobileHome?{paddingBottom:Math.max(110,104+insets.bottom)}:{})}:null]}>{children}</ScrollView>{!home?<TouchableOpacity accessibilityRole="button" accessibilityLabel="Back to previous page" onPress={back} style={[st.pageBackBottom,{marginBottom:Math.max(8,insets.bottom)}]}><Text style={st.pageBackText}>← Back</Text></TouchableOpacity>:null}</SafeAreaView></View></ContentLocationContext.Provider>}
function HomeTopBar({navigation}:any){
 return <LinearGradient colors={['#ffffff','#fbf8ff','#ffffff']} start={{x:0,y:0}} end={{x:1,y:0}} style={st.homeTopBar}>
  <TouchableOpacity accessibilityRole="button" accessibilityLabel="Spiritual Vibz Home" onPress={()=>navigation.navigate('Home')} style={st.homeAvatar}><Image source={require('./assets/home-portrait-avatar.png')} resizeMode="contain" style={{width:56,height:56}} accessible={false}/></TouchableOpacity>
  <TouchableOpacity accessibilityRole="button" accessibilityLabel="Menu" onPress={()=>navigation.navigate('Menu')} style={st.homeExplore}><Star size={23} color="#35174d"/><Text style={st.homeExploreLabel}>Menu</Text></TouchableOpacity>
  <TouchableOpacity accessibilityRole="button" accessibilityLabel="Sound Frequencies" onPress={()=>navigation.navigate('Menu',{tool:'sound'})} style={st.homeExplore}><Text style={st.homeExploreLabel}>♫ Sound Frequencies</Text></TouchableOpacity>
 </LinearGradient>
}

function Title({eyebrow,title,sub,large=false}:{eyebrow:string,title:string,sub?:string,large?:boolean}){return <View style={{marginBottom:16}}><Text style={st.kicker}>{eyebrow.toUpperCase()} ✦</Text><Text style={[st.title,large?{fontSize:40,lineHeight:52,textShadowRadius:0}:null]}>{title}</Text>{sub?<Text style={st.subtitle}>{sub}</Text>:null}</View>}
function Action({text,onPress,secondary=false,disabled=false}:{text:string,onPress:()=>void,secondary?:boolean,disabled?:boolean}){const light=useContext(HomePaletteContext);return <TouchableOpacity accessibilityRole="button" onPress={onPress} disabled={disabled} style={[{alignSelf:'flex-start',marginTop:10,marginBottom:8},disabled?{opacity:.5}:null]}><ClearGlassSurface radius={28} style={{paddingVertical:11,paddingHorizontal:13,flexDirection:'row',gap:8,alignItems:'center',justifyContent:'center'}}><Text style={[st.actionLabel,light?st.homeInk:null]}>{text}</Text><ArrowRight size={16} color={light?'#35174d':'#fff'}/></ClearGlassSurface></TouchableOpacity>}
function Info({children,warning=false}:{children:React.ReactNode,warning?:boolean}){return <View style={[st.info,warning?{backgroundColor:'#FFF0D3'}:null]}><Text style={st.infoText}>{children}</Text></View>}
function Panel({children}:{children:React.ReactNode,exportTitle?:string,exportValue?:any,imageSource?:any}){return <ClearGlassSurface style={st.panel}>{children}</ClearGlassSurface>}
function ResultDetails({value}:{value:any}):React.ReactElement|null{
 if(value==null)return null;
 if(Array.isArray(value))return <>{value.map((x,i)=><View key={i} style={{marginBottom:12}}><ResultDetails value={x}/></View>)}</>;
 if(typeof value==='object')return <>{Object.entries(value).filter(([key])=>!['id','session_id','user_id','brand'].includes(key)&&!key.endsWith('_svg')).map(([key,item])=><View key={key} style={{marginBottom:9}}><Text style={[st.panelTitle,{fontSize:14,textTransform:'capitalize'}]}>{key.replace(/_/g,' ')}</Text><ResultDetails value={item}/></View>)}</>;
 const content=String(value);
 if(/^https?:\/\//.test(content))return <Text accessibilityRole="link" style={[st.body,{color:C.purple,textDecorationLine:'underline'}]} onPress={()=>Linking.openURL(content).catch(()=>Alert.alert('Unable to open link','Please try again.'))}>{content} ↗</Text>;
 return <Text selectable style={st.body}>{content}</Text>;
}
function Input({title,value,onChange,placeholder='',keyboardType='default'}:{title:string,value:string,onChange:(s:string)=>void,placeholder?:string,keyboardType?:any}){return <View style={{marginBottom:13}}><Text style={st.formLabel}>{title}</Text><TextInput style={st.input} value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor="#9682A1" keyboardType={keyboardType}/></View>}
function OptionRow({choices,value,onSelect}:{choices:string[],value:string,onSelect:(v:string)=>void}){return <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:8,paddingVertical:8}}>{choices.map(x=><TouchableOpacity key={x} onPress={()=>onSelect(x)} style={[st.chip,x===value?st.chipActive:null]}><Text style={[st.chipText,x===value?{color:'#fff'}:null]}>{x}</Text></TouchableOpacity>)}</ScrollView>}
function TarotImage({card,width=96,reversed=false}:{card:any,width?:number,reversed?:boolean}){return <Image accessibilityLabel={card.name+(reversed?' — reversed':'')} source={TAROT_IMAGES[card.id]} resizeMode="contain" style={{width,height:width*5/3,borderRadius:6,alignSelf:'center',marginVertical:6,transform:[{rotate:reversed?'180deg':'0deg'}]}}/>}
function ArtTile({name,label,width,onPress}:{name:CardArtName,label:string,width:number,onPress:()=>void}){return <IllustratedCard asset={name} width={width} label={label} onPress={onPress}/>}
function ArtSpread({name,label,width,onPress,cardCount}:{name:CardArtName|keyof typeof SPREAD_ART,label:string,width:number,onPress:()=>void,cardCount?:number}){
 return name in UI_PANELS?<IllustratedCard asset={name as CardArtName} width={width} label={label} onPress={onPress} meta={cardCount!=null?cardCount+' cards':undefined}/>:<View style={{width,marginBottom:11}}><TouchableOpacity accessibilityRole="button" accessibilityLabel={label} onPress={onPress}><Image style={{width,aspectRatio:4/3,borderRadius:19}} source={SPREAD_ART[name as keyof typeof SPREAD_ART]} resizeMode="contain" /></TouchableOpacity></View>;
}

const featureImages=[['home_daily_card','Daily'],['home_shuffle_spread','Spreads'],['home_learn_tarot','Learn'],['home_birth_chart','Birth']] as const;
const favourite=[['Trust Your Gut','spread-trust-your-gut-illustrated.png'],['At a Crossroads','spreads_crossroads'],['The Next Phase','spread-next-phase-illustrated.png'],['Reset Your Energy','spread-reset-energy-illustrated.png'],['Grounding','spread-grounding-illustrated.png']] as const;
const extra=[['Moon Phase','journal_moon_phase','Cosmos',undefined],['Numerology','journal_numerology','Menu','numbers'],['Saved Readings','journal_saved_readings','Journal',undefined],['Rituals','journal_rituals','Menu','rituals']] as const;

function HomePortal({navigation}:any){const {width}=useWindowDimensions();const contentW=Math.min(width,600)-24;const tileW=(contentW-12)/2;
 const [spreads,setSpreads]=useState<any[]>(exampleSpreads);
 useEffect(()=>{get('/tarot/spreads').then(x=>{if(x.spreads?.length)setSpreads(normalizeSpreads(x.spreads))}).catch(()=>{})},[]);
 return <View accessibilityLabel="Your original portal features" style={{position:'relative',marginTop:0,paddingTop:12,backgroundColor:'#eee5f7'}}><View style={{width:contentW,alignSelf:'center'}}><Image source={require('./assets/home-light-portal.png')} accessible={false} resizeMode="cover" style={{position:'absolute',top:-12,left:-12,width:width,height:850,opacity:.9}}/><View style={{flexDirection:'row',gap:10,flexWrap:'wrap',marginBottom:14}}><Action text="Try a spread" onPress={()=>navigation.navigate('Spreads')}/><Action text="Learn tarot" onPress={()=>navigation.navigate('Learn')}/></View>

 <View style={st.twoCols}>{featureImages.map(([file,target])=><ArtTile key={file} name={file} label={target} width={tileW} onPress={()=>target==='Daily'?navigation.navigate('Learn',{daily:true}):target==='Birth'?navigation.navigate('Menu',{tool:'natal'}):navigation.navigate(target)}/>)}</View>
 <View style={st.sectionRow}><Text style={[st.section,st.homeInk]}>Fan-favorite spreads ♡</Text><TouchableOpacity onPress={()=>navigation.navigate('Spreads')}><Text style={{color:'#35174d',fontWeight:'900'}}>See all →</Text></TouchableOpacity></View>
 <View style={st.twoCols}>{favourite.map(([label,file])=><ArtSpread key={file} name={file} label={label} width={tileW} cardCount={spreads.find(x=>x.title.toLowerCase()===label.toLowerCase())?.cardCount} onPress={()=>navigation.navigate('Spreads',{favorite:label})}/>)}</View>
 <Text style={[st.section,st.homeInk]}>More to explore ✨</Text><View style={[st.twoCols,{justifyContent:'center'}]}>{extra.map(([label,art,target,tool])=>{
  const open=()=>navigation.navigate(target,tool?{tool}:undefined);
  return art in UI_PANELS?<IllustratedCard key={label} asset={art as CardArtName} width={art==='journal_rituals'?contentW:tileW} label={label} onPress={open}/>:<TouchableOpacity key={label} accessibilityLabel={label} accessibilityRole="button" style={[st.toolTile,{width:tileW}]} onPress={open}><Text style={{fontSize:33}}>{art}</Text><Text style={st.toolName}>{label}</Text><ChevronRight color={C.pink}/></TouchableOpacity>;
 })}</View>
 <Action text="Open menu" onPress={()=>navigation.navigate('Menu')}/>

 <Image source={require('./assets/neurospicy-mystic-logo.png')} accessibilityLabel="NeuroSpicy Mystic" resizeMode="contain" style={{width:210,height:210,alignSelf:'center',marginTop:36}}/></View> </View>;
}

export function HomeScreen({navigation}:any){const {width}=useWindowDimensions();return <HomePaletteContext.Provider value={true}><Screen home header={<HomeTopBar navigation={navigation}/>}><ReferenceHome navigation={navigation}/><NativeDailySkyMini onOpen={()=>navigation.navigate('Cosmos')}/>{width<960?<HomePortal navigation={navigation}/>:null}</Screen></HomePaletteContext.Provider>}

export function SpreadsScreen({route}:any){const {width:screenWidth}=useWindowDimensions();const [items,setItems]=useState<any[]>(exampleSpreads);const [selected,setSelected]=useState<any>(null);const [cards,setCards]=useState<Record<number,any>>({});const [reading,setReading]=useState('');const [question,setQuestion]=useState('');const [error,setError]=useState('');const [busy,setBusy]=useState(false);const [search,setSearch]=useState('');const [vibe,setVibe]=useState('All');const [connected,setConnected]=useState(false);
 useEffect(()=>{get('/tarot/spreads').then(x=>{setItems(normalizeSpreads(x.spreads||[]));setConnected(true)}).catch(()=>{})},[]);
 useEffect(()=>{const f=route.params?.favorite;if(f&&items.length){const found=items.find(x=>x.title?.toLowerCase()===f.toLowerCase());if(found){setSelected(found);setCards({});setReading('')}}},[route.params,items]);
 const start=(s:any)=>{setSelected(s);setCards({});setReading('');setQuestion('');setError('')};
 const randomize=()=>{if(items.length)start(items[Math.floor(Math.random()*items.length)])};
 const shown=items.filter(x=>(x.title+' '+(x.originalTitle||'')).toLowerCase().includes(search.toLowerCase())&&matchesVibe(x,vibe));
 const draw=async(slot:number)=>{if(!selected||busy||cards[slot])return;setBusy(true);setError('');try{const x=await post('/tarot/spreads/deal-slot',{spread_id:selected.id,slot_num:slot,exclude_card_ids:Object.values(cards).map((d:any)=>d.card.id)});setCards(old=>({...old,[slot]:x}))}catch{const existing=Object.values(cards).map((x:any)=>x.card.id);const pool=extendedCards.filter(x=>!existing.includes(x.id));const card=pool[Math.floor(Math.random()*pool.length)];setCards(old=>({...old,[slot]:{slot,card:{...card,orientation:'Upright',meaning:card.upright}}}))}finally{setBusy(false)}};
 const completeSpreadText=selected&&reading?[
  selected.title,
  question?'Your question: '+question:'',
  selected.desc?'About the spread: '+selected.desc:'',
  ...(selected.questions||[]).map((q:any)=>{
   const drawn=cards[q.slot]?.card;
   return 'Position '+q.slot+': '+(q.title||'Card '+q.slot)+'\nQuestion: '+(q.q||'')+
    '\nDrawn card: '+(drawn?.name||'Not yet revealed')+
    (drawn?.orientation?' ('+drawn.orientation+')':'')+
    '\nInterpretation: '+(drawn?.meaning||drawn?.upright||'Not yet interpreted');
  }),
  'Overall interpretation\n'+reading
 ].filter(Boolean).join('\n\n'):'';
 const completeSpreadImages=selected&&reading?(selected.questions||[])
  .map((q:any)=>cards[q.slot]?.card)
  .filter(Boolean)
  .map((card:any)=>TAROT_IMAGES[card.id])
  .filter(Boolean):[];
 const interpret=async()=>{if(!selected)return;setBusy(true);try{const r=await post('/tarot/spreads/synthesize',{spread_id:selected.id,question,drawn_cards:Object.values(cards).map((v:any)=>({slot:v.slot,card_id:v.card.id,orientation:v.card.orientation})),save_to_journal:false});setReading(r.synthesis)}catch{const details=(selected.questions||[]).map((q:any)=>{const card=cards[q.slot]?.card;return card?(q.title||'Position '+q.slot)+': '+card.name+' ('+card.orientation+') — '+card.meaning:''}).filter(Boolean);setReading(selected.title+' — combined reflection'+(question?'\nYour question: '+question:'')+'\n\n'+details.join('\n\n')+'\n\nRead the opening position as the starting point, the middle cards as context and tension, and the final position as a possible next step. Which card feels most relevant to your question, and what practical action follows from it?')}finally{setBusy(false)}};
 return <Screen route="spreads" title={selected?.title||'Tarot spreads'} value={selected?{...selected,drawn_cards:Object.values(cards),reading}:undefined}><IllustratedCard asset="spreads_header" label="Spreads screen header"/>{selected?<>
 <TouchableOpacity style={{marginBottom:15}} onPress={()=>setSelected(null)}><Text style={st.back}>← Browse all spreads</Text></TouchableOpacity><Title eyebrow="The spread studio" title={selected.title} sub="Tap each numbered position to reveal its card."/>
 <ClearGlassSurface style={st.readingBoard}><Text style={st.readingLabel}>✦ YOUR READING ✦</Text><View style={st.slotWrap}>{(selected.questions||[]).map((q:any)=><View key={q.slot} style={{width:112}}><TouchableOpacity onPress={()=>draw(q.slot)} disabled={!!cards[q.slot]||busy} style={[st.slot,cards[q.slot]?st.slotOpen:null]}>{cards[q.slot]?<TarotImage card={cards[q.slot].card} width={96} reversed={cards[q.slot].card.orientation==='Reversed'}/>:<View style={{width:96,height:160,borderRadius:9,borderWidth:2,borderColor:'#ffd75a',backgroundColor:'#562391',justifyContent:'center',alignItems:'center'}}><Text style={{color:'#ffe67a',fontSize:30}}>✦ ☾ ✦</Text></View>}<Text style={[st.slotText,cards[q.slot]?{color:'#fff9fe'}:null]}>{cards[q.slot]?cards[q.slot].card.name:'CARD '+q.slot}</Text><Text style={st.slotHint}>{cards[q.slot]?cards[q.slot].card.orientation:'TAP TO REVEAL'}</Text></TouchableOpacity></View>)}</View></ClearGlassSurface>
 {(selected.questions||[]).map((q:any)=><Panel key={q.slot}><Text style={st.panelTitle}>{q.slot}. {q.title||'Position '+q.slot}</Text><Text style={st.body}>{q.q}</Text>{cards[q.slot]?<Text style={st.meaning}>{cards[q.slot].card.name}: {cards[q.slot].card.meaning}</Text>:null}</Panel>)}
 <Input title="Your question or intention (optional)" value={question} onChange={setQuestion} placeholder="What would you like this spread to help you reflect on?"/>{error?<Info warning>{error}</Info>:null}<Action text={busy?'Working…':'Interpret my reading ✨'} onPress={interpret} disabled={busy||Object.keys(cards).length!==(selected.questions||[]).length}/>
 {reading?<><Panel exportTitle={selected.title}><Text style={st.panelTitle}>💖 Your overall reading</Text><Text style={st.body}>{reading}</Text></Panel><ContentActions title={selected.title+' — Complete Tarot Spread'} text={completeSpreadText} imageSources={completeSpreadImages} route="spreads"/></>:null}<Action text="Shuffle again" secondary onPress={()=>start(selected)}/>
 </>:<>
 <IllustratedCard asset="spreads_randomize" label="Randomize a Spread" onPress={randomize}/>
 <VibeFilter value={vibe} onChange={setVibe}/>
 {([["Trust Your Gut","spreads_trust_gut"],["At a Crossroads","spreads_crossroads"],["The Next Phase","spreads_next_phase"]] as const).map(([title,art])=>{
  const match=shown.find(x=>x.title.toLowerCase()===title.toLowerCase());
  return match?<ArtSpread key={art} name={art} label={title} width={Math.min(screenWidth-24,580)} cardCount={match.cardCount} onPress={()=>start(match)}/>:null;
 })}
 <Input title="Find your vibe" value={search} onChange={setSearch} placeholder="Search tarot spreads"/>
 {!connected?<Info>Showing sample spread layouts. Connect your existing backend to load all 48.</Info>:null}
 {shown.map(s=><View key={s.id}><TouchableOpacity style={{marginBottom:0}} onPress={()=>start(s)}><ClearGlassSurface radius={18} style={[st.spreadRow,{marginBottom:0}]}><SpreadIllustration category={s.category}/><View style={{flex:1}}><Text style={st.spreadTitle}>{s.title}</Text><Text style={st.muted}>{s.cardCount} cards · {s.category}</Text></View><ChevronRight size={21} color="#fff9fe"/></ClearGlassSurface></TouchableOpacity></View>)}
 </>}</Screen>
}
export function LearnScreen({route}:any){const [all,setAll]=useState<any[]>(extendedCards);const [selected,setSelected]=useState<any>(null);const [mode,setMode]=useState('home');const [quiz,setQuiz]=useState<any>(null);const [answer,setAnswer]=useState('');const [search,setSearch]=useState('');const [studied,setStudied]=useState<string[]>([]);const [online,setOnline]=useState(false);
 useEffect(()=>{get('/tarot/cards').then(x=>{setAll(x.cards||[]);setOnline(true)}).catch(()=>{})},[]);
 useEffect(()=>{if(route.params?.daily){setSelected(all[Math.floor(Math.random()*all.length)]);setMode('detail')}},[route.params,all]);
 const ask=async()=>{try{setQuiz(await get('/tarot/study/quiz'))}catch{const c=all[Math.floor(Math.random()*all.length)];const correct=c.upright.split(',')[0];setQuiz({card_id:c.id,card_name:c.name,prompt:'What idea does this card represent?',options:[correct,'Restlessness','Confusion','Isolation'],correct_answer:correct})}setMode('quiz');setAnswer('')};
 const markStudied=(name:string)=>setStudied(old=>old.includes(name)?old:[...old,name]);
 const choose=(opt:string)=>{if(answer)return;setAnswer(opt===quiz.correct_answer?'Correct! ✨':'The answer is '+quiz.correct_answer);if(opt===quiz.correct_answer)markStudied(quiz.card_name)};
 const moduleCards=(name:string)=>all.filter(c=>name==='Major Arcana'?c.suit==='Major':name==='Minor Arcana'?c.suit!=='Major':true);
 const completed=(cards:any[])=>cards.filter(c=>studied.includes(c.name)).length;
 return <Screen route="learn" title={selected?.name||'Learn Tarot'} value={selected||(quiz?{card:quiz.card_name,prompt:quiz.prompt,options:quiz.options,answer:answer||undefined}:undefined)} imageSource={selected?TAROT_IMAGES[selected.id]:undefined}><IllustratedCard asset="learn_header" label="Learn Tarot academy header"/>
 <LearningCard asset="learn_progress" label="Your Learning Journey" completed={completed(all)} total={all.length} onPress={()=>setMode('Card Meanings')}/><Text style={[st.muted,{color:"#FFF0FC",marginBottom:11}]}>Cards studied this session: {completed(all)} / {all.length}</Text>
 {mode==='home'?<>{([['Major Arcana','learn_major_arcana'],['Minor Arcana','learn_minor_arcana'],['Card Meanings','learn_card_meanings'],['Reversed Cards','learn_reversed_cards'],['Quiz Me','learn_quiz_me']] as const).map(([name,asset])=>(asset==='learn_quiz_me'?<IllustratedCard key={name} asset={asset} label={name} onPress={ask}/>:<LearningCard key={name} asset={asset} label={name} completed={completed(moduleCards(name))} total={moduleCards(name).length} onPress={()=>setMode(name)}/>))}</>:<>
 <TouchableOpacity onPress={()=>{setMode('home');setSelected(null)}}><Text style={st.back}>← Learning modules</Text></TouchableOpacity>
 {mode==='quiz'&&quiz?<Panel><Text style={st.panelTitle}>🎯 {quiz.card_name}</Text><TarotImage card={{id:quiz.card_id,name:quiz.card_name}} width={180}/><Text style={st.body}>{quiz.prompt}</Text>{quiz.options.map((o:string)=><TouchableOpacity key={o} accessibilityRole="button" accessibilityLabel={o} disabled={!!answer} style={st.quizOption} onPress={()=>choose(o)}><Text style={{fontWeight:'900',color:'#fff9fe'}}>{o}</Text></TouchableOpacity>)}{answer?<><Text style={st.meaning}>{answer}</Text><ContentActions title={'Complete Tarot Quiz · '+quiz.card_name} text={'Card: '+quiz.card_name+'\nQuestion: '+quiz.prompt+'\nResult: '+answer+'\nCorrect answer: '+quiz.correct_answer} imageSource={TAROT_IMAGES[quiz.card_id]} route="learn"/></>:null}<Action text="Next question" onPress={ask}/></Panel>:<>
 <Input title="Find a tarot card" value={search} onChange={setSearch} placeholder="Search the tarot deck"/>
 {!online?<Info>All 78 card images and core meanings are available on this device. Connect for the full study descriptions.</Info>:null}
 {selected?<Panel exportTitle={selected.name} exportValue={selected} imageSource={TAROT_IMAGES[selected.id]}><Text style={st.panelTitle}>{selected.name}</Text><TarotImage card={selected} width={200} reversed={mode==='Reversed Cards'}/><Text style={st.body}>Upright: {selected.description_upright||selected.upright}</Text><Text style={st.body}>Reversed: {selected.description_reversed||selected.reversed}</Text><ContentActions title={'Tarot Card · '+selected.name} value={selected} imageSource={TAROT_IMAGES[selected.id]} route="learn"/><Action text="Back to cards" secondary onPress={()=>setSelected(null)}/></Panel>:null}
 {all.filter(c=>((mode==='Major Arcana'&&c.suit==='Major')||(mode==='Minor Arcana'&&c.suit!=='Major')||(!['Major Arcana','Minor Arcana'].includes(mode)))&&c.name.toLowerCase().includes(search.toLowerCase())).map(c=><View key={c.id}><TouchableOpacity style={st.lessonRow} accessibilityRole="button" accessibilityLabel={c.name} onPress={()=>{setSelected(c);markStudied(c.name)}}><TarotImage card={c} width={48} reversed={mode==='Reversed Cards'}/><View style={{flex:1}}><Text style={st.lessonTitle}>{c.name}</Text><Text style={st.muted}>{c.suit}</Text></View><ChevronRight color={C.pink}/></TouchableOpacity></View>)}
 </>}</>}
 {mode==='home'?<><PlanetLessons/><TarotNumberLessons/></>:null}</Screen>
}
export function CosmosScreen({navigation}:any){const [data,setData]=useState<any>(null);return <Screen route="cosmos" title="Current Moon and planetary sky" value={data}><Header label="Cosmos" subtitle="YOUR DAILY COSMIC CHECK-IN"/><NativeDailySky onResult={setData}/></Screen>}

const CHAT_ROOMS=[
 {id:'astrology-zodiac',title:'Astrology & Zodiac',icon:'♈',description:'Signs, chart placements and zodiac learning.'},
 {id:'cosmos-transits',title:'Cosmos & Planetary Transits',icon:'🪐',description:'Planetary movements and sky watching.'},
 {id:'moon-phases',title:'Moon Phases & Lunar Energy',icon:'🌙',description:'Lunar calendar, phases and moon observations.'},
 {id:'tarot',title:'Tarot Readings & Card Meanings',icon:'🃏',description:'Tarot study, spreads and card symbolism.'},
 {id:'numerology',title:'Numerology',icon:'🔢',description:'Life paths and symbolic patterns.'},
 {id:'birth-charts',title:'Birth Charts & Houses',icon:'✨',description:'Natal charts, planets and houses.'},
 {id:'draconic-astrology',title:'Draconic Astrology',icon:'🐉',description:'Draconic charts and interpretations.'},
 {id:'chinese-zodiac',title:'Chinese Zodiac',icon:'🐲',description:'Animal cycle, elements and BaZi.'},
 {id:'rituals',title:'Rituals & Spiritual Practices',icon:'🕯️',description:'Personal practices and reflection.'},
 {id:'dreams-intuition',title:'Dreams, Symbols & Intuition',icon:'💫',description:'Dreams, symbols and intuitive reflection.'},
 {id:'crystals-energy',title:'Crystals & Energy',icon:'💎',description:'Crystal lore, meanings and mindful practices.'},
 {id:'general',title:'General Spiritual Vibz',icon:'💜',description:'Introductions and conversations across the app.'}
];
export function ChatScreen({route}:any){
 const [token,setToken]=useState(''),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[displayName,setDisplayName]=useState(''),[register,setRegister]=useState(false);
 const [rooms,setRooms]=useState<any[]>(CHAT_ROOMS),[roomId,setRoomId]=useState('general'),[messages,setMessages]=useState<any[]>([]),[draft,setDraft]=useState('');
 const [busy,setBusy]=useState(false),[status,setStatus]=useState('Sign in to join the Spiritual Vibz community.'),[error,setError]=useState('');
 const room=rooms.find(r=>r.id===roomId)||CHAT_ROOMS[11];
 const request=async(path:string,method='GET',body?:any,auth=token)=>{const response=await fetch(BACKEND+path,{method,headers:{'Content-Type':'application/json',...(auth?{Authorization:'Bearer '+auth}:{})},...(body?{body:JSON.stringify(body)}:{})});const data=await response.json().catch(()=>({}));if(response.status===401&&auth){setToken('');AsyncStorage.removeItem('sv_chat_session').catch(()=>{});throw Error('Your chat session expired. Sign in again.')}if(!response.ok)throw Error(data.detail||'Community service is unavailable.');return data};
 useEffect(()=>{AsyncStorage.getItem('sv_chat_session').then(value=>{if(value)setToken(value)}).catch(()=>{})},[]);
 useEffect(()=>{setRegister(route?.params?.communityAction==='register'||route?.params?.communityAction==='createProfile');},[route?.params?.communityAction]);
 useEffect(()=>{if(!token)return;let active=true;request('/account/chat/rooms').then(data=>{if(active)setRooms(data.rooms||CHAT_ROOMS)}).catch(ex=>{if(active)setError(ex.message)});return()=>{active=false}},[token]);
 useEffect(()=>{if(!token)return;let active=true;const load=()=>request('/account/chat/messages?room_id='+encodeURIComponent(roomId)).then(data=>{if(active){setMessages(data.messages||[]);if(data.display_name)setDisplayName((old:string)=>old||data.display_name);setStatus('Connected · '+room.title)}}).catch(ex=>{if(active)setStatus(ex.message)});load();const timer=setInterval(load,4000);return()=>{active=false;clearInterval(timer)}},[token,roomId]);
 const authenticate=async()=>{if(busy)return;setBusy(true);setError('');try{if(register)await request('/account/register','POST',{email,password},'');const data=await request('/account/login','POST',{email,password},'');setToken(data.token);await AsyncStorage.setItem('sv_chat_session',data.token);setStatus('Welcome to the community.');}catch(ex:any){setError(ex.message)}finally{setBusy(false)}};
 const send=async()=>{if(!draft.trim()||busy)return;setBusy(true);setError('');try{await request('/account/chat/messages','POST',{display_name:displayName,body:draft.trim(),room_id:roomId});setDraft('');const data=await request('/account/chat/messages?room_id='+encodeURIComponent(roomId));setMessages(data.messages||[]);setStatus('Message sent.')}catch(ex:any){setError(ex.message)}finally{setBusy(false)}};
 const logout=async()=>{setToken('');setMessages([]);await AsyncStorage.removeItem('sv_chat_session');setStatus('Signed out.')};
 return <Screen route="chat"><Header label="Spiritual Vibz Community" subtitle="TOPIC ROOMS · GOOD VIBES · REAL CONVERSATIONS"/><Panel>
  <Text style={st.panelTitle}>✦ Community Space</Text><Text style={st.body}>A MySpace-inspired home for Spiritual Vibz members. Pick a room and join a conversation. Your email stays private.</Text>
  {!token?<><Input title="Email address" value={email} onChange={setEmail} placeholder="you@example.com"/><Input title="Password (minimum 12 characters)" value={password} onChange={setPassword} placeholder="Your password"/><Action text={busy?'Please wait…':register?'Create account & join':'Sign in to chat'} onPress={authenticate} disabled={busy}/><TouchableOpacity onPress={()=>{setRegister(v=>!v);setError('')}}><Text style={st.meaning}>{register?'Already registered? Sign in':'New here? Create a free account'}</Text></TouchableOpacity></>:<>
   <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}><Text style={st.muted}>{status}</Text><TouchableOpacity onPress={logout}><Text style={st.meaning}>Sign out</Text></TouchableOpacity></View>
   <Input title="Your community display name" value={displayName} onChange={setDisplayName} placeholder="Choose a name (2–24 characters)"/>
   <Text style={st.panelTitle}>Choose your topic room</Text><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:8,paddingVertical:8}}>{rooms.map(r=><TouchableOpacity key={r.id} onPress={()=>setRoomId(r.id)} style={[st.chip,r.id===roomId?st.chipActive:null]}><Text style={[st.chipText,r.id===roomId?{color:'#fff'}:null]}>{r.icon} {r.title}</Text></TouchableOpacity>)}</ScrollView>
   <Text style={st.section}>{room.icon} {room.title}</Text><Text style={st.muted}>{room.description}</Text>
   <ScrollView style={st.chatFeed} nestedScrollEnabled>{messages.map(m=><View key={m.id} style={[st.chatBubble,m.mine?st.chatBubbleMine:null]}><Text style={st.chatByline}>{m.display_name}{m.owner?' · OWNER':''}</Text><Text style={st.chatBody}>{m.body}</Text><Text style={st.chatTime}>{new Date(m.created_at).toLocaleString()}</Text></View>)}{!messages.length?<Text style={st.muted}>Be the first to start this conversation.</Text>:null}</ScrollView>
   <TextInput multiline value={draft} onChangeText={setDraft} placeholder="Keep it kind and on topic…" placeholderTextColor="#9781A0" style={[st.input,{minHeight:88,textAlignVertical:'top'}]}/><Action text={busy?'Sending…':'Send message ↗'} onPress={send} disabled={busy||!displayName.trim()||!draft.trim()}/>
   <Info>Community rules: no hate speech, harassment, profanity, threats, explicit sexual content, political campaigning or religious debates. Messages are checked before posting.</Info>
  </>}
  {error?<Text accessibilityRole="alert" style={st.error}>{error}</Text>:null}
 </Panel></Screen>
}
const toolMap=Object.fromEntries(exploreGroups.flatMap(g=>g.items.map((item:any)=>[item[0],item])));

const SHADOW_PATHS=[
 {id:'patterns',icon:'🔍',title:'Understand a Pattern',subtitle:'Notice recurring reactions without judgment.',prompts:['What situation or reaction have I noticed more than once?','What feeling or need might be underneath it?','What small response could I try next time?']},
 {id:'kindness',icon:'💗',title:'Practice Self-Compassion',subtitle:'Treat yourself with more kindness.',prompts:['What part of myself have I been judging lately?','If a friend felt this way, what would I say to them?','What is one kind thing I can offer myself today?']},
 {id:'boundaries',icon:'🗝️',title:'Find My Boundaries',subtitle:'Listen to discomfort and your needs.',prompts:['When did I feel uncomfortable or stretched too thin?','What need or value might that feeling be pointing to?','What respectful boundary could I communicate?']},
 {id:'release',icon:'🍂',title:'Release What I Can',subtitle:'Focus on what is within your control.',prompts:['What feels heavy on my mind right now?','Which part of this situation is within my control?','What is one manageable next step or thing I can set down?']}
];
function ShadowWorkJourney(){
 const [themeId,setThemeId]=useState<string|null>(null);
 const [step,setStep]=useState(0);
 const [answers,setAnswers]=useState<Record<string,string[]>>({});
 const [message,setMessage]=useState('');
 const [grounding,setGrounding]=useState(false);
 const theme=SHADOW_PATHS.find(t=>t.id===themeId);
 const response=theme?(answers[theme.id]||[])[step]||'':'';
 const change=(value:string)=>{if(!theme)return;setAnswers(current=>{const next=(current[theme.id]||[]).slice();next[step]=value;return {...current,[theme.id]:next}});setMessage('')};
 const save=async()=>{
  if(!theme)return;
  const reflections=theme.prompts.map((question,i)=>({question,answer:((answers[theme.id]||[])[i]||'').trim()})).filter(x=>x.answer);
  if(!reflections.length){setMessage('Write at least one reflection before saving. It is always okay to skip.');return}
  const text='Shadow Work · '+theme.title+'\n\n'+reflections.map(x=>x.question+'\n'+x.answer).join('\n\n');
  try{
   const raw=await AsyncStorage.getItem('sv_journal');let current:any[]=[];
   try{const parsed=JSON.parse(raw||'[]');if(Array.isArray(parsed))current=parsed}catch{}
   const next=[{date:new Date().toLocaleDateString(),text},...current].slice(0,100);
   await AsyncStorage.setItem('sv_journal',JSON.stringify(next));
   setMessage('Saved privately to your Journal on this device.');
  }catch{setMessage('Unable to save on this device. Please check your storage.')}
 };
 const clear=()=>Alert.alert('Clear this reflection?','This clears the current answers. Entries already saved in your Journal are unaffected.',[
  {text:'Cancel',style:'cancel'},
  {text:'Clear answers',style:'destructive',onPress:()=>{if(theme)setAnswers(old=>({...old,[theme.id]:[]}));setStep(0);setMessage('')}}
 ]);
 return <View style={{marginBottom:24}}>
  <LinearGradient colors={['#281D3B','#47304D','#74495E']} start={{x:0,y:0}} end={{x:1,y:1}} style={{padding:18,borderRadius:22,borderWidth:1,borderColor:'#D6AC9F',marginBottom:14}}>
   <Text style={{color:'#EDCBA9',fontSize:12,fontWeight:'800',letterSpacing:2,textAlign:'center'}}>🌗 A QUIET MOMENT FOR YOURSELF</Text>
   <Text style={{color:'#FFF5EE',fontSize:27,fontWeight:'800',textAlign:'center',marginTop:12,marginBottom:12}}>Meet Yourself With Curiosity</Text>
   <Text style={{color:'#F3DFE9',fontSize:15,lineHeight:23,textAlign:'center',marginBottom:18}}>Notice feelings and patterns at your own pace. You never have to revisit a painful memory, and you can skip or stop whenever you want.</Text><View style={{backgroundColor:'#FFF4ED',borderRadius:16,padding:16,marginBottom:19}}><Text style={{color:'#482F49',fontSize:19,fontWeight:'800'}}>✦ How does shadow work help?</Text><Text style={{color:'#543D52',fontSize:14,lineHeight:22,marginTop:9}}>Imagine wanting to try something new, but hearing “I am not good enough” and backing away. You can explore that thought without blaming yourself.</Text>{['1. Notice: What do I keep doing that holds me back?','2. Understand: What fear or belief might be behind it?','3. Question: Is that belief actually true?','4. Choose: What small, kinder response could I try?'].map(line=><Text key={line} style={{color:'#543D52',fontSize:14,lineHeight:22,marginTop:7}}>{line}</Text>)}<Text style={{color:'#6B526A',fontSize:13,lineHeight:20,marginTop:9}}>Not every obstacle comes from within. Focus on the choices you can make.</Text></View>
   <Text style={{color:'#FFEDDB',fontSize:19,fontWeight:'800',marginBottom:11}}>Choose a path to explore</Text>
   {SHADOW_PATHS.map(path=><TouchableOpacity key={path.id} accessibilityRole="button" accessibilityLabel={path.title} accessibilityState={{selected:themeId===path.id}} onPress={()=>{setThemeId(path.id);setStep(0);setMessage('')}} style={{borderRadius:16,borderWidth:themeId===path.id?2:1,borderColor:themeId===path.id?'#FFE2A6':'#B993B4',backgroundColor:themeId===path.id?'#76516E':'#49334F',padding:15,marginBottom:10,flexDirection:'row',alignItems:'center',gap:12}}>
    <Text style={{fontSize:27}}>{path.icon}</Text>
    <View style={{flex:1}}><Text style={{color:'#FFF8F3',fontSize:17,fontWeight:'800'}}>{path.title}</Text><Text style={{color:'#F2DCE8',fontSize:13,lineHeight:19,marginTop:4}}>{path.subtitle}</Text></View>
   </TouchableOpacity>)}
   {theme?<View style={{backgroundColor:'#FFF3EC',borderRadius:17,padding:16,marginTop:12}}>
    <Text style={{color:'#794C70',fontSize:12,fontWeight:'800'}}>QUESTION {step+1} OF {theme.prompts.length} · {theme.title.toUpperCase()}</Text>
    <View style={{height:7,borderRadius:5,backgroundColor:'#E3CCD9',overflow:'hidden',marginVertical:12}}><View style={{width:`${Math.round((step+1)/3*100)}%` as const,height:7,backgroundColor:'#AA6697'}}/></View>
    <Text style={{fontSize:20,fontWeight:'800',color:'#482D47',lineHeight:28,marginBottom:14}}>{theme.prompts[step]}</Text>
    <TextInput multiline maxLength={4000} accessibilityLabel="Your private reflection" value={response} onChangeText={change} placeholder="Write only what feels helpful, or skip." placeholderTextColor="#877481" textAlignVertical="top" style={{borderRadius:12,borderWidth:1,borderColor:'#AD8FA9',minHeight:130,padding:13,backgroundColor:'#FFFEFC',fontSize:15,color:'#352338',lineHeight:22}}/>
    <Text style={{color:'#685265',fontSize:12,lineHeight:18,marginTop:10}}>Nothing is saved until you choose Save to Journal.</Text>
    <View style={{flexDirection:'row',flexWrap:'wrap',gap:9,marginTop:14}}>
     <TouchableOpacity accessibilityRole="button" disabled={step===0} onPress={()=>{setStep(p=>Math.max(0,p-1));setMessage('')}} style={{backgroundColor:'#573851',padding:12,borderRadius:20,opacity:step===0?0.45:1}}><Text style={{color:'#FFF7F0',fontWeight:'800'}}>← Previous</Text></TouchableOpacity>
     <TouchableOpacity accessibilityRole="button" disabled={step===2} onPress={()=>{setStep(p=>Math.min(2,p+1));setMessage('')}} style={{backgroundColor:'#573851',padding:12,borderRadius:20,opacity:step===2?0.45:1}}><Text style={{color:'#FFF7F0',fontWeight:'800'}}>Next / Skip →</Text></TouchableOpacity>
    </View>
    <Action text="💗 Save to Journal" onPress={save}/>
    <Action text="Clear my answers" onPress={clear}/>
    {message?<Text accessibilityRole="text" style={{color:'#55304E',fontSize:14,fontWeight:'800',marginTop:12}}>{message}</Text>:null}
   </View>:null}
   <Text style={{color:'#F5E0E8',fontSize:13,lineHeight:19,marginTop:16}}>✦ This is an optional journaling exercise—not therapy, a diagnosis or a test. If it feels overwhelming, pause and reach out to someone you trust.</Text>
   <Action text={grounding?'Hide grounding pause':'🌿 Take a grounding pause'} onPress={()=>setGrounding(g=>!g)}/>
   {grounding?<View style={{padding:14,borderRadius:14,backgroundColor:'#634861',marginTop:8}}><Text style={{color:'#FFF1E7',fontWeight:'800',fontSize:16}}>Come back to the present</Text><Text style={{color:'#F9E9F2',fontSize:14,lineHeight:21,marginTop:8}}>Feel your feet on the ground. Look around and name three things you can see. Take a comfortable breath, then choose whether to continue or finish.</Text></View>:null}
  </LinearGradient>
  <Info warning>Reflections are private and stored on this device only when you tap Save to Journal. Nothing is posted publicly and entries do not sync automatically.</Info>
 </View>;
}

const TOOL_EXPLANATIONS:Record<string,[string,string,string,string]>={"natal":["What is a birth chart?","An astrology map of where the planets appeared when you were born, used for reflection on life themes.","Enter your birth date, time and place to explore the placements.","Astrology is symbolic, not a scientific prediction."],"moon":["What is a natal Moon phase?","The Moon changes appearance throughout its monthly cycle. Your natal phase is how it appeared when you were born.","Enter your birth details and explore the traditional meaning.","The symbolism is optional; it does not define who you are."],"bazi":["What are Chinese Zodiac and BaZi?","The Chinese zodiac is a twelve-animal cycle; BaZi uses four birth-time pillars in a traditional Chinese interpretation system.","Enter your birth details and explore the animal and element themes.","These traditions do not guarantee a destiny."],"houses":["What are astrology houses?","Astrologers divide charts into twelve houses representing areas of life, like home, relationships and work.","Explore what each house traditionally represents.","Houses are a symbolic framework."],"asteroids":["What are asteroids in astrology?","Some astrologers assign symbolic themes to asteroids such as Ceres, Juno and Vesta.","Explore the traditional associations and their placements.","They do not scientifically determine what happens to you."],"astro":["What is astrocartography?","Astrocartography plots symbolic planetary lines from your birth chart across a world map.","Enter your birth date, accurate time and birthplace to explore the lines.","A planetary line cannot guarantee love, wealth or success in a place."],"calendar":["What is a 13-month calendar?","An alternative way to divide a year into thirteen periods; this version is aligned to an equinox.","Browse the calendar and compare it with conventional dates.","It does not replace official dates."],"life":["What is a Life Path number?","Numerologists calculate a symbolic number from a birth date and explore related themes.","Enter your birthday to see the number and its meaning.","It does not measure your value or talent."],"numbers":["What is numerology?","Numerology is the tradition of assigning symbolic meanings to numbers.","Explore Life Path, master numbers and their associations.","Numbers do not control your future."],"love":["What is zodiac compatibility?","A playful comparison of two Sun signs and their traditional personality themes.","Choose two signs and explore how the themes might lead to conversations.","Your actual relationship matters more than any sign."],"sound":["What are sound frequencies?","Sound frequency is how many times a tone vibrates per second, measured in hertz (Hz).","Select a soft tone to explore when audio is available.","Specific frequencies are not proven medical cures."],"rituals":["What is a ritual?","A ritual is a set of intentional actions with meaning. Some are part of living cultures; others are modern personal practices.","Browse the collections and their history.","Respect the communities and traditions they come from."],"cycle":["What is a cycle tracker?","A calendar tool for noticing menstrual timing patterns, with optional moon imagery.","Enter a start date and usual cycle length to see an estimate.","Do not use estimates for birth control or medical diagnosis."],"shadow":["What is shadow work?","A way to notice beliefs, fears or habits that may hold you back, explore why they appear and experiment with a kinder response.","Choose a path and answer only what feels comfortable.","It is not self-blame, therapy or a test."],"runes":["What is divination with runes?","Divination uses symbols or tools to explore a question. Runes are historical alphabet signs also used symbolically by some modern practitioners.","Draw runes and reflect on the themes you see.","A draw cannot tell the future with certainty."],"pendulum":["What is pendulum divination?","A pendulum is a weighted object that swings on a cord. Some people interpret its movement as symbolic answers.","Ask a question, then reflect rather than treating the result as a command.","Unconscious tiny movements can influence the swing."],"oracle":["What is an oracle?","An oracle offers a reflective message, question or symbol. Mystic Companion responds to what you ask.","Type a question and consider which ideas feel useful.","It is not a guaranteed answer or professional advice."],"store":["What is the Creator Store?","A place to discover SpiritualVibz and NeuroSpicy Mystic offerings.","Browse products, prices and information before purchasing.","Only use a clearly identified secure checkout."]};

function ExploreExplanation({tool}:{tool:string}){
 const info=TOOL_EXPLANATIONS[tool];if(!info)return null;
 return <View style={{borderRadius:20,backgroundColor:'#FFF2F5',borderWidth:1,borderColor:'#EAC0D7',padding:18,marginTop:14,marginBottom:17}}>
  <Text style={{fontSize:12,color:'#89537D',fontWeight:'800',letterSpacing:1.3}}>✦ NEW HERE? YOU BELONG HERE</Text>
  <Text style={{fontSize:22,fontWeight:'800',color:'#4D2C51',marginTop:8,marginBottom:9}}>{info[0]}</Text>
  <Text style={{fontSize:15,lineHeight:23,color:'#533A55'}}>{info[1]}</Text>
  <View style={{borderLeftWidth:3,borderLeftColor:'#B975A5',paddingLeft:13,marginTop:14}}>
   <Text style={{fontSize:14,lineHeight:21,color:'#553653'}}><Text style={{fontWeight:'800'}}>How to try it: </Text>{info[2]}</Text>
   <Text style={{fontSize:13,lineHeight:20,color:'#694E66',marginTop:8}}><Text style={{fontWeight:'800'}}>Good to know: </Text>{info[3]}</Text>
  </View>
 </View>;
}

export function ExploreScreen({route,navigation}:any){const {width}=useWindowDimensions();const toolWidth=(Math.min(width-24,576)-12)/2;const [tool,setTool]=useState<string|null>(null);const [date,setDate]=useState('');const [time,setTime]=useState('12:00');const [city,setCity]=useState('Utica, NY');const [query,setQuery]=useState('');const [signA,setSignA]=useState('Scorpio');const [signB,setSignB]=useState('Taurus');const [period,setPeriod]=useState('');const [cycleLength,setCycleLength]=useState('28');const [result,setResult]=useState<any>(null);const [error,setError]=useState('');const [busy,setBusy]=useState(false);const [ritualLetter,setRitualLetter]=useState('A');const [ritualCountry,setRitualCountry]=useState('');
 useEffect(()=>{if(route.params?.tool)setTool(toolMap[route.params.tool]?route.params.tool:null)},[route.params]);
 useEffect(()=>{if(tool==='sound'){get('/rituals/frequencies').then(setResult).catch(()=>setError('Frequency presets are temporarily unavailable.'))}},[tool]);
 useEffect(()=>{if(tool==='rituals'&&!ritualCountry){setRitualCountry('India');setRitualLetter('I')}},[tool]);
 const go=(id:string)=>{if(['account','register','login','chat','space'].includes(id)){navigation.navigate('Chat',{communityAction:id});return;}setTool(id);setError('');setResult(null)};
 const run=async()=>{if(tool==='store'){await Linking.openURL(STORE_URL).catch(()=>Alert.alert('Unable to open store','Please visit neurospicymystic.com in your browser.'));return}if(!tool)return;setBusy(true);setError('');setResult(null);const [yy,mm,dd]=date.split('-').map(Number);
  if(tool==='cycle'){if(!period){setError('Enter the start of your last period.');setBusy(false);return}const days=Math.floor((Date.now()-new Date(period+'T12:00:00').getTime())/86400000),length=Number(cycleLength),n=new Date(period+'T12:00:00');n.setDate(n.getDate()+(Math.floor(Math.max(0,days)/length)+1)*length);setResult({Estimated_cycle_day:Math.max(0,days)%length+1,Estimated_next_period:n.toDateString(),Note:'Not fertility or contraceptive advice.'});setBusy(false);return}
  if(['moon','natal','bazi','life','numbers'].includes(tool)){const valid=/^\d{4}-\d{2}-\d{2}$/.test(date)&&!Number.isNaN(Date.parse(date))&&new Date(date+'T12:00:00Z').toISOString().slice(0,10)===date&&yy>=1900&&yy<=2100;if(!valid){setError('Enter a valid birth date from 1900 to 2100 (YYYY-MM-DD).');setBusy(false);return}if(!['life','numbers'].includes(tool)&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)){setError('Enter a birth time in HH:MM format.');setBusy(false);return}}
  const routes:Record<string,()=>Promise<any>>={bazi:()=>post('/astrology/bazi',{birth_year:yy,birth_month:mm,birth_day:dd,birth_hour:Number(time.slice(0,2))}),houses:()=>get('/astrology/houses'),asteroids:()=>get('/astrology/asteroids'),life:()=>post('/synastry/life-path',{birth_year:yy,birth_month:mm,birth_day:dd}),numbers:()=>post('/synastry/life-path',{birth_year:yy,birth_month:mm,birth_day:dd}),love:()=>post('/synastry/compatibility',{partner_a_sign:signA,partner_b_sign:signB}),sound:()=>get('/rituals/frequencies'),rituals:()=>get('/rituals/search?query='+encodeURIComponent(query)),pendulum:()=>post('/divination/pendulum',{question:query||'What matters most today?'}),oracle:()=>post('/oracle/chat',{message:query||'What should I reflect on?'})};
  try{setResult(await routes[tool]())}catch{setError('This tool needs the connected backend. Your local app interface is ready, but no fabricated result will be shown.')}finally{setBusy(false)}
 };
 return <Screen route={tool?'menu/'+tool:'menu'} title={toolMap[tool||'']?.[2]||'All Features'} value={result}><Header label="Menu" subtitle="EVERY FEATURE, ONE CLEAR MENU"/>{!tool?<><Title eyebrow="All your features" title="All Features ✨" sub="Tap any feature to open its own screen."/><View style={{backgroundColor:'#FFF2F6',borderRadius:16,padding:16,marginBottom:14}}><Text style={{color:'#513453',fontWeight:'800',fontSize:16}}>✨ No experience needed</Text><Text style={{color:'#513453',fontSize:14,lineHeight:21,marginTop:6}}>Every tool explains its terms, how to begin and what to expect. There are no silly questions here.</Text></View>{exploreGroups.map(g=><View key={g.title}><Text style={st.section}>{g.title}</Text><View style={st.twoCols}>{g.items.map(([id,ico,title])=><IllustratedToolCard key={id} tool={id} title={title} width={toolWidth} onPress={()=>go(id)}/>)}</View></View>)}</>:<>
 <TouchableOpacity accessibilityRole="button" accessibilityLabel="Back to all features" onPress={()=>go('')}><Text style={st.back}>← All features</Text></TouchableOpacity><Title large={tool==='natal'} eyebrow="Your personal tools" title={(toolMap[tool]?.[1]||'✨')+' '+(toolMap[tool]?.[2]||tool)} sub={tool==='shadow'?'Choose a theme and take one gentle step at a time.':'Powered by Spiritual Vibz.'}/><ExploreExplanation tool={tool}/>
 {tool==='rituals'?<Panel><Text style={st.panelTitle}>Rituals Around the World A–Z</Text><Text style={st.body}>Choose a country to open its cultural guide. The directory covers countries and territories; researched starter entries link to UNESCO. Other entries will be added as they are reviewed.</Text><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:5,paddingVertical:10}}>{'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map(letter=>{const available=RITUAL_COUNTRIES.some(name=>name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().startsWith(letter));return <TouchableOpacity key={letter} disabled={!available} onPress={()=>{setRitualLetter(letter);setRitualCountry('')}} style={{paddingHorizontal:10,paddingVertical:8,borderRadius:10,backgroundColor:ritualLetter===letter?'#bd8ce6':'#ffffff18',opacity:available?1:.35}}><Text style={{color:'#fff',fontWeight:'900'}}>{letter}</Text></TouchableOpacity>})}</ScrollView><ScrollView nestedScrollEnabled style={{maxHeight:270}} contentContainerStyle={{gap:6}}>{RITUAL_COUNTRIES.filter(name=>name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().startsWith(ritualLetter)).map(country=><TouchableOpacity key={country} onPress={()=>setRitualCountry(country)} style={{padding:11,borderRadius:10,borderWidth:1,borderColor:ritualCountry===country?'#e2b7ff':'#ffffff24',backgroundColor:ritualCountry===country?'#ffffff20':'#ffffff0a',flexDirection:'row',justifyContent:'space-between'}}><Text style={st.body}>{country}</Text><Text style={st.muted}>{RITUAL_GUIDES[country]?.length||0} guides ›</Text></TouchableOpacity>)}</ScrollView>{ritualCountry?<View style={{marginTop:16,paddingTop:12,borderTopWidth:1,borderTopColor:'#ffffff30'}}><Text style={st.panelTitle}>{ritualCountry}</Text>{(RITUAL_GUIDES[ritualCountry]||[]).length?(RITUAL_GUIDES[ritualCountry]||[]).map((item:any)=><View key={item.title} style={{paddingVertical:12,borderBottomWidth:1,borderBottomColor:'#ffffff22'}}><Text style={st.muted}>{item.region}</Text><Text style={st.spreadTitle}>{item.title}</Text><Text style={st.body}>{item.summary}</Text><Text style={[st.muted,{marginTop:6}]}>{item.context}</Text><TouchableOpacity onPress={()=>Linking.openURL(item.source)}><Text style={{color:'#e4c2ff',fontWeight:'900',marginTop:8}}>Read UNESCO source ↗</Text></TouchableOpacity></View>):<Text style={st.body}>A researched ritual article for this country has not been published yet. We will add one only after its cultural sources have been reviewed.</Text>}</View>:null}<Text style={[st.muted,{marginTop:10}]}>These are cultural overviews, not instructions to reproduce sacred or community-held ceremonies. Respect local guidance and the people who maintain each tradition.</Text></Panel>:null}
 {tool==='shadow'?<ShadowWorkJourney/>:null}
 {tool==='runes'?<RuneCastingExperience/>:null}
 {tool==='metadata'?<MetadataChart onResult={setResult}/>:null}
 {tool==='calendar'?<EquinoxCalendar onResult={setResult}/>:null}
 {tool==='moon'?<Action text="Current Moon & monthly calendar" onPress={()=>navigation.navigate('Cosmos')}/>:null}
 {['natal','moon','asteroids','astro'].includes(tool)?<NativeBirthChart key={tool} tool={tool} onResult={setResult}/>:null}
 {['bazi','life','numbers'].includes(tool)?<><Input title="Birth date YYYY-MM-DD" value={date} onChange={setDate} placeholder="1996-11-05"/>{!['life','numbers'].includes(tool)?<Input title="Birth time HH:MM" value={time} onChange={setTime}/>:null}</>:null}


 {tool==='love'?<><Text style={st.formLabel}>Your sign</Text><OptionRow choices={SIGNS} value={signA} onSelect={setSignA}/><Text style={st.formLabel}>Their sign</Text><OptionRow choices={SIGNS} value={signB} onSelect={setSignB}/></>:null}
 {['pendulum','oracle'].includes(tool)?<Input title="Your intention or question" value={query} onChange={setQuery} placeholder="Type your question..."/>:null}
 {tool==='cycle'?<><Input title="Last period start YYYY-MM-DD" value={period} onChange={setPeriod}/><Input title="Average cycle length" value={cycleLength} onChange={setCycleLength} keyboardType="numeric"/><Info warning>Period estimates stay in this app session. Do not use this tracker to predict fertile days, and do not rely on it for contraception.</Info></>:null}
 {tool==='sound'?<><Info>All values are labelled in hertz (Hz). Solfeggio meanings are modern spiritual associations, not medical claims. Binaural beats use different left/right tones and require stereo headphones.</Info>{result?.frequencies?<Panel><Text style={st.panelTitle}>Solfeggio & reference tones</Text>{result.frequencies.map((tone:any)=><View key={tone.hz} style={{paddingVertical:8,borderBottomWidth:1,borderBottomColor:'#ffffff22'}}><Text style={st.spreadTitle}>{tone.hz} Hz · {tone.theme}</Text><Text style={st.body}>{tone.description}</Text></View>)}<Text style={[st.panelTitle,{marginTop:16}]}>Binaural beat presets</Text>{(result.binaural_beats||[]).map((beat:any)=><View key={beat.name} style={{paddingVertical:8,borderBottomWidth:1,borderBottomColor:'#ffffff22'}}><Text style={st.spreadTitle}>{beat.name} · {beat.beat_hz} Hz beat</Text><Text style={st.body}>{beat.range_hz} · {beat.theme} · {beat.carrier_hz} Hz carrier</Text></View>)}</Panel>:null}<Info warning>The web version supports continuous playback while you browse. Native mobile playback still needs its own platform audio engine; this screen currently provides the frequency guide and binaural presets.</Info></>:null}
 {tool==='houses'?<HouseLessons/>:null}{['life','numbers'].includes(tool)?<NumerologyLessons/>:null}{tool==='sound'||tool==='rituals'?null:['natal','moon','asteroids','astro','houses','calendar','shadow','runes','metadata'].includes(tool)?null:tool==='store'?<Panel><Text style={st.body}>All products and checkout are on the Spiritual Vibz store website.</Text><Action text="Visit my store ↗" onPress={run}/></Panel>:<Action text={busy?'Working…':'Open this feature'} onPress={run} disabled={busy}/>}{error?<Info warning>{error}</Info>:null}
 {result&&!['natal','moon','asteroids','astro','calendar','metadata','sound'].includes(tool)?<><Panel exportTitle={toolMap[tool]?.[2]} exportValue={result}><Text style={st.panelTitle}>Your {toolMap[tool]?.[2]} result</Text><ResultDetails value={result}/></Panel><ContentActions title={(toolMap[tool]?.[2]||'SpiritualVibz')+' — Complete Reading'} value={result} route={'menu/'+tool}/></>:null}
 </>}</Screen>
}
export function JournalScreen({navigation}:any){
 useEffect(()=>subscribeJournal(()=>{AsyncStorage.getItem('sv_readings').then(raw=>{try{setReadings(JSON.parse(raw||'[]'))}catch{}}).catch(()=>{})}),[]);
 const {width}=useWindowDimensions();const colWidth=(Math.min(width-24,580)-12)/2;
 const [notes,setNotes]=useState<any[]>([]);const [readings,setReadings]=useState<any[]>([]);const [moods,setMoods]=useState<any[]>([]);
 const [draft,setDraft]=useState('');const [saved,setSaved]=useState('');const [view,setView]=useState('home');
 useEffect(()=>{AsyncStorage.multiGet(['sv_journal','sv_readings','sv_moods']).then(data=>{
   const parse=(value:string|null)=>{try{return value?JSON.parse(value):[]}catch{return []}};
   setNotes(parse(data[0][1]));setReadings(parse(data[1][1]));setMoods(parse(data[2][1]));
 }).catch(()=>{})},[]);
 const save=async()=>{const msg=draft.trim();if(!msg)return;const next=[{date:new Date().toLocaleDateString(),text:msg},...notes].slice(0,100);
  try{await AsyncStorage.setItem('sv_journal',JSON.stringify(next));setNotes(next);setDraft('');setSaved('Saved on this device.')}catch{setSaved('Could not save on this device.')};
 };
 const openSaved=async()=>{try{const value=await AsyncStorage.getItem('sv_readings');setReadings(value?JSON.parse(value):[])}catch{}setView('saved')};
 const saveMood=async(value:string)=>{const next=[{date:new Date().toLocaleDateString(),mood:value},...moods].slice(0,100);
  try{await AsyncStorage.setItem('sv_moods',JSON.stringify(next));setMoods(next);setSaved('Mood saved on this device.')}catch{setSaved('Could not save your mood.')};
 };
 return <Screen route="journal" title="My Journal">
  <IllustratedCard asset="journal_header" label="My Journal screen header"/>
  <IllustratedCard asset="journal_today" label="Open today's journal" onPress={()=>setView('entry')}/>
  {view==='entry'?<Panel exportTitle="Today's Journal" exportValue={{reflection:draft}}>
    <Text style={st.panelTitle}>Today's Journal ♡</Text>
    <TextInput multiline value={draft} onChangeText={setDraft} placeholder="What's on your mind today?" placeholderTextColor="#9781A0" style={[st.input,{minHeight:130,textAlignVertical:'top'}]}/>
    <Action text="Save reflection ✎" onPress={save}/>{saved?<Text style={st.meaning}>{saved}</Text>:null}
  </Panel>:null}
  <View style={st.twoCols}>
   <IllustratedCard asset="journal_saved_readings" width={colWidth} label="Saved Readings" onPress={openSaved}/>
   <IllustratedCard asset="journal_mood_checkin" width={colWidth} label="Mood Check-In" onPress={()=>setView('mood')}/>
   <IllustratedCard asset="journal_moon_phase" width={colWidth} label="Moon Phase" onPress={()=>navigation.navigate('Cosmos')}/>
   <IllustratedCard asset="journal_numerology" width={colWidth} label="Numerology" onPress={()=>navigation.navigate('Menu',{tool:'life'})}/>
  </View>
  <IllustratedCard asset="journal_rituals" label="Ritual Library" onPress={()=>navigation.navigate('Menu',{tool:'rituals'})}/>
  {view==='saved'?<Panel>
   <Text style={st.panelTitle}>🃏 Saved readings</Text>
   {readings.length?readings.map((r:any,i:number)=><View key={i} style={{marginVertical:7}}><Text style={st.spreadTitle}>{r.title}</Text><Text style={st.muted}>{r.date}</Text><Text style={st.body}>{r.text}</Text><ContentActions title={r.title||'Saved reading'} text={r.text} route="journal"/></View>):<Text style={st.body}>No saved readings yet. Open a spread and save your first reading.</Text>}
  </Panel>:null}
  {view==='mood'?<Panel>
   <Text style={st.panelTitle}>💖 How are you feeling?</Text>
   <View style={{flexDirection:'row',justifyContent:'space-between',marginVertical:10}}>
    {['😊','🥰','😐','😔','😴'].map(m=><TouchableOpacity key={m} accessibilityRole="button" accessibilityLabel={'Log mood '+m} onPress={()=>saveMood(m)}><Text style={{fontSize:35}}>{m}</Text></TouchableOpacity>)}
   </View>
   {moods[0]?<Text style={st.body}>Most recent check-in: {moods[0].mood} · {moods[0].date}</Text>:null}
   {saved?<Text style={st.meaning}>{saved}</Text>:null}
  </Panel>:null}
  <Info>Entries are saved on this device and do not sync between devices. Clearing app data removes them.</Info><Text style={st.section}>Your private reflections</Text>
  {notes.length?notes.slice(0,3).map((x:any,i:number)=><Panel key={i}><Text style={st.muted}>{x.date}</Text><Text style={st.body}>{x.text}</Text></Panel>):<Info>Tap Today's Journal to start writing.</Info>}
  <Info warning>Journal notes, saved readings and mood check-ins are stored locally on this device. Avoid storing sensitive information on shared devices.</Info>
 </Screen>;
}
function HomeSafeTabBar(props:BottomTabBarProps){const {width}=useWindowDimensions();const insets=useSafeAreaInsets();const mobileHome=width<960&&props.state.routes[props.state.index].name==='Home';return mobileHome?<View pointerEvents="box-none" style={{position:'absolute',left:0,right:0,bottom:insets.bottom,height:88}}><BottomTabBar {...props}/></View>:<BottomTabBar {...props}/>}
const ICONS:Record<string,any>={Home,Spreads:Shuffle,Learn:BookOpen,Cosmos:Moon,Menu:Star,Journal:BookText,Chat:MessageCircle};
export default function App(){const [home,setHome]=useState(true);return <><StatusBar barStyle={home?'dark-content':'light-content'} backgroundColor={home?'#eee5f7':'#4F168F'}/><NavigationContainer onStateChange={state=>setHome(state?.routes[state.index??0]?.name==='Home')}><Tab.Navigator tabBar={props=><HomeSafeTabBar {...props}/>} id="main-tabs" backBehavior="history" screenOptions={({route}:any)=>({headerShown:false,tabBarButton:(props:any)=><TouchableOpacity {...props} style={[props.style,{borderRadius:30,overflow:'hidden'}]}/>,tabBarActiveTintColor:home?'#35174d':'#fff',tabBarActiveBackgroundColor:'rgba(255,255,255,.16)',tabBarItemStyle:{borderRadius:30,marginHorizontal:3,paddingVertical:5},tabBarInactiveTintColor:home?'#35174d':'#fff9fe',tabBarStyle:{height:78,paddingTop:5,paddingBottom:5,backgroundColor:'transparent',borderColor:'#ffffff80',borderWidth:1,borderRadius:34,position:'absolute',bottom:10,left:8,right:8},tabBarBackground:()=> <ClearGlassSurface pointerEvents="none" radius={34} style={StyleSheet.absoluteFillObject}/>,tabBarLabelStyle:{fontSize:9,fontWeight:'900'},tabBarIcon:({color,size}:any)=>{const Icon=ICONS[route.name]||Star;return <Icon color={color} size={size} strokeWidth={2.4}/>}})}><Tab.Screen name="Home" component={HomeScreen}/><Tab.Screen name="Spreads" component={SpreadsScreen}/><Tab.Screen name="Learn" component={LearnScreen} options={{title:"Learn Tarot"}}/><Tab.Screen name="Cosmos" component={CosmosScreen}/><Tab.Screen name="Menu" component={ExploreScreen} options={{title:'Menu'}}/><Tab.Screen name="Journal" component={JournalScreen}/><Tab.Screen name="Chat" component={ChatScreen}/></Tab.Navigator></NavigationContainer></>}
const st=StyleSheet.create({

 screenActionBar:{minHeight:46,marginHorizontal:12,marginTop:5,marginBottom:8,paddingHorizontal:12,flexDirection:'row',alignItems:'center',justifyContent:'space-between',backgroundColor:'#fff',borderRadius:14,borderWidth:1,borderColor:'#e5d5ed'},
 screenActionText:{color:'#4b2b62',fontWeight:'900',fontSize:13},
 error:{color:'#ffb4bd',fontWeight:'700',marginTop:8},
 pageBackTop:{alignSelf:'flex-start',marginHorizontal:14,marginTop:6,marginBottom:7,paddingHorizontal:14,paddingVertical:8,borderWidth:1,borderColor:'#d7b9ef',borderRadius:18,backgroundColor:'#ffffff18'},
 pageBackBottom:{alignSelf:'center',marginTop:16,marginBottom:14,paddingHorizontal:22,paddingVertical:10,borderWidth:1,borderColor:'#d7b9ef',borderRadius:22,backgroundColor:'#ffffff20'},
 pageBackText:{color:'#f8eaff',fontWeight:'900',fontSize:14},

 homeInk:{color:'#35174d'},homeTopBar:{minHeight:74,paddingHorizontal:18,flexDirection:'row',justifyContent:'space-between',alignItems:'center',borderBottomWidth:1,borderBottomColor:'#9e7cb680'},homeAvatar:{width:60,height:60,borderRadius:30,borderWidth:1,borderColor:'#7b53968c',alignItems:'center',justifyContent:'center',overflow:'hidden',backgroundColor:'#f4ecff'},homeExplore:{flexDirection:'column',alignItems:'center',gap:2,padding:5},homeExploreLabel:{color:'#35174d',fontSize:10,fontWeight:'700'},homeWelcome:{paddingTop:22,paddingHorizontal:4},homeJourney:{fontFamily:'KaushanScript-Regular',fontSize:25,lineHeight:32,color:'#35174d',marginTop:18,marginBottom:16},homeWelcomeCopy:{fontSize:15,lineHeight:24,color:'#35174d'},
 safe:{flex:1,backgroundColor:'transparent'},page:{paddingHorizontal:12,paddingBottom:110,maxWidth:600,width:'100%',alignSelf:'center'},header:{paddingTop:8,paddingBottom:13,alignItems:'center'},brand:{fontSize:29,fontFamily:'Pacifico-Regular',fontWeight:'400',color:'#fff',textShadowColor:'#EF2A9B',textShadowRadius:0},tagline:{fontSize:10,letterSpacing:2,color:'#FFE5AA',fontWeight:'900'},
 homeHero:{borderRadius:24,minHeight:465,overflow:'hidden',padding:18,borderWidth:2,borderColor:'#FFD7EF'},heroTitle:{fontSize:41,color:'#fff',fontWeight:'900',fontStyle:'italic',textShadowColor:'#EE188C',textShadowRadius:0},heroSub:{fontSize:14,fontWeight:'800',color:'#fff',lineHeight:21,marginTop:10,maxWidth:285},heroActions:{flexDirection:'row',gap:7,marginTop:12,zIndex:3},heroArt:{position:'absolute',bottom:0,right:0,width:'78%',height:290},heroTint:{...StyleSheet.absoluteFillObject,borderRadius:24},heroContent:{zIndex:2,width:'100%',alignSelf:'flex-start'},homeFooter:{width:'100%',height:102,borderRadius:18,marginTop:20,overflow:'hidden'},avatarStrip:{height:138,backgroundColor:'#F8B0DA',borderRadius:22,borderWidth:2,borderColor:'#FFDFEF',overflow:'hidden',flexDirection:'row',alignItems:'center',marginBottom:15},stripAvatar:{width:141,height:137,alignSelf:'flex-end'},stripText:{flex:1,marginRight:8,justifyContent:'center'},stripHeading:{color:'#4B156A',fontSize:17,fontWeight:'900',marginBottom:6},stripCopy:{color:'#65316D',fontSize:12,lineHeight:17,fontWeight:'700'},spreadPromo:{width:'100%',height:188,borderRadius:18,marginBottom:14},journalIntro:{width:'100%',height:280,borderRadius:22,marginBottom:14},action:{backgroundColor:C.pink,borderWidth:2,borderColor:'#FFE3FA',borderRadius:28,paddingVertical:11,paddingHorizontal:13,flexDirection:'row',gap:8,alignItems:'center',justifyContent:'center',alignSelf:'flex-start',marginTop:10,marginBottom:8},actionSecondary:{backgroundColor:'#FFF3FD'},actionLabel:{color:'#fff',fontSize:13,fontWeight:'900'},
 section:{color:'#fff',fontSize:26,fontFamily:'KaushanScript-Regular',fontWeight:'400',marginTop:20,marginBottom:12,textShadowColor:'#EA37A6',textShadowRadius:0},sectionRow:{flexDirection:'row',justifyContent:'space-between',alignItems:'center'},twoCols:{flexDirection:'row',flexWrap:'wrap',gap:12,justifyContent:'space-between'},moreGrid:{flexDirection:'row',flexWrap:'wrap',gap:8,justifyContent:'space-between'},
 kicker:{fontSize:11,color:'#FFE8A2',fontWeight:'900',letterSpacing:1.7,marginBottom:6},title:{fontSize:31,fontFamily:'KaushanScript-Regular',fontWeight:'400',color:'#fff',marginBottom:6,textShadowColor:C.pink,textShadowRadius:0},subtitle:{color:'#FFE6FA',fontSize:14,lineHeight:21},journeyTitle:{fontSize:35,lineHeight:43,fontFamily:'KaushanScript-Regular',color:'#fff9fe',marginVertical:14},panel:{backgroundColor:'transparent',borderRadius:20,borderWidth:2,borderColor:'#FFE1F7',padding:17,marginBottom:14},panelTitle:{fontSize:19,fontWeight:'900',color:'#fff9fe',marginBottom:7},body:{fontSize:13.5,lineHeight:20,color:'#fff5fd',marginBottom:7},muted:{color:'#f4e4f7',fontSize:11.5,lineHeight:16},meaning:{fontSize:13.5,color:'#fff0fc',marginTop:9,fontWeight:'700',lineHeight:20},
 info:{backgroundColor:'#FFE5F5',padding:13,borderRadius:16,marginVertical:10},infoText:{fontSize:12.5,color:'#66346A',lineHeight:18},formLabel:{fontSize:12,color:'#FFE2B6',fontWeight:'900',marginBottom:5},input:{backgroundColor:'#FFF8FC',borderWidth:2,borderColor:'#FFCDF1',borderRadius:14,paddingHorizontal:12,paddingVertical:10,fontSize:14,color:C.ink,minHeight:47},
 chip:{paddingHorizontal:13,paddingVertical:9,borderRadius:27,backgroundColor:'#FFE7F8',borderWidth:1,borderColor:'#FFC9E9'},chipActive:{backgroundColor:C.pink,borderColor:'#fff'},chipText:{fontSize:12,color:C.plum,fontWeight:'900'},back:{color:'#FFE6FA',fontWeight:'900',marginVertical:12,fontSize:15},
 spreadRow:{flexDirection:'row',alignItems:'center',gap:12,borderWidth:1,borderColor:'#ffffff80',backgroundColor:'rgba(255,255,255,.045)',padding:11,marginBottom:12,borderRadius:18},spreadIcon:{width:73,height:73,borderRadius:15,alignItems:'center',justifyContent:'center'},spreadTitle:{fontSize:17,color:'#fff9fe',fontWeight:'900',marginBottom:4},
 readingBoard:{borderRadius:24,padding:17,borderWidth:2,borderColor:'#FFE4FA',marginBottom:14},readingLabel:{color:'#fff',fontSize:18,fontWeight:'900',textAlign:'center',marginBottom:15},slotWrap:{flexDirection:'row',flexWrap:'wrap',justifyContent:'center',gap:10},slot:{width:91,minHeight:139,borderRadius:14,backgroundColor:'#5925A5',borderWidth:3,borderColor:'#FFE7A8',padding:7,justifyContent:'center',alignItems:'center'},slotOpen:{backgroundColor:'rgba(255,255,255,.035)',borderColor:'#fff'},slotIcon:{fontSize:28,marginBottom:7},slotText:{fontSize:11,fontWeight:'900',color:'#fff',textAlign:'center'},slotHint:{fontSize:9,fontWeight:'700',color:'#F4C8E5',marginTop:6,textAlign:'center'},
 lessonRow:{flexDirection:'row',alignItems:'center',gap:13,backgroundColor:'rgba(255,255,255,.04)',borderRadius:18,borderWidth:2,borderColor:'#FFE1F8',padding:12,marginBottom:11},lessonTitle:{color:'#fff9fe',fontSize:17,fontWeight:'900'},progressTrack:{height:11,borderRadius:7,backgroundColor:'#EBD6E4',overflow:'hidden',marginVertical:9},progressFill:{backgroundColor:C.pink,height:11,borderRadius:7},quizOption:{padding:12,backgroundColor:'rgba(255,255,255,.06)',borderRadius:12,marginVertical:5},
 cosmosBanner:{borderRadius:25,padding:20,minHeight:195,justifyContent:'center',marginBottom:14},cosmosBig:{color:'#fff',fontSize:22,fontWeight:'900',textAlign:'center',marginVertical:13},planet:{backgroundColor:'#FFF4FD',borderRadius:18,padding:14,marginBottom:12,flexBasis:'46%',flexGrow:1},
 toolTile:{backgroundColor:'#FFF1FA',borderWidth:2,borderColor:'#FFD5F0',borderRadius:20,padding:13,minHeight:120,width:'47%',justifyContent:'space-between',marginBottom:12},toolName:{fontSize:15,color:C.ink,fontWeight:'900'},journalHero:{borderRadius:23,padding:18,marginBottom:14},journalHeroTitle:{fontSize:25,color:C.plum,fontWeight:'900',marginVertical:6},chatFeed:{maxHeight:420,minHeight:160,overflow:'hidden',borderWidth:1,borderColor:'#ffffff75',borderRadius:16,padding:9,marginVertical:10,backgroundColor:'rgba(10,5,28,.45)'},chatBubble:{alignSelf:'flex-start',maxWidth:'90%',padding:10,marginVertical:5,borderRadius:13,borderTopLeftRadius:4,backgroundColor:'rgba(113,76,143,.65)',borderWidth:1,borderColor:'#ffffff50'},chatBubbleMine:{alignSelf:'flex-end',backgroundColor:'rgba(170,81,151,.48)',borderTopLeftRadius:13,borderTopRightRadius:4},chatByline:{color:'#ffe5a7',fontWeight:'900',fontSize:11,marginBottom:4},chatBody:{color:'#fff9fe',fontSize:13,lineHeight:19},chatTime:{color:'#ead9f3',fontSize:9,marginTop:5}
});
