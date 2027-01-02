'use strict';
const $=id=>document.getElementById(id), app=$('app'), dlg=$('dlg');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const rid=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>'abcdefghjkmnpqrstuvwxyz23456789'[b%31]).join('');
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};

// ---- Far Out rules. Tested directly by tests/far-out.test.cjs.
const FO_MAX_PLAYERS=12,FO_DAILY=7,FO_SECS=25,FO_LIVES=3,FO_GRACE=900,FO_PAST=30;
const FO_TIERS=[{n:'Obvious',p:10},{n:'Common',p:30},{n:'Uncommon',p:60},{n:'Rare',p:85},{n:'Far out',p:100}];
const FO_COLORS=['#e63946','#2a9d8f','#e9c46a','#457b9d','#f4a261','#8338ec','#06d6a0','#ff006e','#3a86ff','#fb8500','#8ac926','#9b5de5'];
const FO_THEMES={food:'Food and drink',nature:'Nature',places:'Places',pop:'Movies, music and TV',things:'Everyday life',words:'Names and words',people:'People and science',sport:'Sports and games'};
// How far a share of the maximum score gets you.
const FO_STOPS=[[0,'Earth'],[.05,'the Moon'],[.15,'Mars'],[.28,'Jupiter'],[.42,'Saturn'],[.56,'Uranus'],[.7,'Neptune'],[.84,'Pluto'],[1,'deep space']];
const foStop=(score,max)=>FO_STOPS.filter(s=>score>=s[0]*max-1e-9).pop()[1];
function foNorm(s){
  return String(s??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ø/g,'o').replace(/ł/g,'l').replace(/ß/g,'ss').replace(/æ/g,'ae').replace(/ı/g,'i')
    .replace(/&/g,' and ').replace(/\+\+/g,' plus plus').replace(/#/g,' sharp').replace(/['’‘`.]/g,'').replace(/[^a-z0-9]+/g,' ').trim()
    .replace(/^(the|a|an) (?=.)/,'').replace(/\bst\b/g,'saint').replace(/\bmt\b/g,'mount');
}
// One of the long lists, as [{n:spellings, h:accepted but never shown}]. ">a>b" is two lists shuffled together.
function foSet(sets,name,kept=new Map()){
  if(kept.has(name))return kept.get(name);
  const s=sets[name]||'';let out;
  if(s[0]==='>'){const ls=s.slice(1).split('>').map(n=>foSet(sets,n,kept));out=ls.flatMap(l=>l.map((e,i)=>[i/l.length,e])).sort((a,b)=>a[0]-b[0]).map(x=>x[1])}
  else out=s.split('|').filter(Boolean).map(x=>{const h=x[0]==='~';return {n:(h?x.slice(1):x).split('='),h}});
  kept.set(name,out);return out;
}
// Does a spelling meet the question's rule, such as starting with a vowel?
function foFits(name,f){
  const w=name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’.]/g,'').split(/[^a-z0-9]+/).filter(Boolean),l=w.join('');
  return !!l&&(!f.starts||f.starts.includes(l[0]))&&(!f.ends||f.ends.includes(l[l.length-1]))&&(!f.has||l.includes(f.has))&&(!f.max||l.length<=f.max)&&(!f.min||l.length>=f.min)
    &&(!f.dbl||w.some(x=>/([a-z])\1/.test(x)))&&(!f.words||(f.words===1?w.length===1:w.length>=f.words))&&(!f.pre||name.toLowerCase().startsWith(f.pre));
}
// How rare the entry at position i of n is. Long lists run from the best known to the least.
const foLevel=(i,n)=>i<Math.max(3,Math.min(n*.06,12))?0:i<Math.min(n*.2,50)?1:i<Math.min(n*.45,130)?2:i<Math.min(n*.75,300)?3:4;
// Running and run, dogs and dog, all count as the same thing.
const foStem=k=>k.split(' ').filter((w,_,a)=>a.length<2||!/^(a|an|the|my|your|his|her|their|our|some)$/.test(w)).map(w=>{
  if(w.length>4)w=w.replace(/ies$/,'y').replace(/(ing|ed)$/,(m,_,at)=>at>2?'':m).replace(/([b-df-hj-np-rtv-z])\1$/,'$1');
  return w.length>3?w.replace(/([^s])s$/,'$1').replace(/e$/,''):w;
}).join(' ');
// Turn one row of the question file into something quick to look answers up in.
function foCompile(row,alias={},sets={},kept=new Map()){
  const [id,q]=row,opt=row[row.length-1],ans=[],map=new Map(),extra=new Map(),stem=new Map(),lex=new Set();
  const drop=(opt.drop||'').split('|').filter(Boolean).sort((a,b)=>b.length-a.length);
  const maybe=(k,i)=>{if(k)extra.set(k,extra.has(k)&&extra.get(k)!==i?-1:i)};
  const team=(names,i)=>{
    const w=foNorm(names[0]).split(' ');if(!opt.team||w.length<2)return;
    const two=/(red sox|white sox|blue jays|trail blazers)$/.test(w.join(' '))?2:1,nick=w.slice(-two).join(' '),city=w.slice(0,-two).join(' ');
    maybe(nick,i);maybe(city,i);maybe(city.replace('los angeles','la').replace('new york','ny').replace('san francisco','sf')+' '+nick,i);
  };
  const last=(names,i)=>{const w=foNorm(names[0]).split(' ');if(opt.last&&w.length>1){maybe(w[w.length-1],i);maybe(w[0]+' '+w[w.length-1],i)}};
  const add=(names,t,h)=>{
    const ks=names.map(foNorm).filter(k=>k&&!map.has(k));if(!ks.length)return -1;
    const i=ans.length;ans.push(h?{a:names[0],t,h:1}:{a:names[0],t});for(const k of ks)map.set(k,i);return i;
  };
  if(opt.set){
    const fit=[];
    for(const e of foSet(sets,opt.set,kept)){const n=e.n.filter(x=>foFits(x,opt));if(n.length)fit.push({n,h:e.h});for(const x of e.n)if(!n.includes(x))lex.add(foNorm(x))}
    const seen=new Set(),own=fit.filter(e=>{const k=foNorm(e.n[0]);return !seen.has(k)&&seen.add(k)});
    own.forEach((e,i)=>add(e.n,foLevel(i,own.length),e.h));
  }else for(let t=0;t<5;t++)for(const it of row[t+2].split('|')){
    const h=it[0]==='~',item=h?it.slice(1):it;
    const [name,only]=item.split('=='),parts=name.split('=');
    const names=only?only.split('='):[...parts,...(alias[parts[0]]||'').split('=')].filter(Boolean);
    const i=add(names,t,h);if(i<0)continue;
    for(const n of names)maybe(foStrip(foNorm(n),drop),i);
    last(names,i);
    team(names,i);
  }
  for(const m of (opt.more||'').split(',').filter(Boolean))foSet(sets,m,kept).forEach((e,r,all)=>{const i=add(e.n,Math.max(2,foLevel(r,all.length)),1);if(i>=0){last(e.n,i);team(e.n,i)}});
  for(const [k,i] of extra)if(i>=0&&!map.has(k))map.set(k,i);
  if(!opt.strict)for(const [k,i] of map)for(const s of [k.replace(/ /g,''),opt.set?'':foStem(k)])if(s&&!map.has(s)&&!stem.has(s))stem.set(s,i);
  for(const l of (opt.lex||'').split(',').filter(Boolean))for(const e of foSet(sets,l,kept))for(const x of e.n)lex.add(foNorm(x));
  return {id,q,ans,map,stem,drop,lex,strict:!!opt.strict};
}
// All the questions. Each one is only worked out when it is first needed.
function foBook(bank,alias,sets){
  const rows=new Map(bank.map(r=>[r[0],r])),done=new Map(),kept=new Map(),opt=id=>rows.get(id)[rows.get(id).length-1];
  return {ids:[...rows.keys()],has:id=>rows.has(id),text:id=>rows.get(id)[1],theme:id=>opt(id).g,kind:id=>opt(id).set||id,
    get(id){if(!rows.has(id))return;if(!done.has(id))done.set(id,foCompile(rows.get(id),alias,sets,kept));return done.get(id)}};
}
function foStrip(k,drop){
  for(const d of drop){if(k.endsWith(' '+d))return k.slice(0,-d.length-1);if(k.startsWith(d+' '))return k.slice(d.length+1)}
  return k;
}
function foEdits(a,b,max){
  if(Math.abs(a.length-b.length)>max)return max+1;
  let p2=[],p=Array.from({length:b.length+1},(_,j)=>j);
  for(let i=1;i<=a.length;i++){
    const c=[i];let low=i;
    for(let j=1;j<=b.length;j++){
      let v=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));
      if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])v=Math.min(v,p2[j-2]+1);
      c.push(v);if(v<low)low=v;
    }
    if(low>max)return max+1;
    p2=p;p=c;
  }
  return p[b.length];
}
// The number of the answer this names outright, or -1. Plurals and other names for the same thing count.
function foExact(q,text){
  const k=foNorm(text).slice(0,60);if(!k)return -1;
  if(q.map.has(k))return q.map.get(k);
  if(q.strict)return -1;
  const bare=k.replace(/^((my|your|some|his|her|their|our|one|to|being|having|getting|going|go|its|it is|a|an|the) )+(?=.)/,''),tries=[...new Set([k,bare,foStrip(k,q.drop)])];
  for(const t of [...tries]){if(/[^s]s$/.test(t))tries.push(t.slice(0,-1));if(/es$/.test(t))tries.push(t.slice(0,-2));if(/ies$/.test(t))tries.push(t.slice(0,-3)+'y');if(/y$/.test(t))tries.push(t.slice(0,-1)+'ies');tries.push(t.replace(/ /g,''),t+'s')}
  for(const t of tries)if(q.map.has(t))return q.map.get(t);
  for(const t of [k,bare])for(const s of [t.replace(/ /g,''),foStem(t)])if(q.stem.has(s))return q.stem.get(s);
  return -1;
}
// The same, but it also finds the answer a misspelling or half a name was probably meant to be. The player has to confirm those.
// late: time is up and nobody can confirm any more, so only a clear misspelling counts.
function foCheck(q,text,late){
  const e=foExact(q,text);if(e>=0)return e;
  const k=foNorm(text).slice(0,60);if(k.length<(late?5:3)||q.lex.has(k))return -1;
  const max=k.length<7?1:k.length<12?2:3;
  // The closest spelling wins, then the one more people would say.
  let best=max+.9,hit=-1;
  for(const [key,i] of q.map){
    if(key.length<3||key[0]!==k[0]&&(k.length<5||key[1]!==k[1]&&key[0]!==k[1]&&key[1]!==k[0]))continue;
    const a=q.ans[i],d=Math.min(foEdits(k,key,max),key.includes(' ')?foEdits(k,key.replace(/ /g,''),max):99)+(a.h?.5:0)+a.t*.05;
    if(d<best){best=d;hit=i}
  }
  if(late||q.strict||hit>=0&&best<1.9)return hit;
  const words=k.split(' ');
  // "simpsons" for "The Simpsons Movie", "mow lawn" for "Mowing the lawn".
  const want=foStem(k).split(' ');let t=99,near=-1;
  for(const [key,i] of q.map)if(key.length>k.length&&key.includes(words[0].slice(0,3))){
    const have=foStem(key).split(' '),a=q.ans[i],v=a.t*9+(a.h?40:0)+have.length;
    if(v<t&&have.length>want.length&&want.every(w=>have.includes(w))){t=v;near=i}
  }
  if(near>=0)return near;
  // "cold beer" for "beer".
  for(let w=words.slice(1);w.length;w=w.slice(1)){const s=w.join(' '),i=s.length>2?foExact(q,s):-1;if(i>=0&&!q.ans[i].h)return i}
  return hit;
}
const foDay=(d=new Date())=>Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5);
function foSeeded(seed){let s=seed>>>0;return ()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/2**32}}
function foShuffle(a,seed){
  const rnd=foSeeded(seed);a=[...a];
  for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
  return a;
}
// Deal the questions out so each theme, and each long list inside a theme, turns up as evenly as it can.
function foSpread(a,keys){
  if(!keys.length)return a;
  const [key,...rest]=keys,by=new Map(),at=new Map();
  for(const id of a){const k=key(id);if(!by.has(k))by.set(k,[]);by.get(k).push(id)}
  let g=0;for(const list of by.values()){const off=.5+.45*Math.sin(++g);foSpread(list,rest).forEach((id,k)=>at.set(id,(k+off)/list.length))}
  return [...a].sort((x,y)=>at.get(x)-at.get(y));
}
// A new seven every day, the same for everyone on that date. The list is used up before anything repeats.
// It is dealt in two halves that never mix, so a question from the end of one round cannot come straight back at the start of the next.
function foDaily(day,ids,keys=[],n=FO_DAILY){
  const span=Math.max(1,Math.floor(ids.length/n)),half=Math.floor(span/2)*n,round=Math.floor(day/span);
  const all=foSpread(foShuffle([...ids].sort(),41),keys),deal=(a,k)=>foSpread(foShuffle(a,round*7919+k),keys);
  const at=(day%span)*n;return [...deal(all.slice(0,half),17),...deal(all.slice(half),18)].slice(at,at+n);
}
// A question nobody has had lately. Today's daily questions are kept back so they are not spoiled.
function foPick(ids,used,hold,rand){
  const free=ids.filter(i=>!hold.includes(i));
  let pool=free.filter(i=>!used.includes(i));
  if(!pool.length){const recent=used.slice(-Math.floor(free.length/2));used.splice(0,used.length,...recent);pool=free.filter(i=>!used.includes(i))}
  const id=pool[rand(pool.length)];used.push(id);return id;
}
// A streak counts days in a row with a finished daily flight.
function foStreak(st,day,score){
  if(st.last===day)return st;
  return {streak:st.last===day-1?(st.streak||0)+1:1,last:day,played:(st.played||0)+1,best:Math.max(st.best||0,score)};
}
const foBars=res=>res.map(r=>r.t==null?'_':'▁▃▅▇█'[r.t]).join('');
// skip: positions of the answers people gave, which are not worth showing again.
function foExamples(q,rand,n=4,skip=[]){
  const pool=q.ans.map((a,i)=>({...a,i})).filter(a=>!a.h&&!skip.includes(a.i)),out=[];
  for(const t of [4,3,2])for(const from=pool.filter(a=>a.t===t);out.length<n&&from.length;)out.push(from.splice(rand(from.length),1)[0]);
  return out;
}
// ---- Group game
function foFresh(room,ek,opts={}){
  const now=Date.now();
  return {v:1,ts:now,room,ek,phase:'lobby',rounds:[5,7,10].includes(opts.rounds)?opts.rounds:7,timer:[20,30,45,60].includes(opts.timer)?opts.timer:30,players:[],round:0,go:0,qid:'',q:'',dur:0,deadline:0,seq:now,history:[]};
}
function foUniqueName(G,clean,n,skip=-1){
  const base=(clean||'Player').slice(0,11);let nm=clean||'Player '+n,k=2;
  while(G.players.some((p,i)=>i!==skip&&p.name.toLowerCase()===nm.toLowerCase()))nm=base+' '+(k++);
  return nm;
}
function foJoin(G,cid,rawName){
  if(typeof cid!=='string'||!/^[a-z0-9]{12}$/.test(cid))return false;
  const clean=String(rawName||'').trim().slice(0,14).trim(),i=G.players.findIndex(p=>p.cid===cid);
  if(i>=0){if(clean&&G.phase==='lobby')G.players[i].name=foUniqueName(G,clean,i+1,i);return true}
  if(G.players.length>=FO_MAX_PLAYERS)return false;
  const taken=new Set(G.players.map(p=>p.color));
  G.players.push({cid,name:foUniqueName(G,clean,G.players.length+1),color:FO_COLORS.find(c=>!taken.has(c)),score:0,ans:null,n:0,miss:0,fix:null,last:null});
  return true;
}
function foAsk(G,q,now=Date.now()){
  G.phase='ask';G.round++;G.go++;G.qid=q.id;G.q=q.q;G.dur=G.timer;G.deadline=now+G.timer*1000;
  for(const p of G.players){p.ans=null;p.miss=0;p.fix=null;p.last=null}
}
// One accepted answer each. Anything not on the list can be tried again until time runs out.
// A misspelling is sent back corrected for the player to confirm, unless time is nearly up.
function foAnswer(G,q,cid,m,now=Date.now()){
  const p=G.players.find(x=>x.cid===cid);
  if(!p||G.phase!=='ask'||q?.id!==G.qid||m.go!==G.go||typeof m.text!=='string'||!Number.isFinite(m.n)||now>G.deadline+FO_GRACE)return '';
  const late=now>G.deadline-1500;
  if(!p.ans&&p.fix?.n===m.n&&!late)return 'fix';
  if(m.n<=p.n&&p.n!==0&&p.fix?.n!==m.n)return '';
  if(p.ans)return 'in';
  p.n=m.n;p.fix=null;
  const text=m.text.slice(0,60),i=foCheck(q,text,late);
  if(i<0){p.miss=m.n;return 'miss'}
  if(!late&&foExact(q,text)<0){p.fix={n:m.n,a:q.ans[i].a};return 'fix'}
  p.ans={i,a:q.ans[i].a,t:q.ans[i].t};p.miss=0;return 'in';
}
const foAllIn=G=>G.players.length>0&&G.players.every(p=>p.ans);
// Two people with the same answer get half each, so it pays to think of something nobody else will.
function foReveal(G){
  if(G.phase!=='ask')return false;
  const count={};for(const p of G.players)if(p.ans)count[p.ans.i]=(count[p.ans.i]||0)+1;
  for(const p of G.players){
    const same=p.ans&&count[p.ans.i]>1,pts=p.ans?Math.round(FO_TIERS[p.ans.t].p/(same?2:1)):0;
    p.last=p.ans?{a:p.ans.a,t:p.ans.t,p:pts,same:!!same}:{a:'',t:null,p:0,same:false};p.score+=pts;
  }
  const top=[...G.players].sort((a,b)=>b.last.p-a.last.p)[0];
  G.history.push({q:G.q,name:top?.last.p?top.name:'',a:top?.last.a||'',p:top?.last.p||0});
  G.phase='reveal';G.deadline=0;return true;
}
const foTimeout=(G,now=Date.now())=>G.phase==='ask'&&now>=G.deadline+FO_GRACE&&foReveal(G);
// The clock ran out over 90 seconds ago and nothing noticed: the page was closed or the computer slept. Start the question's clock again.
function foWoke(G,now=Date.now()){
  if(G.phase!=='ask'||now<G.deadline+9e4)return false;
  G.deadline=now+G.dur*1000;return true;
}
const foRank=G=>[...G.players].sort((a,b)=>b.score-a.score||a.name.localeCompare(b.name));
const foPlace=(players,p)=>1+players.filter(x=>x.score>p.score).length;
// What phones are told. Nobody's answer goes out before the reveal, only whether they have one in.
function foPublicView(G,now=Date.now()){
  const shown=G.phase==='reveal'||G.phase==='over';
  return {
    seq:G.seq=Math.max((G.seq||0)+1,now),phase:G.phase,go:G.go,round:G.round,rounds:G.rounds,q:G.phase==='lobby'?'':G.q,
    leftMs:G.phase==='ask'?Math.max(0,G.deadline-now):0,durMs:G.dur*1000,
    players:G.players.map(p=>({cid:p.cid,name:p.name,color:p.color,score:p.score,in:!!p.ans,n:p.n,miss:p.miss,last:shown?p.last:null})),
  };
}
// Phones only draw what passes through here, so a bad message cannot break or inject into the page.
function foCleanState(m){
  if(!m||!['lobby','ask','reveal','over'].includes(m.phase)||!Array.isArray(m.players))return null;
  const num=x=>typeof x==='number'&&Number.isFinite(x)?x:0,str=(x,n=120)=>String(x??'').slice(0,n);
  return {
    seq:num(m.seq),phase:m.phase,go:num(m.go),round:num(m.round),rounds:num(m.rounds),q:str(m.q,160),leftMs:num(m.leftMs),durMs:num(m.durMs),
    players:m.players.slice(0,FO_MAX_PLAYERS).filter(p=>p&&typeof p==='object').map(p=>({
      cid:str(p.cid,12),name:str(p.name,14),color:/^#[0-9a-f]{6}$/i.test(p.color)?p.color:FO_COLORS[0],score:num(p.score),in:!!p.in,n:num(p.n),miss:num(p.miss),
      last:p.last&&typeof p.last==='object'?{a:str(p.last.a,60),t:FO_TIERS[p.last.t]?p.last.t:null,p:num(p.last.p),same:!!p.last.same}:null,
    })),
  };
}

