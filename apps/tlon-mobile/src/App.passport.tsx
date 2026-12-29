import {useWindowLayout,WindowLayoutContext} from '@tloncorp/app/features/passport/windowLayout';
import {useWindowDimensions} from 'react-native';
import {useReservedRegions} from 'react-native-reserved-regions';
function Probe({children,book}){
 const real=useWindowLayout();
 const regions=useReservedRegions();
 const {width,height}=useWindowDimensions();
 useEffect(()=>console.warn('TEST_FOLD',JSON.stringify({width,height,real,regions,book})),[width,height,book,real]);
 const value=book?{...real,fold:{left:width/2-6,right:width/2+6,width}}:real;
 return <WindowLayoutContext.Provider value={value}>{children}</WindowLayoutContext.Provider>;
}
import { FoldableWindow } from './components/FoldableWindow';
// Runs only in the disposable native screenshot build.
import React, {useEffect, useState} from 'react';
import {StatusBar, Text, View, Linking, Keyboard} from 'react-native';
import {createNavigationContainerRef, NavigationContainer} from '@react-navigation/native';
import * as SplashScreen from 'expo-splash-screen';
import {da,render} from '@urbit/aura';
import {internalConfigureClient} from '@tloncorp/api';
import * as db from '@tloncorp/shared/db';
import {setSession, updateInitializedClient} from '@tloncorp/shared/store';
import {BaseProviderStack} from '@tloncorp/app/provider/BaseProviderStack';
import {AppDataProvider} from '@tloncorp/app/provider/AppDataProvider';
import {ShipProvider} from '@tloncorp/app/contexts/ship';
import {BranchProvider} from '@tloncorp/app/contexts/branch';
import {useMigrations} from '@tloncorp/app/lib/nativeDb';
import {RootStack} from '@tloncorp/app/navigation/RootStack';
import {useAppNavigationTheme} from '@tloncorp/app/navigation/useAppNavigationTheme';
import {getTopLevelTabRoute} from '@tloncorp/app/navigation/topLevelTabs';
import {ShipSwitcherContext} from '@tloncorp/app/contexts/shipSwitcher';
import {setPassportLayout} from '@tloncorp/app/lib/featureFlags';
import {ForwardPostSheetProvider} from '@tloncorp/app/ui';
import {MessageTextSelectionProvider} from '@tloncorp/app/ui/components/ChatMessage/MessageTextSelectionSheet';
import {ShipPicker} from './components/ShipSwitcher';
import {SignupProvider} from './lib/signupContext';
import {Theme} from 'tamagui';

