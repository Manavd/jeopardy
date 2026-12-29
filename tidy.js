// Clears games nobody has touched for 24 hours. Shared by every game page.
// A game counts as in use while its page gets taps or typing, or a phone is connected to it.
// Only the games listed here are ever removed: settings, best scores, streaks and history stay.
const GAME_KEYS=['jgn-game','ek-game','tq-round','geo-game','fo-game','fo-daily','fo-endless'],GAME_IDLE=24*36e5;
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