// ---- Far Out network: messages are locked with the key in the QR link, the same way as Pinpoint.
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
  for(const {key,ch} of getSubs()){const tid=await topicOf(key);for(const c of [].concat(ch))next.set('jgn-far/'+tid+'/'+c,key)}
  const targets=conn?[conn]:conns;
  if(!conn){for(const t of topicKeys.keys())if(!next.has(t))for(const c of targets)if(c.connected)c.unsubscribe(t);topicKeys=next}
  else for(const [t,k] of next)topicKeys.set(t,k);
  const add=[...next.keys()];if(add.length)for(const c of targets)if(c.connected)c.subscribe(add);
}
function connect(getSubs,onMsg,onChange){
  if(!hasCrypto()||typeof mqtt==='undefined'||!mqtt.connect)return ()=>Promise.resolve();
  conns=RELAYS.map(u=>{
    const c=mqtt.connect(u,{clientId:'far'+rid(14),keepalive:30,reconnectPeriod:3000,connectTimeout:9000,clean:true});
    c.on('connect',async()=>{try{await syncSubs(getSubs,c)}catch{}onChange()});
    c.on('close',onChange);c.on('error',()=>{});
    c.on('message',async(t,b)=>{const key=topicKeys.get(t);if(!key)return;try{const m=await openBox(key,b.toString());if(!m||typeof m!=='object'||!m.mid||seen.has(m.mid))return;seen.add(m.mid);if(seen.size>800)seen=new Set([...seen].slice(-300));onMsg(m,key)}catch{}});
    return c;
  });
  return ()=>syncSubs(getSubs);
}
async function send(key,ch,m){
  if(!hasCrypto())return;
  try{const tid=await topicOf(key),s=await seal(key,{...m,mid:rid(10)});for(const c of conns)if(c.connected)c.publish('jgn-far/'+tid+'/'+ch,s)}catch{}
}
const randInt=n=>{const x=new Uint32Array(1),m=Math.floor(2**32/n)*n;do crypto.getRandomValues(x);while(x[0]>=m);return x[0]%n};
const baseUrl=()=>(/^https?:/.test(location.protocol)?location.href.split('#')[0]:load('jgn-url','')).replace(/#.*$/,'');
const wakeReq=()=>{if(!document.hidden)navigator.wakeLock?.request('screen').catch(()=>{})};

// ---- Far Out screens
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
dlg.addEventListener('close',()=>setTimeout(()=>{if(!mouse&&!dlg.open&&document.activeElement===document.body)(app.querySelector('[data-a=help],[data-a=settings]')||app).focus({preventScroll:true})}));
const paint=html=>{swap(app,html);announce()};
const ROCKET='<svg viewBox="0 0 22 30" aria-hidden="true"><path d="M7 21h8l-4 9z" fill="#ff8672"/><path d="M4 15 0 23l6-2zM18 15l4 8-6-2z" fill="#eaaa00"/><path d="M11 0c5 4 6 9 5 21H6C5 9 6 4 11 0z" fill="#fff"/><circle cx="11" cy="10" r="3" fill="#1c639e"/></svg>';
const LOOK=[['#3a9bd9','26px'],['#c9ced6','12px'],['#e0663f','16px'],['#d9a066','32px'],['#e6c56b','24px'],['#7fd6d0','21px'],['#4b7fe6','21px'],['#cbb5a0','11px'],['#fff','7px']];
// The route from Earth outwards. from: where the rocket starts before it moves to the new score.
function sky(score,max,from=score){
  const pct=x=>Math.min(100,Math.max(0,x/max*100)),here=FO_STOPS.filter(s=>score>=s[0]*max-1e-9).length-1;
  return `<div class="sky" role="img" aria-label="You have reached ${foStop(score,max)}">${FO_STOPS.map(([at,n],i)=>`<div class="stop${i===4?' ring':''}${i===here?' at':''}${i===1?' moon':''}" style="left:${at*100}%;--c:${LOOK[i][0]};--s:${LOOK[i][1]}"><b></b><span>${n[0].toUpperCase()+n.slice(1)}</span></div>`).join('')}<div class="ship" style="left:${pct(from)}%" data-to="${pct(score)}">${ROCKET}</div></div>`;
}
const fly=()=>requestAnimationFrame(()=>requestAnimationFrame(()=>app.querySelectorAll('[data-to]').forEach(e=>{e.style[e.classList.contains('ship')?'left':'width']=e.dataset.to+'%'})));
const lvl=t=>`<span class="lvl" aria-hidden="true">${[0,1,2,3,4].map(i=>`<i class="${t!=null&&i<=t?'on':''}"></i>`).join('')}</span>`;
const clockBar=(end,dur)=>`<div class="timer"><i style="animation-duration:${dur}s;animation-delay:-${Math.max(0,(Date.now()-(end-dur*1000))/1000)}s"></i></div>`;
const clockRow=(end,dur)=>`<div class="clock"><span id="clk" class="num count" aria-hidden="true"></span>${clockBar(end,dur)}</div>`;
// The answer bar at the bottom of every question: seconds left, the box, and the time running out underneath.
const ansBar=(end,dur,key,val='')=>`<form id="fa" class="bar"><span class="num count" id="clk" aria-hidden="true"></span><input id="ans" data-focus aria-label="Your answer" aria-describedby="msg" maxlength="60" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="${key}" placeholder="Your answer" value="${esc(val)}"><button class="main" id="go">Launch</button>${clockBar(end,dur)}</form>`;
const fixText=a=>`Did you mean "${a}"? Launch again to confirm.`;
const missText=typed=>`"${typed.slice(0,24)}" is not on our list. Try another.`;
// Put the corrected spelling in the box, ready to send again.
function putFix(a){const el=$('ans');if(!el)return;el.value=a;armGo();if(document.activeElement===el)try{el.setSelectionRange(a.length,a.length)}catch{}}
const armGo=()=>$('go')?.classList.toggle('idle',!$('ans').value.trim());
document.addEventListener('input',e=>{if(e.target.id==='ans'){armGo();const m=$('msg');if(m)m.textContent=''}});
function showSecs(el,n){
  const was=el.textContent;if(n===10&&was&&was!=='10')say('10 seconds left.');
  el.textContent=n;el.classList.toggle('hurry',n<=5);
}
// Keep the answer bar above the on-screen keyboard. Not every phone shrinks the page for it.
const fit=()=>{const v=window.visualViewport;if(!v||v.scale>1.01)return;document.documentElement.style.setProperty('--seen',Math.round(v.height)+'px');if(app.querySelector('.asking'))scrollTo(0,0)};
window.visualViewport?.addEventListener('resize',fit);fit();
const QUIPS=[['Still on the launch pad, but it counts.','Everybody says that one.'],['A short hop.','Off the ground, just.'],['Good height.','Now you are moving.'],['Few people get that one.','A long way out.'],['Almost nobody says that.','As far as it goes.']];
const secsLeft=end=>Math.max(0,Math.ceil((end-Date.now())/1000));
const nf=n=>Number(n||0).toLocaleString('en-US');
const plural=(n,w)=>nf(n)+' '+w+(n===1?'':'s');
function qrOnly(){
  paint('<div class="phone mid"><h1 data-say>Scan the QR code to join</h1><p data-say>Point your phone camera at the QR code on the host screen.</p><p><a href="index.html">All games</a></p></div>');
}

// ================= HOST AND SOLO =================
// The answers load here only. Phones that join a group game never fetch them.
function openBank(){
  paint('<div class="phone mid"><h1>Far Out</h1><p data-say>Loading questions...</p></div>');
  const s=document.createElement('script');s.src='far-out-bank.js';
  s.onload=()=>host();
  s.onerror=()=>{s.remove();paint('<div class="phone mid"><h1 data-say>Could not load the questions</h1><p>Check your connection, then try again.</p><div class="row"><button class="main" data-again>Try again</button><a href="index.html">All games</a></div></div>');app.querySelector('[data-again]').onclick=openBank};
  document.head.append(s);
}
function host(){
  if(window.askOldGame?.('fo-game',g=>g.phase==='ask'||g.phase==='reveal',paint,host))return;
  const qs=foBook(FO_BANK,FO_ALIAS,FO_SETS),ids=qs.ids;
  const tab=rid(8),old=load('fo-game',null);
  let G=old&&old.v===1&&isKey(old.ek)&&typeof old.room==='string'&&Array.isArray(old.players)&&(!old.qid||qs.has(old.qid))?old:foFresh(rid(5),mkKey(),load('fo-opts',{}));
  let S=null,msg='',dead=false,last={},net=null,wasOn='',note='',eg=[],egFor='',from=0,shownDay=foDay(),view='';
  const used=load('fo-used',[]).filter(i=>qs.has(i));
  const isOn=p=>Date.now()-(last[p.cid]||0)<13000;
  const saveGame=()=>{if(!dead){G.ts=Date.now();save('fo-game',G)}};
  const pub=()=>{if(!dead)send(G.ek,'s',foPublicView(G))};
  // ---- solo: S is the daily flight, the endless one, or a trip: an earlier day or seven questions on one theme
  const today=()=>foDay();
  const runKey=m=>m==='daily'||m==='endless'?'fo-'+m:'fo-trip';
  const loadRun=k=>{const r=load(k,null);return r&&Array.isArray(r.ids)&&r.ids.every(i=>qs.has(i))&&Array.isArray(r.res)&&['ask','show','over'].includes(r.phase)?r:null};
  const daily=()=>{const d=loadRun('fo-daily');return d&&d.day===today()?d:null};
  const saveRun=()=>{if(S&&!dead)save(runKey(S.mode),S)};
  const dealt=day=>foDaily(day,ids,[qs.theme,qs.kind]),flight=()=>dealt(today());
  const hold=()=>daily()?.phase==='over'?[]:flight();
  // Today's questions count as used, so Endless brings new ones.
  const seenToday=()=>{const d=flight();for(const i of d)if(!used.includes(i))used.push(i);save('fo-used',used);return d};
  const pick=()=>{const id=foPick(ids,used,hold(),randInt);save('fo-used',used);return id};
  // Seven from one theme, never two from the same long list.
  const themed=g=>{
    const all=ids.filter(i=>qs.theme(i)===g),mine=used.filter(i=>all.includes(i)),out=[];
    for(let k=0;k<FO_DAILY;k++)out.push(foPick(all,mine,[...hold(),...all.filter(i=>out.some(o=>qs.kind(o)===qs.kind(i)))],randInt));
    for(const i of out)if(!used.includes(i))used.push(i);
    save('fo-used',used);return out;
  };
  const scoreOf=r=>r.res.reduce((s,x)=>s+x.p,0);
  const curQ=()=>qs.get(S.ids[S.res.length-(S.phase==='ask'?0:1)]);
  const ask=()=>{S.phase='ask';S.endAt=Date.now()+FO_SECS*1000;msg='';saveRun();render();$('ans')?.focus()};
  const passed=()=>S.res.map(r=>`<i class="${r.t==null?'none':'l'+r.t}"></i>`).join('');
  function startSolo(mode,v){
    const was=mode==='daily'?daily():loadRun(runKey(mode));view='';
    if(was&&(mode==='daily'||was.phase!=='over'&&was.mode===mode&&(mode==='endless'||(mode==='past'?was.day:was.theme)===v))){S=was;msg='';from=scoreOf(S);render();$('ans')?.focus();return}
    S=mode==='daily'?{mode,day:today(),ids:seenToday(),res:[]}:mode==='past'?{mode,day:v,ids:dealt(v),res:[]}:mode==='theme'?{mode,theme:v,ids:themed(v),res:[]}:{mode,ids:[pick()],res:[],lives:FO_LIVES};
    from=0;ask();
  }
  function settle(i){
    const q=curQ(),a=i>=0?q.ans[i]:null;
    from=scoreOf(S);
    S.res.push({a:a?a.a:'',t:a?a.t:null,p:a?FO_TIERS[a.t].p:0});
    if(!a&&S.mode==='endless')S.lives--;
    S.phase='show';msg='';saveRun();render();
  }
  function submit(){
    const text=$('ans')?.value||'';if(!text.trim()||S?.phase!=='ask')return;
    const q=curQ(),i=foCheck(q,text);
    if(i>=0&&foExact(q,text)>=0)return settle(i);
    msg=i>=0?fixText(q.ans[i].a):missText(text.trim());
    const el=$('msg');if(el)el.textContent=msg;say(msg);
    if(i>=0)putFix(q.ans[i].a);else $('ans').select();
  }
  function nextSolo(){
    const done=S.mode!=='endless'?S.res.length>=S.ids.length:S.lives<=0;
    if(!done){if(S.mode==='endless')S.ids.push(pick());return ask()}
    S.phase='over';note='';
    if(S.mode==='daily')save('fo-stats',foStreak(load('fo-stats',{}),S.day,scoreOf(S)));
    if(S.day){const d=load('fo-days',{});d[S.day]=Math.max(d[S.day]||0,scoreOf(S));for(const k in d)if(k<today()-FO_PAST)delete d[k];save('fo-days',d)}
    if(S.mode==='endless'){const best=load('fo-best',{score:0}),now=scoreOf(S);S.isBest=now>(Number(best.score)||0);if(S.isBest)save('fo-best',{score:now,asked:S.res.length})}
    saveRun();render();
  }
  const dayName=(d,o={month:'short',day:'numeric'})=>new Date(d*864e5).toLocaleDateString('en-US',{...o,timeZone:'UTC'});
  const shareText=()=>`Far Out, ${S.day?dayName(S.day):FO_THEMES[S.theme]}\n${foBars(S.res)}\n${scoreOf(S)} of ${FO_DAILY*100} points, reached ${foStop(scoreOf(S),FO_DAILY*100)}\n${baseUrl()}`;
  async function share(){
    const text=shareText();
    if(navigator.share&&matchMedia('(pointer:coarse)').matches){try{await navigator.share({text})}catch{}return}
    try{await navigator.clipboard.writeText(text);note='Copied. Paste it anywhere.'}catch{note='Copying is blocked here. Take a screenshot instead.'}
    render();
  }
  const rarer=(q,given,title)=>{
    const k=q.id+given;
    if(egFor!==k){egFor=k;eg=foExamples(q,randInt,5,given.map(a=>q.ans.findIndex(x=>x.a===a)))}
    return eg.length?`<div><p>${title}</p><div class="eg">${eg.map(a=>`<span>${esc(a.a)}</span>`).join('')}</div></div>`:'';
  };
  // Some lists run to thousands of answers, so they are only written out when somebody opens them.
  const tiers=q=>{const more=q.ans.filter(a=>a.h).length;return [4,3,2,1,0].map(t=>{const a=q.ans.filter(a=>a.t===t&&!a.h);return a.length?`<p><b>${FO_TIERS[t].n}, ${FO_TIERS[t].p}:</b> ${a.map(a=>esc(a.a)).join(', ')}</p>`:''}).join('')+(more?`<p><b>${nf(more)} more</b> count too, but are not listed here.</p>`:'')};
  const allAnswers=q=>`<details data-all="${q.id}"><summary>See the answers</summary></details>`;
  document.addEventListener('toggle',e=>{const d=e.target;if(!d.open||!d.dataset?.all||d.querySelector('.every'))return;d.insertAdjacentHTML('beforeend',`<div class="every" tabindex="0" role="region" aria-label="Every answer">${tiers(qs.get(d.dataset.all))}</div>`)},true);
  function renderSolo(){
    const isD=S.mode!=='endless',today7=S.mode==='daily',max=FO_DAILY*100,total=scoreOf(S),n=S.res.length+(S.phase==='ask'?1:0);
    const lives=`<span class="pips" role="img" aria-label="${S.lives} of ${FO_LIVES} lives left">${[1,2,3].map(i=>`<i class="${i>S.lives?'gone':''}"></i>`).join('')}</span>`;
    const steps=`<span class="steps" aria-hidden="true">${passed()}${S.phase==='ask'?'<i class="now"></i>':''}${'<i></i>'.repeat(Math.max(0,S.ids.length-n))}</span>`;
    const top=`<div class="hud">${isD?steps:lives}<span class="note"><span class="wide">Question </span>${n}${isD?' of '+S.ids.length:''}</span><span class="num">${nf(total)}<span class="sr"> points</span></span><button class="quiet" data-a="home">Leave</button></div>`;
    if(S.phase==='ask'){
      const q=curQ();
      paint(`<div class="play asking">${top}<div class="prompt"><h1 class="quiz" data-say>${esc(q.q)}</h1>${isD?sky(total,max):''}</div><div class="under"><p id="msg" class="msg">${esc(msg)}</p><button class="quiet" data-a="skip">Skip</button></div>${ansBar(S.endAt,FO_SECS,'go')}</div>`);
      armGo();tick();return;
    }
    if(S.phase==='show'){
      const q=curQ(),r=S.res[S.res.length-1],done=isD?S.res.length>=S.ids.length:S.lives<=0;
      paint(`<div class="play landed">${top}<p class="note">${esc(q.q)}</p><div><h1 class="tier ${r.a?'':'zero'}" data-say>${r.a?FO_TIERS[r.t].n:'No answer'}</h1><p class="said" data-say>${r.a?`${esc(r.a)}, +${r.p} points. ${QUIPS[r.t][q.q.length%2]}`:isD?'That one scores 0.':S.lives>0?'That costs you a life.':'That was your last life.'} ${lvl(r.t)}</p></div>${isD?sky(total,max,from):''}<div class="row"><button class="main" data-a="next" data-focus>${done?'See how far you got':'Next question'}</button></div>${rarer(q,r.a?[r.a]:[],r.t===4?'Other far out answers':'Rarer answers you could give')}${allAnswers(q)}</div>`);
      fly();return;
    }
    const st=load('fo-stats',{}),best=load('fo-best',{score:0});
    paint(`<div class="play over"><div><h1 data-say>${isD?`You reached ${foStop(total,max)}`:`You lasted ${plural(S.res.length,'question')}`}</h1><p class="said" data-say>${isD?`${total} of ${max} points.${!today7?` ${S.day?dayName(S.day,{month:'long',day:'numeric'}):FO_THEMES[S.theme]}.`:`${st.streak>1?` ${st.streak} days in a row.`:''}${st.played>1?` Your best is ${st.best}.`:''}`}`:`${plural(total,'point')}. ${S.isBest?'New personal best!':`Your best is ${nf(best.score)}.`}`}</p></div>${isD?sky(total,max,from):''}
      <div class="row">${isD?'<button class="main" data-a="share" data-focus>Share result</button>'+(today7?'<button class="quiet" data-a="endless">Play endless</button>':S.mode==='past'?'<button class="quiet" data-a="view" data-v="past">Another day</button>':'<button class="quiet" data-a="view" data-v="themes">Another theme</button>'):'<button class="main" data-a="endless" data-focus>Play again</button>'}<button class="quiet" data-a="home">Done</button></div>${note?`<p class="note" data-say>${esc(note)}</p>`:''}
      <p class="note">Open a question to see every answer.</p><div class="rows">${S.res.map((r,i)=>{const id=S.ids[i];return `<details class="log" data-all="${id}"><summary class="rw">${lvl(r.t)}<div>${r.a?esc(r.a):'No answer'}<small>${esc(qs.text(id))}</small></div><div class="pts">${r.p}</div></summary></details>`}).join('')}</div>${today7?'<p class="note">A new flight leaves at midnight.</p>':''}</div>`);
  }
  // ---- group game on the big screen
  const gq=()=>qs.get(G.qid);
  function startRound(){foAsk(G,qs.get(pick()));saveGame();render();pub()}
  function reveal(){from=0;if(foReveal(G)){saveGame();render();pub()}}
  function toLobby(){if(dlg.open)dlg.close();G.phase='lobby';G.round=0;G.qid='';G.q='';G.history=[];for(const p of G.players){p.score=0;p.ans=p.last=null}saveGame();render();pub()}
  const seat=p=>`<div class="seat ${isOn(p)?'':'off'}" data-say="${esc(p.name)} is ${isOn(p)?'in':'offline'}"><i class="dot" style="background:${p.color}"></i><span>${esc(p.name)}</span><button data-a="kick" data-cid="${esc(p.cid)}" aria-label="Remove ${esc(p.name)}">X</button></div>`;
  const waitText=()=>{const out=G.players.filter(p=>!p.ans);return `${G.players.length-out.length} of ${G.players.length} answered`+(out.length&&out.length<=3&&G.players.length>1?`. Waiting for ${out.map(p=>p.name).join(', ')}`:'')};
  // The two lists behind the home screen: earlier days and themes.
  function renderPick(){
    const past=view==='past',t=loadRun('fo-trip'),on=t&&t.phase!=='over'?t:null,days=load('fo-days',{});
    const item=(v,name,sub)=>`<button class="pick" data-a="${past?'past':'theme'}" data-v="${v}"><b>${name}</b><span>${sub}</span></button>`;
    const list=past?Array.from({length:FO_PAST},(_,i)=>today()-1-i).map(d=>item(d,dayName(d,{weekday:'short',month:'short',day:'numeric'}),on?.day===d?'Continue':days[d]!=null?days[d]+' points':'Play'))
      :Object.entries(FO_THEMES).map(([g,n])=>item(g,n,on?.theme===g?'Continue':ids.filter(i=>qs.theme(i)===g).length+' questions'));
    paint(`<div class="play picks"><div class="row top"><h1 data-say>${past?'Past flights':'Pick a theme'}</h1><button class="quiet" data-a="home" data-focus>Back</button></div><p>${past?'Play any of the last 30 days. Your streak only counts the daily flight.':`Seven questions on one subject, ${FO_SECS} seconds each.`}</p><div class="pickgrid">${list.join('')}</div></div>`);
  }
  function renderHome(){
    if(view)return renderPick();
    const u=baseUrl(),n=G.players.length,d=daily(),st=load('fo-stats',{}),e=loadRun('fo-endless'),best=load('fo-best',{score:0});let svg='';
    if(u&&hasCrypto()&&typeof qrcode==='function'){const k=qrcode(0,'M');k.addData(u+'#f-'+G.room+'-'+G.ek);k.make();svg=k.createSvgTag({cellSize:8,margin:0,scalable:true})}
    const qr=!hasCrypto()?'<p class="warn">Open this page over https before phones join.</p>':svg?`<div class="qr" role="img" aria-label="QR code to join">${svg}</div><p class="note">Scan with your phone camera to join.</p>`:u?'<p class="warn">The QR code tool did not load. You can still play solo.</p>':'<p class="warn">Open this page from its web address so phones can join.</p>';
    const dDone=d?.phase==='over',streak=st.last>=today()-1&&st.streak>1?` ${st.streak} days in a row.`:'';
    paint(`<div class="home"><div><p><a href="index.html">All games</a></p><h1>Far Out</h1><p class="lead">Any right answer moves your rocket. The one nobody else thinks of moves it furthest.</p>${sky(dDone?scoreOf(d):0,FO_DAILY*100)}
      <div class="modes"><div class="mode"><div><h2>Daily flight</h2><p class="note">${dDone?`Done for today: ${scoreOf(d)} points, reached ${foStop(scoreOf(d),FO_DAILY*100)}.${streak}`:`Seven new questions every day, ${FO_SECS} seconds each. Everyone gets the same seven.${streak}`}</p></div><button class="${n||dDone?'quiet':'main'}" data-a="daily">${dDone?'Results':d?'Continue':'Launch'}</button></div>
      <div class="mode"><div><h2>Endless</h2><p class="note">New questions until you miss three.${best.score?` Your best is ${nf(best.score)}.`:''}</p></div><button class="${dDone&&!n?'main':'quiet'}" data-a="endless">${e&&e.phase!=='over'?'Continue':'Play'}</button></div></div>
      <div class="row" style="margin-top:14px"><button class="quiet" data-a="view" data-v="themes">Themes</button><button class="quiet" data-a="view" data-v="past">Past flights</button><button class="quiet" data-a="help">How to play</button></div></div>
      <div class="party"><h2>Play together</h2>${qr}${n?`<div class="seats">${G.players.map(seat).join('')}</div>`:'<p>Up to 12 players, each on their own phone. Give the same answer as somebody else and you both get half.</p>'}<div class="row">${n?'<button class="main" data-a="start">Start group game</button>':''}<button class="quiet" data-a="settings">Settings</button></div><p class="note">${G.rounds} questions, ${G.timer} seconds each. ${n?(online()?'Ready to play.':'Connecting to phones...'):''}</p></div></div>`);
  }
  function renderGroup(){
    const max=G.rounds*100,q=gq();
    const btns=`<button class="quiet" data-a="settings">Settings</button>`;
    if(G.phase==='ask'){
      paint(`<div class="play"><div class="row top"><div class="row"><span class="num" style="font-size:21px">Question ${G.round} of ${G.rounds}</span></div><div class="row"><button class="quiet" data-a="swap">Different question</button><button data-a="reveal">Reveal now</button>${btns}</div></div>${clockRow(G.deadline,G.dur)}<h1 class="quiz" data-say>${esc(q.q)}</h1><p>Answer on your phone. Say the same as somebody else and you both get half.</p><p class="note" id="lockn">${esc(waitText())}</p><div class="seats" id="gseats">${gseats()}</div></div>`);
      tick();return;
    }
    const ranked=foRank(G),row=(p,over)=>`<div class="rw"><i class="dot" style="background:${p.color}"></i><div>${over?foPlace(G.players,p)+'. ':''}<b>${esc(p.name)}</b><small>${over?`Reached ${foStop(p.score,max)}`:p.last?.a?`${esc(p.last.a)}, ${FO_TIERS[p.last.t].n.toLowerCase()}${p.last.same?', shared':''}`:'No answer'}</small></div><div class="pts">${nf(p.score)}${over?'':`<small>+${p.last?.p||0}</small>`}</div><div class="lane"><i style="width:${Math.max(0,(p.score-(over?0:p.last?.p||0))/max*100)}%" data-to="${p.score/max*100}"></i></div></div>`;
    if(G.phase==='reveal'){
      const most=Math.max(...G.players.map(p=>p.last?.p||0)),top=G.players.filter(p=>most&&p.last?.p===most),said=top[0]?.last.a,who=top.length>2?top.length+' players':top.map(p=>esc(p.name)).join(' and ');
      const line=!top.length?'Nobody left the ground':top.length===1?`${who} went furthest with ${esc(said)}`:top.every(p=>p.last.a===said)?`${who} ${top.length===2?'both ':''}said ${esc(said)}`:`${who} went furthest`;
      paint(`<div class="play"><div class="row top"><span class="num" style="font-size:21px">Question ${G.round} of ${G.rounds}</span><div class="row"><button class="main" data-a="nextRound" data-focus>${G.round>=G.rounds?'Final scores':'Next question'}</button>${btns}</div></div><p class="note">${esc(q.q)}</p><h1 class="quiz" data-say>${line}</h1><div class="two"><div class="rows">${ranked.map(p=>row(p)).join('')}</div><div style="display:grid;gap:14px">${rarer(q,G.players.map(p=>p.last?.a).filter(Boolean),'Nobody said these')}${allAnswers(q)}</div></div></div>`);
      fly();return;
    }
    const win=ranked.filter(p=>p.score===ranked[0]?.score);
    paint(`<div class="play over"><div><h1 data-say>${win.length>1?'It is a tie!':esc(ranked[0]?.name||'Nobody')+' wins!'}</h1><p class="said" data-say>${plural(ranked[0]?.score||0,'point')}, reached ${foStop(ranked[0]?.score||0,max)}.</p></div><div class="two"><div class="rows">${ranked.map(p=>row(p,true)).join('')}</div><div><h2>Best answers</h2><div class="rows" style="margin-top:10px">${G.history.map(h=>`<div class="rw" style="grid-template-columns:minmax(0,1fr) auto"><div>${h.a?esc(h.a)+', '+esc(h.name):'No answer'}<small>${esc(h.q)}</small></div><div class="pts">${h.p}</div></div>`).join('')}</div></div></div><div class="row"><button class="main" data-a="again" data-focus>Play again</button><a href="index.html">All games</a></div></div>`);
  }
  const gseats=()=>G.players.map(p=>`<div class="seat ${p.ans||isOn(p)?'':'off'}"><i class="dot" style="background:${p.color}"></i><span>${esc(p.name)}</span>${p.ans?'<b>In</b>':''}</div>`).join('');
  function refreshAsk(){const a=$('lockn'),b=$('gseats');if(a)a.textContent=waitText();if(b)b.innerHTML=gseats()}
  function render(){
    if(dead)return;
    if(S)renderSolo();else if(G.phase==='lobby')renderHome();else renderGroup();
  }
  function tick(){
    if(dead)return;
    if(S?.phase==='ask'&&Date.now()>=S.endAt){
      // Whatever is typed when time runs out still counts.
      return settle(foCheck(curQ(),$('ans')?.value||'',true));
    }
    if(foWoke(G)||foTimeout(G)){saveGame();pub();if(!S)render()}
    const end=S?(S.phase==='ask'?S.endAt:0):G.phase==='ask'?G.deadline:0,el=$('clk');
    if(el&&end)showSecs(el,secsLeft(end));
    // A page left open overnight offers the new day's flight.
    if(shownDay!==today()){shownDay=today();if(!S&&G.phase==='lobby'&&!dlg.open)render()}
  }
  function openSettings(){
    const inGame=G.phase!=='lobby',seg=(k,v,l,off)=>`<button class="seg" data-a="${k}" data-v="${v}" aria-pressed="${G[k]===v}" ${off?'disabled':''}>${l}</button>`;
    dlg.onclose=()=>{dlg.onclose=null;if(G.phase!=='ask')render()};
    swap(dlg,`<div class="row top"><h2 id="dlgt">Group settings</h2><button class="main" data-a="close">Done</button></div><div class="set-sec"><h3>Questions</h3><div class="row">${[5,7,10].map(n=>seg('rounds',n,n+' questions',inGame)).join('')}</div>${inGame?'<p class="note">Change this in the lobby.</p>':''}</div><div class="set-sec"><h3>Time to answer</h3><div class="row">${[20,30,45,60].map(n=>seg('timer',n,n+' sec')).join('')}</div>${G.phase==='ask'?'<p class="note">Applies to the next question.</p>':''}</div>${inGame?`<div class="set-sec"><h3>Players</h3><div class="seats" style="margin-top:0">${G.players.map(seat).join('')}</div></div><div class="set-sec"><h3>Game</h3><div class="row"><button class="quiet" data-a="lobby">Back to lobby</button></div></div>`:''}`);
    if(!dlg.open)dlg.showModal();
  }
  function openHelp(){
    swap(dlg,`<div class="row top"><h2 id="dlgt">How to play</h2><button class="main" data-a="close">Got it</button></div><div class="set-sec"><p>You get a question with lots of right answers. Give one. The harder it is to think of, the more it scores.</p><p>Most questions take hundreds of answers. If yours is not on our list, keep trying until time runs out. If you misspell one or type half of it, we suggest what you meant and you launch again to confirm.</p></div><div class="set-sec"><table><tr><th>Level</th><th>Points</th><th>Say, a country</th></tr>${[4,3,2,1,0].map(t=>`<tr><td>${FO_TIERS[t].n}</td><td>${FO_TIERS[t].p}</td><td>${['France','Sweden','Panama','Malawi','Tuvalu'][t]}</td></tr>`).join('')}</table><p class="note">The levels are our own judgment, not a survey.</p></div>`);
    if(!dlg.open)dlg.showModal();
  }
  function onMsg(m){
    if(dead||typeof m.cid!=='string'||!/^[a-z0-9]{12}$/.test(m.cid))return;
    if(m.t==='join'){if(foJoin(G,m.cid,m.name)){last[m.cid]=Date.now();saveGame();if(!S){if(G.phase==='ask')refreshAsk();else if(G.phase==='lobby')render()}}pub();return}
    const p=G.players.find(x=>x.cid===m.cid);if(!p)return;
    const was=isOn(p);last[m.cid]=Date.now();
    if(m.t==='hi'){if(!was&&!S&&G.phase==='lobby')render();return}
    if(m.t==='ans'&&foAnswer(G,gq(),m.cid,m)){if(!p.ans&&p.fix)send(G.ek,'s',{t:'fix',cid:p.cid,go:G.go,n:p.fix.n,a:p.fix.a});if(foAllIn(G))return reveal();saveGame();if(!S)refreshAsk();pub()}
  }
  document.addEventListener('submit',e=>{if(e.target.id==='fa'){e.preventDefault();if(!dead)submit()}});
  document.addEventListener('click',e=>{
    if(dead)return;
    const b=e.target.closest('[data-a]');if(!b||b.disabled)return;
    const a=b.dataset.a,v=+b.dataset.v;
    if(a==='daily'||a==='endless')startSolo(a);
    else if(a==='skip'&&S?.phase==='ask')settle(-1);
    else if(a==='next'&&S?.phase==='show')nextSolo();
    else if(a==='share')share();
    else if(a==='past')startSolo(a,v);
    else if(a==='theme')startSolo(a,b.dataset.v);
    else if(a==='view'){S=null;note='';view=b.dataset.v;render();scrollTo(0,0)}
    else if(a==='home'){S=null;view='';note='';render()}
    else if(a==='help')openHelp();
    else if(a==='settings')openSettings();
    else if(a==='close')dlg.close();
    else if(a==='rounds'&&G.phase==='lobby'||a==='timer'){G[a]=v;save('fo-opts',{rounds:G.rounds,timer:G.timer});saveGame();openSettings()}
    else if(a==='kick'){
      G.players=G.players.filter(p=>p.cid!==b.dataset.cid);
      if(G.phase!=='lobby'&&!G.players.length)return toLobby();
      if(G.phase==='ask'){if(foAllIn(G))reveal();else refreshAsk()}else render();
      saveGame();pub();if(dlg.open)openSettings();
    }
    else if(a==='start'&&G.players.length){G.round=0;G.history=[];for(const p of G.players)p.score=0;startRound()}
    else if(a==='swap'&&G.phase==='ask'){G.round--;startRound()}
    else if(a==='reveal')reveal();
    else if(a==='nextRound'&&G.phase==='reveal'){if(G.round<G.rounds)startRound();else{G.phase='over';saveGame();render();pub()}}
    else if(a==='again'||a==='lobby')toLobby();
  });
  save('fo-tab',tab);window.keepGame?.(()=>S?runKey(S.mode):'fo-game',()=>!S&&G.players.some(isOn),()=>dead);
  addEventListener('storage',e=>{if(e.key==='fo-tab'&&!dead&&e.newValue!==JSON.stringify(tab)){dead=true;if(dlg.open)dlg.close();conns.forEach(c=>c.end());paint('<div class="phone mid"><h1>Far Out is open in another tab</h1><p>Keep playing in the newest tab.</p><p><a href="far-out.html">Use this tab</a></p></div>')}});
  document.addEventListener('visibilitychange',wakeReq);wakeReq();
  connect(()=>[{key:G.ek,ch:'t'}],onMsg,()=>{if(dead)return;const n=online();if(n!==net){net=n;if(!S&&G.phase==='lobby')render()}pub()});
  setInterval(tick,250);
  setInterval(()=>{if(dead)return;const s=G.players.map(isOn).join();if(s!==wasOn){wasOn=s;if(!S&&G.phase==='lobby')render()}pub()},2500);
  saveGame();render();
}

// ================= PHONE =================
function phone(room,ek){
  if(!hasCrypto())return paint('<div class="phone mid"><h1 data-say>Secure link needed</h1><p>Open this page over https to join the game.</p></div>');
  const cid=load('fo-cid',null)||rid(12);save('fo-cid',cid);
  let S=null,at=0,sig='',busy='',mine=null,lastN=0,joinT=0,autoGo=0;
  const tx=(t,x={})=>send(ek,'t',{t,cid,...x});
  const me=()=>S?.players.find(p=>p.cid===cid)||null;
  const pending=()=>mine&&!mine.fix&&S&&mine.go===S.go&&!me()?.in&&me()?.miss!==mine.n;
  function submit(){
    const text=($('ans')?.value||'').trim();if(!text||S?.phase!=='ask'||me()?.in)return;
    lastN=Math.max(Date.now(),lastN+1,(me()?.n||0)+1);mine={go:S.go,n:lastN,text:text.slice(0,60)};
    tx('ans',mine);setMsg(online()?'Checking...':'Reconnecting. Your answer will be sent.');
  }
  const setMsg=t=>{const el=$('msg');if(!el||el.textContent===t)return false;el.textContent=t;if(t)say(t);return true};
  function render(){
    const lost=!S||Date.now()-at>11000,p=me(),mode=!S?'find':!p?'join':S.phase==='ask'?(p.in?'in':'ask'):S.phase;
    const k=JSON.stringify([mode,lost,S?.go,S?.players.length>=FO_MAX_PLAYERS,p?.name,p?.score,p?.last,busy]);
    if(k!==sig){
      sig=k;
      const head=p?`<div class="me"><span><i class="dot" style="background:${p.color}"></i>${esc(p.name)}</span><span class="num">${nf(p.score)}</span></div>${lost?'<p class="warn" data-say>Lost the main screen. Reconnecting...</p>':''}`:'';
      if(mode==='find')paint('<div class="phone mid"><h1 data-say>Finding the game...</h1><p>Keep the main screen open.</p></div>');
      else if(mode==='join'){const typed=$('nm')?.value||'';paint(S.players.length>=FO_MAX_PLAYERS?'<div class="phone mid"><h1>Far Out</h1><p data-say>This game is full.</p></div>':`<form id="fj" class="phone mid"><h1>Far Out</h1><p>${S.phase==='lobby'?'Enter a nickname to join the room.':'The game has started, but you can still jump in.'}</p><input id="nm" aria-label="Nickname" maxlength="14" autocomplete="off" placeholder="Nickname" value="${esc(typed)}"><p class="note">Use a nickname.</p><button class="main">Join game</button><p data-say>${esc(busy)}</p></form>`)}
      else if(mode==='lobby')paint(`<div class="phone">${head}<div class="phone mid"><h1 data-say>You are in</h1><p data-say>Waiting for the host to start.</p></div></div>`);
      else if(mode==='ask'){
        const keep=mine?.go===S.go?$('ans')?.value??mine.text:'';
        paint(`<div class="phone asking">${head}<div class="prompt"><p class="note">Question ${S.round} of ${S.rounds}</p><h1 class="quiz" data-say>${esc(S.q)}</h1></div><p id="msg" class="msg"></p>${ansBar(at+S.leftMs,S.durMs/1000,'send',keep)}</div>`);armGo();
      }
      else if(mode==='in')paint(`<div class="phone">${head}<div class="phone mid"><h1 data-say>Answer in</h1><p class="said">${esc(mine?.go===S.go?mine.text:'')}</p><p class="note" data-say>Look at the main screen for the reveal.</p></div></div>`);
      else if(mode==='reveal'){const l=p.last;paint(`<div class="phone">${head}<div class="phone mid"><h1 class="tier ${l?.a?'':'zero'}" data-say>${l?.t!=null?FO_TIERS[l.t].n:'No answer'}</h1><p class="said" data-say>${l?.a?`${esc(l.a)}, +${l.p} points.`:'+0 points.'}${l?.same?' Somebody else said it too, so you get half.':''}</p><p class="note" data-say>Place ${foPlace(S.players,p)} of ${S.players.length}</p></div></div>`)}
      else{const r=foPlace(S.players,p),tie=S.players.filter(x=>x.score===p.score).length>1;paint(`<div class="phone">${head}<div class="phone mid"><h1 data-say>${r===1?(tie?'You tied for first!':'You won!'):`Place ${r} of ${S.players.length}`}</h1><p class="said" data-say>You reached ${foStop(p.score,S.rounds*100)}.</p></div></div>`)}
    }
    if(mode==='ask'&&mine?.go===S.go&&p.miss===mine.n&&!mine.told&&(mine.told=1,setMsg(missText(mine.text)))&&$('ans').value.trim()===mine.text)$('ans').select();
    tick();
  }
  function tick(){
    const el=$('clk');if(!el||S?.phase!=='ask')return;
    const left=S.leftMs-(Date.now()-at);showSecs(el,Math.max(0,Math.ceil(left/1000)));
    // Send whatever is typed just before time runs out.
    if(left<350&&autoGo!==S.go&&$('ans')){autoGo=S.go;if($('ans').value.trim()&&$('ans').value.trim()!==mine?.text)submit()}
  }
  document.addEventListener('submit',e=>{
    e.preventDefault();
    if(e.target.id==='fa')return submit();
    if(e.target.id!=='fj')return;
    const name=$('nm').value;busy='Joining...';tx('join',{name});render();
    clearTimeout(joinT);joinT=setTimeout(()=>{if(!me()){busy='That did not go through. Try again.';render()}},4000);
  });
  document.addEventListener('visibilitychange',wakeReq);wakeReq();
  connect(()=>[{key:ek,ch:'s'}],m=>{
    if(m.t==='fix'){
      if(m.cid!==cid||!mine||mine.fix||m.n!==mine.n||m.go!==S?.go||typeof m.a!=='string'||me()?.in)return;
      // Only touch the box if nothing else has been typed since.
      mine.fix=m.a.slice(0,60);if($('ans')?.value.trim()===mine.text){setMsg(fixText(mine.fix));putFix(mine.fix)}
      return;
    }
    const c=foCleanState(m);if(!c||(S&&c.seq<=S.seq))return;S=c;at=Date.now();if(me()){clearTimeout(joinT);busy=''}render()},()=>{if(me())tx('hi');render()});
  setInterval(tick,250);
  // An answer that got no reply is sent again.
  setInterval(()=>{if(pending()&&S.phase==='ask'&&Date.now()-mine.n>1800)tx('ans',mine)},2000);
  setInterval(()=>{if(me())tx('hi');render()},3500);
  render();
}

// ================= ROUTER =================
const fh=location.hash.match(/^#f-([a-z0-9]{5})-([A-Za-z0-9_-]{43})$/);
const oldF=/^#f(?:-|$)/i.test(location.hash)&&!fh;
addEventListener('hashchange',()=>location.reload());
if(fh)phone(fh[1],fh[2]);
else if(oldF)qrOnly();
else openBank();
