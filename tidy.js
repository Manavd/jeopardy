// Clears games nobody has touched for 24 hours. Shared by every game page.
// A game counts as in use while its page gets taps or typing, or a phone is connected to it.
// Only the games listed here are ever removed: settings, best scores, streaks and history stay.
const GAME_KEYS=['jgn-game','ek-game','tq-round','geo-game','fo-game','fo-daily','fo-endless','fo-trip'],GAME_IDLE=24*36e5;
const gameRead=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
function gameStamp(k,now=Date.now()){try{localStorage.setItem(k+'-at',JSON.stringify(now))}catch{}}
// When a saved game was last in use. A time in the future means the clock was changed, so start counting again.
function gameUsed(k,now=Date.now()){const at=Math.max(+gameRead(k+'-at')||0,+gameRead(k)?.ts||0);return at>now+6e4?0:at}
function clearOldGames(skip=[],now=Date.now()){
  for(const k of GAME_KEYS){
    if(skip.includes(k)||!gameRead(k))continue;
    const at=gameUsed(k,now);
    if(!at)gameStamp(k,now); // saved before this was tracked: give it a full day
    else if(now-at>GAME_IDLE)try{localStorage.removeItem(k);localStorage.removeItem(k+'-at')}catch{}
  }
}
// Coming back to an unfinished game after more than 3 hours: ask before resuming. Returns true while the question is up.
// Refreshing sooner resumes straight away. paint() shows the page and go() starts it once somebody has chosen.
const GAME_ASK=3*36e5,gameAsked=new Set();
function askOldGame(k,playing,paint,go){
  const g=gameRead(k),at=gameUsed(k),idle=Date.now()-at;
  if(gameAsked.has(k)||!g||!at||idle<=GAME_ASK||!playing(g))return false;
  paint(`<div class="phone" style="justify-content:center"><h1 data-say>Continue last game?</h1><p data-say>It was last played about ${Math.round(idle/36e5)} hours ago.</p><button class="main" data-old="continue" data-focus>Continue</button><button data-old="new">New game</button><a href="index.html" style="color:var(--soft);display:flex;align-items:center;min-height:44px">All games</a></div>`);
  const pick=e=>{
    const b=e.target.closest?.('[data-old]');if(!b)return;
    document.removeEventListener('click',pick);gameAsked.add(k);
    if(b.dataset.old==='new')try{localStorage.removeItem(k);localStorage.removeItem(k+'-at')}catch{}else gameStamp(k);
    setTimeout(go);
  };
  document.addEventListener('click',pick);
  return true;
}
// Called by the page running a game. key(): the game on screen. busy(): a phone is connected. closed(): another tab took over.
let gameWatch=null;
function keepGame(key,busy=()=>false,closed=()=>false){
  let used=0;
  const touch=()=>{const now=Date.now();if(closed()||now-used<15e3&&now>=used)return;used=now;gameStamp(key(),now)};
  for(const t of ['pointerdown','keydown','input'])addEventListener(t,touch,true);
  gameWatch=()=>{
    if(closed())return [];
    if(busy())touch();
    const k=key(),now=Date.now();
    if(used>gameUsed(k,now))gameStamp(k,used); // the game on screen may have changed since the last tap
    if(now-Math.max(used,gameUsed(k,now))>GAME_IDLE){try{localStorage.removeItem(k);localStorage.removeItem(k+'-at')}catch{}location.reload()}
    return [k];
  };
  touch();
}
clearOldGames();
{let last=Date.now();
setInterval(()=>{
  const now=Date.now(),slept=now-last>15e4;last=now;
  if(slept)return; // the computer just woke up: give phones and people a minute to come back first
  clearOldGames(gameWatch?gameWatch():[],now);
},6e4)}
// iPhones only show a button's pressed look when the page listens for touches.
if(typeof document==='object')document.addEventListener('touchstart',()=>{},{passive:true});