const nav = createNavigationContainerRef();
const people = [
 ['~zod','Alex','#017968'],['~nec','Sam','#7550a4'],['~bud','Rosa','#af5f42'],['~wes','Jay','#31477d'],
 ['~sut','Olive','#927431'],['~sev','Theo','#358579'],['~per','Nora','#a43964'],['~let','Ari','#4b5c94'],
];
const rooms = [
 ['field-notes','Field notes from the California coast and seasonal bird counts','#18745f','The tide chart looks good for Saturday.'],
 ['studio','Studio','#b05239','The first prints are ready!'],
 ['reading','Reading club','#7952a6','What should we read next?'],
 ['kitchen','Kitchen table','#466593','I brought the sourdough.'],
 ['orbit','Orbit','#b77732','Meet outside the observatory at nine.'],
 ['garden','Garden group','#44844f','Want extra seeds?'],
 ['design','Design critique','#7454ad','The new icons are in the folder.'],
 ['bike','Bike routes','#29777e','How was the ride back?'],
 ['music','Listening room','#be533c','I saved a seat for you.'],
 ['cabins','Cabin weekend logistics and packing list','#7a6f39','Pack an extra blanket for the porch.'],
 ['open','Open source','#8d4374','The build just finished.'],
 ['gallery','Print exchange','#405ca3','Where did you get that paper?'],
];
const lines = [
 [1,'I added two routes to the map. Which one looks better?'],
 [3,'The bridge is closed until noon. Let’s start at the marina.'],
 [2,'Sunrise is 7:18. I’ll bring the wide lens.'],
 [0,'I can bring a tripod and a spare battery.'],
 [4,'Have we settled on the north loop?'],
 [1,'Yes. The trail runs along the bluff and comes back through the pines.'],
 [3,'That gives us time for the overlook.'],
 [2,'Can we make a stop at the lighthouse?'],
 [0,'Definitely. I’ll mark the turn on the map.'],
 [4,'I have space for two more in the car.'],
 [3,'Great, I’ll meet you at the gate.'],
 [1,'Is anyone keeping a list of birds we spot?'],
 [0,'I’ll start one here. Bring binoculars if you have them.'],
 [2,'The tide chart looks good for Saturday.'],
];
const answers = {
  4:['That’s my pick.','Let’s do it.'],
  7:['Yes, the path reopened last week.','I’ll check the hours.','Opens at eight.'],
  9:['I could use a ride!'],
  11:['I’ll take the first shift.','I made a list last time too.']
};
const me = '~zod';
const channelOf = (id) => 'chat/~zod/'+id;
const diaryId='diary/~zod/observations', boardId='heap/~zod/library';
let galleryPosts=[];
async function seed(populate = false) {
  const now = Date.now() - 90000;
  window.our=me;
  internalConfigureClient({shipName:'zod',shipUrl:'http://127.0.0.1:9'});
  setSession({phase:'ready',channelStatus:'active',isSyncing:false,deskCompat:{status:'ok'}});
  updateInitializedClient(true);
  await db.insertSettings({theme:'light',disableNicknames:false});
  await db.wayfindingProgress.setValue({viewedChatChannel:true,viewedCollectionChannel:true,viewedNotebookChannel:true,tappedHomeGroupHint:true,tappedHomeAdd:true,viewedPersonalGroup:true,tappedChatInput:true, tappedAddCollection:true, tappedAddNote:true});
  if(!populate){console.warn('TEST_SEEDED','empty');return;}
  const contacts=people.map(([id,nickname,color])=>({id,nickname,color,avatarImage:null,isContact:true,isBlocked:id==='~nec',updatedAt:now}));
  await db.insertContacts(contacts);
  const groups=[], channels=[], posts=[], pins=[], alerts=[];
  rooms.forEach(([slug,title,color,preview],index)=>{
    const id='~zod/'+slug;
    const channelId=channelOf(slug);
    const members=(index===0?people.slice(0,5):index===4?[people[0]]:[people[0],people[1+index%7],people[1+(index*3+1)%7],people[1+(index+2)%7]].filter((p,i,a)=>a.indexOf(p)===i)).map(([contactId],i)=>({chatId:id,contactId,membershipType:'group',joinedAt:now-200000000+i*5000,status:'joined'}));
    const entries=index===0?lines:[[1, 'Morning!'],[3,'See you this weekend.'],[2,preview]];
    const messages=entries.map(([person,text],i)=>{
      const sentAt=now-index*900000-(entries.length-1-i)*220000;
      const postId=render('ud',da.fromUnix(sentAt));
      const replies=index===0?answers[i]:null;
      const post={id:postId,groupId:id,channelId,authorId:people[person][0],type:'chat',parentId:null,sentAt,receivedAt:sentAt,syncedAt:sentAt,
        content:JSON.stringify([{inline:[text]}]),textContent:text,sequenceNum:i+1,
        replyCount:replies?.length??0,replyTime:replies?sentAt+65000:null,replyContactIds:replies?.map((_,n)=>people[n+1][0])??null};
      if(replies) replies.forEach((message,r)=>{
        const date=sentAt+10000*(r+1);
        posts.push({...post,id:render('ud',da.fromUnix(date)),parentId:postId,authorId:people[r+1][0],type:'reply',sequenceNum:r+1,content:JSON.stringify([{inline:[message]}]),textContent:message,replyCount:0,replyTime:null,replyContactIds:null,sentAt:date,receivedAt:date,syncedAt:date});
      });
      return post;
    });
    posts.push(...messages);
    const last=messages.at(-1);
    const meta={lastPostId:last.id,lastPostAt:last.sentAt,iconImageColor:color,description:'',currentUserIsMember:true,currentUserIsHost:true,syncedAt:now};
    groups.push({id,title,...meta,privacy:'private',hostUserId:me,memberCount:members.length,members});
    channels.push({id:channelId,title:'General',type:'chat',groupId:id,addedToGroupAt:now-86400000,postCount:entries.length,lastPostSequenceNum:entries.length,...meta});
    if(index<5) pins.push({type:'group',index,itemId:id});
    if([1,3,5,7].includes(index)) alerts.push({groupId:id,count:index+1,updatedAt:now,notify:index===1||index===5,notifyCount:index===1||index===5?1:0});
  });
  for (const i of [1,3,5]) {
    const contactId=people[i][0], sentAt=now-i*1150000;
    const text=['','BLOCKED_DM_PREVIEW','','Coffee on Sunday?','','I found the spare cable.'][i];
    const id=render('ud',da.fromUnix(sentAt));
    posts.push({id,channelId:contactId,authorId:contactId,type:'chat',sentAt,receivedAt:sentAt,syncedAt:sentAt,sequenceNum:1,textContent:text,content:JSON.stringify([{inline:[text]}])});
    channels.push({id:contactId,type:'dm',title:'',description:'',contactId,currentUserIsMember:true,syncedAt:now,postCount:1,lastPostId:id,lastPostAt:sentAt,lastPostSequenceNum:1,members:[{contactId,chatId:contactId,membershipType:'channel',status:'joined'}]});
  }
  const groupId='~zod/field-notes';
  const common={groupId,description:'',currentUserIsMember:true,currentUserIsHost:true,syncedAt:now,addedToGroupAt:now-398742};
  channels.push({id:diaryId,title:'Observations',type:'notebook',postCount:0,...common});
  galleryPosts=['A pocket guide to shorebirds','Autumn on the northern trail','Songs of the marsh','Early morning walks','Rivers and inlets','The birds of Lake Merritt','A map of our route','Seasonal migrations'].map((text,i)=>{
    const time=now-1300211+i*45000;
    return {id:render('ud',da.fromUnix(time)),groupId,channelId:boardId,authorId:people[i%6][0],type:'block',sentAt:time,receivedAt:time,syncedAt:time,sequenceNum:i+1,parentId:null,replyCount:0,textContent:text,content:JSON.stringify([{inline:[text]}])};
  });
  posts.push(...galleryPosts);
  channels.push({id:boardId,title:'Reading list',type:'gallery',postCount:galleryPosts.length,lastPostSequenceNum:galleryPosts.length,lastPostId:galleryPosts.at(-1).id,lastPostAt:galleryPosts.at(-1).sentAt,...common});
  pins.splice(2,0,{type:'dm',itemId:'~nec'});
  const main = channelOf('field-notes');
  const parents = posts.filter(p=>p.channelId===main && p.replyCount>0);
  const locations = ['North Fork trail reports, conditions and closures','Weekend plans','Photography','Introductions'];
  for (const [i,title] of locations.entries()) {
    const channelId=channelOf('sibling'+i);
    const lines = ['The north trail is open again.', 'Can we meet at 8:15?', 'My new lens arrived.', 'Hello from the Bay Area!'];
    const sentAt=now-5700000-i*4000;
    const postId=render('ud',da.fromUnix(sentAt));
    channels.push({id:channelId,title,type:'chat',postCount:1,lastPostSequenceNum:1,lastPostId:postId,lastPostAt:sentAt,...common,addedToGroupAt:now-10000*(i+1)});
    posts.push({id:postId,channelId,authorId:people[i+1][0],type:'chat',sentAt,receivedAt:sentAt,syncedAt:sentAt,sequenceNum:1,textContent:lines[i],content:JSON.stringify([{inline:[lines[i]]}]),groupId});
  }
  const samples = rooms.slice(0,8).map(([slug],i)=>{
     const p=posts.filter(p=>p.channelId===channelOf(slug)&&!p.parentId).at(-1);
     return {id:'event-'+i,bucketId:'all',sourceId:'channel/'+p.channelId,type:'post',timestamp:p.sentAt,
       postId:p.id,authorId:p.authorId,channelId:p.channelId,groupId:p.groupId,shouldNotify:true,isMention:i%2===0,content:p.content};
  });

  // Isolated long-history fixture. One notification has no unread replies,
  // one parent is unavailable offline, and a deleted post must stay hidden.
  const studio = channelOf('studio');
  const archive = Array.from({length:39},(_,index)=>{
    const time=now-3600503-900000*index;
    const text=index===0?'The proofs are ready for pickup.':index===1?'HIDDEN_SAMPLE':index===2?'Which of these prints should go in the window?':('Proof set '+(index+1)+' has arrived.');
    return {id:render('ud',da.fromUnix(time)),authorId:people[index%6][0],type:'chat',channelId:studio,groupId:'~zod/studio',sentAt:time,receivedAt:time,syncedAt:time,
       hidden:index===1,content:JSON.stringify([{inline:[text]}]),textContent:text,replyCount:index===0 ? 0:1,
       replyTime:index===0?null:time+180000,replyContactIds:['~bud']};
  });
  posts.push(...archive);
  const studioAlerts = [0,1,2,38].map((i)=>({threadId:archive[i].id,channelId:studio,count:i===0?0:1,notify:true,updatedAt:now}));
  studioAlerts.push({threadId:render('ud',da.fromUnix(now-144010077)),channelId:studio,count:2,notify:true,updatedAt:now});
  const cover=channels.find(c=>c.id===main);
  const hidden=posts.find(p=>p.id===cover.lastPostId);
  Object.assign(hidden,{hidden:true,textContent:'HIDDEN_HOME_PREVIEW',content:JSON.stringify([{inline:['HIDDEN_HOME_PREVIEW']}])});
  channels.find(c=>c.id===channelOf('sibling3')).currentUserIsMember=false;
  channels.find(c=>c.id==='~sev').isDmInvite=true;
  await db.insertGroups({groups});
  await db.insertChannels(channels);
  if(new Set(posts.map(p=>p.id)).size!==posts.length)console.warn("TEST_ERROR","Non-unique post IDs");
  await db.insertChannelPosts({posts});
  console.warn("TEST_HIDDEN", (await db.getHiddenPosts()).map(p=>p.id),archive[1].id);
  console.warn("TEST_STUDIO",JSON.stringify(await db.getChannelThreadStatus({channelId:studio})));
  await db.insertPinnedItems(pins.map((pin,index)=>({...pin,index})));
  try {await db.insertActivityEvents(samples);console.warn('TEST_EVENTS',samples.length);} catch(err){console.warn("TEST_ERROR",String(err));}
  console.warn('TEST_SEEDED', (await db.getChats({})).pinned.map(x=>x.id));
}
const demoSignals=[
  ['~wes',2,true],['~nec',4,true],[channelOf('studio'),0,true],[channelOf('field-notes'),7,false],
  [channelOf('sibling0'),1200,true],[channelOf('sibling3'),12,true],['~sev',4,true],
];
async function signal(){
  await db.insertChannelUnreads(demoSignals.map(([channelId,count,notify],index)=>({type:'channel',channelId,count,countWithoutThreads:count,notify,updatedAt:Date.now()-index*8000})));
  console.warn("TEST_UNREADS",(await db.getChats({})).unpinned.filter(c=>c.unreadCount>0).map(c=>c.id));
}
async function readAll(){
  for(const [key] of demoSignals)await db.clearChannelUnread(key);
}
const profiles = ['zod','nec','bud','wes','sut','sev','per','let'].map((ship,i)=>({id:ship,ship,authType:i?'self':'hosted',hasActivity:i===1}));
const directory={profiles,active:'zod',owner:'zod',pushRegistered:true};
const fixtureShip={ship:'zod',shipUrl:'http://127.0.0.1:9',authType:'self' as const,needsSplashSequence:false};
function Content() {
  const [picker,setPicker]=useState(false),[book,setBook]=useState(false);
  const theme=useAppNavigationTheme();
  useEffect(()=>{
    const event=Linking.addEventListener('url',({url})=>{
      const cmd=url.split('://')[1];
      console.warn('PASSPORT_COMMAND',cmd);
      if(!nav.isReady()) return;
      if(cmd==='dark'||cmd==='light'||cmd==='gruvbox')void db.insertSettings({theme:cmd});
      else if(cmd==='populate')void seed(true);
      else if(cmd==='signal')void signal();
      else if(cmd==='readall')void readAll();
      else if(cmd==='settings')nav.navigate('FeatureFlags');
      else if(cmd==='home')nav.navigate({...getTopLevelTabRoute('ChatList'),pop:true});
      else if(cmd==='activity')nav.navigate({...getTopLevelTabRoute('Activity'),pop:true});
      else if(cmd==='chat')nav.navigate('Channel',{groupId:'~zod/field-notes',channelId:channelOf('field-notes')},{pop:true});
      else if(cmd==='note'||cmd==='newnote'||cmd==='gallery')nav.navigate('Channel',{channelId:cmd==='gallery'?boardId:diaryId,groupId:'~zod/field-notes',startDraft:cmd==='newnote'},{pop:true});
      else if(cmd==='detail'){const {id:postId,authorId,channelId,groupId}=galleryPosts[4];nav.navigate('Post',{postId,authorId,channelId,groupId},{pop:true});}
      else if(cmd==='pinmode')void db.insertSettings({tabBarPins:['~zod/field-notes']});
      else if(cmd==='dm')nav.navigate('DM',{channelId:'~nec'},{pop:true});
      else if(cmd==='back')nav.canGoBack() && nav.goBack();
      else if(cmd==='mockfold')setBook(true);else if(cmd==='flat')setBook(false);else if(cmd==='picker')setPicker(true);
      else if(cmd==='dismiss'){setPicker(false);Keyboard.dismiss();}
      else if(cmd.startsWith('passport')||cmd==='off')setPassportLayout(cmd);
    });
    return ()=>event.remove();
  },[]);
  return <NavigationContainer ref={nav} theme={theme} navigationInChildEnabled onReady={()=>console.warn('PASSPORT_READY')} onStateChange={()=>console.warn('TEST_ROUTE',nav.getCurrentRoute()?.name)}>
    <BranchProvider><FoldableWindow><Probe book={book}><SignupProvider><ShipSwitcherContext.Provider value={{ship:'~zod',multiple:true,open:()=>setPicker(true)}}>
      <AppDataProvider><ForwardPostSheetProvider><MessageTextSelectionProvider><RootStack/></MessageTextSelectionProvider></ForwardPostSheetProvider></AppDataProvider>
      {picker&&<ShipPicker directory={directory} onClose={()=>setPicker(false)} onLogout={async()=>{}}/>}
    </ShipSwitcherContext.Provider></SignupProvider></Probe></FoldableWindow></BranchProvider>
  </NavigationContainer>;
}
export default function Screens(){
 const state=useMigrations();
 const [ready,setReady]=useState(false),[error,setError]=useState('');
 useEffect(()=>{
   void SplashScreen.hideAsync();
   if(state.success)(globalThis.__passportReady??=seed()).then(()=>setReady(true)).catch(e=>{console.error(e);setError(String(e)+' '+e?.stack)});
 },[state.success]);
 if(!ready) return <View style={{padding:50}}><Text>{error||String(state.error||'Loading…')}</Text></View>;
 return <BaseProviderStack migrationState={state}><ShipProvider initialShipInfo={fixtureShip}><Content/></ShipProvider></BaseProviderStack>;
}
