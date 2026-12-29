import * as maplibregl from 'https://unpkg.com/maplibre-gl@6.20.0/dist/maplibre-gl.mjs';
import { createPinpointAccounts, makeMatchId, cleanNick, round2 } from './geo-auth.js';

'use strict';
const $=id=>document.getElementById(id), app=$('app'), dlg=$('dlg');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const rid=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>'abcdefghjkmnpqrstuvwxyz23456789'[b%31]).join('');
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};

// ---- Pinpoint rules. Tested directly by tests/geo.test.cjs.
const GEO_R_KM=6371.0088;
const GEO_MAX_PLAYERS=12;
const GEO_SCALES={world:2000,landmarks:2000,eu:600,us:750};
const GEO_COLORS=['#e63946','#2a9d8f','#e9c46a','#457b9d','#f4a261','#8338ec','#06d6a0','#ff006e','#3a86ff','#fb8500','#8ac926','#9b5de5'];
const GEO_VIEWS={
  world:{center:[10,22],zoom:1.1},
  landmarks:{center:[12,24],zoom:1.1},
  eu:{center:[10,49.5],zoom:3.2},
  us:{center:[-96,38.5],zoom:2.9},
};
const GEO_SPOTS=[
  // Panoramax 360 verified + global Wikimedia Commons fallback
  {n:'Paris, France',r:['world','eu'],lat:48.8566,lng:2.3522,d:0.04,p:1},
  {n:'Lyon, France',r:['world','eu'],lat:45.7640,lng:4.8357,d:0.03,p:1},
  {n:'Marseille, France',r:['world','eu'],lat:43.2965,lng:5.3698,d:0.03,p:1},
  {n:'Nice, France',r:['world','eu'],lat:43.7102,lng:7.2620,d:0.03,p:1},
  {n:'Bordeaux, France',r:['world','eu'],lat:44.8378,lng:-0.5792,d:0.03,p:1},
  {n:'Strasbourg, France',r:['world','eu'],lat:48.5734,lng:7.7521,d:0.03,p:1},
  {n:'Brussels, Belgium',r:['world','eu'],lat:50.8503,lng:4.3517,d:0.03,p:1},
  {n:'Amsterdam, Netherlands',r:['world','eu'],lat:52.3676,lng:4.9041,d:0.03,p:1},
  {n:'Berlin, Germany',r:['world','eu'],lat:52.5200,lng:13.4050,d:0.04,p:1},
  {n:'Munich, Germany',r:['world','eu'],lat:48.1351,lng:11.5820,d:0.04,p:1},
  {n:'Hamburg, Germany',r:['world','eu'],lat:53.5511,lng:9.9937,d:0.04,p:1},
  {n:'Vienna, Austria',r:['world','eu'],lat:48.2082,lng:16.3738,d:0.04,p:1},
  {n:'Zurich, Switzerland',r:['world','eu'],lat:47.3769,lng:8.5417,d:0.03,p:1},
  {n:'Geneva, Switzerland',r:['world','eu'],lat:46.2044,lng:6.1432,d:0.03,p:1},
  {n:'Rome, Italy',r:['world','eu'],lat:41.9028,lng:12.4964,d:0.04,p:1},
  {n:'Florence, Italy',r:['world','eu'],lat:43.7696,lng:11.2558,d:0.03,p:1},
  {n:'Madrid, Spain',r:['world','eu'],lat:40.4168,lng:-3.7038,d:0.04,p:1},
  {n:'Lisbon, Portugal',r:['world','eu'],lat:38.7223,lng:-9.1393,d:0.04,p:1},
  {n:'Stockholm, Sweden',r:['world','eu'],lat:59.3293,lng:18.0686,d:0.04,p:1},
  {n:'Dublin, Ireland',r:['world','eu'],lat:53.3498,lng:-6.2603,d:0.04,p:1},
  {n:'Prague, Czechia',r:['eu'],lat:50.0755,lng:14.4378,d:0.03},
  {n:'Barcelona, Spain',r:['eu'],lat:41.3874,lng:2.1686,d:0.03},
  {n:'Copenhagen, Denmark',r:['eu'],lat:55.6761,lng:12.5683,d:0.03},
  {n:'London, United Kingdom',r:['world','eu'],lat:51.5007,lng:-0.1246,d:0.02},
  {n:'New York City, USA',r:['world','us'],lat:40.7580,lng:-73.9855,d:0.05,p:1},
  {n:'San Francisco, USA',r:['world','us'],lat:37.7749,lng:-122.4194,d:0.05,p:1},
  {n:'Boston, USA',r:['world','us'],lat:42.3601,lng:-71.0589,d:0.05,p:1},
  {n:'Seattle, USA',r:['world','us'],lat:47.6062,lng:-122.3321,d:0.05,p:1},
  {n:'Austin, USA',r:['world','us'],lat:30.2672,lng:-97.7431,d:0.06,p:1},
  {n:'Chicago, USA',r:['us'],lat:41.8827,lng:-87.6233,d:0.03},
  {n:'Washington, D.C., USA',r:['us'],lat:38.8977,lng:-77.0365,d:0.02},
  {n:'Miami Beach, USA',r:['us'],lat:25.7907,lng:-80.1300,d:0.03},
  {n:'Los Angeles, USA',r:['us'],lat:34.0522,lng:-118.2437,d:0.04},
  {n:'Atlanta, USA',r:['us'],lat:33.7756,lng:-84.3963,d:0.03},
  {n:'New Orleans, USA',r:['us'],lat:29.9584,lng:-90.0644,d:0.02},
  {n:'Toronto, Canada',r:['world'],lat:43.6532,lng:-79.3832,d:0.05,p:1},
  {n:'Tokyo, Japan',r:['world'],lat:35.6762,lng:139.6503,d:0.08,p:1},
  {n:'Kyoto, Japan',r:['world'],lat:35.0116,lng:135.7681,d:0.06,p:1},
  {n:'Taipei, Taiwan',r:['world'],lat:25.0330,lng:121.5654,d:0.05,p:1},
  {n:'Buenos Aires, Argentina',r:['world'],lat:-34.6037,lng:-58.3816,d:0.06,p:1},
  {n:'Istanbul, Turkey',r:['world'],lat:41.0082,lng:28.9784,d:0.06,p:1},
  {n:'Sydney, Australia',r:['world'],lat:-33.8568,lng:151.2153,d:0.02},
  {n:'Cape Town, South Africa',r:['world'],lat:-33.9249,lng:18.4241,d:0.03},
  {n:'Rio de Janeiro, Brazil',r:['world'],lat:-22.9519,lng:-43.2105,d:0.02},
  {n:'Seoul, South Korea',r:['world'],lat:37.5665,lng:126.9780,d:0.03},
  {n:'Singapore',r:['world'],lat:1.2834,lng:103.8607,d:0.02},
  // Landmarks pack (Wikimedia Commons geotagged photos + Panoramax where available)
  {n:'Eiffel Tower, Paris',r:['landmarks'],lat:48.8584,lng:2.2945,d:0.005},
  {n:'Colosseum, Rome',r:['landmarks'],lat:41.8902,lng:12.4922,d:0.005},
  {n:'Statue of Liberty, New York',r:['landmarks','us'],lat:40.6892,lng:-74.0445,d:0.004},
  {n:'Golden Gate Bridge, San Francisco',r:['landmarks','us'],lat:37.8199,lng:-122.4783,d:0.008},
  {n:'Sydney Opera House, Australia',r:['landmarks'],lat:-33.8568,lng:151.2153,d:0.005},
  {n:'Taj Mahal, Agra, India',r:['landmarks'],lat:27.1751,lng:78.0421,d:0.005},
  {n:'Machu Picchu, Peru',r:['landmarks'],lat:-13.1631,lng:-72.5450,d:0.006},
  {n:'Christ the Redeemer, Rio',r:['landmarks'],lat:-22.9519,lng:-43.2105,d:0.005},
  {n:'Acropolis, Athens, Greece',r:['landmarks','eu'],lat:37.9715,lng:23.7257,d:0.005},
  {n:'Sagrada Familia, Barcelona',r:['landmarks','eu'],lat:41.4036,lng:2.1744,d:0.004},
  {n:'Brandenburg Gate, Berlin',r:['landmarks','eu'],lat:52.5163,lng:13.3777,d:0.004},
  {n:'Big Ben, London',r:['landmarks','eu'],lat:51.5007,lng:-0.1246,d:0.004},
  {n:'Neuschwanstein Castle, Germany',r:['landmarks','eu'],lat:47.5576,lng:10.7498,d:0.005},
  {n:'Mount Rushmore, South Dakota',r:['landmarks','us'],lat:43.8791,lng:-103.4591,d:0.006},
  {n:'Lincoln Memorial, Washington, D.C.',r:['landmarks','us'],lat:38.8893,lng:-77.0502,d:0.004},
  {n:'Space Needle, Seattle',r:['landmarks','us'],lat:47.6205,lng:-122.3493,d:0.004},
  {n:'Gateway Arch, St. Louis',r:['landmarks','us'],lat:38.6247,lng:-90.1848,d:0.005},
  {n:'Fushimi Inari, Kyoto',r:['landmarks'],lat:34.9671,lng:135.7727,d:0.005},
  {n:'Giza Pyramids, Egypt',r:['landmarks'],lat:29.9792,lng:31.1342,d:0.008},
  {n:'Petra, Jordan',r:['landmarks'],lat:30.3285,lng:35.4444,d:0.008},
];
function geoValidCoord(lat,lng){
  return typeof lat==='number'&&typeof lng==='number'&&Number.isFinite(lat)&&Number.isFinite(lng)&&lat>=-90&&lat<=90&&lng>=-180&&lng<=180;
}
function geoDistKm(a,b){
  if(!a||!b||!geoValidCoord(a.lat,a.lng)||!geoValidCoord(b.lat,b.lng))return Infinity;
  const r=Math.PI/180,dl=(b.lat-a.lat)*r,dg=(b.lng-a.lng)*r;
  const s=Math.sin(dl/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin(dg/2)**2;
  return 2*GEO_R_KM*Math.asin(Math.min(1,Math.sqrt(s)));
}
function geoScore(distKm,pack){
  if(typeof distKm!=='number'||!Number.isFinite(distKm)||distKm<0)return 0;
  if(distKm<=0.025)return 5000;
  const scale=GEO_SCALES[pack]||GEO_SCALES.world;
  return Math.max(0,Math.min(5000,Math.round(5000*Math.exp(-distKm/scale))));
}
function geoFmtDist(km,unit){
  if(km==null||!Number.isFinite(km))return 'No guess';
  if(unit==='mi'){
    const mi=km*0.621371;
    if(mi<0.2)return Math.round(mi*5280)+' ft';
    if(mi<100)return mi.toFixed(1)+' mi';
    return Math.round(mi).toLocaleString('en-US')+' mi';
  }
  if(km<1)return Math.round(km*1000)+' m';
  if(km<100)return km.toFixed(1)+' km';
  return Math.round(km).toLocaleString('en-US')+' km';
}
function geoInitials(name){
  const w=String(name||'?').trim().split(/\s+/).filter(Boolean);
  return (w.length>1?w[0][0]+w[1][0]:(w[0]||'?').slice(0,2)).toUpperCase();
}
function geoAway(km,unit){return km==null||!Number.isFinite(km)?'No guess':geoFmtDist(km,unit)+' away'}
function geoWrapLng(lng){return lng>=-180&&lng<=180?lng:((lng+180)%360+360)%360-180}
function geoUniqueName(G,clean,n,skip=-1){
  const base=(clean||'Player').slice(0,11);
  let nm=clean||'Player '+n,k=2;
  while(G.players.some((p,i)=>i!==skip&&p.name.toLowerCase()===nm.toLowerCase()))nm=base+' '+(k++);
  return nm;
}
function geoFresh(room,ek,opts={}){
  const now=Date.now();
  return {
    v:1,ts:now,matchTs:now,room,ek,phase:'lobby',solo:false,
    pack:GEO_SCALES[opts.pack]?opts.pack:'world',
    rounds:[3,5,10].includes(opts.rounds)?opts.rounds:5,
    timer:[0,30,60,90,120].includes(opts.timer)?opts.timer:60,
    unit:opts.unit==='km'?'km':'mi',
    players:[],round:0,go:0,dur:0,target:null,media:null,used:[],deadline:0,seq:now,history:[],
  };
}
function geoJoin(G,cid,rawName,now=Date.now()){
  if(typeof cid!=='string'||!/^[a-z0-9]{12}$/.test(cid))return {ok:false};
  const clean=String(rawName||'').trim().slice(0,14).trim();
  const idx=G.players.findIndex(p=>p.cid===cid);
  if(idx>=0){
    if(clean&&G.phase==='lobby')G.players[idx].name=geoUniqueName(G,clean,idx+1,idx);
    G.players[idx].seen=now;
    return {ok:true,idx};
  }
  // Late arrivals may join a group game at any point; they start on 0.
  if((G.solo&&G.phase!=='lobby')||G.players.length>=GEO_MAX_PLAYERS)return {ok:false};
  const nm=geoUniqueName(G,clean,G.players.length+1);
  const usedColors=new Set(G.players.map(p=>p.color));
  const color=GEO_COLORS.find(c=>!usedColors.has(c))||GEO_COLORS[G.players.length%GEO_COLORS.length];
  G.players.push({cid,name:nm,color,score:0,totalKm:0,rounds:[],guess:null,last:null,seen:now});
  return {ok:true,idx:G.players.length-1};
}
function geoPool(pack){
  const list=GEO_SPOTS.map((s,i)=>({...s,i})).filter(s=>s.r.includes(pack));
  return list.length?list:GEO_SPOTS.map((s,i)=>({...s,i}));
}
// Prefer places not played yet, then anything but the last one. skip holds places already tried or waiting.
function geoPickSpot(G,randFn,skip=new Set()){
  const all=geoPool(G.pack).filter(s=>!skip.has(s.i)),fresh=all.filter(s=>!G.used.includes(s.i));
  const older=all.filter(s=>s.i!==G.used[G.used.length-1]);
  const pool=fresh.length?fresh:older.length?older:all;
  return pool.length?pool[randFn(pool.length)]:null;
}
function geoUse(G,i){
  if(geoPool(G.pack).every(s=>G.used.includes(s.i)))G.used=[];
  if(!G.used.includes(i))G.used.push(i);
}
function geoStartRound(G,target,media,now=Date.now()){
  // go changes on every new place, so a swapped place in the same round drops old pins. dur is this round's own clock.
  if(G.round===0)G.matchTs=now;
  G.round++;G.go=(G.go||0)+1;G.dur=G.timer;G.phase='guess';G.target=target;G.media=media;G.start=media;
  G.deadline=G.timer>0?now+G.timer*1000:0;
  for(const p of G.players){p.guess=null;p.last=null;p.n=0}
  G.ts=now;
}
function geoApplyGuess(G,cid,round,lat,lng,lock=true){
  if(G.phase!=='guess'||!G.target||round!==G.round||!geoValidCoord(lat,lng))return {ok:false};
  const p=G.players.find(x=>x.cid===cid);if(!p)return {ok:false};
  p.guess={lat:+lat.toFixed(6),lng:+lng.toFixed(6),locked:!!lock};
  return {ok:true,allIn:geoAllIn(G)};
}
function geoAllIn(G){return G.players.length>0&&G.players.every(x=>x.guess?.locked)}
// Pin messages can arrive out of order. Only accept ones for this place that are newer than the last accepted one.
function geoFreshMsg(G,p,m){
  if(m.go!==undefined&&m.go!==G.go)return false;
  if(typeof m.n!=='number')return true;
  if(!Number.isFinite(m.n)||m.n<=(p.n||0))return false;
  p.n=m.n;return true;
}
function geoUnlockGuess(G,cid,round){
  if(G.phase!=='guess'||round!==G.round)return false;
  const p=G.players.find(x=>x.cid===cid);if(!p||!p.guess)return false;
  p.guess.locked=false;return true;
}
function geoReveal(G){
  if(G.phase!=='guess'||!G.target)return false;
  G.phase='reveal';G.deadline=0;
  const results=[];
  for(const p of G.players){
    const km=p.guess?geoDistKm(p.guess,G.target):null;
    const pts=km!=null?geoScore(km,G.pack):0;
    p.score+=pts;
    if(km!=null)p.totalKm+=km;
    p.rounds=[...(p.rounds||[]),pts];
    p.last={km,pts,lat:p.guess?.lat??null,lng:p.guess?.lng??null};
    results.push({cid:p.cid,name:p.name,color:p.color,km,pts});
  }
  G.history.push({round:G.round,name:G.target.n,lat:G.target.lat,lng:G.target.lng,results});
  return true;
}
function geoNext(G){
  if(G.phase!=='reveal')return false;
  if(G.round>=G.rounds){G.phase='over';return true}
  return 'next';
}
function geoRank(G){
  return [...G.players].sort((a,b)=>b.score-a.score||a.totalKm-b.totalKm||a.name.localeCompare(b.name));
}
// Equal scores share a place, on the host screen and on phones.
function geoPlace(players,p){return 1+players.filter(x=>x.score>p.score).length}
function geoRecap(G){
  return G.history.map(h=>{
    const best=h.results.filter(x=>x.km!=null).sort((a,b)=>a.km-b.km)[0]||null;
    return {round:h.round,name:h.name,best};
  });
}
// The clock ran out over 90 seconds ago and nothing noticed: the page was closed or the computer slept. Start the round's clock again.
function geoWoke(G,now=Date.now()){
  if(G.phase!=='guess'||!G.deadline||now<G.deadline+9e4)return false;
  G.deadline=now+(G.dur??G.timer)*1000;return true;
}
function geoTimeout(G,now=Date.now()){
  if(G.phase!=='guess'||!G.deadline||now<G.deadline)return false;
  return geoReveal(G);
}
function geoPublicView(G,now=Date.now()){
  const revealed=G.phase==='reveal'||G.phase==='over';
  const over=G.phase==='over';
  return {
    seq:G.seq=Math.max((G.seq||0)+1,now),
    phase:G.phase,
    loading:!!G.loading||(G.phase==='guess'&&!G.target),
    solo:!!G.solo,go:G.go||0,
    pack:G.pack,
    round:G.round,
    rounds:G.rounds,
    unit:G.unit,
    matchId:over&&G.room?G.room+'-'+(G.matchTs||G.ts||now):'',
    leftMs:G.phase==='guess'&&G.deadline?Math.max(0,G.deadline-now):0,
    durMs:(G.dur??G.timer)*1000,
    target:revealed&&G.target?{lat:G.target.lat,lng:G.target.lng,name:G.target.n}:null,
    credit:revealed&&G.media?{by:G.media.by,src:G.media.src,href:G.media.href,lic:G.media.lic,licUrl:G.media.licUrl}:null,
    players:G.players.map(p=>({
      cid:p.cid,name:p.name,color:p.color,score:p.score,totalKm:Math.round(p.totalKm*100)/100,
      locked:!!p.guess?.locked,hasPin:!!p.guess,
      last:revealed?p.last:null,
      roundScores:over?(p.rounds||[]):null,
    })),
  };
}
// Phones only draw what passes through here, so a bad message cannot break or inject into the page.
function geoCleanState(m){
  if(!m||!['lobby','guess','reveal','over'].includes(m.phase)||!Array.isArray(m.players))return null;
  const num=(x,d=0)=>typeof x==='number'&&Number.isFinite(x)?x:d,str=x=>String(x??'').slice(0,120);
  const spot=t=>t&&geoValidCoord(t.lat,t.lng)?{lat:t.lat,lng:t.lng}:null;
  return {
    seq:num(m.seq),phase:m.phase,loading:!!m.loading,solo:!!m.solo,go:num(m.go),
    pack:GEO_SCALES[m.pack]?m.pack:'world',round:num(m.round),rounds:num(m.rounds),unit:m.unit==='km'?'km':'mi',
    matchId:typeof m.matchId==='string'&&/^[a-z0-9]{5}-[0-9]{10,15}$/.test(m.matchId)?m.matchId:'',
    leftMs:num(m.leftMs),durMs:num(m.durMs),
    target:spot(m.target)?{...spot(m.target),name:str(m.target.name)}:null,
    credit:m.credit&&typeof m.credit==='object'?m.credit:null,
    players:m.players.slice(0,GEO_MAX_PLAYERS).filter(p=>p&&typeof p==='object').map(p=>({
      cid:str(p.cid),name:str(p.name).slice(0,14),color:/^#[0-9a-f]{6}$/i.test(p.color)?p.color:GEO_COLORS[0],
      score:num(p.score),totalKm:num(p.totalKm),locked:!!p.locked,hasPin:!!p.hasPin,
      last:p.last&&typeof p.last==='object'?{km:num(p.last.km,null),pts:num(p.last.pts),...(spot(p.last)||{lat:null,lng:null})}:null,
      roundScores:Array.isArray(p.roundScores)?p.roundScores.slice(0,10).map(x=>Math.max(0,Math.min(5000,Math.round(num(x))))):null,
    })),
  };
}

// ---- Pinpoint network: AES-256-GCM encrypted pub/sub using the QR link key
const testRelay=new URLSearchParams(location.search).get('relay');
const RELAYS=testRelay&&/^(localhost|127\.0\.0\.1)$/.test(location.hostname)?[testRelay]:['wss://mqtt.eclipseprojects.io:443/mqtt','wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt'];
const hasCrypto=()=>!!(globalThis.crypto&&crypto.subtle);
const b64uEnc=u=>{let s='';for(let i=0;i<u.length;i++)s+=String.fromCharCode(u[i]);return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
const b64uDec=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')+'==='.slice((s.length+3)%4)),c=>c.charCodeAt(0));
const mkKey=()=>b64uEnc(crypto.getRandomValues(new Uint8Array(32)));
const isKey=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{43}$/.test(s);
const keyCache=new Map(),topicCache=new Map();
function importKey(b64){let p=keyCache.get(b64);if(!p){p=crypto.subtle.importKey('raw',b64uDec(b64),'AES-GCM',false,['encrypt','decrypt']);keyCache.set(b64,p)}return p}
function topicOf(k){let p=topicCache.get(k);if(!p){p=crypto.subtle.digest('SHA-256',b64uDec(k)).then(h=>b64uEnc(new Uint8Array(h).slice(0,16)));topicCache.set(k,p)}return p}
async function seal(keyStr,obj){
  const k=await importKey(keyStr),iv=crypto.getRandomValues(new Uint8Array(12));
  const ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},k,new TextEncoder().encode(JSON.stringify(obj))));
  const out=new Uint8Array(12+ct.length);out.set(iv);out.set(ct,12);return b64uEnc(out);
}
async function openBox(keyStr,b64){
  if(typeof b64!=='string'||b64.length<40||b64.length>65536||!/^[A-Za-z0-9_-]+$/.test(b64))throw Error('fmt');
  const raw=b64uDec(b64);if(raw.length<29)throw Error('short');
  const k=await importKey(keyStr),pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:raw.slice(0,12)},k,raw.slice(12));
  return JSON.parse(new TextDecoder().decode(pt));
}
let conns=[],seen=new Set(),topicKeys=new Map();
const online=()=>conns.some(c=>c.connected);
async function syncSubs(getSubs,conn){
  const next=new Map();
  for(const {key,ch} of getSubs()){const tid=await topicOf(key);for(const c of [].concat(ch))next.set('jgn-geo/'+tid+'/'+c,key)}
  const targets=conn?[conn]:conns;
  if(!conn){for(const t of topicKeys.keys())if(!next.has(t))for(const c of targets)if(c.connected)c.unsubscribe(t);topicKeys=next}
  else for(const [t,k] of next)topicKeys.set(t,k);
  const add=[...next.keys()];if(add.length)for(const c of targets)if(c.connected)c.subscribe(add);
}
function connect(getSubs,onMsg,onChange){
  if(!hasCrypto()||typeof mqtt==='undefined'||!mqtt.connect)return ()=>Promise.resolve();
  conns=RELAYS.map(u=>{
    const c=mqtt.connect(u,{clientId:'geo'+rid(14),keepalive:30,reconnectPeriod:3000,connectTimeout:9000,clean:true});
    c.on('connect',async()=>{try{await syncSubs(getSubs,c)}catch{}onChange()});
    c.on('close',onChange);c.on('error',()=>{});
    c.on('message',async(t,b)=>{const key=topicKeys.get(t);if(!key)return;try{const m=await openBox(key,b.toString());if(!m||typeof m!=='object'||!m.mid||seen.has(m.mid))return;seen.add(m.mid);if(seen.size>800)seen=new Set([...seen].slice(-300));onMsg(m,key)}catch{}});
    return c;
  });
  return ()=>syncSubs(getSubs);
}
async function send(key,ch,m){
  if(!hasCrypto())return;
  try{const tid=await topicOf(key),s=await seal(key,{...m,mid:rid(10)});for(const c of conns)if(c.connected)c.publish('jgn-geo/'+tid+'/'+ch,s)}catch{}
}
const randInt=n=>{const x=new Uint32Array(1),m=Math.floor(2**32/n)*n;do crypto.getRandomValues(x);while(x[0]>=m);return x[0]%n};
const baseUrl=()=>(/^https?:/.test(location.protocol)?location.href.split('#')[0]:load('jgn-url','')).replace(/#.*$/,'');
const safeUrl=(u,fb='',httpsOnly=false)=>typeof u==='string'&&(httpsOnly?/^https:\/\//: /^https?:\/\//).test(u)?u:fb;
const pinInk=hex=>{
  const h=String(hex||'').replace('#','');if(h.length!==6)return '#fff';
  const ch=i=>{const c=parseInt(h.slice(i,i+2),16)/255;return c<=0.03928?c/12.92:((c+0.055)/1.055)**2.4};
  const l=0.2126*ch(0)+0.7152*ch(2)+0.0722*ch(4);
  return (1.05/(l+0.05))>=((l+0.05)/0.062)?'#fff':'#001d38';
};
const wakeReq=()=>{if(!document.hidden)navigator.wakeLock?.request('screen').catch(()=>{})};

// ---- Free imagery fetchers (Panoramax 360 + Wikimedia Commons geotagged fallback)
// Stop after ms, or straight away when sig is cancelled.
const lim=(ms,sig)=>sig&&AbortSignal.any?AbortSignal.any([AbortSignal.timeout(ms),sig]):AbortSignal.timeout(ms);
async function fetchPanoramax(spot,sig){
  const d=spot.d||0.04;
  const search=async(lat,lng,h)=>{
    const bbox=`${(lng-h).toFixed(4)},${(lat-h).toFixed(4)},${(lng+h).toFixed(4)},${(lat+h).toFixed(4)}`;
    const r=await fetch(`https://api.panoramax.xyz/api/search?limit=12&bbox=${bbox}&filter=field_of_view=360`,{signal:lim(5000,sig)});
    if(!r.ok)throw Error('pmx');
    return ((await r.json()).features||[]).filter(f=>{
      const fov=f?.properties?.['pers:interior_orientation']?.field_of_view||0;
      return fov>=350&&safeUrl(f?.assets?.sd?.href,'',true)&&Array.isArray(f?.geometry?.coordinates);
    });
  };
  // Try one random corner of the city first so the same city does not keep showing the same street.
  const off=()=>(randInt(1001)/1000-0.5)*1.5*d;
  let feats=await search(spot.lat+off(),spot.lng+off(),d/4);
  if(!feats.length)feats=await search(spot.lat,spot.lng,d);
  if(!feats.length)throw Error('none');
  const f=feats[randInt(feats.length)];
  return panoObj(f,spot);
}
function panoObj(f,spot){
  const [lng,lat]=f.geometry.coordinates;
  const links=f.links||[];
  const via=safeUrl(links.find(l=>l.rel==='via')?.href,'https://panoramax.xyz/');
  const lic=links.find(l=>l.rel==='license');
  const by=f.providers?.[0]?.name||f.properties?.exif?.['Exif.Image.Artist']||'Panoramax contributor';
  const prevRaw=links.find(l=>l.rel==='prev'&&l.href)?.href||'';
  const nextRaw=links.find(l=>l.rel==='next'&&l.href)?.href||'';
  const prev=/^https:\/\/api\.panoramax\.xyz\//.test(prevRaw)?prevRaw:'';
  const next=/^https:\/\/api\.panoramax\.xyz\//.test(nextRaw)?nextRaw:'';
  const az=typeof f.properties?.['view:azimuth']==='number'?f.properties['view:azimuth']:null;
  return {
    target:{n:spot.n,lat,lng},
    media:{kind:'pano',url:safeUrl(f.assets.sd.href,'',true),az,prev,next,by,src:'Panoramax',href:via,lic:f.properties?.license||'open license',licUrl:safeUrl(lic?.href,'https://panoramax.xyz/')},
  };
}
async function fetchCommons(spot,sig){
  const radius=Math.min(10000,Math.max(400,Math.round((spot.d||0.02)*111000)));
  const u=`https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=geosearch&ggsnamespace=6&ggscoord=${spot.lat}|${spot.lng}&ggsradius=${radius}&ggslimit=25&prop=imageinfo|coordinates&iiprop=url|size|mime|extmetadata&iiurlwidth=1280`;
  const r=await fetch(u,{signal:lim(5000,sig)});
  if(!r.ok)throw Error('wmc');
  const pages=Object.values((await r.json()).query?.pages||{}).filter(p=>{
    const ii=p.imageinfo?.[0];
    if(!ii||!/^image\/(jpeg|webp|png)$/.test(ii.mime||''))return false;
    if(!safeUrl(ii.thumburl||ii.url,'',true))return false;
    if((ii.width||0)<640||(ii.height||0)<420)return false;
    const ratio=ii.width/Math.max(1,ii.height);
    if(ratio<0.6||ratio>2.8)return false;
    return !/map|logo|coat of arms|flag|icon|plan|diagram|stamp|plaque|sign/i.test(p.title||'');
  });
  if(!pages.length)throw Error('none');
  const p=pages[randInt(pages.length)],ii=p.imageinfo[0],em=ii.extmetadata||{};
  const c=p.coordinates?.[0];
  const strip=h=>String(h||'').replace(/<[^>]*>/g,'').trim();
  return {
    target:{n:spot.n,lat:c?.lat??spot.lat,lng:c?.lon??spot.lng},
    media:{kind:'photo',url:safeUrl(ii.thumburl||ii.url,'',true),by:strip(em.Artist?.value)||'Wikimedia Commons contributor',src:'Wikimedia Commons',href:safeUrl(ii.descriptionurl,'https://commons.wikimedia.org/'),lic:strip(em.LicenseShortName?.value)||'open license',licUrl:safeUrl(strip(em.LicenseUrl?.value),'https://commons.wikimedia.org/')},
  };
}
async function loadSpot(spot,sig){
  if(spot.p){try{return await fetchPanoramax(spot,sig)}catch{}}
  if(!sig?.aborted)try{return await fetchCommons(spot,sig)}catch{}
  if(!spot.p&&!sig?.aborted){try{return await fetchPanoramax(spot,sig)}catch{}}
  throw Error('No image found for '+spot.n);
}
// Pictures are downloaded once and kept in memory, so the viewer never fetches them a second time.
const pics=new Map();
const picSrc=url=>pics.get(url)?.src||url;
const imgOk=src=>new Promise((ok,no)=>{const im=new Image();im.onload=()=>ok(src);im.onerror=()=>no(Error('image'));im.src=src});
function grabPic(media,sig,ms=15000){
  const url=media.url,had=pics.get(url);if(had)return had.p;
  const e={src:''};
  e.p=(async()=>{
    let src='';
    try{
      const r=await fetch(url,{signal:lim(ms,sig)});if(!r.ok)throw Error('image');
      src=URL.createObjectURL(await r.blob());
      e.src=await imgOk(src);
    }catch(err){
      if(src)URL.revokeObjectURL(src);
      // A flat photo can still be shown when its server only allows plain image tags.
      if(media.kind==='photo'&&err?.name==='TypeError'&&!sig?.aborted){e.src=await Promise.race([imgOk(url),new Promise((_,no)=>setTimeout(no,ms,Error('slow')))]);return}
      throw err;
    }
  })();
  pics.set(url,e);
  e.p.catch(()=>{if(pics.get(url)===e)pics.delete(url)});
  return e.p;
}
function trimPics(keep,max=8){
  for(const [url,e] of pics){
    if(pics.size<=max)return;
    if(!e.src||keep.has(url))continue;
    if(e.src!==url)URL.revokeObjectURL(e.src);
    pics.delete(url);
  }
}
// Try places until one works. If one is slow, start a second alongside it and take whichever lands first.
function geoRace(pick,get,{ctl=new AbortController(),gap=3500,tries=5,onRetry}={}){
  return new Promise((ok,no)=>{
    let live=0,n=0,done=false,timer=0;
    const end=(f,v)=>{if(done)return;done=true;clearTimeout(timer);f(v);ctl.abort()};
    const go=()=>{
      clearTimeout(timer);if(done||live>=2)return;
      const spot=n<tries?pick():null;
      if(!spot){if(!live)end(no,Error('none'));return}
      if(n++)onRetry?.();
      live++;timer=setTimeout(go,gap);
      get(spot,ctl.signal).then(g=>end(ok,{...g,i:spot.i}),()=>{live--;go()});
    };
    ctl.signal.addEventListener('abort',()=>end(no,Error('stopped')));
    go();
  });
}

// ---- MapLibre & Pannellum helpers
// Rebuild part of the page without losing somebody's place on a keyboard or screen reader.
let mouse=false,spoken=[];
addEventListener('pointerdown',e=>{mouse=e.pointerType==='mouse';document.documentElement.classList.add('tap')},true);
addEventListener('keydown',()=>{mouse=false;document.documentElement.classList.remove('tap')},true);
const say=t=>{$('say').textContent=t};
const focusKey=e=>e.id?'#'+e.id:e.tagName+JSON.stringify({...e.dataset})+(e.getAttribute('href')||'');
function swap(root,html,keepText){
  const a=document.activeElement,held=!!a&&root.contains(a),typing=held&&/INPUT|TEXTAREA/.test(a.tagName),was=held&&a!==root?focusKey(a):'',vals={};let sel=null;
  try{if(typing)sel=[a.selectionStart,a.selectionEnd]}catch{}
  if(keepText)root.querySelectorAll('input[id]').forEach(i=>vals[i.id]=i.value);
  root.innerHTML=html;
  for(const k in vals)if($(k))$(k).value=vals[k];
  if(!held||mouse&&!typing)return;
  const same=was&&[...root.querySelectorAll('button,a,input,textarea,summary,[tabindex]')].find(e=>!e.disabled&&focusKey(e)===was);
  if(same){same.focus({preventScroll:true});try{if(sel&&sel[0]!=null)same.setSelectionRange(...sel)}catch{}}
  else if(!mouse)(root.querySelector('[data-focus]')||root).focus({preventScroll:true});
}
// Read out whatever is new on the screen. Parts marked data-say count.
function announce(){
  const now=[...app.querySelectorAll('[data-say]')].map(e=>(e.dataset.say||e.textContent).trim()).filter(Boolean),fresh=now.filter(t=>!spoken.includes(t));
  spoken=now;if(fresh.length)say(fresh.map(t=>/[.!?…]$/.test(t)?t:t+'.').join(' '));
}
dlg.addEventListener('close',()=>setTimeout(()=>{if(!mouse&&!dlg.open&&document.activeElement===document.body)(app.querySelector('[data-a=settings],[data-a=help]')||app).focus({preventScroll:true})}));
const paint=html=>{swap(app,html);announce()};
const STYLE_URL='https://tiles.openfreemap.org/styles/liberty';
function mkMap(container,center,zoom){
  try{
    const m=new maplibregl.Map({container,style:STYLE_URL,center,zoom,attributionControl:{compact:true}});
    m.once('load',()=>m.resize());
    return m;
  }catch{
    container.innerHTML='<div class="load-msg"><p>Map view needs WebGL support in this browser.</p></div>';
    return null;
  }
}
// Keyboard: arrows move the map, plus and minus zoom, Enter drops the pin in the middle.
function keyPin(m,drop){
  const c=m.getCanvas();
  c.setAttribute('role','application');
  c.setAttribute('aria-label','Guessing map. Arrow keys move it, plus and minus zoom, Enter drops your pin in the middle.');
  c.addEventListener('keydown',e=>{
    if(e.key!=='Enter'&&e.key!==' ')return;
    e.preventDefault();if(e.repeat)return;
    const p=m.getCenter(),lng=geoWrapLng(p.lng);drop({lat:p.lat,lng});
    say(`Pin dropped at ${Math.abs(p.lat).toFixed(1)} degrees ${p.lat<0?'south':'north'}, ${Math.abs(lng).toFixed(1)} degrees ${lng<0?'west':'east'}.`);
  });
  if(!mouse&&document.activeElement===app&&!document.documentElement.classList.contains('tap'))c.focus({preventScroll:true});
}
const lockText=pin=>pin?'Lock in guess':'Tap the map first';
const setLock=b=>{if(b){b.disabled=false;b.textContent=lockText(true)}};
function pinEl(text,color,isTarget=false,label=isTarget?'The real place':'Your pin'){
  const el=document.createElement('div');
  el.className='pin'+(isTarget?' target':'');el.setAttribute('role','img');el.setAttribute('aria-label',label);
  if(!isTarget){el.style.background=color;el.style.color=pinInk(color)}
  el.textContent=text;
  return el;
}
function unwrapLng(lng,refLng){
  let x=lng;
  while(x-refLng>180)x-=360;
  while(x-refLng<-180)x+=360;
  return x;
}
function fitPoints(map,pts){
  if(!map||!pts.length)return;
  if(pts.length===1){map.jumpTo({center:[pts[0].lng,pts[0].lat],zoom:7});return}
  const refLng=pts[0].lng;
  let minLat=90,maxLat=-90,minLng=Infinity,maxLng=-Infinity;
  for(const p of pts){const ul=unwrapLng(p.lng,refLng);minLat=Math.min(minLat,p.lat);maxLat=Math.max(maxLat,p.lat);minLng=Math.min(minLng,ul);maxLng=Math.max(maxLng,ul)}
  map.fitBounds([[minLng,minLat],[maxLng,maxLat]],{padding:Math.min(64,Math.round(map.getContainer().clientWidth/8)),maxZoom:13,duration:0});
}
function addGuessLines(map,target,items){
  if(!map)return;
  const features=items.filter(x=>x.lat!=null&&x.lng!=null).map(x=>({
    type:'Feature',
    properties:{color:x.color},
    geometry:{type:'LineString',coordinates:[[unwrapLng(x.lng,target.lng),x.lat],[target.lng,target.lat]]},
  }));
  const add=()=>{
    if(map.getSource('lines'))return;
    map.addSource('lines',{type:'geojson',data:{type:'FeatureCollection',features}});
    map.addLayer({id:'lines',type:'line',source:'lines',paint:{'line-color':['get','color'],'line-width':3,'line-dasharray':[2,2]}});
  };
  if(map.isStyleLoaded())add();else map.once('load',add);
}
function renderCredit(c){
  if(!c)return '';
  const by=esc(String(c.by||'').slice(0,80));
  const href=esc(safeUrl(c.href,'https://commons.wikimedia.org/'));
  const licUrl=esc(safeUrl(c.licUrl,href));
  return `<p class="credit">Photo by ${by} via <a href="${href}" target="_blank" rel="noopener noreferrer">${esc(c.src)}</a>, <a href="${licUrl}" target="_blank" rel="noopener noreferrer">${esc(c.lic)}</a>.</p>`;
}
function qrOnly(msg='Point your phone camera at the QR code on the host screen.'){
  paint(`<div class="phone" style="justify-content:center"><h1 data-say>Scan the QR code to join</h1><p data-say>${esc(msg)}</p><p><a href="index.html">All games</a></p></div>`);
}

// ================= ROUTER =================
const gh=location.hash.match(/^#g-([a-z0-9]{5})-([A-Za-z0-9_-]{43})$/);
const oldG=/^#g(?:-|$)/i.test(location.hash)&&!gh;
addEventListener('hashchange',()=>location.reload());
if(gh)phone(gh[1],gh[2]);
else if(oldG)qrOnly();
else host();

// ================= HOST =================
function packName(p){return ({world:'World',landmarks:'Famous landmarks',eu:'Europe',us:'United States'}[p]||'World')}
let acctDraw=null;
function openAccountDlg(acct,pendingMatch,onDone){
  let confirmDel=false,live=true;
  const draw=()=>{
    if(!live)return;
    const st=acct.state();
    if(!st.signedIn){
      const fallback=st.popupFallbackUrl?`<p><a href="${esc(st.popupFallbackUrl)}" target="_blank" rel="noopener noreferrer">Open in Browser to Sign In</a></p>`:'';
      swap(dlg,`<div class="row top"><h2 id="dlgt">Save your scores</h2><button class="quiet" data-acct="close">Close</button></div>
      <div class="set-sec"><p>Sign in with Google to track your private Pinpoint scores and match history across devices. Signing in is optional.</p>
      <p class="note">Your email is never shown in the game or stored with your scores.</p>
      ${st.authMsg?`<p class="note" role="alert">${esc(st.authMsg)}</p>`:''}
      ${fallback}
      <div class="row" style="margin-top:6px"><button class="main" data-acct="signin">Sign in with Google</button><button class="quiet" data-acct="close">Keep playing as guest</button></div></div>`);
      return;
    }
    const pr=st.profile;
    const packs=['world','landmarks','eu','us'];
    const hist=st.matches.length
      ?`<div class="hist-list" tabindex="0" role="group" aria-label="Recent games">${st.matches.map(m=>{const dt=m.createdAt?.toDate?.();const when=dt?dt.toLocaleDateString('en-US',{month:'short',day:'numeric'}):'Saved';return `<div class="hist-row"><div><b>${esc(packName(m.pack))}</b><span class="sub">${m.mode==='solo'?'Solo':'Room of '+m.playerCount}, place ${m.place}, ${when}</span></div><div class="num">${m.score.toLocaleString('en-US')} / ${m.maxScore.toLocaleString('en-US')}</div></div>`}).join('')}</div>`
      :`<p class="note">No saved games yet. Finish a game to start your history.</p>`;
    swap(dlg,`<div class="row top"><h2 id="dlgt">Stats</h2><button class="main" data-acct="close">Done</button></div>
    <div class="set-sec">
      <form id="nick-form" class="row" style="flex-wrap:nowrap">
        <input id="acct-nick" aria-label="Nickname" maxlength="14" value="${esc(st.nickname)}" placeholder="Nickname">
        <button class="quiet" type="submit" style="white-space:nowrap;flex:none">Save name</button>
      </form>
      <p class="note">Use a nickname.${st.authMsg?' '+esc(st.authMsg):''}</p>
    </div>
    <div class="set-sec">
      <div class="stat-grid">
        <div class="stat-card"><span class="lbl">Games</span><span class="num">${(pr?.gamesPlayed||0).toLocaleString('en-US')}</span></div>
        <div class="stat-card"><span class="lbl">Room wins</span><span class="num">${(pr?.wins||0).toLocaleString('en-US')}</span></div>
        <div class="stat-card"><span class="lbl">Total points</span><span class="num">${(pr?.totalScore||0).toLocaleString('en-US')}</span></div>
        <div class="stat-card"><span class="lbl">Best game</span><span class="num">${(pr?.bestGameScore||0).toLocaleString('en-US')}</span></div>
      </div>
      <p class="note">Best round: ${(pr?.bestRoundScore||0).toLocaleString('en-US')}. Total rounds: ${(pr?.totalRounds||0).toLocaleString('en-US')}.</p>
    </div>
    <div class="set-sec">
      <h3>By pack</h3>
      <div class="stat-grid">${packs.map(pk=>{const bp=pr?.byPack?.[pk];return `<div class="stat-card"><span class="lbl">${packName(pk)}</span><span class="num">${bp?bp.bestScore.toLocaleString('en-US'):'0'}</span><span class="lbl">${bp?bp.games+' played':'Not played'}</span></div>`}).join('')}</div>
    </div>
    <div class="set-sec"><h3>Recent games</h3>${hist}</div>
    <div class="set-sec"><div class="row">
      <button class="quiet" data-acct="signout">Sign out</button>
      ${confirmDel?`<button class="danger" data-acct="delconfirm">Confirm delete</button><button class="quiet" data-acct="delcancel">Cancel</button>`:`<button class="danger" data-acct="delask">Delete account and scores</button>`}
    </div></div>`);
  };
  const onClick=async e=>{
    const b=e.target.closest('[data-acct]');if(!b)return;
    const a=b.dataset.acct;
    if(a==='close'){dlg.close();return}
    if(a==='signin'){b.disabled=true;await acct.signIn(pendingMatch);if(live&&acct.state().signedIn)await acct.loadHistory();draw();return}
    if(a==='signout'){await acct.signOut();confirmDel=false;draw();return}
    if(a==='delask'){confirmDel=true;draw();return}
    if(a==='delcancel'){confirmDel=false;draw();return}
    if(a==='delconfirm'){b.disabled=true;const r=await acct.deleteAllData();confirmDel=false;if(r.ok&&live)dlg.close();else draw();return}
  };
  const onSubmit=async e=>{
    if(e.target?.id!=='nick-form')return;
    e.preventDefault();
    await acct.updateNickname($('acct-nick')?.value||'');
    draw();
  };
  dlg.dataset.view='acct';
  dlg.addEventListener('click',onClick);
  dlg.addEventListener('submit',onSubmit);
  // Redraw when stats arrive, but not under somebody typing a nickname.
  acctDraw=()=>{if(document.activeElement?.id!=='acct-nick')draw()};
  dlg.onclose=()=>{
    live=false;acctDraw=null;
    dlg.removeEventListener('click',onClick);
    dlg.removeEventListener('submit',onSubmit);
    delete dlg.dataset.view;
    dlg.onclose=null;
    onDone?.();
  };
  draw();
  if(!dlg.open)dlg.showModal();
  if(acct.state().signedIn)acct.loadHistory();
}

function host(){
  document.title='Pinpoint | Game Night';
  if(window.askOldGame?.('geo-game',g=>g.phase==='guess'||g.phase==='reveal',paint,host))return;
  const tab=rid(8);
  const saved=load('geo-opts',{});
  const old=load('geo-game',null);
  let G=old&&old.v===1&&isKey(old.ek)&&typeof old.room==='string'&&Array.isArray(old.players)?old:geoFresh(rid(5),mkKey(),saved);
  G.loading=false;
  let dead=false,last={},net=null,wasOn='',loading=false,loadErr=G.phase==='guess'&&!G.media?'Could not load a place right now. Try again.':'',viewer=null,map=null,soloPin=null,soloMarker=null,soloView=null,bigMap=false,job=0,stepping=false;
  let ready=[],fill=null,fails=0,planT=0;const steps=new Map(),thrifty=!!navigator.connection?.saveData;
  const autoTried=new Set();
  const SOLO_CID='solohost0001';
  if(G.solo&&G.phase==='guess')soloPin=G.players[0]?.guess||null;
  const roundNo=()=>G.round+(G.phase==='guess'&&!G.target?1:0);
  const isOn=p=>Date.now()-(last[p.cid]||0)<13000;
  const packLabel=packName;
  const acct=createPinpointAccounts(()=>{if(dead)return;if(G.phase==='over'&&G.solo)maybeSaveSolo();if(dlg.open)acctDraw?.();else if(G.phase==='lobby'||G.phase==='over')render()});
  function soloMatchPayload(){
    if(G.phase!=='over'||!G.solo)return null;
    const p=G.players.find(x=>x.cid===SOLO_CID);
    const mid=makeMatchId(G.room,G.matchTs||G.ts);
    if(!p||!mid||(p.rounds||[]).length!==G.rounds)return null;
    return {matchId:mid,mode:'solo',pack:G.pack,rounds:G.rounds,playerCount:1,place:1,totalKm:round2(p.totalKm),roundScores:p.rounds};
  }
  function maybeSaveSolo(){
    const st=acct.state(),pl=soloMatchPayload();
    if(!pl||!st.signedIn||st.savedIds.has(pl.matchId)||autoTried.has(pl.matchId))return;
    autoTried.add(pl.matchId);
    acct.saveMatch(pl);
  }
  const destroyViews=()=>{
    try{viewer?.destroy?.()}catch{}viewer=null;
    try{map?.remove?.()}catch{}map=null;
    soloMarker=null;
  };
  const saveGame=()=>{if(dead)return;G.ts=Date.now();save('geo-game',G)};
  function saveOpts(){save('geo-opts',{pack:G.pack,rounds:G.rounds,timer:G.timer,unit:G.unit});saveGame()}
  function pub(){if(!dead)send(G.ek,'s',geoPublicView(G))}
  function openSettings(){
    dlg.onclose=()=>{dlg.onclose=null;if(G.phase==='guess')refreshGuess();else render()};
    const inGame=G.phase!=='lobby';
    swap(dlg,`<div class="row top"><h2 id="dlgt">Settings</h2><button class="main" data-a="close">Done</button></div>
    <div class="set-sec"><h3>Place pack</h3><div class="row">${[['world','World'],['landmarks','Famous landmarks'],['eu','Europe'],['us','United States']].map(([k,l])=>`<button class="seg" data-a="pack" data-v="${k}" aria-pressed="${G.pack===k}" ${inGame?'disabled':''}>${l}</button>`).join('')}</div>${inGame?'<p class="note">Return to the lobby to change packs.</p>':''}</div>
    <div class="set-sec"><h3>Rounds</h3><div class="row">${[3,5,10].map(n=>`<button class="seg" data-a="rounds" data-v="${n}" aria-pressed="${G.rounds===n}" ${inGame&&n<roundNo()?'disabled':''}>${n} rounds</button>`).join('')}</div></div>
    <div class="set-sec"><h3>Round timer</h3><div class="row">${[[30,'30 sec'],[60,'60 sec'],[90,'90 sec'],[120,'120 sec'],[0,'No limit']].map(([s,l])=>`<button class="seg" data-a="timer" data-v="${s}" aria-pressed="${G.timer===s}">${l}</button>`).join('')}</div>${G.phase==='guess'?'<p class="note">Applies to the next round.</p>':''}</div>
    <div class="set-sec"><h3>Distance</h3><div class="row">${[['mi','Miles'],['km','Kilometers']].map(([u,l])=>`<button class="seg" data-a="unit" data-v="${u}" aria-pressed="${G.unit===u}">${l}</button>`).join('')}</div></div>
    ${inGame&&!G.solo?`<div class="set-sec"><h3>Players</h3><div class="seats" style="margin-top:0">${G.players.map(seat).join('')}</div><p class="note">Remove someone who left so the round does not wait for them.</p></div>`:''}
    ${inGame?'<div class="set-sec"><h3>Game</h3><div class="row"><button class="quiet" data-a="lobby">Back to lobby</button></div></div>':''}`);
    if(!dlg.open)dlg.showModal();
  }
  const seat=p=>`<div class="seat ${isOn(p)?'':'off'}" data-say="${esc(p.name)} is ${isOn(p)?'in':'offline'}"><i class="dot" style="background:${p.color}"></i><span>${esc(p.name)}</span><button data-a="kick" data-cid="${esc(p.cid)}" aria-label="Remove ${esc(p.name)}">X</button></div>`;
  // Places are fetched ahead and wait here, on this screen only. They are never saved or sent to phones.
  const wanted=()=>({lobby:1,guess:roundNo()<G.rounds?2:1,reveal:G.round<G.rounds?1:0}[G.phase]||0);
  function planAhead(){
    clearTimeout(planT);
    if(dead||thrifty||fill||fails>=3||ready.length>=wanted())return;
    planT=setTimeout(()=>{if(!dead&&!fill&&ready.length<wanted())findPlace()},fails?15000:800);
  }
  function findPlace(){
    const f={ctl:new AbortController(),slow:false},pack=G.pack,tried=new Set(ready.map(x=>x.i));
    fill=f;
    f.p=geoRace(()=>{const s=geoPickSpot(G,randInt,tried);if(s)tried.add(s.i);return s},async(spot,sig)=>{
      const g=await loadSpot(spot,sig);await grabPic(g.media,sig);return g;
    },{ctl:f.ctl,onRetry(){f.slow=true;const el=$('load-note');if(el&&fill===f)el.textContent=loadText()}}).then(g=>{
      if(fill!==f)return;
      fill=null;fails=0;ready.push({...g,pack});
      trimPics(new Set([G.media?.url,G.start?.url,...ready.map(x=>x.media.url)]));
    },()=>{if(fill===f){fill=null;fails++}}).then(planAhead);
    return f;
  }
  function dropAhead(){
    const f=fill;fill=null;f?.ctl.abort();fails=0;
    ready=ready.filter(x=>x.pack===G.pack);planAhead();
  }
  const loadText=()=>fill?.slow?'Still looking, trying another place...':`Finding a place in ${packLabel(G.pack)}...`;
  function toLobby(){
    job++;loading=false;G.loading=false;loadErr='';
    if(dlg.open)dlg.close();
    G.phase='lobby';G.solo=false;G.round=0;G.target=null;G.media=null;G.deadline=0;G.players=G.players.filter(p=>p.cid!==SOLO_CID);
    saveGame();render();pub();planAhead();
  }
  async function startRound(swap=false){
    const my=++job;
    if(swap&&G.target)G.round--;
    destroyViews();loadErr='';soloPin=null;soloView=null;G.deadline=0;steps.clear();
    for(const p of G.players)p.guess=null;
    if(G.solo&&!G.players.length)geoJoin(G,SOLO_CID,'You');
    G.phase='guess';G.media=null;G.target=null;
    if(!ready.length){
      loading=true;G.loading=true;fails=0;saveGame();render();pub();
      const joined=!!fill;
      await (fill||findPlace()).p;
      if(my!==job||dead)return;
      // The search we joined may have been on its last try, so give this round a full one.
      if(!ready.length&&joined){await (fill||findPlace()).p;if(my!==job||dead)return}
      loading=false;G.loading=false;
    }
    const got=ready.shift();
    if(!got){loadErr='Could not load a place right now. Try again.';saveGame();render();pub();return}
    geoUse(G,got.i);
    geoStartRound(G,got.target,got.media);
    saveGame();render();pub();planAhead();
  }
  function loadStep(url){
    let p=steps.get(url);
    if(!p){
      p=(async()=>{
        const r=await fetch(url,{signal:AbortSignal.timeout(6000)});if(!r.ok)throw Error('step');
        const f=await r.json();if(!safeUrl(f?.assets?.sd?.href,'',true)||!Array.isArray(f?.geometry?.coordinates))throw Error('step');
        const {media}=panoObj(f,{n:''});await grabPic(media);
        trimPics(new Set([G.media?.url,G.start?.url,media.url,...ready.map(x=>x.media.url)]));
        return media;
      })();
      steps.set(url,p);p.catch(()=>{if(steps.get(url)===p)steps.delete(url)});
    }
    return p;
  }
  async function stepPano(url){
    if(stepping||!url||!/^https:\/\/api\.panoramax\.xyz\//.test(url)||G.phase!=='guess'||G.media?.kind!=='pano')return;
    const go=G.go;stepping=true;drawSteps();
    let media=null;
    try{media=await loadStep(url)}catch{}
    stepping=false;
    if(dead||G.phase!=='guess'||G.go!==go||!G.target)return;
    if(media){showPano(media);say('Moved.')}else{drawSteps();say('That step did not load. Try again.')}
  }
  // Swap the picture but keep facing the same compass direction.
  function showPano(media){
    let look=null;
    try{if(viewer)look={yaw:viewer.getYaw()+(G.media.az??0)-(media.az??0),pitch:viewer.getPitch(),hfov:viewer.getHfov()}}catch{}
    G.media={...media};saveGame();mountViewer(look);
  }
  function mountViewer(look){
    const el=$('pano');if(!el||!G.media)return;
    try{viewer?.destroy?.()}catch{}viewer=null;
    if(G.media.kind==='pano'){
      if(typeof pannellum==='undefined'||!pannellum.viewer||!safeUrl(G.media.url,'',true)){
        G.media.kind='photo';render();return;
      }
      el.innerHTML='';
      try{
        viewer=pannellum.viewer(el,{
          type:'equirectangular',
          panorama:picSrc(G.media.url),
          autoLoad:true,
          crossOrigin:'anonymous',
          showZoomCtrl:true,
          showFullscreenCtrl:false,
          mouseZoom:true,
          yaw:geoWrapLng(look?.yaw||0),
          pitch:look?.pitch||0,
          hfov:look?.hfov||105,
          ...(G.media.az!=null?{northOffset:G.media.az,compass:true}:{}),
        });
        viewer.on('error',()=>{
          if(G.media){G.media.kind='photo';render()}
        });
      }catch{
        G.media.kind='photo';
        render();
      }
    }
    drawSteps();
    const ahead=G.media.next,go=G.go;
    if(ahead&&G.media.kind==='pano'&&!thrifty)setTimeout(()=>{if(!dead&&G.phase==='guess'&&G.go===go&&G.media?.next===ahead)loadStep(ahead).catch(()=>{})},600);
  }
  function drawSteps(){
    const bar=$('step-bar');if(!bar||!G.media)return;
    const off=stepping?'aria-disabled="true"':'';
    swap(bar,(G.media.prev?`<button data-a="prev" ${off}>Step back</button>`:'')+(G.media.next?`<button data-a="next" ${off}>Step forward</button>`:'')+(G.start&&G.start.url!==G.media.url?`<button data-a="origin" ${off}>Back to start</button>`:''));
  }
  function mountSoloMap(){
    const el=$('solo-map');if(!el)return;
    const v=soloView||GEO_VIEWS[G.pack]||GEO_VIEWS.world;
    map=mkMap(el,v.center,v.zoom);
    if(!map)return;
    const m=map;m.on('moveend',()=>{soloView={center:m.getCenter(),zoom:m.getZoom()}});
    const mark=()=>{
      if(!soloMarker)soloMarker=new maplibregl.Marker({element:pinEl(geoInitials('You'),GEO_COLORS[0])}).setLngLat([soloPin.lng,soloPin.lat]).addTo(m);
      else soloMarker.setLngLat([soloPin.lng,soloPin.lat]);
    };
    if(soloPin)mark();
    const drop=at=>{
      soloPin=at;mark();
      geoApplyGuess(G,SOLO_CID,G.round,soloPin.lat,soloPin.lng,false);saveGame();
      setLock($('lock-solo'));
    };
    m.on('click',e=>drop({lat:e.lngLat.lat,lng:geoWrapLng(e.lngLat.lng)}));
    keyPin(m,drop);
  }
  function mountRevealMap(){
    const el=$('rev-map');if(!el||!G.target)return;
    map=mkMap(el,[G.target.lng,G.target.lat],3);
    if(!map)return;
    const pts=[{lat:G.target.lat,lng:G.target.lng}];
    new maplibregl.Marker({element:pinEl('★',GEO_COLORS[0],true)}).setLngLat([G.target.lng,G.target.lat]).addTo(map);
    const lines=[];
    for(const p of G.players){
      if(p.last?.lat!=null&&p.last?.lng!=null){
        pts.push({lat:p.last.lat,lng:p.last.lng});
        lines.push({lat:p.last.lat,lng:p.last.lng,color:p.color});
        new maplibregl.Marker({element:pinEl(geoInitials(p.name),p.color,false,G.solo?'Your pin':'Pin from '+p.name)}).setLngLat([unwrapLng(p.last.lng,G.target.lng),p.last.lat]).addTo(map);
      }
    }
    fitPoints(map,pts);
    addGuessLines(map,G.target,lines);
  }
  function onMsg(m){
    if(dead||typeof m.cid!=='string'||!/^[a-z0-9]{12}$/.test(m.cid))return;
    if(m.t==='join'){
      const res=geoJoin(G,m.cid,m.name);
      if(res.ok){last[m.cid]=Date.now();saveGame();if(G.phase==='guess')refreshGuess();else render()}
      pub();return;
    }
    const p=G.players.find(x=>x.cid===m.cid);if(!p)return;
    const was=isOn(p);last[m.cid]=Date.now();
    if(m.t==='hi'){if(!was&&G.phase==='lobby')render();return}
    if(m.t==='guess'||m.t==='pin'){
      if(G.phase!=='guess'||!G.target||!geoValidCoord(m.lat,m.lng)||!geoFreshMsg(G,p,m))return;
      const res=geoApplyGuess(G,m.cid,m.round,m.lat,m.lng,m.t==='guess');
      if(res.ok)afterGuess();
      return;
    }
    if(m.t==='unlock'&&geoFreshMsg(G,p,m)&&geoUnlockGuess(G,m.cid,m.round))afterGuess();
  }
  function afterGuess(){
    if(geoAllIn(G)&&geoReveal(G)){saveGame();render()}else{saveGame();refreshGuess()}
    pub();
  }
  // Update the counters without rebuilding the street view, so nobody's lock-in moves the picture.
  const waitText=()=>{
    const out=G.players.filter(p=>!p.guess?.locked);
    return `${G.players.length-out.length} of ${G.players.length} locked in`+(out.length&&out.length<=3&&G.players.length>1?`. Waiting for ${out.map(p=>p.name).join(', ')}`:'');
  };
  function refreshGuess(){
    const a=$('lockn'),b=$('rno');
    if(a)a.textContent=waitText();
    if(b)b.textContent=`Round ${roundNo()} of ${G.rounds}`;
  }
  function noteBest(){
    if(!G.solo||!G.players[0])return;
    const all=load('geo-best',{}),k=G.pack+'-'+G.rounds,was=Number(all[k])||0,now=G.players[0].score;
    G.best={score:Math.max(was,now),isNew:now>was};
    if(now>was)save('geo-best',{...all,[k]:now});
  }
  function updateClock(){
    if(dead||G.phase!=='guess'||!G.deadline)return;
    const left=Math.max(0,Math.ceil((G.deadline-Date.now())/1000));
    const el=$('clk');if(el){if(left===10&&el.textContent!=='10 sec')say('10 seconds left.');el.textContent=left+' sec'}
    if(geoWoke(G)||geoTimeout(G)){saveGame();render();pub()}
  }
  function render(){
    if(dead)return;
    destroyViews();
    const u=baseUrl();
    let st=acct.state();
    if(G.phase==='lobby'){
      let svg='';
      if(u&&hasCrypto()&&typeof qrcode==='function'){
        const k=qrcode(0,'M');k.addData(u+'#g-'+G.room+'-'+G.ek);k.make();svg=k.createSvgTag({cellSize:8,margin:0,scalable:true});
      }
      const n=G.players.length;
      const qrBox=!hasCrypto()?`<div class="warn"><p><b>Secure link needed.</b> Open this page over <code>https://</code> before phones join.</p></div>`:svg?`<div class="qr" role="img" aria-label="QR code to join">${svg}</div><p class="note" style="margin-top:10px">Scan with your phone camera to join.</p>`:u&&typeof qrcode!=='function'?`<div class="warn"><p>QR code tool did not load. You can still play solo right here.</p></div>`:`<div class="warn"><p>Open this page from its web address so phones can join.</p><div class="row" style="margin-top:8px"><input id="u" aria-label="Web address of this page" placeholder="https://"><button data-a="url">Show QR code</button></div></div>`;
      paint(`<div class="lobby">
        <div>${qrBox}</div>
        <div>
          <p><a href="index.html">All games</a></p>
          <h1>Pinpoint</h1>
          <p style="font-size:20px">Look around, drop a pin on your phone, and get as close as you can. Up to 12 players.</p>
          ${n?`<div class="seats">${G.players.map(seat).join('')}</div>`:`<p class="open-note">No phones joined yet. Play solo here, or scan the code to play with friends.</p>`}
          <div class="row" style="margin-top:18px">
            <button class="main" data-a="start">${n?'Start game':'Play solo'}</button>
            <button class="quiet" data-a="settings">Settings</button>
            <button class="quiet" data-a="acct">${st.signedIn?'Stats':'Sign in'}</button>
          </div>
          <p class="note" style="margin-top:10px">${packLabel(G.pack)}, ${G.rounds} rounds, ${G.timer?G.timer+' sec':'no timer'}, ${G.unit==='mi'?'miles':'kilometers'}. ${n?(online()?'Ready to play.':'Connecting to phones...'):'Ready to play.'}</p>
        </div>
      </div>`);
      return;
    }
    if(G.phase==='guess'){
      const dur=G.dur??G.timer;
      const bar=G.deadline?`<div class="timer"><i style="animation-duration:${dur}s;animation-delay:-${Math.max(0,(Date.now()-(G.deadline-dur*1000))/1000)}s"></i></div><span id="clk" class="note">${Math.max(0,Math.ceil((G.deadline-Date.now())/1000))} sec</span>`:'';
      const photoUrl=safeUrl(G.media?.url,'',true);
      const mediaHtml=loading?`<div class="load-msg"><p id="load-note" data-say>${esc(loadText())}</p></div>`:loadErr?`<div class="load-msg"><div><p data-say>${esc(loadErr)}</p><div class="row" style="justify-content:center;margin-top:12px"><button class="main" data-a="retry">Try another place</button></div></div></div>`:G.media?.kind==='photo'&&photoUrl?`<img id="photo" src="${esc(picSrc(photoUrl))}" alt="Photo of the mystery place">`:`<div id="pano" tabindex="0" role="application" aria-label="Street view. Arrow keys look around, plus and minus zoom." data-focus></div><div class="step-bar" id="step-bar"></div>`;
      const top=`<div class="row top"><div class="row"><h2 id="rno" ${loading||loadErr?'':'data-say'}>Round ${roundNo()} of ${G.rounds}</h2>${bar}</div><div class="row">${G.solo?'':`<span class="note" id="lockn">${esc(waitText())}</span>`}<button class="quiet" data-a="swap" ${loading||loadErr?'disabled':''}>Different place</button>${G.solo?'':`<button data-a="reveal" ${loading||loadErr?'disabled':''}>Reveal now</button>`}<button class="quiet" data-a="settings">Settings</button><a href="index.html">All games</a></div></div>`;
      if(G.solo&&!loading&&!loadErr&&G.media){
        paint(`<div class="stage fit">${top}<div class="solo-grid ${bigMap?'big-map':''}"><div class="viewer-wrap">${mediaHtml}</div><div class="map-col"><div class="mapbox aim"><div id="solo-map"></div><p class="map-hint" aria-hidden="true">Press Enter to drop your pin</p><button class="map-size" data-a="mapSize">${bigMap?'Smaller map':'Bigger map'}</button></div><button id="lock-solo" class="main lock" data-a="lockSolo" ${soloPin?'':'disabled'}>${lockText(soloPin)}</button></div></div></div>`);
        mountViewer();mountSoloMap();
      }else{
        paint(`<div class="stage fit">${top}<div class="viewer-wrap">${mediaHtml}</div></div>`);
        if(!loading&&!loadErr&&G.media)mountViewer();
      }
      return;
    }
    if(G.phase==='reveal'){
      const ranked=geoRank(G);
      const isLast=G.round>=G.rounds;
      paint(`<div class="stage">
        <div class="row top">
          <div><h2 data-say>${esc(G.target?.n||'Location')}</h2>${renderCredit(G.media)}</div>
          <div class="row"><span class="note">Round ${G.round} of ${G.rounds}</span><button class="main" data-a="nextRound">${isLast?'Final scores':'Next round'}</button></div>
        </div>
        <div class="reveal-grid">
          <div class="mapbox"><div id="rev-map"></div></div>
          <div class="board">
            <h2 style="font-size:1.17em">Standings</h2>
            <div class="lboard" tabindex="0" role="group" aria-label="Standings">${ranked.map(p=>`<div class="lb" data-say="${esc(p.name)}: ${geoAway(p.last?.km,G.unit)}, plus ${(p.last?.pts||0).toLocaleString('en-US')} points, total ${p.score.toLocaleString('en-US')}"><span>${geoPlace(ranked,p)}</span><i class="dot" style="background:${p.color}"></i><div><span class="nm">${esc(p.name)}</span><span class="dist">${geoAway(p.last?.km,G.unit)}</span></div><div class="pts">${p.score.toLocaleString('en-US')}<small>+${(p.last?.pts||0).toLocaleString('en-US')}</small></div></div>`).join('')}</div>
          </div>
        </div>
      </div>`);
      mountRevealMap();
      return;
    }
    // final scores
    if(G.solo)maybeSaveSolo();
    st=acct.state();
    const ranked=geoRank(G);
    const topPts=ranked[0]?.score||0;
    const winners=ranked.filter(p=>p.score===topPts);
    const pl=soloMatchPayload();
    const isSaved=pl&&st.savedIds.has(pl.matchId);
    const saveNote=G.solo&&pl?(st.signedIn?(isSaved?'Saved to your stats.':st.saving?'Saving score...':st.authMsg||''):'Sign in to save this score.'):'';
    paint(`<div class="podium">
      <h1 data-say>${G.solo?topPts.toLocaleString('en-US')+' points':winners.length>1?'It is a tie!':esc(ranked[0]?.name||'Winner')+' wins!'}</h1>
      <p class="note" data-say>${G.rounds} rounds in ${esc(packLabel(G.pack))}. Max possible: ${(G.rounds*5000).toLocaleString('en-US')}.${G.solo&&G.best?(G.best.isNew?' New personal best!':` Your best is ${Number(G.best.score).toLocaleString('en-US')}.`):''}</p>
      <div class="lboard" tabindex="0" role="group" aria-label="Final standings" ${G.solo?'hidden':''}>${ranked.map(p=>`<div class="lb"><span>${geoPlace(ranked,p)}</span><i class="dot" style="background:${p.color}"></i><div><span class="nm">${esc(p.name)}</span><span class="dist">Total distance ${geoFmtDist(p.totalKm,G.unit)}</span></div><div class="pts">${p.score.toLocaleString('en-US')}</div></div>`).join('')}</div>
      <h2 style="font-size:1.17em">Where you were</h2>
      <div class="lboard" tabindex="0" role="group" aria-label="Where you were">${geoRecap(G).map(h=>`<div class="lb recap"><span>${h.round}</span><span class="nm">${esc(h.name)}</span><span class="dist">${h.best?(G.solo?'':esc(h.best.name)+', ')+geoAway(h.best.km,G.unit):'No guesses'}</span></div>`).join('')}</div>
      ${saveNote?`<p class="note" data-say>${esc(saveNote)}</p>`:''}
      <div class="row">
        <button class="main" data-a="again">Play again</button>
        ${G.solo&&pl&&st.signedIn&&!isSaved&&!st.saving?`<button class="quiet" data-a="saveMatch">Save score</button>`:''}
        <button class="quiet" data-a="acct">${st.signedIn?'View stats':pl?'Sign in to save':'Sign in'}</button>
        <a href="index.html">All games</a>
      </div>
    </div>`);
  }
  document.addEventListener('click',e=>{
    if(dead)return;
    const b=e.target.closest('[data-a]');if(!b||b.disabled)return;
    const a=b.dataset.a,v=b.dataset.v;
    if(a==='settings')openSettings();
    else if(a==='acct')openAccountDlg(acct,soloMatchPayload(),render);
    else if(a==='saveMatch'){const pl=soloMatchPayload();if(pl)acct.saveMatch(pl)}
    else if(a==='close')dlg.close();
    else if(a==='pack'&&G.phase==='lobby'){G.pack=v;saveOpts();openSettings();pub();dropAhead()}
    else if(a==='rounds'&&(G.phase==='lobby'||+v>=roundNo())){G.rounds=+v;saveOpts();openSettings();pub();planAhead()}
    else if(a==='timer'){G.timer=+v;saveOpts();openSettings();pub()}
    else if(a==='unit'){G.unit=v;saveOpts();openSettings();pub()}
    else if(a==='url'){const x=$('u')?.value.trim();if(/^https?:\/\//.test(x)){save('jgn-url',x);render()}}
    else if(a==='kick'&&!G.solo){
      const i=G.players.findIndex(p=>p.cid===b.dataset.cid);if(i<0)return;
      G.players.splice(i,1);
      if(G.phase!=='lobby'&&!G.players.length)return toLobby();
      if(G.phase==='guess')afterGuess();else{saveGame();render();pub()}
      if(dlg.open)openSettings();
    }
    else if(a==='start'){G.solo=G.players.length===0;G.round=0;G.history=[];G.best=null;G.matchTs=Date.now();startRound()}
    else if(a==='retry')startRound();
    else if(a==='swap'){if(G.phase==='guess'&&!loading)startRound(true)}
    else if(a==='mapSize'){bigMap=!bigMap;b.textContent=bigMap?'Smaller map':'Bigger map';b.closest('.solo-grid').classList.toggle('big-map',bigMap);try{viewer?.resize?.()}catch{}}
    else if(a==='origin'){if(G.phase==='guess'&&G.start&&!stepping){showPano(G.start);say('Back at the start.')}}
    else if(a==='prev')stepPano(G.media?.prev);
    else if(a==='next')stepPano(G.media?.next);
    else if(a==='lockSolo'&&soloPin){geoApplyGuess(G,SOLO_CID,G.round,soloPin.lat,soloPin.lng,true);geoReveal(G);saveGame();render();pub()}
    else if(a==='reveal'){geoReveal(G);saveGame();render();pub()}
    else if(a==='nextRound'){const r=geoNext(G);if(r==='next')startRound();else{if(r)noteBest();saveGame();render();pub()}}
    else if(a==='again'){const old=G;G=geoFresh(old.room,old.ek,{pack:old.pack,rounds:old.rounds,timer:old.timer,unit:old.unit});G.used=old.used||[];G.go=old.go||0;G.seq=Math.max(G.seq,old.seq||0);G.players=old.players.filter(p=>p.cid!==SOLO_CID).map((p,i)=>({...p,color:GEO_COLORS[i%GEO_COLORS.length],score:0,totalKm:0,rounds:[],guess:null,last:null}));saveGame();render();pub();planAhead()}
    else if(a==='lobby')toLobby();
  });
  save('geo-tab',tab);window.keepGame?.(()=>'geo-game',()=>G.players.some(isOn),()=>dead);
  addEventListener('storage',e=>{
    if(e.key==='geo-tab'&&!dead&&e.newValue!==JSON.stringify(tab)){
      dead=true;dropAhead();destroyViews();conns.forEach(c=>c.end());
      paint('<div class="phone" style="justify-content:center"><h1>Pinpoint is open in another tab</h1><p>Keep playing in the newest tab.</p><p><a href="geo.html">Use this tab</a></p></div>');
    }
  });
  document.addEventListener('visibilitychange',wakeReq);wakeReq();
  connect(()=>[{key:G.ek,ch:'t'}],onMsg,()=>{if(dead)return;const n=online();if(n!==net){net=n;if(G.phase==='lobby')render()}pub()});
  setInterval(updateClock,250);
  setInterval(()=>{if(dead)return;const s=G.players.map(isOn).join();if(s!==wasOn){wasOn=s;if(G.phase==='lobby')render()}pub()},2500);
  saveGame();render();planAhead();
}

// ================= PHONE =================
function phone(room,ek){
  document.title='Pinpoint | Game Night';
  if(!room||!isKey(ek))return qrOnly();
  if(!hasCrypto())return paint('<div class="phone" style="justify-content:center"><h1 data-say>Secure link needed</h1><p>Open this page over <code>https://</code> to join the game.</p></div>');
  const cid=load('geo-cid',null)||rid(12);save('geo-cid',cid);
  let S=null,at=0,sig='',busy='',pin=null,pinRound=0,map=null,marker=null,lastMode='',joinTimer=0,joinSeq=0,view=null,lastN=0,want=null;
  const autoTried=new Set();
  const tx=(t,x={})=>send(ek,'t',{t,cid,...x});
  const txPin=(t,x={})=>{lastN=Math.max(Date.now(),lastN+1);return tx(t,{round:S.round,go:S.go,n:lastN,...x})};
  // Show the tap straight away and ignore older updates that crossed it on the way.
  const setLocked=v=>{want={go:S.go,v,until:Date.now()+1500};if(me())me().locked=v};
  const me=()=>S?.players?.find(p=>p.cid===cid)||null;
  const rankOf=()=>geoPlace(S.players,me());
  const acct=createPinpointAccounts(()=>{if(S?.phase==='over')maybeSavePhone();if(dlg.open)acctDraw?.();else if(S?.phase==='lobby'||S?.phase==='over'){sig='';render()}});
  function myMatchPayload(){
    const p=me();
    if(!S||S.phase!=='over'||!p||!S.matchId||!Array.isArray(p.roundScores)||p.roundScores.length!==S.rounds)return null;
    return {matchId:S.matchId,mode:'multi',pack:S.pack,rounds:S.rounds,playerCount:S.players.length,place:rankOf(),totalKm:round2(p.totalKm),roundScores:p.roundScores};
  }
  function maybeSavePhone(){
    const st=acct.state(),pl=myMatchPayload();
    if(!pl||!st.signedIn||st.savedIds.has(pl.matchId)||autoTried.has(pl.matchId))return;
    autoTried.add(pl.matchId);
    acct.saveMatch(pl);
  }
  const destroyMap=()=>{try{map?.remove?.()}catch{}map=null;marker=null};
  function mountGuessMap(){
    const el=$('pmap');if(!el||!S)return;
    const v=view||GEO_VIEWS[S.pack]||GEO_VIEWS.world;
    map=mkMap(el,v.center,v.zoom);
    if(!map)return;
    const m=map;m.on('moveend',()=>{view={center:m.getCenter(),zoom:m.getZoom()}});
    if(pin){marker=new maplibregl.Marker({element:pinEl(geoInitials(me()?.name||'Y'),me()?.color||GEO_COLORS[0])}).setLngLat([pin.lng,pin.lat]).addTo(map)}
    const drop=at=>{
      if(me()?.locked)return;
      pin=at;pinRound=S.go;txPin('pin',pin);
      if(!marker)marker=new maplibregl.Marker({element:pinEl(geoInitials(me()?.name||'Y'),me()?.color||GEO_COLORS[0])}).setLngLat([pin.lng,pin.lat]).addTo(map);
      else marker.setLngLat([pin.lng,pin.lat]);
      setLock($('lock-btn'));
    };
    m.on('click',e=>drop({lat:e.lngLat.lat,lng:geoWrapLng(e.lngLat.lng)}));
    keyPin(m,drop);
  }
  function mountReveal(){
    const el=$('prmap');if(!el||!S?.target)return;
    const m=me(),pts=[{lat:S.target.lat,lng:S.target.lng}];
    map=mkMap(el,[S.target.lng,S.target.lat],3);
    if(!map)return;
    new maplibregl.Marker({element:pinEl('★',GEO_COLORS[0],true)}).setLngLat([S.target.lng,S.target.lat]).addTo(map);
    if(m?.last?.lat!=null&&m?.last?.lng!=null){
      pts.push({lat:m.last.lat,lng:m.last.lng});
      new maplibregl.Marker({element:pinEl(geoInitials(m.name),m.color)}).setLngLat([unwrapLng(m.last.lng,S.target.lng),m.last.lat]).addTo(map);
      addGuessLines(map,S.target,[{lat:m.last.lat,lng:m.last.lng,color:m.color}]);
    }
    fitPoints(map,pts);
  }
  function render(){
    const lost=!S||Date.now()-at>11000;
    const p=me();let st=acct.state();
    if(S&&S.phase==='guess'&&!S.loading&&pinRound!==S.go){pin=null;view=null;pinRound=S.go}
    const mode=lost&&!S?'find':!p?'join':S.phase==='guess'?(S.loading?'loading':p.locked?'locked':'guess'):S.phase;
    const k=JSON.stringify([mode,lost,S?.solo,S?.players?.length>=GEO_MAX_PLAYERS,S?.go,S?.round,S?.rounds,S?.loading,p?.score,p?.locked,p?.last,S?.target?.name,busy,S?.phase==='lobby'||S?.phase==='over'?[st.signedIn,st.saving,st.authMsg,st.savedIds.size]:0]);
    if(k===sig&&mode===lastMode)return;
    sig=k;lastMode=mode;
    if(mode==='find'){destroyMap();paint(`<div class="phone" style="justify-content:center"><h1 data-say>Finding the game...</h1><p>Keep the main screen open.</p></div>`);return}
    if(mode==='join'){
      destroyMap();
      const stop=S.solo&&S.phase!=='lobby'?'The host is playing solo right now. You can join when they are back in the lobby.':S.players.length>=GEO_MAX_PLAYERS?'This game is full.':'';
      const typed=$('nm')?.value||'';
      paint(stop?`<div class="phone" style="justify-content:center"><h1>Pinpoint</h1><p data-say>${stop}</p></div>`:`<form id="fj" class="phone" style="justify-content:center"><h1>Pinpoint</h1><p>${S.phase==='lobby'?'Enter a nickname to join the room.':'The game has started, but you can still jump in.'}</p><input id="nm" aria-label="Nickname" maxlength="14" autocomplete="off" placeholder="Nickname" value="${esc(typed)}"><p class="note">Use a nickname.</p><button class="main">Join game</button><p data-say>${esc(busy)}</p></form>`);
      return;
    }
    const head=`<div class="me"><span><i class="dot" style="background:${p.color}"></i>${esc(p.name)}</span><span class="num">${p.score.toLocaleString('en-US')}</span></div>${lost?'<p class="warn" data-say>Lost the main screen. Reconnecting...</p>':''}`;
    if(S.phase==='lobby'){destroyMap();paint(`<div class="phone">${head}<div style="flex:1;display:grid;place-content:center;text-align:center;gap:12px"><h1 data-say>You are in</h1><p data-say>Waiting for the host to start.</p><div><button class="quiet" data-acct-open>${st.signedIn?'Stats':'Sign in'}</button></div></div></div>`);return}
    if(mode==='loading'){destroyMap();paint(`<div class="phone">${head}<div style="flex:1;display:grid;place-content:center;text-align:center;gap:8px"><h2 data-say>Loading next place...</h2><p class="note">Watch the main screen.</p></div></div>`);return}
    if(mode==='guess'||mode==='locked'){
      destroyMap();
      const bar=S.leftMs>0&&S.durMs>0?`<div class="timer" style="width:100%"><i style="animation-duration:${S.durMs}ms;animation-delay:-${Math.max(0,S.durMs-S.leftMs)}ms"></i></div>`:'';
      paint(`<div class="phone fit">${head}<div class="row top"><span class="note" ${mode==='guess'?'data-say':''}>Round ${S.round} of ${S.rounds}</span><span class="note" id="pclk"></span></div>${bar}${mode==='locked'?`<div style="flex:1;display:grid;place-content:center;text-align:center;gap:12px"><h2 data-say>Guess locked in</h2><p class="note">Look at the main screen for the reveal.</p><button class="quiet" data-unlock>Move my pin</button></div>`:`<div class="phone-map">${S.durMs?'<p class="note">Your pin counts even if time runs out.</p>':''}<div class="mapbox aim"><div id="pmap"></div><p class="map-hint" aria-hidden="true">Press Enter to drop your pin</p></div><button id="lock-btn" class="main lock" data-lock ${pin?'':'disabled'}>${lockText(pin)}</button>${busy?`<p class="note" data-say>${esc(busy)}</p>`:''}</div>`}</div>`);
      tick();
      if(mode==='guess')mountGuessMap();
      return;
    }
    if(mode==='reveal'){
      destroyMap();
      const rank=rankOf();
      paint(`<div class="phone">${head}<div><h2 data-say>${esc(S.target?.name||'Location')}</h2><p class="note" data-say>${geoAway(p.last?.km,S.unit)}, +${(p.last?.pts||0).toLocaleString('en-US')} pts, place ${rank} of ${S.players.length}</p></div><div class="mapbox" style="min-height:260px"><div id="prmap"></div></div>${renderCredit(S.credit)}</div>`);
      mountReveal();
      return;
    }
    destroyMap();
    maybeSavePhone();
    st=acct.state();
    const rank=rankOf();
    const pl=myMatchPayload();
    const isSaved=pl&&st.savedIds.has(pl.matchId);
    const saveNote=pl?(st.signedIn?(isSaved?'Saved to your stats.':st.saving?'Saving score...':st.authMsg||''):'Sign in to save this score.'):'';
    paint(`<div class="phone">${head}<div style="flex:1;display:grid;place-content:center;text-align:center;gap:12px"><h1 data-say>${rank===1?(S.players.filter(x=>x.score===p.score).length>1?'You tied for first!':'You won!'):'Place '+rank+' of '+S.players.length}</h1><p class="note" data-say>Final score: ${p.score.toLocaleString('en-US')}</p>${saveNote?`<p class="note" data-say>${esc(saveNote)}</p>`:''}<div class="row" style="justify-content:center">${pl&&st.signedIn&&!isSaved&&!st.saving?`<button class="quiet" data-save-me>Save score</button>`:''}<button class="${st.signedIn||!pl?'quiet':'main'}" data-acct-open>${st.signedIn?'View stats':pl?'Sign in to save':'Sign in'}</button></div></div></div>`);
  }
  app.addEventListener('submit',e=>{
    if(e.target?.id!=='fj')return;
    e.preventDefault();
    const nm=$('nm')?.value||'';busy='Joining...';clearTimeout(joinTimer);const mySeq=++joinSeq;
    tx('join',{name:nm});sig='';render();
    joinTimer=setTimeout(()=>{if(mySeq===joinSeq&&!me()){busy='That did not go through. Try again.';sig='';render()}},4000);
  });
  app.addEventListener('click',e=>{
    if(e.target.closest('[data-acct-open]')){openAccountDlg(acct,myMatchPayload(),()=>{sig='';render()});return}
    if(e.target.closest('[data-save-me]')){const pl=myMatchPayload();if(pl)acct.saveMatch(pl);return}
    if(e.target.closest('[data-lock]')&&pin&&S){
      if(!online()){busy='Reconnecting. Try again in a moment.';sig='';render();return}
      busy='';txPin('guess',pin);setLocked(true);sig='';render();
    }
    if(e.target.closest('[data-unlock]')&&S){txPin('unlock');setLocked(false);sig='';render()}
  });
  document.addEventListener('visibilitychange',wakeReq);wakeReq();
  connect(()=>[{key:ek,ch:'s'}],m=>{
    const c=geoCleanState(m);if(!c||(S&&c.seq<=S.seq))return;S=c;at=Date.now();
    if(want&&(want.go!==S.go||at>want.until))want=null;
    if(want&&S.phase==='guess'&&me())me().locked=want.v;
    if(me()){clearTimeout(joinTimer);busy=''}render()},()=>{if(me())tx('hi');render()});
  function tick(){
    const el=$('pclk');if(!el||!S)return;
    const t=S.durMs&&S.phase==='guess'?Math.max(0,Math.ceil((S.leftMs-(Date.now()-at))/1000))+' sec':'';
    if(t==='10 sec'&&el.textContent&&el.textContent!==t)say('10 seconds left.');
    el.textContent=t;
  }
  setInterval(tick,250);
  setInterval(()=>{
    if(me())tx('hi');
    // A dropped pin that never reached the host gets sent again.
    if(S?.phase==='guess'&&!S.loading&&pin&&pinRound===S.go&&me()&&!me().hasPin)txPin(me().locked?'guess':'pin',pin);
    render();
  },3500);
  render();
}
