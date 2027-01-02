{
'use strict';
const $=id=>document.getElementById(id), app=$('app'), dlg=$('dlg');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const rid=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>'abcdefghjkmnpqrstuvwxyz23456789'[b%31]).join('');
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const money=n=>(n<0?'−$':'$')+Math.abs(n).toLocaleString('en-US');
const VALS=[200,400,600,800,1000];


// ---- 20 Questions: facts come from Wikipedia and Wikidata, and every answer is worked out from them
const PEOPLE="Taylor Swift|Barack Obama|Oprah Winfrey|LeBron James|Beyoncé|Albert Einstein|Leonardo DiCaprio|Serena Williams|Elon Musk|Walt Disney|Cleopatra|Michael Jackson|Dwayne Johnson|Marilyn Monroe|Abraham Lincoln|Steve Jobs|Ariana Grande|Tom Brady|Frida Kahlo|Mahatma Gandhi|Rihanna|Neil Armstrong|Queen Elizabeth II|Drake=Drake (musician)|Zendaya|William Shakespeare|Martin Luther King Jr.|Lionel Messi|Billie Eilish|Elvis Presley|Amelia Earhart|Tom Hanks|Kim Kardashian|Usain Bolt|Vincent van Gogh|Adele|Gordon Ramsay|Simone Biles|Napoleon|Will Smith|Nelson Mandela|Lady Gaga|Stephen Curry|J. K. Rowling|Muhammad Ali|Bruno Mars|Harriet Tubman|Jeff Bezos|Selena Gomez|George Washington|Kobe Bryant|Dolly Parton|Leonardo da Vinci|Jennifer Lawrence|Tiger Woods|Malala Yousafzai|Kanye West|Charlie Chaplin|Ryan Reynolds|Rosa Parks|Cristiano Ronaldo|Mozart=Wolfgang Amadeus Mozart|Keanu Reeves|Princess Diana=Diana, Princess of Wales|Snoop Dogg|Marie Curie|Patrick Mahomes|Bad Bunny|Julius Caesar|Shaquille O'Neal|Audrey Hepburn|Warren Buffett|Bob Marley|Emma Watson|Pablo Picasso|MrBeast|Roger Federer|Ellen DeGeneres|Tutankhamun|Priyanka Chopra|Shah Rukh Khan|Virat Kohli|Freddie Mercury|Isaac Newton|Margot Robbie|Michael Phelps|Mark Zuckerberg|Anne Frank|Eminem|Joan of Arc|Morgan Freeman|Christopher Columbus|Katy Perry|Bill Gates|Jackie Chan|Olivia Rodrigo|Mother Teresa|Babe Ruth|Timothée Chalamet|Scarlett Johansson|Stephen Hawking|Michelle Obama|Michael Jordan|Justin Bieber|Ed Sheeran|Brad Pitt|Angelina Jolie|Johnny Depp|Jennifer Aniston|Robert Downey Jr.|Chris Hemsworth|Meryl Streep|Denzel Washington|Samuel L. Jackson|Sandra Bullock|Kevin Hart|Adam Sandler|Jim Carrey|Robin Williams|Steven Spielberg|Quentin Tarantino|Jay-Z|Nicki Minaj|Kendrick Lamar|Travis Scott|Post Malone|Harry Styles|The Weeknd|Justin Timberlake|Britney Spears|Miley Cyrus|Shakira|Jennifer Lopez|Whitney Houston|Madonna|Elton John|John Lennon|Paul McCartney|Jimi Hendrix|Kurt Cobain|Johnny Cash|Frank Sinatra|Ludwig van Beethoven|Stevie Wonder|Sabrina Carpenter|Dua Lipa|Travis Kelce|Peyton Manning|Kevin Durant|Magic Johnson|Caitlin Clark|Wayne Gretzky|David Beckham|Neymar|Kylian Mbappé|Pelé|Rafael Nadal|Novak Djokovic|Mike Tyson|Floyd Mayweather Jr.|Conor McGregor|Lewis Hamilton|Shohei Ohtani|Derek Jeter|Jackie Robinson|Jimmy Carter|John F. Kennedy|Theodore Roosevelt|Benjamin Franklin|Thomas Edison|Nikola Tesla|Henry Ford|Alexander Hamilton|Winston Churchill|Queen Victoria|Alexander the Great|Genghis Khan|Socrates|Galileo Galilei|Charles Darwin|Sigmund Freud|Florence Nightingale|Helen Keller|Jane Austen|Mark Twain|Ernest Hemingway|Stephen King|Dr. Seuss|Edgar Allan Poe|Charles Dickens|Andy Warhol|Claude Monet|Michelangelo|Coco Chanel|Martha Stewart|Jimmy Fallon|Conan O'Brien|Steve Harvey|Simon Cowell|Kylie Jenner|Gigi Hadid|Bruce Lee|Arnold Schwarzenegger|Sylvester Stallone|Pope Francis|Greta Thunberg|Deepika Padukone|Sachin Tendulkar".split('|').map(x=>{const [n,t]=x.split('=');return {n,t:t||n}});
const NICK={'Dwayne Johnson':['The Rock'],'Martin Luther King Jr.':['MLK','Martin Luther King'],'Shaquille O\'Neal':['Shaq'],'Kanye West':['Ye'],'Tutankhamun':['King Tut'],'Queen Elizabeth II':['Queen Elizabeth','Elizabeth II'],'Princess Diana':['Lady Di','Diana'],'John F. Kennedy':['JFK','Kennedy','John Kennedy'],'Theodore Roosevelt':['Teddy Roosevelt'],'Jennifer Lopez':['JLo'],'Napoleon':['Napoleon Bonaparte'],'Mahatma Gandhi':['Gandhi'],'MrBeast':['Jimmy Donaldson'],'Cristiano Ronaldo':['CR7'],'Ludwig van Beethoven':['Beethoven'],'Stephen Curry':['Steph Curry'],'J. K. Rowling':['JK Rowling'],'The Weeknd':['Weeknd'],'Queen Victoria':['Victoria'],'Bill Gates':['William Gates']};
const tqNorm=s=>s.normalize('NFD').toLowerCase().replace(/[^\p{L}\p{N} ]/gu,'').replace(/\s+/g,' ').trim();
function tqLev(a,b){const d=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){let p=d[0];d[0]=i;for(let j=1;j<=b.length;j++){const t=d[j];d[j]=Math.min(d[j]+1,d[j-1]+1,p+(a[i-1]===b[j-1]?0:1));p=t}}return d[b.length]}
// precomputed normalized names/tokens so tqIsName stays fast on phones
const PEOPLE_INFO=(()=>{
  const raw=PEOPLE.map(p=>{const full=tqNorm(p.n),w=full.split(' ').filter(x=>!/^(jr|the|of)$/.test(x));return {n:p.n,full,w}});
  const count=new Map();for(const r of raw)for(const t of new Set(r.w))count.set(t,(count.get(t)||0)+1);
  return new Map(raw.map(r=>{
    const ok=[r.full,r.full.replace(/ jr$/,''),...(NICK[r.n]||[]).map(tqNorm)];
    if(r.w.length>1){const l=r.w.at(-1),f=r.w[0];if(l.length>3&&count.get(l)===1)ok.push(l);if(f.length>4&&count.get(f)===1)ok.push(f)}
    const fuzzy=[r.full,...(r.full.length>7?ok.filter(x=>x.length>7):[])].filter(x=>x.length>5);
    return [r.n,{full:r.full,w:r.w,ok,fuzzy}];
  }));
})();
// does this text name the secret person?
function tqIsName(text,n){
  const g=tqNorm(text).replace(/^(is it|is this|is that|are you|is he|is she|is the person|it is|its|i think its|it|my guess is)\s+/,'');
  let info=PEOPLE_INFO.get(n);
  if(!info){const full=tqNorm(n),w=full.split(' ').filter(x=>!/^(jr|the|of)$/.test(x)),ok=[full,full.replace(/ jr$/,''),...(NICK[n]||[]).map(tqNorm)];info={full,w,ok,fuzzy:[full,...(full.length>7?ok.filter(x=>x.length>7):[])].filter(x=>x.length>5)}}
  const gw=g.split(' ');if(info.w.length>1&&gw.length===2&&gw[1]===info.w.at(-1)&&gw[0][0]===info.w[0][0]&&gw[1].length>3)return true;
  return info.ok.includes(g)||info.fuzzy.some(x=>tqLev(g,x)<=(x.length>9?2:1));
}
const CLAIM=(e,p)=>(e?.claims?.[p]||[]).filter(c=>c.rank!=='deprecated'&&c.mainsnak?.datavalue).map(c=>c.mainsnak.datavalue.value);
const TQLABELS=['P27','P106','P641','P19','P69','P54'];
const tqIds=e=>[...new Set(TQLABELS.flatMap(p=>CLAIM(e,p).slice(0,p==='P54'?25:20).map(v=>v.id)))].filter(Boolean).slice(0,100);
function tqFacts(name,pg,e,L){
  const lab=p=>CLAIM(e,p).map(v=>L[v.id]||'').filter(Boolean).map(x=>x.toLowerCase()),cats=(pg.categories||[]).map(c=>c.title.replace('Category:','').toLowerCase()),text=pg.extract||'',yr=p=>{const t=CLAIM(e,p)[0]?.time;return t?parseInt(t.slice(0,5).replace('+','')):null},date=p=>{const t=CLAIM(e,p)[0]?.time;return t?{y:parseInt(t.slice(0,5).replace('+','')),m:+t.slice(6,8),d:+t.slice(9,11)}:null};
  const sex=CLAIM(e,'P21').map(v=>v.id),lead=text.split('\n')[0].slice(0,900).toLowerCase(),h=CLAIM(e,'P2048')[0];
  let cm=h?parseFloat(h.amount):null;if(cm){if(/Q11573$/.test(h.unit))cm*=100;else if(/Q3710$/.test(h.unit))cm*=30.48;else if(/Q218593$/.test(h.unit))cm*=2.54}
  const pro=w=>(text.match(new RegExp('\\b'+w+'\\b','gi'))||[]).length;if(!sex.some(x=>['Q6581097','Q2449503','Q6581072','Q1052281'].includes(x)))sex.push(pro('she')>pro('he')?'Q6581072':'Q6581097');
  return {name,male:sex.includes('Q6581097')||sex.includes('Q2449503'),female:sex.includes('Q6581072')||sex.includes('Q1052281'),born:date('P569'),died:date('P570'),by:yr('P569'),dy:yr('P570'),alive:cats.includes('living people'),countries:lab('P27'),occ:lab('P106'),sport:lab('P641'),place:lab('P19'),schools:lab('P69'),teams:lab('P54'),spouses:CLAIM(e,'P26').length,kids:Math.max(CLAIM(e,'P40').length,+(CLAIM(e,'P1971')[0]?.amount||0)),cm,desc:(pg.description||'').toLowerCase(),lead,first:(()=>{const t=lead.replace(/\([^)]*\)/g,'').replace(/\b([a-z]|jr|sr|dr|mr|st|u\.s)\. /g,'$1 '),i=t.indexOf('. ',30);return i>0?t.slice(0,i):t})(),cats,catText:cats.join(' ; '),text:' '+text.toLowerCase().replace(/[’]/g,"'")+' '};
}
const NAT={american:['united states'],british:['united kingdom','great britain','england','scotland','wales'],english:['england','united kingdom','great britain'],scottish:['scotland'],irish:['ireland'],canadian:['canada'],french:['france'],german:['germany','german','prussia','nazi germany'],italian:['italy','florence','venice','tuscany','genoa','papal'],spanish:['spain'],portuguese:['portugal'],mexican:['mexico'],brazilian:['brazil'],argentinian:['argentina'],argentine:['argentina'],colombian:['colombia'],'puerto rican':['puerto rico'],jamaican:['jamaica'],barbadian:['barbados'],indian:['india','british raj'],pakistani:['pakistan'],chinese:['china','qing','hong kong'],japanese:['japan'],korean:['korea'],australian:['australia'],'south african':['south africa'],egyptian:['egypt','ptolemaic'],greek:['greece','athens','macedon','ancient greece'],roman:['rome','roman'],russian:['russia','soviet'],polish:['poland'],austrian:['austria'],swiss:['switzerland'],dutch:['netherlands'],swedish:['sweden'],serbian:['serbia','yugoslavia'],mongolian:['mongol'],albanian:['albania']};
const CTRY={america:'american',usa:'american',us:'american','u s':'american','united states':'american',states:'american',uk:'british',britain:'british',england:'english','united kingdom':'british',scotland:'scottish',ireland:'irish',canada:'canadian',france:'french',germany:'german',italy:'italian',spain:'spanish',portugal:'portuguese',mexico:'mexican',brazil:'brazilian',argentina:'argentinian',colombia:'colombian','puerto rico':'puerto rican',jamaica:'jamaican',barbados:'barbadian',india:'indian',pakistan:'pakistani',china:'chinese',japan:'japanese',korea:'korean',australia:'australian','south africa':'south african',egypt:'egyptian',greece:'greek',rome:'roman',russia:'russian',poland:'polish',austria:'austrian',switzerland:'swiss',netherlands:'dutch',sweden:'swedish',serbia:'serbian',mongolia:'mongolian',albania:'albanian'};
const CONT={europe:['british','english','scottish','irish','french','german','italian','spanish','portuguese','greek','roman','russian','polish','austrian','swiss','dutch','swedish','serbian','albanian'],asia:['indian','pakistani','chinese','japanese','korean','mongolian'],africa:['south african','egyptian'],'south america':['brazilian','argentinian','colombian'],'north america':['american','canadian','mexican','puerto rican','jamaican','barbadian'],'latin america':['mexican','brazilian','argentinian','colombian','puerto rican'],oceania:['australian']};
const natDesc=(F,a)=>new RegExp('\\b'+a+'\\b').test(F.desc)||(a==='argentinian'&&/argentine/.test(F.desc)),hasNat=F=>Object.keys(NAT).some(a=>natDesc(F,a));
// main nationality is a yes; a second passport is a sort of
const natAns=(F,l)=>{const any=l.some(a=>isNat(F,a));if(!any)return {a:'No'};return !hasNat(F)||l.some(a=>natDesc(F,a)||(a==='british'&&natDesc(F,'english')||a==='british'&&natDesc(F,'scottish')||a==='english'&&natDesc(F,'british')&&F.countries.some(c=>/england|united kingdom/.test(c))))?{a:'Yes'}:{a:'Sort of'}};
const isNat=(F,a)=>(NAT[a]||[]).some(c=>F.countries.some(x=>x.includes(c)))||new RegExp('\\b'+a+'\\b').test(F.desc)||(a==='american'&&/\b(united states|u\.s\.) (president|senator)/.test(F.desc+F.lead));
// [words in a question, what must be in the main description, what counts as a side job]
const JOBS=[
 [/\b(rappers?|raps?|rapping|hip ?hop)\b/,/\brap|hip[- ]hop/,/\brapper\b/],
 [/\b(country (music|singer|star))\b/,/country/,/country musician|country music/],
 [/\b(rock ?stars?|rock (music|singer|band)|in a (rock )?band|bands?)\b/,/\brock\b|\bband\b|beatles|nirvana|queen/,/rock musician|bandleader/],
 [/\b(sings?|singers?|singing|musicians?|music|songs?|songwriter|albums?|pop ?stars?|perform(er|s)?|vocalist|recording artist)\b/,/\bsinger|\bmusician|rapper|composer|songwriter|guitarist|pianist/,/singer|musician|rapper|composer|songwriter|recording artist/],
 [/\b(composers?|classical)\b/,/composer/,/composer/],
 [/\b(guitar(ist)?|piano|pianist|plays? an instrument)\b/,/guitarist|pianist/,/guitarist|pianist|multi-instrumentalist|keyboardist/],
 [/\b(tv|television|talk show|shows?) (hosts?|presenters?)\b|\bhosts? (a )?(tv|talk|show)/,/\bhost\b|presenter/,/television presenter|talk show host|host/],
 [/\b(on|in) (tv|television)\b|\btv (star|personality|shows?)\b/,/television|host|actor|actress|celebrity chef|media personality|comedian/,/television|\bactor\b|host/],
 [/\b(reality (tv|star|show|television))\b/,/reality|media personality|socialite/,/reality|media personality|socialite/],
 [/\b(comedians?|comedy|funny|comics?|stand ?up)\b/,/comedian|comic|comedy/,/comedian|humorist/],
 [/\b(actors?|actress(es)?|acts?|acting|movies?|films?|hollywood|movie stars?|acted|cinema)\b/,/\bactor|actress|film/,/\bactor\b|actress|film actor|television actor/],
 [/\b(directors?|directs?|filmmakers?|directed)\b/,/filmmaker|director/,/film director|television director/],
 [/\b(basketball|nba|wnba)\b/,/basketball/,/basketball/],
 [/\b(american football|nfl|quarterbacks?)\b/,/american football|quarterback|tight end|nfl/,/american football/],
 [/\b(soccer|futbol|footballers?)\b/,/association football|soccer|footballer|brazilian football|portuguese football|argentine football|french football/,/association football|soccer/],
 [/\bfootball\b/,/football/,/football/],
 [/\btennis\b/,/tennis/,/tennis/],[/\b(golf|golfers?)\b/,/golf/,/golf/],[/\b(baseball|mlb)\b/,/baseball/,/baseball/],[/\b(box(er|ing|es)?|fighters?|mma|ufc|martial arts?)\b/,/box|martial/,/boxer|martial|mixed martial/],[/\b(swim(mer|ming|s)?)\b/,/swimmer/,/swimmer/],[/\b(gymnast(ics|s)?)\b/,/gymnast/,/gymnast/],[/\b(hockey|nhl)\b/,/hockey/,/hockey/],[/\b(cricket|cricketers?)\b/,/cricket/,/cricket/],[/\b(sprinter|runners?|track|runs fast|running)\b/,/sprint|runner/,/sprinter|athletics competitor/],[/\b(race ?car|racing|formula (one|1)|f1|drivers?)\b/,/racing/,/racing/],[/\b(wrestl(er|ing|es))\b/,/wrestl/,/wrestler/],
 [/\b(athletes?|sports?|athletic|olympians?|plays? (a )?sports?)\b/,/basketball player|football player|tennis player|baseball player|\bathlete|sprinter|swimmer|gymnast|boxer|golfer|footballer|cricketer|racing driver|martial artist|quarterback|basketball|football|baseball|tennis/,/basketball player|football player|tennis player|swimmer|athlete|boxer|golfer|baseball player|footballer|cricketer|sprinter|gymnast|racing driver|wrestler/],
 [/\bpresidents?\b/,/president of the united states|president of south africa|u\.s\. president|\bpresident from\b/,/^$/],
 [/\b(politic(s|ian|ians|al)|government|senators?|world leaders?|leaders?|statesman)\b/,/\bpresident|politician|prime minister|statesman|founding father|first lady|emperor|monarch|\bqueen of|\bking of|dictator|civil rights leader|independence|pharaoh/,/politician|statesperson|monarch|sovereign|ruler/],
 [/\b(royal(ty|s)?|king|queen|monarchs?|emperors?|empress|pharaohs?|ruler|rulers|ruled|prince|princess)\b/,/queen of|king of|monarch|emperor|pharaoh|princess|queen|khan|\bruler\b/,/monarch|sovereign|ruler|aristocrat/],
 [/\b(scientists?|science|physicists?|chemists?|biolog(y|ist))\b/,/physicist|scientist|chemist|naturalist|polymath|astronomer|biologist|neurologist/,/scientist|physicist|chemist|astronomer|biologist|naturalist|mathematician/],
 [/\b(invent(or|ors|ed|s)?)\b/,/inventor/,/inventor/],
 [/\b(philosoph(er|y))\b/,/philosoph/,/philosopher/],
 [/\b(writers?|authors?|writes?|wrote|books?|novelists?|poets?|novels?)\b/,/\bwriter|\bauthor|novelist|\bpoet|playwright|diarist/,/\bwriter\b|novelist|author|poet|playwright|autobiographer/],
 [/\b(painters?|paints?|artists?|art|painted|sculptors?)\b/,/painter|sculptor|visual artist|polymath|pop art/,/painter|sculptor|visual artist/],
 [/\b(business(man|woman|person|es)?|ceos?|entrepreneurs?|founders?|founded|companies|company|tech|technology|investors?)\b/,/business|entrepreneur|investor|industrialist|magnate|founder/,/entrepreneur|businessperson|business executive|chief executive|investor|industrialist|venture/],
 [/\b(youtubers?|youtube|influencers?|social media|streamers?|tiktok)\b/,/youtuber|influencer|media personality|internet/,/youtuber|influencer|internet celebrity/],
 [/\b(chefs?|cooks?|cooking)\b/,/chef|cook/,/chef|cook/],[/\b(models?|modeling|fashion|designers?)\b/,/\bmodel\b|fashion|designer/,/\bmodel\b|fashion designer/],[/\b(dancers?|dances?|dancing)\b/,/dancer/,/dancer/],
 [/\b(activists?|civil rights|humanitarian)\b/,/activist|civil rights|abolitionist|humanitarian/,/activist|human rights|abolitionist/],
 [/\b(astronauts?|space|explorers?|pilots?|aviators?|navigator)\b/,/astronaut|explorer|aviator|navigator|pilot/,/astronaut|explorer|aviator|aircraft pilot|navigator/],
 [/\b(military|soldiers?|generals?|army|war|warriors?|conquerors?)\b/,/military|\bgeneral\b|commander|conqueror|emperor|soldier|khan/,/military|soldier|officer|commander/],
 [/\b(religio(n|us)|popes?|saints?|nuns?|priests?|church)\b/,/pope|saint|nun|catholic|minister/,/priest|nun|religious|pope|pastor|missionary/],
 [/\b(magicians?|teachers?|doctors?|lawyers?|nurses?)\b/,/magician|teacher|doctor|lawyer|nurse/,/magician|teacher|physician|lawyer|nurse/],
];
const AWARDS=[[/\b(oscars?|academy awards?)\b/,/academy award winners|academy award.*winners|best (actor|actress|director).*academy award|academy award.*recipients/],[/\bgrammys?\b/,/grammy (lifetime achievement )?award winners|grammy award/],[/\bemmys?\b/,/emmy award winners|emmy/],[/\bnobel\b/,/nobel (laureates|peace prize|prize)/],[/\b(gold medals?|olympic gold)\b/,/olympic gold medal/],[/\b(olympics?|olympians?|olympic medals?|medals?)\b/,/olympic/],[/\bgolden globes?\b/,/golden globe/],[/\btonys?\b/,/tony award/]];
const STOP=new Set('a an the is are was were be been being am do does did has have had can could will would should may might must he she they it you his her hers their your him them this that person who what when where why how of in on at to for from with by about as and or but if ever famous known well really very most mainly mostly someone somebody celebrity still currently today now alive one any some part made make makes did got get like more than over under live lives lived come came up out off go goes went their best known main popular actually also there be'.split(' '));
const yes=(b,soft)=>({a:b?(soft?'Probably yes':'Yes'):(soft?'Probably no':'No')});
const FREE=m=>({free:m});
const TQ_REFUSE=/ (?:crimes?|criminal(?:s|ity)?|felon(?:y|ies|ious)?|misdemeanor(?:s)?|convict(?:ed|ion|ions|s)?|indict(?:ed|ment|ments)?|guilty|plea(?:d|ded)?|lawsuit(?:s)?|sued|on trial|criminal trial|charged with|offender(?:s)?|rob(?:bed|bery|ber|bers|s|bing)?|thief|thieves|theft|burglar(?:y|ized|s)?|shoplift(?:ed|ing|er)?|steal(?:ing)? (?:a|the|money|cars?)|stole (?:a|the|money|cars?)|fraud(?:ster)?|embezzl(?:e|ed|ement|ing)|scam(?:med|mer|mers|s)?|ponzi|bribe(?:d|ry|s)?|corrupt(?:ion)?|tax(?:es)? (?:evasion|fraud|trouble|lien|owed)|forger(?:y|ies)?|kidnap(?:ped|per|ping|s)?|extort(?:ed|ion)?|arson(?:ist)?|smuggl(?:e|ed|er|ing)|traffick(?:ed|er|ers|ing)?|extradit(?:ed|ion)?|fugitive(?:s)?|outlaw(?:s)?|mafia|gangster(?:s)?|terror(?:ist|ism|ists)?|espionage|treason|perjury|manslaughter|homicide|hit and run|vandal(?:ism|ized)?|dui|dwi|drunk driv(?:ing|er)|drive drunk|arrest(?:ed|s|ing)?|handcuff(?:ed)?|detain(?:ed)?|mugshot(?:s)?|police|fbi|bail|parole|probation|sentenced to|prison(?:s|er|ers)?|jail(?:ed|s)?|incarcerat(?:ed|ion)|imprison(?:ed|ment)?|locked up|behind bars|inmate(?:s)?|penitentiary|death row|solitary confinement|murder(?:ed|er|ers|s|ing)?|kill(?:ed|er|ers|ing|s)?|stab(?:bed|bing|ber|s)?|assault(?:ed|s|ing)?|violen(?:t|ce)|shoot(?:er|ers|ing|ings)?|shot (?:someone|a|him|her|them|people|at)|gun(?:ned|man|men)|bomb(?:ed|er|ers|ing|ings)?|massacre(?:d|s)?|tortur(?:e|ed|er|ing)?|rape(?:d|ist|ists|s)?|molest(?:ed|er|ing)?|harass(?:ed|ment|er|ing)?|stalk(?:ed|er|ing)?|beat(?:en)? (?:up|someone|people|his|her|their)|brawl(?:s)?|war crime(?:s)?|abus(?:e|ed|er|ers|es|ive|ing)|bull(?:y|ied|ying)|mistreat(?:ed|ment)?|groom(?:ed|ing)?|predator(?:s)?|restraining order|drugs?|cocaine|heroin|meth(?:amphetamine)?|marijuana|weed|cannabis|opioid(?:s)?|fentanyl|lsd|ecstasy|mdma|xanax|ketamine|steroid(?:s)?|doping|narcotic(?:s)?|cartel|drug dealer|crack|overdos(?:e|ed|es|ing)|od|rehab(?:ilitation)?|sober|sobriety|alcohol(?:ic|ism)?|drunk(?:en|ard)?|booze|binge drink(?:ing)?|substance(?:s)?|addict(?:ed|ion|ions|s)?|withdrawal|relaps(?:e|ed|es|ing)|gambl(?:e|ed|er|ing) (?:problem|addiction|away)|intervention|health|sick(?:ness)?|ill(?:ness|nesses)?|diseas(?:e|es)?|cancer|tumou?r(?:s)?|hiv|aids|covid|coronavirus|stroke(?:s)?|heart attack(?:s)?|heart disease|diabetes|asthma|allerg(?:y|ic|ies)|epilep(?:sy|tic)|parkinson(?:s)?|alzheimer(?:s)?|dementia|autis(?:m|tic)|adhd|bipolar|depress(?:ed|ion|ive)|anxi(?:ety|ous)|schizophreni(?:a|c)|ptsd|ocd|eating disorder|anorexi(?:a|c)|bulimi(?:a|c)|mental (?:health|illness|disorder)|psychiatric|therap(?:y|ist)|suicid(?:e|al|es)?|self harm|hospital(?:ized|s)?|surger(?:y|ies)|injur(?:y|ed|ies)|disab(?:led|ility|ilities)|handicap(?:ped)?|blind(?:ness)?|deaf(?:ness)?|wheelchair|paralyz(?:ed|is)|coma|pregnan(?:t|cy)|miscarriag(?:e|es)|abort(?:ion|ed)?|infertility|diagnos(?:ed|is)|medical|medication(?:s)?|meds|symptom(?:s)?|syndrome|infection(?:s)?|virus(?:es)?|disorder(?:s)?|dying of|die of|cause of death|affair(?:s)?|cheat(?:ed|er|ers|ing)?|infidelit(?:y|ies)|unfaithful|mistress|secret lover|adulter(?:y|er|ess)?|fling|hook ?up|one night stand|slept with|sleep with|secret relationship|love child|illegitimate child|paternity|sex ?tape|sexual(?:ly)?|nude(?:s)?|naked|onlyfans|porn(?:ography|star)?|prostitut(?:e|ion)|scandal(?:s|ous)?|controvers(?:y|ial|ies)|allegation(?:s)?|accus(?:ed|ation|ations)?|misconduct|cover ?up|impeach(?:ed|ment)?|disgraced|blacklisted|boycott(?:ed)?|rumou?r(?:s|ed)?|cancelled|canceled|bankrupt(?:cy|cies)?|debt(?:s)?|penniless|poverty|homeless(?:ness)?|evict(?:ed|ion)?|foreclos(?:ed|ure)|repossess(?:ed)?|irs|audit(?:ed)?|financial (?:trouble|problems?|ruin|crisis|struggles?)|money trouble(?:s)?|lost (?:all )?(?:his|her|their|the) money|(?:is|are|was|were) (?:he|she|they|it) broke|insolvent|insolvency|welfare|food stamps|owe(?:d|s)? (?:money|taxes)|epstein|weinstein) /;
function tqAnswer(F,raw){
  const q=' '+tqNorm(raw.replace(/(\d)\.(\d{1,2})\s*(m|meters?)\b/gi,'$1 $2 $3').replace(/(\d)'(\d*)/g,'$1 $2').replace(/(\d)"/g,'$1 ').replace(/[-\/]/g,' ').replace(/u\.s\.(a\.)?/gi,'usa'))+' ',has=r=>r.test(q),now=new Date(),main=F.desc+' . '+F.first,occ=F.occ.join(' ; ')+' ; '+F.sport.join(' ; ');
  if(q.trim().length<2)return FREE('Type a question first.');
  if(tqIsName(raw,F.name))return {guess:true,right:true};
  if(/^ (is it|is this|are you|is he|is she|is the person|it is|its|my guess is) /.test(q)){const g=q.trim().replace(/^(is it|is this|are you|is he|is she|is the person|it is|its|my guess is) /,'');if(PEOPLE.some(p=>tqIsName(g,p.n)))return {guess:true,right:false}}
  if(has(TQ_REFUSE))return FREE('I can\'t tell that one. It was free.');
  if(has(/^ (who|what|when|where|why|how|which) /))return FREE('Ask something with a yes or no answer. That one was free.');
  if(has(/ (not|isnt|arent|wasnt|never|didnt|hasnt) /))return FREE('Ask it without "not" so the answer is clear. That one was free.');
  if(has(/ (fictional|made up|a character|cartoon|animated) /)&&!has(/ (movie|film|show|voice|create|made|write) /))return yes(false);
  if(has(/ (real|human|a real person) /)&&!has(/ real (madrid|estate) /))return yes(true);
  const inL=(m=>m&&m)(q.match(/ (first|last|full)?\s*name .*?(?:start|begin|starts|begins)s? (?:with )?(?:the )?(?:letter )?(?:an? )?([a-z]) /));
  if(inL){const w=tqNorm(F.name).split(' ').filter(x=>!/^(jr|the)$/.test(x));return yes((inL[1]==='last'?w.at(-1):w[0])[0]===inL[2])}
  if(has(/ (go by|known by|have|use) (just )?(one|a single|only one) name | one word name | stage name /))return has(/ stage name /)?FREE('I can\'t tell that one. It was free.'):yes(tqNorm(F.name).split(' ').length===1);
  if(has(/ (male|man|men|guy|boy|dude|gentleman) /)&&has(/ (female|woman|women|girl|lady|gal) /))return FREE('Ask about one thing at a time. That one was free.');
  if(has(/ (male|man|men|guy|boy|dude|gentleman) /))return yes(F.male);
  if(has(/ (female|woman|women|girl|lady|gal) /)&&!has(/ first lady /))return yes(F.female);
  const wd=' '+q.trim()+' ';
  if(has(/ (dead|died|passed away|deceased|no longer alive) /)&&!has(/ (before|after|in) (the )?\d/)&&!has(/ (shot|murder|assassin|kill|young|crash|accident|suicide) /))return yes(!F.alive);
  if((has(/ (alive|living|still here|still around) /)&&!has(/ (before|after|in|during) (the )?\d/))||has(/^ (is|are) (he|she|they) still with us /))return yes(F.alive);
  if(has(/ (assassinated|murdered|killed|shot|executed) /))return yes(/assassinat|murdered|executed|killed in|deaths by firearm|deaths by stabbing|aviation accidents|road incident/.test(F.catText)&&!F.alive);
  // dates and ages
  const endY=F.died?F.died.y:now.getFullYear(),endM=F.died?F.died.m:now.getMonth()+1,endD=F.died?F.died.d:now.getDate();
  const age=F.by==null?null:(endY-F.by-((endM&&F.born.m&&(endM<F.born.m||(endM===F.born.m&&endD<F.born.d)))?1:0));
  let m;
  if(has(/ (born|birth|birthday) /)&&F.by!=null){
    const mon='january february march april may june july august september october november december'.split(' ').findIndex(x=>q.includes(' '+x+' '));
    if(mon>=0)return yes(F.born.m===mon+1);
    if(m=q.match(/ between (\d{4}) and (\d{4}) /))return yes(F.by>=+m[1]&&F.by<=+m[2]);
    if(m=q.match(/ (before|after|since) (?:the )?(\d{3,4})s? /))return yes(m[1]==='before'?F.by<+m[2]:F.by>=+m[2]+(m[1]==='after'&&!/s $/.test(m[0])?1:0));
    if(m=q.match(/ (\d{4})s /))return yes(F.by>=+m[1]&&F.by<+m[1]+(+m[1]%100?10:100));
    if(m=q.match(/ (?:the )?(\d)0s /))return yes(F.by>=1900+m[1]*10&&F.by<1910+m[1]*10);
    if(m=q.match(/ in (\d{4}) /))return yes(F.by===+m[1]);
  }
  if((m=q.match(/ (\d{1,2})(?:st|nd|rd|th) century /))&&F.by!=null){const c=+m[1],s=(c-1)*100,e=c*100;return yes((F.dy??now.getFullYear())>=s&&F.by<e)}
  if((m=q.match(/ (?:die|died|alive|live|lived|around|famous|exist)\b.* (before|after|in|during) (?:the )?(\d{3,4})s? /))&&F.by!=null){const y=+m[2],died=/ died? /.test(q);if(m[1]==='in'||m[1]==='during')return yes(died?F.dy===y:F.by<=y&&(F.dy??now.getFullYear())>=y);return yes(m[1]==='before'?(died?F.dy!=null&&F.dy<y:F.by<y):(died?F.dy!=null&&F.dy>y:(F.dy??9999)>y))}
  if((m=q.match(/ (over|older than|above|more than|at least|under|younger than|below|less than) (?:the age of )?(\d{1,3}) (?:years? old )?/))&&!has(/ (feet|foot|ft|inches?|in|cm|meters?|tall|kids|children|awards?|grammys?|oscars?|emmys?|tonys?|championships?|titles?|medals?|super ?bowls?|rings?|times|movies|million|billion|albums|letters|points|goals|hits|wins|songs|books|spouses?|wives|husbands|pounds|lbs|percent|ago|dollars|years? ago) /)&&age!=null)return yes(/under|younger|below|less/.test(m[1])?age<+m[2]:/least/.test(m[1])?age>=+m[2]:age>+m[2]);
  if((m=q.match(/ in (?:his|her|their|your)(?: early| mid| late)? (\d)0s /))&&age!=null)return F.alive?yes(Math.floor(age/10)===+m[1]):yes(false);
  if((m=q.match(/ (\d{1,3}) years old /))&&age!=null)return yes(F.alive&&age===+m[1]);
  if(has(/^ (is|are|was) (he|she|they|it|this person|the person)? ?(really |very )?(old|young|elderly) /))return FREE('Give me a number, like "over 50". That one was free.');
  if(has(/ (historical|history|long time ago|ancient) /)&&!has(/ (art|natural) history /))return yes(F.by!=null&&(has(/ ancient /)?(F.dy??9999)<500:(F.dy??9999)<1970));
  // height
  if(has(/ (tall|taller|short|shorter|height|feet|foot|ft|cm|centimeters?|inches?) /)){const cmM=q.match(/ (\d{3}) ?(?:cm|centimeters?) /),mM=q.match(/ (\d)(?: (\d{1,2}))? ?(?:meters?|m) /),ftUnit=q.match(/ (\d)(?: ?(?:feet|foot|ft))(?: ?(\d{1,2}))? /),inM=!ftUnit&&q.match(/ (\d{2,3}) ?(?:inches?|in) /),ftM=ftUnit||q.match(/ (\d)(?: ?(\d{1,2}))? /);const c=cmM?+cmM[1]:mM?(+mM[1])*100+(mM[2]?+mM[2]*(mM[2].length===1?10:1):0):inM?(+inM[1])*2.54:ftM?(+ftM[1])*30.48+(+(ftM[2]||0))*2.54:null;if(c==null)return FREE('Give me a height, like "taller than 6 feet". That one was free.');if(!F.cm)return FREE('I couldn\'t find their height. That one was free.');return yes(has(/ (short|shorter|under|less) /)?F.cm<c-.5:F.cm>c+.5)}
  // family
  if(has(/ (married|wife|husband|spouse|divorced) /)&&!has(/ (who|to) [a-z]+ /)){if(has(/ divorced /))return yes(/divorce/.test(F.text));return F.spouses?(has(/^ (was|were|has|have|did) |ever/)||!F.alive?yes(true):yes(/\bmarried\b/.test(F.text),true)):yes(false)}
  if(has(/ (kids?|children|child|parent|father|mother|dad|mom) /)&&has(/ (has|have|had|a|any) /)&&!has(/ (star|teresa|show|song|book) | child (actor|actress|star|prodigy) | (his|her|their) (father|mother|dad|mom) /))return yes(F.kids>0);
  // awards
  for(const [r,c] of AWARDS)if(has(r)){const hit=F.cats.some(x=>c.test(x));const t=r.source.includes('oscar')?/(won|winning|received|win|earned)[^.]{0,80}academy award/.test(F.text):false;return yes(hit||t)}
  if(has(/ (championships?|champion|rings?|titles?) /)&&!has(/ wedding /))return yes(/champion/.test(F.catText)||/(nba|super bowl|world series|world cup|wnba) champion|super bowl mvp|grand slam|won the [^.]{0,40}(championship|world cup|super bowl)/.test(F.text),true);
  if(has(/ super ?bowl /))return yes(/super bowl/.test(F.catText)||/(won|winning|super bowl (champion|mvp))[^.]{0,30}super bowl|super bowl (champion|mvp)/.test(F.text),true);
  if(has(/ (billionaire|billionaires) /))return yes(/billionaire/.test(F.catText));
  if(has(/ (rich|wealthy|millionaire) /))return yes(/billionaire|millionaire/.test(F.catText)||/net worth|wealthiest|richest/.test(F.text),true);
  // places
  const says=w=>q.includes(' '+w+' ');
  for(const c of Object.keys(CONT))if(says(c)||says({europe:'european',asia:'asian',africa:'african'}[c]||'~'))if(!says('african american'))return natAns(F,CONT[c]);
  if(says('african american')||has(/^ (is|are|was) (he|she|they|this person)? ?(black) /)){return /african[- ]american|black british|black /.test(F.catText)?yes(true):CONT.africa.some(a=>isNat(F,a))?FREE('I can\'t tell that one. It was free.'):yes(false,true)}
  if(has(/^ (is|are|was) (he|she|they|this person)? ?(white|blonde?|bald|ugly|hot|attractive|pretty|handsome|gay|straight|brunette|religious|muslim|christian|jewish) /))return FREE('I can\'t tell that one. It was free.');
  if(!has(/ (football|revolution|idol|got talent) /)||has(/^ (is|are|was|were) (he|she|they) (american|from) /)){
    const born=has(/ (born|from|citizen|live|lives|nationality|raised|grew up) /);
    for(const a of Object.keys(NAT))if(says(a)&&!JOBS.some(j=>j[0].test(q)&&!/^ (is|are|was|were) /.test(q)))if(!(a==='american'&&says('african american'))){const job=JOBS.find(j=>j[0].test(q)&&!/business|politic/.test(j[0].source));return job?yes(isNat(F,a)&&(job[1].test(F.desc+' . '+F.first)||job[2].test(occ))):natAns(F,[a])}
    for(const c of Object.keys(CTRY).sort((x,y)=>y.length-x.length))if(says(c)&&(born||c.length>2))if(!has(/ president /)&&!(c==='us'&&!born))return natAns(F,[CTRY[c]]);
    if(m=q.match(/ (?:born in|from|raised in|grew up in|grow up in) (?:the )?([a-z ]+?) (?:originally )?$/)){const p=m[1].replace(/ (city|state)$/,'');return yes(F.place.some(x=>x.includes(p))||new RegExp('(people|musicians|singers|actors|actresses|male .*|female .*|players|rappers|sportspeople|politicians) from (the )?([a-z ]+, )?'+p).test(F.catText)||new RegExp('born [^.]{0,60}in [^.]{0,40}\\b'+p+'\\b').test(F.text))}
  }
  if(has(/ (first lady) /))return yes(/first lady/.test(main));
  if(has(/ (famous|celebrity|well known) /)&&q.trim().split(' ').length<5)return yes(true);
  // what they're known for
  if(has(/ (entertain(er|ers|ment)?|showbiz|show business) /))return yes(/sing|rapper|actor|actress|comedian|musician|host|entertainer|filmmaker|media personality|youtuber/.test(main));
  if(has(/ retired /))return yes(F.alive&&/former|retired/.test(F.desc+F.lead));
  const extra=q.split(' ').filter(w=>w&&!STOP.has(w));
  const job=JOBS.find(j=>j[0].test(q));
  if(job&&extra.length<=3+(q.match(job[0])[0].split(' ').length-1)){
    const left=extra.filter(w=>!job[0].test(' '+w+' ')&&!/^(professional|pro|play|plays|played|player|players|star|stars|work|works|job|career|involved|industry|former|type|kind|usa|us|had|been|an|on|talk|show|tv|team|professionally|won|famous|living|field|related|world|states|united)$/.test(w));
    if(!left.length)return job[1].test(F.desc)||job[1].test(F.first)?yes(true):job[2].test(occ)?{a:'Sort of'}:yes(false);
  }
  // anything else: look for it in the person's Wikipedia article
  const k=extra.filter(w=>w.length>2||/^\d+$/.test(w));
  if(!k.length)return FREE('I didn\'t understand that. Try it another way. It was free.');
  const stem=w=>w.length>5?w.replace(/(ing|ed|ers?|es|s)$/,''):w.replace(/s$/,''),cnt=w=>(F.text.match(new RegExp('\\b'+stem(w)+'[a-z]{0,4}\\b','g'))||[]).length+(F.catText.match(new RegExp('\\b'+stem(w)+'[a-z]{0,4}\\b','g'))||[]).length*2;
  const generic=/^(play|plays|played|star|starred|work|worked|create|created|won|win|movie|film|show|song|sing|sang|team|voice|known|write|wrote|invent|found|founded|role|attend|attended|went|school|date|dated|big|famous|own|owns|owned|run|runs|ran|start|started|build|built|lead|leads|led|cut)$/,key=k.filter(w=>!generic.test(w)),use=key.length?key:k,phrase=use.join(' ');
  const rx=use.map(w=>new RegExp('\\b'+stem(w)+(w.length>5?'[a-z]{0,4}':'(s|es|ed|ing)?')+'\\b')),hit=use.length>1?F.text.split(/[.\n]/).concat(F.cats).some(t=>rx.every(x=>x.test(t))):cnt(use[0])>1;
  return yes(hit,true);
}
async function tqFetch(title){
  const J=async u=>{const r=await fetch(u,{signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error(r.status);return r.json()},W='https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&redirects=1&prop=extracts|categories|pageprops|description&explaintext=1&cllimit=max&clshow=!hidden&titles=',D='https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&formatversion=2&origin=*&';
  const pg=(await J(W+encodeURIComponent(title))).query.pages[0],id=pg.pageprops?.wikibase_item;if(!id||!pg.extract)throw Error('none');
  const e=(await J(D+'props=claims&ids='+id)).entities[id],ids=tqIds(e),L={};
  for(let i=0;i<ids.length;i+=50){const x=(await J(D+'props=labels&languages=en&ids='+ids.slice(i,i+50).join('|'))).entities;for(const q in x)L[q]=x[q].labels?.en?.value||''}
  return {pg,e,L};
}

// ---- Exploding Kittens rules. Every change to a game goes through these functions; deck[0] is the top card.
const EKC={boom:['Exploding Kitten','Defuse it or you\'re out.'],hole:['Imploding Kitten','Nothing stops it once it\'s face up.'],unplug:['Defuse','Saves you from an Exploding Kitten.'],push:['Attack','End your turn without drawing. The next player takes 2 turns.'],aim:['Targeted Attack','Like Attack, but you pick who.'],skip:['Skip','End one turn without drawing.'],flip:['Reverse','Reverse the order and end one turn without drawing.'],crumb:['Draw from the Bottom','Draw from the bottom of the deck.'],borrow:['Favor','Someone has to give you a card. They choose which.'],blend:['Shuffle','Shuffle the deck.'],peek:['See the Future','See the top 3 cards.'],rig:['Alter the Future','See the top 3 cards and reorder them.'],nuh:['Nope','Cancel a card someone just played.'],spork:['Tacocat','Play 2 matching to steal a card.'],whisk:['Cattermelon','Play 2 matching to steal a card.'],ladle:['Hairy Potato Cat','Play 2 matching to steal a card.'],tongs:['Beard Cat','Play 2 matching to steal a card.'],grater:['Rainbow-Ralphing Cat','Play 2 matching to steal a card.'],tape:['Feral Cat','Matches any cat card.']};
const EKU=['spork','whisk','ladle','tongs','grater'],EKA=['push','aim','skip','flip','crumb','borrow','blend','peek','rig'];
const EKBASE={push:4,borrow:4,nuh:5,blend:4,skip:4,peek:5,spork:4,whisk:4,ladle:4,tongs:4,grater:4},EKEXP={flip:4,crumb:4,tape:4,rig:4,aim:3};
const ekRand=n=>{const x=new Uint32Array(1),m=Math.floor(2**32/n)*n;do crypto.getRandomValues(x);while(x[0]>=m);return x[0]%n};
const ekShuffle=(a,R)=>{for(let i=a.length-1;i>0;i--){const k=R(i+1);[a[i],a[k]]=[a[k],a[i]]}return a};
// what a set of cards does when played together, or null
function ekCombo(t){
  if(t.some(x=>!EKC[x]||x==='boom'||x==='hole'))return null;
  const set=new Set(t);
  if(t.length===1)return EKA.includes(t[0])?t[0]:null;
  if(t.length===2||t.length===3){const u=new Set(t.filter(x=>x!=='tape'));if(set.size===1||(t.every(x=>x==='tape'||EKU.includes(x))&&u.size<2))return t.length===2?'pair':'triple'}
  return t.length===5&&set.size===5?'five':null;
}
const ekNeedsTarget=c=>['aim','borrow','pair','triple'].includes(c);
const ekAlive=G=>G.players.map((p,i)=>p.out?-1:i).filter(i=>i>=0);
const ekLog=(G,s)=>{G.log.push(s);if(G.log.length>40)G.log.shift()};
function ekDeal(G,R){
  const n=G.players.length;let id=0;const mk=(t,c)=>Array.from({length:c},()=>({id:++id,t})),of=o=>Object.entries(o).flatMap(([t,c])=>mk(t,c));
  let deck=ekShuffle([...of(EKBASE),...(G.exp?of(EKEXP):[])],R);const un=mk('unplug',6);
  for(const p of G.players){p.out=false;p.view=null;p.msg='';p.hand=[un.pop(),...deck.splice(0,7)]}
  deck.push(...un.splice(0,n<4?2:6),...mk('boom',G.exp?Math.max(1,n-2):n-1),...(G.exp?mk('hole',1):[]));
  Object.assign(G,{phase:'play',deck:ekShuffle(deck,R),discard:[],dir:1,cur:R(n),turns:1,attacked:false,pend:null,held:null,log:[],win:null,n:(G.n||0)+1,pid:0});
  ekLog(G,G.players[G.cur].name+' goes first');
}
function ekNext(G,from){let i=from;do i=(i+G.dir+G.players.length)%G.players.length;while(G.players[i].out);return i}
function ekStart(G,i,turns,att){G.cur=i;G.turns=turns;G.attacked=att}
function ekEnd(G){G.players[G.cur].view=null;if(--G.turns<1)ekStart(G,ekNext(G,G.cur),1,false)}
function ekHit(G,t){G.players[G.cur].view=null;ekStart(G,t,(G.attacked?G.turns:0)+2,true)}
function ekDie(G,i,why){
  const p=G.players[i];p.out=true;p.view=null;G.discard.push(...p.hand);p.hand=[];G.held=null;G.pend=null;ekLog(G,p.name+(why==='hole'?' drew the Imploding Kitten':' went kaboom'));
  const a=ekAlive(G);if(a.length===1){G.phase='over';G.win=a[0];ekLog(G,G.players[a[0]].name+' wins')}else ekStart(G,ekNext(G,i),1,false);
}
function ekDraw(G,bottom){
  const i=G.cur,p=G.players[i],c=bottom?G.deck.pop():G.deck.shift();if(!c)return;p.msg='';
  if(c.t==='boom'){if(p.hand.some(x=>x.t==='unplug')){G.held=c;G.pend={k:'boom',by:i};ekLog(G,p.name+' drew an Exploding Kitten!')}else ekDie(G,i,'boom')}
  else if(c.t==='hole'){if(c.up)ekDie(G,i,'hole');else{c.up=true;G.held=c;G.pend={k:'put',by:i,t:'hole'};ekLog(G,p.name+' found the Imploding Kitten and puts it back face up')}}
  else{p.hand.push(c);p.msg='You drew '+EKC[c.t][0];ekLog(G,p.name+' drew a card'+(bottom?' from the bottom':''));ekEnd(G)}
}
function ekTake(G,from,to,c){const f=G.players[from],t=G.players[to];f.hand=f.hand.filter(x=>x!==c);t.hand.push(c);t.msg='You got '+EKC[c.t][0]+' from '+f.name;f.msg=t.name+' took your '+EKC[c.t][0]}
function ekResolve(G,R){
  const d=G.pend;if(d?.k!=='play')return false;G.pend=null;G.n++;const p=G.players[d.by],t=G.players[d.target];
  if(d.no%2){ekLog(G,d.label+' was canceled');return true}
  switch(d.c){
    case'skip':ekEnd(G);break;
    case'flip':G.dir*=-1;ekEnd(G);break;
    case'push':ekHit(G,ekNext(G,d.by));break;
    case'aim':ekHit(G,d.target);break;
    case'crumb':if(G.deck.length)ekDraw(G,true);break;
    case'blend':ekShuffle(G.deck,R);p.view=null;break;
    case'peek':p.view=G.deck.slice(0,3).map(c=>c.t);break;
    case'rig':G.pend={k:'rig',by:d.by};break;
    case'borrow':if(t.hand.length)G.pend={k:'give',by:d.target,to:d.by};break;
    case'pair':if(t.hand.length){ekTake(G,d.target,d.by,t.hand[R(t.hand.length)]);ekLog(G,p.name+' stole a card from '+t.name)}break;
    case'triple':{const c=t.hand.find(x=>x.t===d.want);if(c){ekTake(G,d.target,d.by,c);ekLog(G,p.name+' took '+EKC[d.want][0]+' from '+t.name)}else{p.msg=t.name+' didn\'t have it';ekLog(G,t.name+' didn\'t have '+EKC[d.want][0])}break}
    case'five':{const c=G.discard.find(x=>x.id===d.pick);if(c){G.discard=G.discard.filter(x=>x!==c);p.hand.push(c);p.msg='You got '+EKC[c.t][0];ekLog(G,p.name+' took '+EKC[c.t][0]+' from the discards')}break}
  }
  return true;
}
// one move from one player; returns true only if it was legal and happened
function ekAct(G,s,m,R){
  const p=G.players[s],d=G.pend;if(G.phase!=='play'||!p||p.out)return false;
  const done=()=>{G.n++;return true};
  if(m.a==='nuh'){
    const c=p.hand.find(x=>x.t==='nuh');if(d?.k!=='play'||!c||m.pid!==d.id)return false;
    p.hand=p.hand.filter(x=>x!==c);G.discard.push(c);d.no++;d.last=s;d.id=++G.pid;ekLog(G,p.name+' said Nope');return done();
  }
  if(m.a==='unplug'){const c=p.hand.find(x=>x.t==='unplug');if(d?.k!=='boom'||d.by!==s||!c)return false;p.hand=p.hand.filter(x=>x!==c);G.discard.push(c);G.pend={k:'put',by:s,t:'boom'};ekLog(G,p.name+' defused it');return done()}
  if(m.a==='put'){if(d?.k!=='put'||d.by!==s||!Number.isInteger(m.pos)||m.pos<0||m.pos>G.deck.length)return false;G.deck.splice(m.pos,0,G.held);G.held=null;G.pend=null;ekLog(G,p.name+' put it back in the deck');ekEnd(G);return done()}
  if(m.a==='give'){const c=p.hand.find(x=>x.id===m.id);if(d?.k!=='give'||d.by!==s||!c)return false;G.pend=null;ekTake(G,s,d.to,c);p.msg='You gave away '+EKC[c.t][0];ekLog(G,p.name+' gave '+G.players[d.to].name+' a card');return done()}
  if(m.a==='rig'){const top=G.deck.slice(0,3);if(d?.k!=='rig'||d.by!==s||!Array.isArray(m.order)||m.order.length!==top.length||new Set(m.order).size!==top.length||!m.order.every(x=>top.some(c=>c.id===x)))return false;G.deck.splice(0,top.length,...m.order.map(x=>top.find(c=>c.id===x)));p.view=G.deck.slice(0,3).map(c=>c.t);G.pend=null;ekLog(G,p.name+' reordered the top cards');return done()}
  if(d||s!==G.cur)return false;
  if(m.a==='draw'){if(!G.deck.length)return false;ekDraw(G,false);return done()}
  if(m.a==='play'){
    if(!Array.isArray(m.ids)||new Set(m.ids).size!==m.ids.length)return false;
    const cs=m.ids.map(x=>p.hand.find(c=>c.id===x));if(cs.some(c=>!c))return false;
    const c=ekCombo(cs.map(x=>x.t));if(!c)return false;const t=G.players[m.target];
    if(ekNeedsTarget(c)&&(!Number.isInteger(m.target)||!t||t.out||m.target===s||(c!=='aim'&&!t.hand.length)))return false;
    if(c==='triple'&&(!EKC[m.want]||m.want==='boom'||m.want==='hole'))return false;
    if(c==='five'&&!G.discard.some(x=>x.id===m.pick))return false;
    p.hand=p.hand.filter(x=>!cs.includes(x));G.discard.push(...cs);p.msg='';
    const nm=c==='pair'?'a matching pair':c==='triple'?'three of a kind':c==='five'?'five different cards':EKC[c][0],label=nm+(ekNeedsTarget(c)?' on '+t.name:'')+(c==='triple'?', asking for '+EKC[m.want][0]:'');
    G.pend={k:'play',id:++G.pid,by:s,c,target:ekNeedsTarget(c)?m.target:null,want:m.want,pick:m.pick,no:0,last:s,label:p.name+'\'s '+nm,say:p.name+' played '+label};ekLog(G,G.pend.say);return done();
  }
  return false;
}
// when someone runs out of time
function ekTimeout(G,R){
  const d=G.pend;if(G.phase!=='play')return false;
  if(!d)return ekAct(G,G.cur,{a:'draw'},R);
  if(d.k==='play')return ekResolve(G,R);
  if(d.k==='boom')return ekAct(G,d.by,{a:'unplug'},R);
  if(d.k==='put')return ekAct(G,d.by,{a:'put',pos:R(G.deck.length+1)},R);
  if(d.k==='give'){const h=G.players[d.by].hand;if(!h.length){G.pend=null;G.n++;return true}return ekAct(G,d.by,{a:'give',id:h[R(h.length)].id},R)}
  if(d.k==='rig')return ekAct(G,d.by,{a:'rig',order:G.deck.slice(0,3).map(c=>c.id)},R);
}
const ekOdds=G=>G.deck.length?(G.deck[0].up?100:Math.round(100*G.deck.filter(c=>c.t==='boom'||c.up).length/G.deck.length)):0;

// ---- network: every message goes through several free public relays at once, encrypted end-to-end with AES-256-GCM; duplicates are dropped
const test=new URLSearchParams(location.search).get('relay');
const RELAYS=test&&/^(localhost|127\.0\.0\.1)$/.test(location.hostname)?[test]:['wss://mqtt.eclipseprojects.io:443/mqtt','wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt'];
const hasCrypto=()=>!!(globalThis.crypto&&crypto.subtle);
const b64uEnc=u=>{let s='';for(let i=0;i<u.length;i++)s+=String.fromCharCode(u[i]);return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
const b64uDec=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')+'==='.slice((s.length+3)%4)),c=>c.charCodeAt(0));
const mkKey=()=>b64uEnc(crypto.getRandomValues(new Uint8Array(32)));
const isKey=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{43}$/.test(s);
const keyCache=new Map(),topicCache=new Map();
function importKey(b64){
  let p=keyCache.get(b64);
  if(!p){p=crypto.subtle.importKey('raw',b64uDec(b64),'AES-GCM',false,['encrypt','decrypt']);keyCache.set(b64,p)}
  return p;
}
function topicOf(keyStr){
  let p=topicCache.get(keyStr);
  if(!p){p=crypto.subtle.digest('SHA-256',b64uDec(keyStr)).then(h=>b64uEnc(new Uint8Array(h).slice(0,16)));topicCache.set(keyStr,p)}
  return p;
}
async function seal(keyStr,obj){
  const k=await importKey(keyStr),iv=crypto.getRandomValues(new Uint8Array(12));
  const ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},k,new TextEncoder().encode(JSON.stringify(obj))));
  const out=new Uint8Array(12+ct.length);out.set(iv);out.set(ct,12);
  return b64uEnc(out);
}
async function openBox(keyStr,b64){
  if(typeof b64!=='string'||b64.length<40||b64.length>65536||!/^[A-Za-z0-9_-]+$/.test(b64))throw Error('fmt');
  const raw=b64uDec(b64);if(raw.length<29)throw Error('short');
  const k=await importKey(keyStr);
  const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:raw.slice(0,12)},k,raw.slice(12));
  return JSON.parse(new TextDecoder().decode(pt));
}
let conns=[], seen=new Set(), topicKeys=new Map();
const online=()=>conns.some(c=>c.connected);
async function syncSubs(getSubs,conn){
  const next=new Map();
  for(const {key,ch} of getSubs()){
    const tid=await topicOf(key);
    for(const c of [].concat(ch))next.set('jgn-7k2/'+tid+'/'+c,key);
  }
  const targets=conn?[conn]:conns;
  if(!conn){
    for(const t of topicKeys.keys())if(!next.has(t))for(const c of targets)if(c.connected)c.unsubscribe(t);
    topicKeys=next;
  }else{
    for(const [t,k] of next)topicKeys.set(t,k);
  }
  const add=[...next.keys()];
  if(add.length)for(const c of targets)if(c.connected)c.subscribe(add);
}
function connect(getSubs,onMsg,onChange){
  const subsFn=typeof getSubs==='function'?getSubs:()=>getSubs;
  if(!hasCrypto()){console.error('Encrypted multiplayer needs HTTPS or localhost.');return ()=>Promise.resolve()}
  conns=RELAYS.map(u=>{
    const c=mqtt.connect(u,{clientId:'jgn'+rid(14),keepalive:30,reconnectPeriod:3000,connectTimeout:9000,clean:true});
    c.on('connect',async()=>{try{await syncSubs(subsFn,c)}catch(e){console.error(e)}onChange()});
    c.on('close',onChange);c.on('error',()=>{});
    c.on('message',async(t,b)=>{const key=topicKeys.get(t);if(!key)return;try{const m=await openBox(key,b.toString());if(!m||typeof m!=='object'||!m.mid||seen.has(m.mid))return;seen.add(m.mid);if(seen.size>800)seen=new Set([...seen].slice(-300));onMsg(m,key)}catch{}});
    return c});
  return ()=>syncSubs(subsFn);
}
async function send(key,ch,m){
  if(!hasCrypto())return;
  try{const tid=await topicOf(key),s=await seal(key,{...m,mid:rid(10)});for(const c of conns)if(c.connected)c.publish('jgn-7k2/'+tid+'/'+ch,s)}catch(e){console.error(e)}
}
// replace the page but keep whatever somebody is typing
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
function paint(html){swap(app,html,true);announce()}
document.addEventListener('click',e=>{if(e.target.closest('[data-reload]'))location.reload()});
// Motion that explains a change. Skipped for anyone who asked their device for less of it.
const calm=matchMedia('(prefers-reduced-motion:reduce)');
const move=(el,frames,duration)=>{if(el&&!calm.matches)el.animate?.(frames,{duration,easing:'cubic-bezier(.16,1,.3,1)'})};
const bump=el=>move(el,[{scale:1},{scale:1.3,offset:.3},{scale:1}],450);
const qrOnly=(msg='Point your phone camera at the QR code on the host screen.')=>paint(`<div class="phone"><h1 data-say>Scan the QR code to join</h1><p data-say>${esc(msg)}</p><p><a href="#" style="color:var(--soft)">All games</a></p></div>`);
const jh=location.hash.match(/^#judge-([a-z0-9]{5})-([A-Za-z0-9_-]{43})$/);
const oldJudge=/^#judge-/i.test(location.hash)&&!jh;
const hash=location.hash.match(/^#j-([a-z0-9]{5})-([A-Za-z0-9_-]{43})$/);
const oldJ=/^#j(?:-|$)/i.test(location.hash)&&!hash;
const eh=location.hash.match(/^#e-([a-z0-9]{5})-([A-Za-z0-9_-]{43})$/);
const oldE=/^#e(?:-|$)/i.test(location.hash)&&!eh;
addEventListener('hashchange',()=>location.reload());
if(eh)setTimeout(()=>ephone(eh[1],eh[2]));else if(oldE)setTimeout(()=>ephone('',''));else if(location.hash==='#exploding-kittens')setTimeout(kittens);else if(location.hash==='#20-questions')twenty();else if(jh)judge(jh[1],jh[2]);else if(oldJudge)qrOnly('Scan the new judge QR code on the main screen.');else if(hash)phone(hash[1],hash[2]);else if(oldJ)phone('','');else if(location.hash==='#jeopardy')host();else launcher();

// ================= LAUNCHER =================
// Pinpoint's sign-in files, fetched quietly from the home page so Pinpoint opens faster.
// Keep the version and hashes the same as the tags at the top of geo.html.
const SIGNIN_FILES={'firebase-app':'sha384-NrhDU90dR0t0BAC63vjUyalYJ/J6FRCDAokRI/sdOtZhLRN1WEcs89wJvNNA6pH5','firebase-auth':'sha384-xTH1aju3EJA7GZEPuoYWOB07JmXqbgrlf+w6KhedvXtd9WOWeq5v6UU3eiZNit4t','firebase-firestore':'sha384-4Ah17aP/1tLUWc3CG6B2bKJBEEJqysssE3KyaPP72OGK3UiAHHRi+uVEZlK225cu'};
function warmPinpoint(){
  if(navigator.connection?.saveData)return;
  for(const [n,integrity] of Object.entries(SIGNIN_FILES))fetch(`https://www.gstatic.com/firebasejs/11.10.0/${n}.js`,{integrity,credentials:'omit',priority:'low'}).catch(()=>{});
}
function launcher(){
  document.title='Game Night';
  // The Jeopardy drawing: clue tiles on the left, team phones on the right, one of them buzzing in.
  const tile=(x,y,r,w,h,v,fs,c,lip)=>`<g transform="translate(${x} ${y}) rotate(${r} ${w/2} ${h/2})"><rect x="0" y="8" width="${w}" height="${h}" fill="#001d38"/><rect width="${w}" height="${h}" fill="${c}"/><rect y="${h-10}" width="${w}" height="10" fill="${lip}"/><text x="${w/2}" y="${h/2+fs*.31}" font-size="${fs}" fill="#001d38">$${v}</text></g>`;
  const ph=(x,y,r,c,lip,on)=>`<g transform="translate(${x} ${y}) rotate(${r} 56 100)"><rect y="7" width="112" height="200" rx="18" fill="#00121f"/><rect width="112" height="200" rx="18" fill="#001d38"/><rect x="8" y="8" width="96" height="184" rx="11" fill="${on?'#fff':'#003057'}"/><rect x="40" y="15" width="32" height="6" rx="3" fill="#001d38"/><circle cx="56" cy="112" r="38" fill="${lip}"/><circle cx="56" cy="${on?111:105}" r="38" fill="${c}"/><text x="56" y="${on?119:113}" font-size="23" fill="#001d38">BUZZ</text></g>`;
  const jeopSvg=`<svg class="jart" viewBox="0 -8 636 380" aria-hidden="true" font-family="Lilita One,sans-serif" text-anchor="middle">${tile(34,2,-10,170,106,200,48,'#b3a369','#8a7d4f')}${tile(92,256,7,170,106,600,48,'#b3a369','#8a7d4f')}${tile(8,105,-5,270,160,1000,80,'#eaaa00','#b88600')}${ph(312,148,-11,'#ff8672','#c75f4d')}${ph(512,148,11,'#64ccc9','#3f9996')}${ph(412,118,0,'#ffcd00','#c79f00',1)}<path d="M343 12h250v74H488l-20 20-20-20H343z" fill="#fff"/><text x="468" y="63" font-size="42" fill="#003057">What is…?</text></svg>`;
  const hcls=['y','n','y','h','n','y','y','w'];
  let hex='';for(let r=0;r<4;r++){hex+='<div class="hl">';for(let c=0;c<5;c++){const i=r*5+c;hex+=`<div class="hx ${hcls[i]||''}">${i===19?'?':i+1}</div>`}hex+='</div>'}
  const fan=['Nope','Skip','Attack','Favor','Defuse'].map((t,i)=>`<span class="fc fc${i}">${t}</span>`).join('');
  const geoSvg=`<svg class="geo-map" viewBox="0 0 220 78" aria-hidden="true"><path d="M0 19h220M0 39h220M0 59h220M44 0v78M88 0v78M132 0v78M176 0v78" stroke="#1c639e" stroke-width="1"/><path d="M22 24 38 16 62 20 56 36 42 42 28 34zM58 46 72 44 80 58 70 72 60 66zM104 18 144 14 166 26 158 38 122 36 106 28zM108 42 132 42 140 58 124 72 110 60zM168 50 196 50 202 66 178 68z" fill="#0d4778"/><path d="M52 28 118 30M72 56 118 30M178 56 118 30" stroke="#d6dbd4" stroke-width="2" stroke-dasharray="4 3"/><circle cx="52" cy="28" r="5" fill="#ff8672" stroke="#fff" stroke-width="2"/><circle cx="72" cy="56" r="5" fill="#64ccc9" stroke="#fff" stroke-width="2"/><circle cx="178" cy="56" r="5" fill="#ffcd00" stroke="#fff" stroke-width="2"/><circle cx="118" cy="30" r="7" fill="#eaaa00" stroke="#001d38" stroke-width="2.5"/></svg>`;
  const farSvg=`<svg class="geo-map far-map" viewBox="0 0 220 78" aria-hidden="true"><g fill="#fff"><circle cx="40" cy="14" r="1"/><circle cx="66" cy="66" r="1"/><circle cx="92" cy="20" r="1.4"/><circle cx="128" cy="68" r="1"/><circle cx="158" cy="12" r="1"/><circle cx="196" cy="62" r="1.4"/></g><path d="M14 58 C70 58 130 48 206 16" fill="none" stroke="#d6dbd4" stroke-width="2" stroke-dasharray="4 3"/><circle cx="14" cy="58" r="11" fill="#3a9bd9"/><circle cx="62" cy="56" r="5" fill="#e0663f"/><circle cx="104" cy="48" r="10" fill="#d9a066"/><ellipse cx="184" cy="26" rx="14" ry="4" transform="rotate(-18 184 26)" fill="none" stroke="#b3a369" stroke-width="2"/><circle cx="184" cy="26" r="8" fill="#e6c56b"/><g transform="translate(144 36) rotate(68) scale(.9) translate(-11 -15)"><path d="M7 21h8l-4 9z" fill="#ff8672"/><path d="M4 15 0 23l6-2zM18 15l4 8-6-2z" fill="#eaaa00"/><path d="M11 0c5 4 6 9 5 21H6C5 9 6 4 11 0z" fill="#fff"/><circle cx="11" cy="10" r="3" fill="#1c639e"/></g></svg>`;
  paint(`<div class="launch"><header class="site-head"><div class="brand"><h1>Game Night</h1><p class="byline">Created by Manav Desai</p></div></header><div class="games"><div class="games-left"><a class="g-jeop" href="#jeopardy">${jeopSvg}<div class="g-copy"><h2>Jeopardy</h2><p>Teams buzz in from their phones, with or without a judge.</p></div></a><div class="g-pair"><a class="g-geo" href="geo.html">${geoSvg}<div class="g-copy"><h2>Pinpoint</h2><p>Guess where in the world the view is. Solo or up to 12 players.</p></div></a><a class="g-geo g-far" href="far-out.html">${farSvg}<div class="g-copy"><h2>Far Out</h2><p>Any right answer scores. The rarest one flies furthest.</p></div></a></div></div><div class="games-side"><a class="g-tq" href="#20-questions"><div class="tq-art" aria-hidden="true">${hex}</div><div class="g-copy"><h2>20 Questions</h2><p>There's a mystery person. Ask yes or no, then guess who it is.</p></div></a><a class="g-ek" href="#exploding-kittens"><div class="ek-fan" aria-hidden="true">${fan}</div><div class="g-copy"><h2>Exploding Kittens</h2><p>Play cards, dodge exploding kittens, and beware the imploding kitten.</p></div></a></div></div><footer class="row launch-foot"><span class="note">To join a game, scan the QR code on the host screen.</span><a href="about.html" style="color:var(--soft)">About, privacy and credits</a></footer></div>`);
  if(document.readyState==='complete')warmPinpoint();else addEventListener('load',warmPinpoint,{once:true});
}

// ================= 20 QUESTIONS =================
function twenty(){
  document.title='20 Questions';
  if(window.askOldGame?.('tq-round',g=>!g.over,paint,twenty))return;
  window.keepGame?.(()=>'tq-round');
  let S=load('tq-round',null),F=null,busy='',note='',peek=false,rec=load('tq-rec',{w:0,p:0}),retryTimer=0,roundSeq=0;
  const rand=n=>crypto.getRandomValues(new Uint32Array(1))[0]%n;
  const J=async u=>{const r=await fetch(u,{signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error(r.status);return r.json()};
  // when every built-in name has been played, use last month's most-read people on Wikipedia
  async function more(used){
    const d=new Date();d.setDate(0);const l=(await J(`https://wikimedia.org/api/rest_v1/metrics/pageviews/top/en.wikipedia/all-access/${d.getFullYear()}/${String(d.getMonth()+1).padStart(2,'0')}/all-days`)).items[0].articles.map(x=>x.article.replace(/_/g,' ')).filter(t=>!/:|^Main Page|list of|deaths/i.test(t)&&!used.includes(t)).slice(0,600),out=[];
    for(let i=0;i<4&&out.length<8;i++){const pick=[];while(pick.length<40&&l.length)pick.push(l.splice(rand(l.length),1)[0]);const q=(await J('https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&prop=description&titles='+encodeURIComponent(pick.join('|')))).query.pages;for(const p of q)if(/\(born \d{4}|\(\d{4}[–-]\d{4}\)/.test(p.description||''))out.push({n:p.title.replace(/ \(.*/,''),t:p.title})}
    return out;
  }
  async function start(mode){
    if(busy)return;clearTimeout(retryTimer);const seq=++roundSeq;F=null;busy='Finding a mystery person…';note='';draw();
    const used=load('tq-used',[]);let pool=PEOPLE.filter(p=>!used.includes(p.t));
    try{if(!pool.length)pool=await more(used)}catch{}
    let got=null,nextF=null;
    for(let i=0;i<4&&pool.length&&!got;i++){const p=pool.splice(rand(pool.length),1)[0];if(mode==='us'){got=p;break}try{const d=await tqFetch(p.t);nextF=tqFacts(p.n,d.pg,d.e,d.L);got=p}catch{}}
    if(seq!==roundSeq)return;
    busy='';if(!got){note='Couldn\'t reach Wikipedia. Check the internet and try again.';return draw()}
    F=nextF;save('tq-used',[...used,got.t]);S={mode,n:got.n,t:got.t,log:[],over:null,set:mode!=='us'};peek=false;keep();
  }
  async function facts(){if(!S||S.over||S.mode==='us'||F)return;const seq=roundSeq,cur=S;busy='Loading…';draw();try{const d=await tqFetch(cur.t);if(seq!==roundSeq||S!==cur)return;F=tqFacts(cur.n,d.pg,d.e,d.L);note=''}catch{if(seq!==roundSeq||S!==cur)return;note='Couldn\'t reach Wikipedia. Trying again…';clearTimeout(retryTimer);retryTimer=setTimeout(facts,8000)}busy='';draw()}
  function keep(){save('tq-round',S);draw();$('q')?.focus()}
  function finish(win){S.over=win?'win':'lose';rec.p++;if(win)rec.w++;save('tq-rec',rec);note='';keep()}
  function push(q,a,g,win){S.log.push({q,a,g});note='';if($('q'))$('q').value='';if(win)finish(true);else if(S.log.length>19)finish(false);else keep()}
  function ask(guess){
    const inp=$('q');if(!inp||busy||!F)return;const t=inp.value.trim(),last=S.log.length===19;if(!t){note=guess||last?'Type your guess first.':'Type a question first.';return draw()}
    if(guess||last){const w=tqIsName(t,S.n);return push(t,w?'Correct':'No',true,w)}
    const r=tqAnswer(F,t);if(r.free){note=r.free;return draw()}
    if(r.guess)return push(t,r.right?'Correct':'No',true,r.right);
    push(t,r.a);
  }
  const cls=a=>/yes|Correct/i.test(a)?'yes':/no$/i.test(a)?'no':'half';
  function draw(){
    const L=S?.log||[],n=L.length;let h='';for(let r=0;r<4;r++){h+='<div class="line">';for(let c=0;c<5;c++){const i=r*5+c,x=L[i];h+=`<div class="hex ${x?cls(x.a):S&&!S.over&&i===n?'now':''}">${x?(x.a==='Sort of'?'~':x.a==='Correct'?'★':x.a.replace('Probably yes','Yes?').replace('Probably no','No?')):i===19?'Guess':i+1}</div>`}h+='</div>'}
    const modes=`<div class="row"><button class="main" data-m="web" ${busy?'disabled':''}>The game answers</button><button data-m="us" ${busy?'disabled':''}>One of us answers</button></div><p class="note">The game looks up its answers on Wikipedia and Wikidata. Or one person can see the name and answer for the group.</p>`;
    let p='';const last=n===19,prev=L[n-1];
    if(!S)p=`<h2>Who's the mystery person?</h2><p>Ask 19 yes-or-no questions. Turn 20 has to be your guess. You can guess early, but a wrong guess uses a turn.</p>${modes}<p data-say>${esc(busy||note)}</p>`;
    else if(S.over)p=`<p data-say="${S.over==='win'?'':`You didn't get it. It was ${esc(S.n)}`}">${S.over==='win'?'You got it in '+n+(n===1?' turn':' turns')+'!':'You didn\'t get it. It was'}</p><div class="say">${esc(S.n)}</div><h2>Play again</h2>${modes}<p data-say>${esc(busy||note)}</p>`;
    else if(!S.set)p=`<h2 data-say>Pick someone to answer</h2><p>Everyone else looks away.</p>${peek?`<div class="say" data-say>${esc(S.n)}</div><div class="row"><button class="main" data-go>Hide it and start</button></div>`:'<div class="row"><button class="main" data-peek>Show me the person</button></div>'}`;
    else{
      p=`<p class="note" data-say>${last?'Turn 20. Make your final guess.':`Turn ${n+1} of 20`}</p><div class="say" data-say="${!busy&&!peek&&prev?`Answer ${n}: ${esc(prev.a)}`:''}">${busy?esc(busy):peek?esc(S.n):prev?esc(prev.a)+(/^(Yes|No)$/.test(prev.a)?'!':''):'Ask away'}</div>`;
      if(S.mode==='us')p+=last?'<p>Say your guess out loud.</p><div class="row"><button class="main" data-h="Correct">They got it</button><button data-h="No" data-hg>They didn\'t</button></div>':`<div class="row">${['Yes','No','Sort of'].map(a=>`<button data-h="${a}">${a}</button>`).join('')}</div><div class="row"><button class="main" data-h="Correct">They guessed it</button><button data-h="No" data-hg>Wrong guess</button></div>`;
      else p+=`<form id="tf"><input id="q" maxlength="200" autocomplete="off" enterkeyhint="send" aria-label="${last?'Your final guess':'Your question'}" placeholder="${last?'Who is it?':'Are they alive?'}"><button class="main" ${busy||!F?'disabled':''}>${last?'Final guess':'Ask'}</button></form>`;
      p+=`<div class="row">${S.mode==='us'?`<button class="quiet" data-peek>${peek?'Hide the name':'Show the name'}</button>`:last?'':`<button class="quiet" data-g ${busy||!F?'disabled':''}>This is my guess</button>`}${S.mode==='us'&&n?'<button class="quiet" data-un>Undo</button>':''}<button class="quiet" data-up>Give up</button></div><p data-say>${esc(note)}</p>`;
    }
    if(L.length)p+=`<ol>${L.map((x,i)=>`<li><span class="note">${i+1}</span><span>${x.g?'Guess: ':''}${esc(x.q)}</span><b class="${cls(x.a)}">${esc(x.a)}</b></li>`).reverse().join('')}</ol>`;
    paint(`<div class="tq"><div class="row top"><h1>20 Questions</h1><div class="row"><span class="note">${rec.p?`Solved ${rec.w} of ${rec.p}`:''}</span><a href="#" style="color:var(--soft)">All games</a></div></div><div class="tqg"><div class="comb" aria-hidden="true">${h}</div><div class="tqp">${p}</div></div></div>`);
  }
  app.addEventListener('submit',e=>{e.preventDefault();ask(false)});
  app.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const d=b.dataset;
    if(d.m)start(d.m);
    else if('g' in d)ask(true);
    else if('up' in d){if(b.textContent==='Give up'){b.textContent='Sure? Tap again';say('Sure? Press again to give up.');setTimeout(()=>{if(b.isConnected)b.textContent='Give up'},3000)}else finish(false)}
    else if('peek' in d){peek=!peek;draw()}
    else if('go' in d){peek=false;S.set=true;keep()}
    else if('un' in d){S.log.pop();keep()}
    else if(d.h){peek=false;push(d.h==='Correct'||'hg' in d||S.log.length===19?'(said out loud)':'Question '+(S.log.length+1),d.h,d.h==='Correct'||'hg' in d,d.h==='Correct')}
  });
  draw();facts();
}

// ================= EXPLODING KITTENS =================
const EKI={boom:'<path d="M8 37V15l8 5 8-6 8 6 8-5v22zM16 27h.1M32 27h.1M20 33q4 4 8 0M24 8V3M8 9 4 5M40 9l4-4"/>',hole:'<circle cx="24" cy="24" r="18"/><circle cx="24" cy="24" r="11"/><circle cx="24" cy="24" r="4" fill="currentColor"/><path d="M6 24c4-4 8 2 12 0M42 24c-4 4-8-2-12 0"/>',unplug:'<path d="M18 6v10M30 6v10M13 16h22v7a11 11 0 0 1-22 0zM24 34v9M8 40l8-8"/>',push:'<path d="m8 12 12 12L8 36M24 12l12 12-12 12"/>',aim:'<circle cx="24" cy="24" r="14"/><circle cx="24" cy="24" r="5"/><path d="M24 4v10M24 34v10M4 24h10M34 24h10"/>',skip:'<path d="M10 18h24v14a8 8 0 0 1-8 8h-8a8 8 0 0 1-8-8zM34 22h4a5 5 0 0 1 0 10h-4M17 6v6M25 6v6"/>',flip:'<path d="M8 20a16 16 0 0 1 30-2M38 8v10H28M40 28a16 16 0 0 1-30 2M10 40V30h10"/>',crumb:'<path d="M6 32v9h36v-9M24 6v24M15 22l9 9 9-9"/>',borrow:'<path d="M10 14h24l-3 28H13zM34 20h5a4 4 0 0 1 0 10h-6M16 8h12"/>',blend:'<path d="M14 6h20l-3 24H17zM15 34h18l3 9H12zM18 15h14M24 20v6"/>',peek:'<path d="M4 24s7-13 20-13 20 13 20 13-7 13-20 13S4 24 4 24z"/><circle cx="24" cy="24" r="6"/>',rig:'<rect x="5" y="14" width="11" height="22" rx="2"/><rect x="19" y="9" width="11" height="22" rx="2"/><rect x="33" y="16" width="11" height="22" rx="2"/><path d="M24 35v8M20 40l4 4 4-4"/>',nuh:'<path d="M16 5h16l11 11v16L32 43H16L5 32V16zM15 15l18 18M33 15 15 33"/>',spork:'<path d="M16 5v12a8 8 0 0 0 16 0V5M24 5v12M24 25v18"/>',whisk:'<path d="M24 28c-12-6-12-23 0-23s12 17 0 23zM24 5v23M24 28c-5-8-5-18 0-23 5 5 5 15 0 23v15"/>',ladle:'<path d="M32 5v22M32 27c0 18-24 18-24 0zM32 5h7"/>',tongs:'<path d="M24 5c-9 10-11 22-8 38M24 5c9 10 11 22 8 38M12 43h7M29 43h7"/>',grater:'<path d="M14 12h20l5 31H9zM18 12V5h12v7M18 21h3M27 21h3M17 29h3M25 29h3M16 36h3M28 36h3"/>',tape:'<path d="M17 18a7 7 0 1 1 10 6c-3 2-3 4-3 7M24 38v2"/><circle cx="24" cy="24" r="20"/>'};
const EKCOL={boom:'#ff6a4d',hole:'#3a2a55',unplug:'#9be08a',nuh:'#ff9d8a',push:'#ffb35c',aim:'#ffb35c',skip:'#ffd66b',flip:'#ffd66b',crumb:'#ffd66b',peek:'#a5d8ff',rig:'#a5d8ff',blend:'#c9b8ff',borrow:'#c9b8ff'};
const ekIcon=t=>`<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${EKI[t]||''}</svg>`;
const ekStyle=t=>`style="background:${EKCOL[t]||'#fff1d6'};color:${t==='hole'?'#fff':'#3a1a12'}"`;
const ekWake=()=>{if(!document.hidden)navigator.wakeLock?.request('screen').catch(()=>{})};
function kittens(){
  document.title='Exploding Kittens';document.body.classList.add('kb');
  if(window.askOldGame?.('ek-game',g=>g.phase==='play',paint,kittens))return;
  const R=ekRand,fresh=()=>({v:1,ts:Date.now(),room:rid(5),ek:mkKey(),phase:'lobby',exp:true,players:[],log:[],n:0});
  let G=load('ek-game',null),dead=false,seq=Date.now(),last={},net=null,wasOn='',ac=null;const tab=rid(8);
  if(!G||G.v!==1||!Array.isArray(G.players)||(G.phase==='play'&&(!G.players[G.cur]||!Array.isArray(G.deck)||!Array.isArray(G.discard)))||(G.phase==='over'&&!G.players[G.win]))G=fresh();
  if(!isKey(G.ek))G.ek=mkKey();
  if(G.phase==='play'&&G.pend&&Date.now()-G.ts>6e5)G.paused=true; // back after a while: wait until phones have returned
  const base=()=>(/^https?:/.test(location.protocol)?location.href:load('jgn-url','')).split('#')[0],on=p=>Date.now()-(last[p.cid]||0)<13000;
  const tone=(f,d,type='triangle',to=f)=>{try{ac??=new AudioContext();ac.resume?.().catch?.(()=>{});const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+d);g.gain.setValueAtTime(.18,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(ac.destination);o.start();o.stop(t+d)}catch{}};
  // ---- timers: the game never waits forever on one phone
  let tk='',due=0,dur=0,has=false;
  function plan(){
    if(G.phase!=='play'||G.paused)return null;const d=G.pend;
    if(d?.k==='play')return ['p'+d.id,5000];
    return null;
  }
  function sched(){const p=plan();has=!!p;if(!p){tk='';return}if(p[0]!==tk){tk=p[0];dur=p[1];due=Date.now()+dur}}
  function change(f){
    if(dead)return false;const outs=G.players.filter(p=>p.out).length,nl=G.log.at(-1),ph=G.phase;if(!f())return false;
    const now=G.players.filter(p=>p.out).length;if(now>outs&&ph==='play')tone(220,1.1,'sawtooth',30);else if(G.phase==='over'&&ph!=='over')tone(520,.6);else if(G.log.at(-1)!==nl)tone(/Nope/.test(G.log.at(-1)||'')?180:440,.16,'square');
    upd();return true;
  }
  function upd(){if(dead)return;G.ts=Date.now();sched();save('ek-game',G);render();pub()}
  function view(i){
    const d=G.pend,p=G.players[i],mine=d&&d.by===i;
    return {k:'me',seat:i,phase:G.phase,n:G.n,paused:!!G.paused,pl:G.players.map(q=>({n:q.name,c:q.hand?.length||0,o:!!q.out})),cur:G.cur,turns:G.turns,dir:G.dir,deck:G.deck?.length||0,up:!!G.deck?.[0]?.up,win:G.win,log:G.log.slice(-3),tm:has?{ms:dur,left:Math.max(0,due-Date.now())}:null,
      hand:p.hand||[],msg:p.msg||'',top:p.view||null,disc:G.phase==='play'&&i===G.cur&&!d?Object.values(Object.fromEntries(G.discard.map(c=>[c.t,c]))):[],
      pend:d?{k:d.k,by:d.by,id:d.id,say:d.say,no:d.no,t:d.t,to:d.to}:null,rig:mine&&d.k==='rig'?G.deck.slice(0,3):null};
  }
  function pub(){
    if(dead)return;seq=Math.max(seq+1,Date.now());
    send(G.ek,'s',{k:'pub',seq,phase:G.phase,names:G.players.map(p=>p.name)});
    G.players.forEach((p,i)=>send(G.ek,'p-'+p.cid,{seq,...view(i)}));
  }
  function onMsg(m){
    if(dead||typeof m.cid!=='string'||!/^[a-z0-9]{12}$/.test(m.cid))return;
    let i=G.players.findIndex(p=>p.cid===m.cid);
    if(m.t==='kjoin'){
      const name=String(m.name||'').trim().slice(0,14);
      if(i>=0){last[m.cid]=Date.now();if(name&&G.phase==='lobby')G.players[i].name=name;return upd()}
      if(G.phase!=='lobby'||G.players.length>5)return pub();
      const baseNm=(name||'Player').slice(0,11);let nm=name||'Player '+(G.players.length+1),k=2;while(G.players.some(p=>p.name.toLowerCase()===nm.toLowerCase()))nm=baseNm+' '+(k++);
      last[m.cid]=Date.now();G.players.push({cid:m.cid,name:nm,hand:[]});tone(660,.15);return upd();
    }
    if(i<0)return;const p=G.players[i],was=on(p);last[m.cid]=Date.now();
    if(m.t==='hi'){if(!was){sched();render();pub()}else if(document.hidden)pub();return}
    if(m.t!=='do'||G.paused)return;
    if(m.a!=='nuh'&&m.n!==G.n)return pub();
    if(!change(()=>ekAct(G,i,m,R)))pub();
  }
  const acts={
    start(){if(G.players.length<2||(!G.exp&&G.players.length>5))return;ekDeal(G,R);tone(520,.3);upd()},
    exp(){G.exp=!G.exp;upd()},
    help(){swap(dlg,`<div class="row top"><h2 id="dlgt">How to play</h2><button class="main" data-a="close">Got it</button></div><p><b>On your turn:</b> play as many cards as you like, then draw one card to end your turn.</p><p style="margin-top:8px"><b>Draw an Exploding Kitten</b> and you're out, unless you use a Defuse. Then you secretly hide the kitten back in the deck. Last player left wins.</p><p style="margin-top:8px"><b>The Imploding Kitten</b> can't be defused. The first person to draw it puts it back face up. Whoever draws it next is out.</p><p style="margin-top:8px"><b>Online play:</b> players have five seconds to play a Nope before a card resolves. Other turns have no time limit.</p><p style="margin-top:8px"><b>Matching cards:</b> two steal a random card. Three let you ask for a card by name. Five different cards take one from the discards.</p><ul style="margin:14px 0 0;padding:0;list-style:none;display:grid;gap:6px">${[...EKA,'nuh','tape'].map(t=>'<li><b>'+EKC[t][0]+':</b> '+EKC[t][1]+'</li>').join('')}</ul>`);if(!dlg.open)dlg.showModal()},
    kick(d){if(G.phase==='lobby'){G.players.splice(+d.i,1);upd()}},
    pause(){G.paused=!G.paused;tk='';upd()},
    full(){document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.().catch(()=>{})},
    again(){swap(dlg,'<h2 id="dlgt">Start over?</h2><p style="margin:12px 0">Everyone goes back to the lobby and stays connected.</p><div class="row"><button class="main" data-a="reset">Start over</button><button data-a="close">Cancel</button></div>');if(!dlg.open)dlg.showModal()},
    reset(){if(dlg.open)dlg.close();const o=G;G=fresh();G.room=o.room;G.ek=o.ek;G.exp=o.exp;G.n=o.n+1;G.players=o.players.map(p=>({cid:p.cid,name:p.name,hand:[]}));upd()},
    close(){dlg.close()},
    url(){const v=$('u').value.trim();if(/^https?:\/\//.test(v)){save('jgn-url',v);render()}}
  };
  const btn=(a,l,c='',x='')=>`<button class="${c}" data-a="${a}" ${x}>${l}</button>`;
  const bar=()=>has?`<div class="timer"><i style="animation-duration:${dur}ms;animation-delay:-${Math.max(0,dur-(due-Date.now()))}ms"></i></div>`:'';
  function render(){
    if(dead)return;let h='';const P=G.players;
    if(G.phase==='lobby'){
      const u=base();let svg='';if(u&&hasCrypto()){const k=qrcode(0,'M');k.addData(u+'#e-'+G.room+'-'+G.ek);k.make();svg=k.createSvgTag({cellSize:8,margin:0,scalable:true})}
      const many=!G.exp&&P.length>5;
      h=`<div class="lobby"><div>${!hasCrypto()?`<div class="warn"><p><b>Secure link needed.</b> Open this page over <code>https://</code> before phones join.</p></div>`:svg?`<div class="qr" role="img" aria-label="QR code to join">${svg}</div><p class="note" style="margin-top:10px;overflow-wrap:anywhere">Scan with your phone camera to join.</p>`:`<div class="warn"><p>Open this page from its web address so phones can join.</p><div class="row"><input id="u" aria-label="Web address of this page" style="color:#fff" placeholder="https://">${btn('url','Show QR code')}</div></div>`}</div>
      <div><p><a href="#" style="color:var(--soft)">All games</a></p><h1>Exploding Kittens</h1><p style="font-size:20px">Don't draw the Exploding Kitten. Two to six players, one phone each.</p>
      <div class="kseats">${[0,1,2,3,4,5].map(i=>P[i]?`<div class="kseat in" data-say="${esc(P[i].name)} is ${on(P[i])?'in':'offline'}"><span>${esc(P[i].name)}${on(P[i])?'':' <small>(offline)</small>'}</span>${btn('kick','Remove','',`data-i="${i}" aria-label="Remove ${esc(P[i].name)}"`)}</div>`:'<div class="kseat">Open seat</div>').join('')}</div>
      <div class="row" style="margin-top:18px">${btn('start','Start game','main',P.length<2||many?'disabled':'')}${btn('help','How to play')}${btn('exp',G.exp?'Imploding Kitten cards: on':'Imploding Kitten cards: off','quiet')}</div>
      <p class="note" style="margin-top:10px">${P.length<2?'Needs at least two players. ':many?'Six players need the Imploding Kitten cards. ':''}${online()?'Connected.':'Connecting to phones…'}</p></div></div>`;
    }else if(G.phase==='play'){
      const d=G.pend,c=P[G.cur],td=G.discard.at(-1),txt=d?{play:esc(d.say||'')+(d.no?`<br><span class="kno">${d.no%2?'Nope! Canceled':'Nope to that! Back on'}</span>`:''),boom:esc(P[d.by].name)+' drew an Exploding Kitten!',put:esc(P[d.by].name)+' is hiding it in the deck',give:esc(P[d.by].name)+' is choosing a card to give '+esc(P[d.to]?.name),rig:esc(P[d.by].name)+' is reordering the deck'}[d.k]:esc(c.name)+'\'s turn';
      h=`<div class="row top"><h2>Exploding Kittens</h2><div class="row">${btn('pause',G.paused?'Resume':'Pause',G.paused?'main':'quiet')}${btn('full','Full screen','quiet')}${btn('again','Start over','quiet')}</div></div>
      <div class="ktable"><div class="kmid"><div class="kpiles"><div><div class="kcard back ${G.deck[0]?.up?'up':''}" ${G.deck[0]?.up?ekStyle('hole'):''}>${G.deck[0]?.up?ekIcon('hole')+'<b>Imploding Kitten</b>':ekIcon('boom')}</div><p><b>${G.deck.length}</b> cards left</p></div><div>${td?`<div class="kcard" ${ekStyle(td.t)}>${ekIcon(td.t)}<b>${EKC[td.t][0]}</b></div>`:'<div class="kcard none"></div>'}<p>Last played</p></div></div>
      </div>
      <div class="ksay"><div class="big" data-say>${G.paused?'Paused':txt}</div>${d?.k==='play'&&!G.paused?'<p data-say>Anyone with a Nope can stop it</p>':!d&&G.turns>1?`<p>${G.turns} turns to take</p>`:''}${bar()}<ul>${G.log.slice(-5,-1).reverse().map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div></div>
      ${!online()?'<p class="warn" data-say>Phones are disconnected. Reconnecting…</p>':''}
      <div class="kpl" style="grid-template-columns:repeat(${P.length},minmax(0,1fr))">${P.map((p,i)=>`<div class="kp ${p.out?'out':''} ${i===G.cur&&!p.out?'now':''}"><b>${esc(p.name)}</b><span>${p.out?'Out':p.hand.length+(p.hand.length===1?' card':' cards')}${!p.out&&!on(p)?', offline':''}</span></div>`).join('')}</div><p class="note" style="text-align:center;margin-top:6px">Play goes ${G.dir>0?'left to right':'right to left'}</p>`;
    }else h=`<div class="clue" style="gap:26px"><h1 data-say style="font-size:clamp(40px,8vw,110px)">${esc(P[G.win].name)} wins!</h1><p style="font-size:22px">Last kitten standing.</p></div><div class="row bar">${btn('reset','Play again','main')}<a href="#" style="color:var(--soft)">All games</a></div>`;
    paint(h);
  }
  document.addEventListener('click',e=>{ekWake();const b=e.target.closest('[data-a]');if(b&&!dead&&!b.disabled)acts[b.dataset.a]?.(b.dataset)});
  document.addEventListener('visibilitychange',ekWake);ekWake();
  save('ek-tab',tab);window.keepGame?.(()=>'ek-game',()=>G.players.some(on),()=>dead);
  addEventListener('storage',e=>{if(e.key==='ek-tab'&&!dead&&e.newValue!==JSON.stringify(tab)){dead=true;conns.forEach(c=>c.end(true));app.innerHTML='<div class="phone"><h1>This game is open in another tab</h1><button class="main" data-reload>Use this tab</button></div>'}});
  connect(()=>[{key:G.ek,ch:'t'}],onMsg,()=>{const n=online();if(n!==net){net=n;render()}pub()});
  setInterval(()=>{if(dead)return;if(!online()||dlg.open){due+=250;return}sched();if(has&&Date.now()-due>9e4)due=Date.now()+dur;if(has&&Date.now()>=due)change(()=>ekTimeout(G,R))},250);
  setInterval(()=>{if(dead)return;const s=G.players.map(on).join();if(s!==wasOn){wasOn=s;render()}pub()},2500);
  sched();save('ek-game',G);render();
}
function ephone(room,ek){
  document.title='Exploding Kittens';document.body.classList.add('kb');
  if(!room||!isKey(ek))return qrOnly();
  if(!hasCrypto())return paint('<div class="phone"><h1>Secure link needed</h1><p>Open this page over <code>https://</code> to join the game.</p></div>');
  const cid=load('ek-cid',null)||rid(12);save('ek-cid',cid);
  let S=null,pubS=null,at=0,sig='',sel=[],step=null,ord=[],busy='',sentAt=0,seqMe=0,seqPub=0,atMe=0,atPub=0;
  const tx=(t,x={})=>send(ek,'t',{t,cid,...x}),act=x=>{tx('do',{n:S.n,...x});sel=[];step=null;ord=[];sentAt=Date.now();sig='';render();setTimeout(()=>{sig='';render()},1600)};
  const waiting=()=>Date.now()-sentAt<1500;
  connect(()=>[{key:ek,ch:['s','p-'+cid]}],m=>{
    if(m.k==='pub'){if(m.seq<seqPub)return;seqPub=m.seq;pubS=m;at=atPub=Date.now()}
    else if(m.k==='me'){if(m.seq<=seqMe)return;const old=S;seqMe=m.seq;S=m;at=atMe=Date.now();busy='';if(!old||old.n!==m.n){sentAt=0;sel=sel.filter(x=>m.hand.some(c=>c.id===x));if(m.cur!==m.seat||m.pend){step=null}if(m.pend?.k!=='rig')ord=[];if(old&&m.phase==='play'&&m.cur===m.seat&&old.cur!==m.cur)navigator.vibrate?.(150);if(m.pend?.k==='boom'&&m.pend.by===m.seat)navigator.vibrate?.([200,80,200,80,400])}}
    render()},()=>{if(S)tx('hi');render()});
  setInterval(()=>{if(S&&Date.now()-atMe>9000&&Date.now()-atPub<4000){S=null;sel=[];step=null;busy='The host removed you. You can join again.'}if(S)tx('hi');render()},3000);
  document.addEventListener('visibilitychange',()=>{ekWake();if(!document.hidden&&S)tx('hi')});
  const name=i=>esc(S.pl[i]?.n),types=()=>sel.map(x=>S.hand.find(c=>c.id===x)?.t).filter(Boolean);
  function go(x={}){
    const c=ekCombo(types());if(!c)return;step={c,...(step||{}),...x};
    if(ekNeedsTarget(c)&&step.target==null||c==='triple'&&!step.want||c==='five'&&step.pick==null){sig='';return render()}
    act({a:'play',ids:sel,target:step.target,want:step.want,pick:step.pick});
  }
  app.addEventListener('submit',e=>{e.preventDefault();ekWake();busy='Joining…';tx('kjoin',{name:$('nm').value});setTimeout(()=>{if(!S){busy=pubS&&pubS.phase!=='lobby'?'That game already started. You can join the next one.':pubS&&pubS.names.length>5?'That game is full.':'That didn\'t go through. Try again.';sig='';render()}},4000);sig='';render()});
  app.addEventListener('click',e=>{
    ekWake();const b=e.target.closest('button');if(!b||b.disabled||!S)return;const d=b.dataset,me=S.pend?.by===S.seat;
    if(d.card){const id=+d.card;if(me&&S.pend.k==='give')return act({a:'give',id});step=null;sel=sel.includes(id)?sel.filter(x=>x!==id):[...sel,id];sig='';render()}
    else if(d.rig){const id=+d.rig;ord=ord.includes(id)?ord.filter(x=>x!==id):[...ord,id];sig='';render()}
    else if(d.x==='play')go();else if(d.x==='cancel'){step=null;sig='';render()}
    else if(d.tg)go({target:+d.tg});else if(d.want)go({want:d.want});else if(d.pick)go({pick:+d.pick});
    else if(d.x==='draw')act({a:'draw'});else if(d.x==='nuh')act({a:'nuh',pid:S.pend.id});else if(d.x==='unplug')act({a:'unplug'});
    else if(d.pos)act({a:'put',pos:d.pos==='r'?ekRand(S.deck+1):+d.pos});
    else if(d.x==='rig')act({a:'rig',order:ord});
  });
  const card=(c,x='',n='')=>`<button class="kc" ${ekStyle(c.t)} ${x}>${ekIcon(c.t)}<b>${EKC[c.t][0]}</b><small>${EKC[c.t][1]}</small>${n?`<i>${n}</i>`:''}</button>`;
  function render(){
    const lost=!at||Date.now()-at>11000,k=JSON.stringify([lost,S&&{...S,seq:0,mid:0,tm:0},!S&&pubS&&[pubS.phase,pubS.names],sel,step,ord,busy,waiting()]);if(k===sig)return;sig=k;
    if(!S){
      if(!pubS)return paint(`<div class="phone"><h1 data-say>Finding the game…</h1><p>Keep the main screen open to game <b>${esc(room.toUpperCase())}</b>.</p></div>`);
      return paint(`<form class="phone"><h1>Exploding Kittens</h1><p>${pubS.names.length?'In so far: '+pubS.names.map(esc).join(', '):'You\'re the first one here.'}</p><input id="nm" aria-label="Nickname" maxlength="14" autocomplete="off" enterkeyhint="go" placeholder="Nickname"><p class="note">Use a nickname.</p><button class="main">Join game</button><p data-say>${esc(busy)}</p></form>`);
    }
    const me=S.pl[S.seat],myTurn=S.phase==='play'&&S.cur===S.seat&&!me.o,d=S.pend,mine=d&&d.by===S.seat,msg=(t,s='')=>`<div style="flex:1;display:grid;place-content:center;text-align:center;gap:10px"><h1 data-say>${t}</h1><p data-say>${s}</p></div>`;
    const tb=S.tm&&!S.paused?`<div class="timer" style="width:100%"><i style="animation-duration:${S.tm.ms}ms;animation-delay:-${S.tm.ms-S.tm.left}ms"></i></div>`:'';
    let head='',b='';
    if(S.phase==='lobby')b=msg('You\'re in','Waiting for the host to start.');
    else if(S.phase==='over')b=S.win===S.seat?msg('You win!','Last kitten standing.'):msg(name(S.win)+' wins','Good game.');
    else{
      head=`<div class="krow">${S.pl.map((p,i)=>`<span class="${p.o?'out':i===S.cur?'now':''}">${esc(p.n)} ${p.o?'':p.c}</span>`).join('')}</div>`;
      const nuh=d?.k==='play'&&S.hand.some(c=>c.t==='nuh');
      if(me.o)b=msg('Kaboom!','You\'re out. '+esc(S.log.at(-1)||''));
      else{
        let top='';
        if(S.paused)top='<p class="warn" data-say>Game paused</p>';
        else if(mine&&d.k==='boom')top=`<h1 data-say>Exploding Kitten!</h1>${tb}<button class="kboom" data-x="unplug" data-focus data-say>Defuse it!</button>`;
        else if(mine&&d.k==='put'){const L=S.deck;top=`<h2 data-say>${d.t==='hole'?'You found the Imploding Kitten. Where does it go, face up?':'Hide the kitten. Nobody else sees where.'}</h2>${tb}<div class="kopts">${[...Array.from({length:L+1},(_,i)=>[String(i),i===0?'Top':i===L?'Bottom':'After '+i+(i===1?' card':' cards')]),['r','Surprise me']].map(([v,l])=>`<button data-pos="${v}">${l}</button>`).join('')}</div>`}
        else if(mine&&d.k==='give')top=`<h2 data-say>Give ${name(d.to)} a card</h2>${tb}<p data-say>Tap the one to give up.</p>`;
        else if(mine&&d.k==='rig'&&S.rig)top=`<h2 data-say>Tap the cards in the order you want them drawn</h2>${tb}<div class="khand">${S.rig.map(c=>card(c,`data-rig="${c.id}" aria-pressed="${ord.includes(c.id)}"`,ord.includes(c.id)?ord.indexOf(c.id)+1:'')).join('')}</div><button class="main" data-x="rig" ${ord.length===S.rig.length?'':'disabled'}>Set the order</button>`;
        else if(d)top=`<h2 data-say>${d.k==='play'?esc(d.say)+(d.no?d.no%2?' (canceled)':' (back on)':''):d.k==='boom'?name(d.by)+' drew an Exploding Kitten!':d.k==='put'?name(d.by)+' is hiding it in the deck':d.k==='give'?name(d.by)+' is choosing a card':name(d.by)+' is reordering the deck'}</h2>${tb}${nuh?'<button class="kboom" data-x="nuh" data-focus data-say="You can play Nope.">Nope!</button>':''}`;
        else if(myTurn){
          const c=ekCombo(types()),ok=c&&(!ekNeedsTarget(c)||S.pl.some((p,i)=>i!==S.seat&&!p.o&&(c==='aim'||p.c)))&&(c!=='five'||S.disc.length);
          top=`<h2 data-say>Your turn${S.turns>1?`. ${S.turns} turns to take`:''}</h2>${tb}`;
          if(step&&c){
            if(ekNeedsTarget(c)&&step.target==null)top+=`<p data-say>Pick a player</p><div class="kopts">${S.pl.map((p,i)=>i!==S.seat&&!p.o&&(c==='aim'||p.c)?`<button data-tg="${i}">${esc(p.n)}</button>`:'').join('')}</div>`;
            else if(c==='triple')top+=`<p data-say>Ask for which card?</p><div class="kopts">${Object.keys(EKC).filter(t=>t!=='boom'&&t!=='hole').map(t=>`<button data-want="${t}">${EKC[t][0]}</button>`).join('')}</div>`;
            else if(c==='five')top+=`<p data-say>Take which discard?</p><div class="kopts">${S.disc.map(x=>`<button data-pick="${x.id}">${EKC[x.t][0]}</button>`).join('')}</div>`;
            top+='<button class="quiet" data-x="cancel">Cancel</button>';
          }else top+=`<div class="kgo"><button class="main" data-x="draw" ${waiting()?'disabled':''}>Draw and end turn</button>${!S.hand.length?'':!sel.length?'<button class="kplay" disabled>Tap a card to play it</button>':`<button class="kplay" data-x="play" data-say ${ok&&!waiting()?'':'disabled'}>${ok?'Play '+({pair:'pair',triple:'three of a kind',five:'five different'}[c]||EKC[c][0]):'Can\'t play that'}</button>`}</div><p class="note" data-say>${S.up?'<b>The Imploding Kitten is on top!</b>':`${S.deck} cards left.`}</p>`;
        }else top=`<h2 data-say>${name(S.cur)}'s turn</h2><p class="note" data-say>${S.deck} cards left. ${S.up?'The Imploding Kitten is on top!':'Draw carefully.'}</p>`;
        if(S.top&&myTurn)top+=`<div class="ktop" data-say><b>Next cards:</b> ${S.top.map((t,i)=>(i+1)+'. '+EKC[t][0]).join(', ')}</div>`;
        if(S.msg)top+=`<p class="ktop" data-say>${esc(S.msg)}</p>`;
        const order=Object.keys(EKC),hand=[...S.hand].sort((a,c)=>order.indexOf(a.t)-order.indexOf(c.t)),can=myTurn&&!d||mine&&d.k==='give';
        b=top+(mine&&d.k==='rig'?'':`<div class="khand">${hand.map(c=>card(c,`data-card="${c.id}" aria-pressed="${sel.includes(c.id)}" ${can&&!S.paused?'':'disabled'}`)).join('')}</div>`);
      }
    }
    paint(`<div class="phone" style="justify-content:flex-start;gap:12px"><div class="me"><span>${esc(me.n)}</span></div>${lost?'<p class="warn" data-say>Lost the main screen. Reconnecting…</p>':''}${head}${b}</div>`);
  }
  ekWake();render();
}

// ================= HOST =================
function host(){
  document.title='Jeopardy | Game Night';
  if(window.askOldGame?.('jgn-game',g=>g.begun&&g.phase!=='over',paint,host))return;
  // how long each clock runs, in seconds; the host can change these and they stay set on this computer
  const TMS={buzz:['Answer after buzzing',5],double:['Daily Double',15],all:['When every team answers',30],final:['Final round',40],open:['Time to buzz in (no judge)',20]},TM={};
  {const t=load('jgn-timers',{});for(const k in TMS)TM[k]=Number.isInteger(t?.[k])&&t[k]>=3&&t[k]<=120?t[k]:TMS[k][1]}
  let dead=false;const tab=rid(8);
  let last=[], tnote='', undo=[], gone={}, seq=Date.now(), D=null, G=null;
  const rnd=n=>{const x=new Uint32Array(1),m=Math.floor(2**32/n)*n;do crypto.getRandomValues(x);while(x[0]>=m);return x[0]%n};
  const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const k=rnd(i+1);[a[i],a[k]]=[a[k],a[i]]}return a};
  // ---- live questions from The Trivia API and Open Trivia DB
  const norm=a=>a.normalize('NFD').toLowerCase().replace(/^(the|an?) /,'').replace(/[^\p{L}\p{N}]/gu,'')||a;
  const key=q=>{let h=5381,k=7;for(const ch of q){h=(h*33^ch.charCodeAt(0))>>>0;k=(k*131+ch.charCodeAt(0))>>>0}return h.toString(36)+k.toString(36)};
  const usable=(q,a)=>q.trim().length>14&&q.length<151&&a.trim().length>0&&a.length<37&&!/\b(these|following|below|above|shown|pictured|currently|current|today|latest|as of|not|isn't|wasn't|never)\b|n't\b|_{2,}/i.test(q)&&!/\b(all|none|both|neither) of|^(true|false)$/i.test(a)&&!norm(q).includes(norm(a));
  let net2='idle';
  const poolOf=()=>{const s=new Set(load('jgn-oseen',[]));return load('jgn-pool',[]).filter(x=>Array.isArray(x.w)&&!s.has(key(x.q)))};
  function addPool(list){
    const p=poolOf(),have=new Set(p.map(x=>key(x.q))),s=new Set(load('jgn-oseen',[]));
    for(const x of list){if(typeof x.q!=='string'||typeof x.a!=='string'||!Array.isArray(x.w)||x.w.length<3||x.w.some(y=>typeof y!=='string')||![1,2,3].includes(x.d))continue;const k=key(x.q);if(!have.has(k)&&!s.has(k)&&usable(x.q,x.a)){have.add(k);p.push(x)}}
    save('jgn-pool',shuffle(p).slice(0,1000));
  }
  const DIFF={easy:1,medium:2,hard:3};
  const TTA={arts_and_literature:'Arts & Literature',film_and_tv:'Film & TV',food_and_drink:'Food & Drink',general_knowledge:'General Knowledge',geography:'Geography',history:'History',music:'Music',science:'Science',society_and_culture:'Society & Culture',sport_and_leisure:'Sport & Leisure'};
  const OTDB={13:'Musicals & Theater',14:'Television',15:'Video Games',16:'Board Games',18:'Computers',20:'Mythology',27:'Animals',24:'Politics',25:'Art',26:'Celebrities',29:'Comics',31:'Anime',32:'Cartoons',28:'Vehicles'};
  const getJ=async u=>{const t=await fetch(u,{signal:AbortSignal.timeout(9000)});if(!t.ok)throw Error(t.status);return t.json()};
  let retry=0;
  // Topics running low that are free to use again soon.
  const low=ids=>{const n={};for(const x of poolOf())n[x.n]=(n[x.n]||0)+1;return shuffle(ids).filter(id=>(n[id]||0)<8)};
  async function refill(){
    if(net2==='loading'||dead)return;
    const tta=poolOf().filter(x=>x.n in TTA).length<250||low(Object.keys(TTA)).length>3?shuffle(Object.keys(TTA)):[],pick=low(Object.keys(OTDB)).slice(0,3);
    if(bank?.length&&!tta.length&&!pick.length)return redeal();
    net2='loading';let got=0;
    await loadBank();redeal();
    for(const part of [tta.slice(0,5),tta.slice(5)])await Promise.all(part.map(async c=>{
      try{const l=await getJ('https://the-trivia-api.com/v2/questions?limit=50&types=text_choice&difficulties=easy,medium,hard&categories='+c);addPool(l.filter(x=>!x.isNiche).map(x=>({n:c,q:x.question.text.trim(),a:x.correctAnswer.trim(),w:x.incorrectAnswers,d:DIFF[x.difficulty]})));got++}catch{}}));
    redeal();
    for(let i=0;i<pick.length;i++){
      if(dead)return;const c=pick[i];
      try{const l=await getJ('https://opentdb.com/api.php?amount=20&type=multiple&encode=url3986&category='+c),D=decodeURIComponent;addPool((l.results||[]).map(x=>({n:c,q:D(x.question).trim(),a:D(x.correct_answer).trim(),w:x.incorrect_answers.map(D),d:DIFF[x.difficulty]})));if(l.results?.length)got++}catch{}
      if(!got)break;if(i<pick.length-1)await new Promise(z=>setTimeout(z,5600));
    }
    net2=got||G.board?'ready':'off';redeal();if(G.phase==='lobby')render();
    if(!G.board){clearTimeout(retry);retry=setTimeout(refill,20000)}
  }
  // Deals a board as soon as there are questions, and once more when live ones arrive, unless the host has changed it.
  function redeal(){if(dead||G.begun||G.edited||G.board&&(dlg.open||G.board.live))return;const b=deal();if(b&&(!G.board||b.live)){G.board=b;upd()}}
  // This site's own categories. Only the main screen loads them.
  let bank=typeof jeoBank==='function'?jeoBank():null;
  const loadBank=()=>bank?.length?null:new Promise(ok=>{const s=document.createElement('script');s.src='jeopardy-bank.js';s.onload=()=>{bank=jeoBank();ok()};s.onerror=()=>{s.remove();bank=[];ok()};document.head.append(s)});
  const NAMES={arts_and_literature:['Arts & Letters','By the Book','Creative Types'],film_and_tv:['On Screen','Lights, Camera','Binge Watch'],food_and_drink:['Food & Drink','Potent Potables & More','What\'s Cooking?'],general_knowledge:['Potpourri','Grab Bag','A Little of Everything'],geography:['Around the World','Map Quest','Going Places'],history:['Blast From the Past','History Class','Back in the Day'],music:['Face the Music','Name That Tune','Turn It Up'],science:['Lab Report','Science Fair','It\'s Elementary'],society_and_culture:['People & Culture','The Human Race','How We Live'],sport_and_leisure:['Game Day','Play Ball','Good Sports'],13:['On Stage'],14:['TV Time'],16:['Board Games'],20:['Myths & Legends'],27:['Wild Animals'],28:['Planes, Trains & Cars'],15:['Press Start'],18:['Does Not Compute'],24:['Politics as Usual'],25:['Art Class'],26:['Celebrity Sightings'],29:['Comic Relief'],31:['Anime Club'],32:['Saturday Morning Cartoons']};
  // wordplay categories are found by the shape of the answer
  const word=a=>/^[a-z]+$/i.test(a)?a.toLowerCase():'';
  const SHAPES=[...[4,5,6,7,8].map(n=>[n+'-Letter Words',a=>word(a).length===n]),...'abcdefghilmnoprstw'.split('').flatMap(l=>[['Starts With "'+l.toUpperCase()+'"',a=>word(a)[0]===l],['Ends in "'+l.toUpperCase()+'"',a=>word(a).at(-1)===l]]),['Double Letters',a=>/([a-z])\1/.test(word(a))],['Same First & Last Letter',a=>word(a).length>2&&word(a)[0]===word(a).at(-1)],['Double "O"',a=>/oo/.test(word(a))],['Name the Year',a=>/^1\d{3}$|^20\d\d$/.test(a)],['By the Numbers',a=>/^\d{1,3}$/.test(a)],['Two-Word Answers',a=>/^[a-z]+ [a-z]+$/i.test(a)],['"AR" Is Inside',a=>/.ar./.test(word(a))],['"AN" Is Inside',a=>/.an./.test(word(a))],['"IN" Is Inside',a=>/.in./.test(word(a))],['"ER" Is Inside',a=>/.er./.test(word(a))]];
  // Every category belongs to a kind: a live topic under any of its names, a type of wordplay, or one of the site's own.
  // jgn-cats lists the kinds in each past game, newest first, and a kind sits out for GAP games.
  const GAP=5,past=()=>{const h=load('jgn-cats',[]);return Array.isArray(h)?h.filter(Array.isArray):[]};
  const kindOf=n=>'w:'+(/^Starts/.test(n)?'starts':/^Ends/.test(n)?'ends':/Letter Words$/.test(n)?'length':/Inside$/.test(n)?'inside':/^Double/.test(n)?'double':n);
  const kinds=b=>[...b.r.flat(),b.final].map(c=>c.k).filter(Boolean);
  // Deal 10 categories and a final with new questions and no kind from the last GAP games. Returns null when there aren't enough.
  function deal(){
    if(!bank)return null;
    const games=past(),off=new Set(games.slice(0,GAP).flat()),ago=k=>{const i=games.findIndex(g=>g.includes(k));return i<0?1e9:i};
    // the ones that can be used, longest ago first
    const free=(list,kind)=>shuffle(list).map(x=>[x,kind(x)]).filter(([,k])=>!off.has(k)).sort((a,b)=>ago(b[1])-ago(a[1])).map(([x])=>x);
    const ans=new Set(),seen=new Set(load('jgn-oseen',[])),out=[];let pool=shuffle(poolOf());const byTopic={};for(const x of pool)(byTopic[x.n]??=[]).push(x.a,...x.w);
    const use=(c,k)=>{off.add(k);c.q.forEach(x=>ans.add(norm(x[1])));out.push({...c,k});return true};
    function five(n,k,fit,shape){
      if(off.has(k))return false;const l=pool.filter(fit),mine=new Set(),pick=[];
      const add=x=>{const a=norm(x.a);if(pick.length>4||ans.has(a)||mine.has(a))return;mine.add(a);pick.push(x)};
      for(const [d,m] of [[1,2],[2,2],[3,1]])l.filter(x=>x.d===d).slice(0,m).forEach(add);
      l.forEach(add);if(pick.length<5)return false;
      pool=pool.filter(x=>!pick.includes(x));
      // wrong choices for wordplay fit the same pattern and come from the same topic, topped up with the question's own
      const choices=x=>{if(!shape)return x.w.slice(0,3);const own=x.w.filter(shape),near=shuffle(byTopic[x.n].filter(a=>shape(a)&&!mine.has(norm(a)))),out=[];for(const a of [...own,...near.slice(0,own.length?1:2),...x.w])if(out.length<3&&norm(a)!==norm(x.a)&&!out.some(b=>norm(b)===norm(a)))out.push(a);return out};
      return use({n,q:pick.sort((a,b)=>a.d-b.d).map(x=>[x.q,x.a,choices(x)])},k);
    }
    const bk=c=>'b:'+c.n.split(':')[0],wrong=(c,x)=>shuffle(c.q.filter(y=>y!==x)).slice(0,3).map(y=>y[1]);
    // one clue from each pair, easiest to hardest; old clues only when a second pass allows them
    function own(c,again){
      if(off.has(bk(c)))return false;const pick=[];
      for(let i=0;i<10;i+=2){const x=shuffle(c.q.slice(i,i+2)).find(x=>!ans.has(norm(x[1]))&&(again||!seen.has(key(x[0]))));if(!x)return false;pick.push([...x,wrong(c,x)])}
      return use({n:c.n,q:pick},bk(c));
    }
    const topics=n=>{for(const id of free(Object.keys(NAMES),id=>'t:'+id)){if(n<1||out.length>9)break;if(five(shuffle(NAMES[id])[0],'t:'+id,x=>String(x.n)===id))n--}};
    const shapes=n=>{for(const [name,f] of free(SHAPES,s=>kindOf(s[0]))){if(n<1||out.length>9)break;if(five(name,kindOf(name),x=>f(x.a),f))n--}};
    const site=again=>{for(const c of free(bank,bk)){if(out.length>9)break;own(c,again)}};
    topics(3);const live=out.length>0;shapes(2);site();topics(9);shapes(9);site(true);
    if(out.length<10)return null;
    const r1=[],r2=[];out.sort((a,b)=>a.k<b.k?-1:1).forEach((c,i)=>((i%2&&r2.length<5)||r1.length>4?r2:r1).push(c));
    const okF=x=>!off.has('t:'+x.n)&&!ans.has(norm(x.a)),f=pool.find(x=>x.d===3&&okF(x))||pool.find(okF);let final=f&&{n:shuffle(NAMES[f.n])[0],k:'t:'+f.n,q:[f.q,f.a,f.w.slice(0,3)]};
    for(const again of [false,true])if(!final)for(const c of free(bank,bk)){const x=shuffle(c.q.slice(6)).find(x=>!ans.has(norm(x[1]))&&(again||!seen.has(key(x[0]))));if(x){final={n:c.n,k:bk(c),q:[...x,wrong(c,x)]};break}}
    return final?{live,r:[shuffle(r1),shuffle(r2)],final}:null;
  }
  // Which team slots to keep when the number of teams changes: old positions in order, -1 for a new one.
  // Open slots go first, starting with those on $0. Returns null when more teams have joined than would fit.
  function fitTeams(teams,n){
    const keep=teams.map((_,i)=>i);
    while(keep.length<n)keep.push(-1);
    for(const spare of [t=>!t.cid&&!t.score,t=>!t.cid])for(let i=keep.length-1;i>=0&&keep.length>n;i--)if(spare(teams[keep[i]]))keep.splice(i,1);
    return keep.length===n?keep:null;
  }
  const all=()=>G.teams.map((_,i)=>i), players=()=>{const p=all().filter(i=>G.teams[i].cid);return p.length?p:all()};
  const hide=n=>{const c=shuffle([0,1,2,3,4]);return Array.from({length:n},(_,i)=>c[i]+'-'+(1+rnd(4)))};
  const MAXT=10, newTeam=i=>({id:i,name:'Team '+(i+1),cid:null,score:0}), teamCount=()=>{const n=load('jgn-teams',3);return Number.isInteger(n)&&n>0&&n<=MAXT?n:3};
  const fresh=()=>({v:4,ts:Date.now(),room:rid(5),ek:mkKey(),phase:'lobby',mode:'buzz',begun:false,round:1,board:deal(),used:{},dd:hide(1),turn:0,q:null,teams:Array.from({length:teamCount()},(_,i)=>newTeam(i))});
  function again(o){const n=fresh();for(const k of ['room','ek','judge','jkey','jcid','auto'])n[k]=o[k];n.mode=o.mode;n.teams=o.teams.map((t,i)=>({id:i,name:t.name,cid:t.cid,score:0}));G=n;undo=[];gone={}}
  const B={get cats(){return G.board?G.board.r[G.round-1]:[]},get final(){return G.board.final}}, vals=()=>VALS.map(v=>v*G.round);
  const old=load('jgn-game',null);
  let jlast=0,rebind=()=>Promise.resolve();
  if(!old)G=fresh();
  else if(old.v!==4)again(old); // a board dealt before v4 may hold removed categories, so deal a new one and keep the teams
  else{G=old;if(!G.begun&&!G.edited&&G.board&&!kinds(G.board).length)G.board=null} // dealt before categories were remembered
  if(!isKey(G.ek))G.ek=mkKey();
  G.teams.forEach((t,i)=>{t.id??=i});
  if(G.auto&&G.phase==='clue'&&Date.now()-G.ts>6e5)G.paused=true; // back after a while: wait until phones have returned
  G.judge??=true;if(!isKey(G.jkey)){G.jkey=mkKey();G.jcid=null}G.jcid??=null;
  const jOn=()=>Date.now()-jlast<13000, hidden=()=>G.judge&&!!G.jcid&&!!G.q&&!G.q.vis&&!G.q.ans;
  const base=()=>(/^https?:/.test(location.protocol)?location.href.split('#')[0]:load('jgn-url','')).replace(/#.*$/,'');
  const on=i=>!!G.teams[i].cid&&Date.now()-last[i]<13000;
  const clueOf=()=>G.q.kind==='final'?{n:B.final.n,q:B.final.q}:{n:B.cats[G.q.c].n,q:B.cats[G.q.c].q[G.q.r]};
  function pub(){
    if(dead)return;
    const q=G.q,c=q&&clueOf();
    send(G.ek,'s',{seq:seq=Math.max(seq+1,Date.now()),phase:G.phase,mode:G.mode,auto:!!G.auto,paused:!!G.paused,tm:fire?{ms:dur,left:Math.max(0,due-Date.now())}:null,round:G.round,vals:vals(),cats:B.cats.map(x=>x.n),used:G.used,top:1000*G.round,turn:G.turn,teams:G.teams.map((t,i)=>({...t,on:on(i)})),
     q:q&&{id:q.id,kind:q.kind,stage:q.stage,shown:q.shown,up:!!timing()&&q.up===upKey(),opts:q.opts&&q.stage==='clue'&&!q.done&&(q.typed||q.buzz!=null)?q.opts:null,val:q.kind==='double'?q.wagers[q.ctl]??q.val:q.val,cat:c.n,clue:q.stage==='clue'&&!hidden()?c.q[0]:'',hid:hidden(),ans:q.ans?c.q[1]:'',open:q.open,buzz:q.buzz,locked:q.locked,typed:q.typed,ctl:q.ctl,done:q.done,gotA:all().map(i=>q.answers[i]!=null),gotW:all().map(i=>q.wagers[i]!=null),judged:q.judged}});
    if(G.jcid)send(G.jkey,'js',{seq,jcid:G.jcid,phase:G.phase,teams:G.teams.map(t=>({name:t.name,score:t.score})),turn:G.turn,vals:vals(),round:G.round,cats:B.cats.map(x=>x.n),used:G.used,acts:jacts(),
     q:q&&{id:q.id,kind:q.kind,stage:q.stage,val:q.kind==='normal'?q.val:q.wagers[q.ctl]||0,cat:c.n,clue:q.stage==='clue'?c.q[0]:'',ans:q.stage==='clue'?c.q[1]:'',buzz:q.buzz,done:q.done,typed:q.typed,shown:q.shown,answers:q.answers,judged:q.judged,gotW:all().map(i=>q.wagers[i]!=null),ctl:q.ctl,up:!!timing()&&q.up===upKey(),hid:hidden()}});
  }
  // what the judge may press right now; the same list is checked when a press arrives
  function jacts(){
    const q=G.q,o=[],add=(a,l,i)=>o.push({a,l,i});
    if(G.auto)return o;
    if(G.phase==='lobby')add('start','Start game');
    if(G.phase==='board')G.round<2?add('round2','Double Jeopardy'):add('final','Final round');
    if(G.phase==='over')add('reset','New game');
    if(q&&q.stage==='wager'){if(q.kind==='final'||q.wagers[q.ctl]!=null)add('go','Start the clue')}
    else if(q&&q.typed){
      if(!q.shown)add('shown','Reveal team answers');
      else{all().forEach(i=>{if(q.judged[i]==null&&(q.kind==='final'||q.answers[i]!=null)){add('ok','Right',i);add('no','Wrong',i)}});if(!q.ans)add('ans','Show correct answer');add('back',q.kind==='final'?'Final scores':'Back to board')}
    }else if(q){
      if(q.done)add('back','Back to board');
      else if(q.buzz!=null){add('ok','Right',q.buzz);add('no','Wrong',q.buzz)}
      else{if(!q.open)add('open','Open buzzers');add('ans','No one knows')}
    }
    if(q&&q.stage==='clue'&&hidden())add('reveal','Show question to everyone');
    if(undo.length)add('undo','Undo');
    return o;
  }
  function upd(){if(dead)return;G.ts=Date.now();sched();save('jgn-game',G);render();pub()}
  const snap=()=>{undo.push(JSON.stringify(G));if(undo.length>30)undo.shift()};
  const maxW=i=>G.q.kind==='final'?Math.max(0,G.teams[i].score):Math.max(1000*G.round,G.teams[i].score);
  const setW=(i,v)=>{const n=Math.round(Number(v));if(!Number.isFinite(n))return;G.q.wagers[i]=Math.max(0,Math.min(maxW(i),n))};

  function onMsg(m,fromKey){
    if(dead)return;
    if(fromKey===G.jkey){
      if(m.t!=='judge'||m.key!==G.jkey||typeof m.cid!=='string')return;
      if(G.jcid&&G.jcid!==m.cid&&m.a!=='hi')return;
      if(!G.jcid){G.jcid=m.cid.slice(0,20);if(dlg.open&&dlg.querySelector('.qr'))dlg.close()}
      if(G.jcid!==m.cid)return pub();
      const was=jOn();jlast=Date.now();
      if(m.a==='hi'){if(!was)upd();return}
      if((m.q||'')!==(G.q?.id||''))return;
      if(m.a==='cell'){if(!G.auto&&G.phase==='board'&&[0,1,2,3,4].includes(m.c)&&[0,1,2,3,4].includes(m.r))ask(m.c,m.r);return}
      if(jacts().some(x=>x.a===m.a&&x.i===m.i))acts[m.a]({i:m.i});
      return;
    }
    if(fromKey!==G.ek||m.t==='judge'||!Number.isInteger(m.slot)||!G.teams[m.slot])return;
    const t=G.teams[m.slot];
    if(m.t==='join'&&t&&typeof m.cid==='string'){
      if(t.cid&&t.cid!==m.cid&&on(m.slot)){pub();return}
      G.teams.forEach((x,i)=>{if(x.cid===m.cid&&i!==m.slot)x.cid=null});
      t.cid=m.cid.slice(0,20);t.name=String(m.name||'').trim().slice(0,18)||'Team '+(m.slot+1);last[m.slot]=Date.now();return upd();
    }
    if(!t||!t.cid||t.cid!==m.cid)return;
    const was=on(m.slot);last[m.slot]=Date.now();
    if(m.t==='hi'){if(!was)upd();else if(document.hidden)pub();return}
    if(m.t==='cell'){if(G.auto&&!G.paused&&G.phase==='board'&&G.turn===m.slot&&[0,1,2,3,4].includes(m.c)&&[0,1,2,3,4].includes(m.r))ask(m.c,m.r);return}
    const q=G.q;if(!q||m.q!==q.id||(G.auto&&G.paused))return;
    if(m.t==='pick'){
      const v=q.opts?.[m.v];if(!G.auto||v==null||q.stage!=='clue'||q.done)return;
      if(q.typed){if(q.answers[m.slot]==null){q.answers[m.slot]=v;(q.order??=[]).push(m.slot);upd()}}
      else if(q.buzz===m.slot)score(m.slot,v===clueOf().q[1]);
      return}
    if(m.t==='buzz')buzz(m.slot);
    if(m.t==='ans'&&!G.auto&&q.typed&&q.stage==='clue'&&!q.shown){q.answers[m.slot]=String(m.v).slice(0,80);upd()}
    if(m.t==='wager'&&q.stage==='wager'&&(q.kind==='final'||q.ctl===m.slot)){setW(m.slot,m.v);upd()}
  }
  function buzz(i){const q=G.q;if(!q||q.typed||q.stage!=='clue'||!q.open||q.buzz!=null||q.locked.includes(i))return;q.buzz=i;q.late='';q.at=Date.now();beep();upd()}
  // ---- no-judge mode: phones pick from four choices and timers move the game along
  function mkOpts(){const c=clueOf().q,o=[...new Set([...(c[2]||[]),...shuffle([...(G.q.kind==='final'?[]:B.cats[G.q.c].q.map(x=>x[1])),...shuffle(G.board.r.flat().flatMap(y=>y.q.map(x=>x[1])))])])].filter(x=>norm(x)!==norm(c[1])).slice(0,3);G.q.opts=shuffle([c[1],...o])}
  let tk='',due=0,dur=0,fire=null;
  function plan(){
    if(!G.auto||G.paused||!G.begun||dead)return null;const q=G.q,P=players();
    if(G.phase==='board')return Object.keys(G.used).length>24?{k:'end'+G.round,ms:5000,fn:()=>G.round<2?acts.round2():acts.final()}:null;
    if(G.phase!=='clue')return null;
    if(q.stage==='wager'){const who=q.kind==='final'?P:[q.ctl];return {k:q.id+'w',ms:40000,now:who.every(i=>q.wagers[i]!=null),fn:()=>{who.forEach(i=>q.wagers[i]??=0);acts.go()}}}
    if(q.done)return {k:q.id+'d',ms:6000,fn:acts.back};
    if(q.typed)return {k:q.id+'t',ms:limit()*1000,now:P.every(i=>q.answers[i]!=null),fn:grade};
    if(q.buzz!=null)return {k:q.id+'b'+q.buzz,ms:limit()*1000,fn:()=>score(q.buzz,false)};
    return {k:q.id+'o'+q.locked.length,ms:TM.open*1000,fn:acts.ans};
  }
  function sched(){fire=plan();if(!fire){tk='';return}if(fire.k!==tk){tk=fire.k;dur=fire.ms;due=Date.now()+fire.ms}}
  function grade(){
    const q=G.q,a=clueOf().q[1];snap();q.shown=q.ans=q.done=true;
    for(const i of players()){if(q.kind==='normal'&&q.answers[i]==null)continue;const ok=q.answers[i]===a,v=q.kind==='normal'?q.val:q.wagers[i]||0;G.teams[i].score+=ok?v:-v;q.judged[i]=ok}
    const w=(q.order||[]).find(i=>q.judged[i]);if(w!=null&&q.kind==='normal')G.turn=w;upd();
  }
  setInterval(()=>{if(dead||!G.auto)return;if(!online()||dlg.open){due+=100;return}sched();if(fire&&Date.now()-due>9e4)due=Date.now()+dur;if(fire&&(fire.now||Date.now()>=due)){
    const f=fire,q=G.q,b=q?.buzz,late=!f.now&&q&&q.stage==='clue'&&!q.done;fire=null;
    if(late)q.late=b!=null?'Time\'s up, '+G.teams[b].name+'!':'Time\'s up!';
    f.fn();if(late)timesUp()}},100);
  // ---- answer clock when a person is judging: 5 seconds after a buzz
  const limit=()=>G.q.kind==='final'?TM.final:G.q.typed?TM.all:G.q.kind==='double'?TM.double:TM.buzz,upKey=()=>[G.q.id,G.q.buzz,G.q.locked.length].join(),timing=()=>{const q=G.q;return !G.auto&&G.phase==='clue'&&q.stage==='clue'&&q.at&&(q.typed?!q.shown:q.buzz!=null&&!q.done)};
  function timesUp(){
    try{ac??=new AudioContext();ac.resume?.().catch?.(()=>{});const t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.type='square';o.frequency.value=330;g.gain.setValueAtTime(.2,t);g.gain.setValueAtTime(.2,t+.55);g.gain.exponentialRampToValueAtTime(.001,t+.7);o.connect(g).connect(ac.destination);o.start();o.stop(t+.7)}catch{}
    setTimeout(()=>{if(dead)return;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance('Time\'s up!');u.lang='en-US';speechSynthesis.speak(u)}catch{}},650);
  }
  setInterval(()=>{if(dead||!timing()||G.q.up===upKey())return;const over=Date.now()-G.q.at-limit()*1000;if(over<0)return;if(over>9e4){G.q.at=Date.now();return upd()} // the computer slept
    G.q.up=upKey();timesUp();upd()},100);
  let tile=null,tallies=[],ac=null;
  // The clue grows out of the tile that was picked, and a score jumps when it changes.
  function moves(){
    const el=app.querySelector('.clue'),now=G.teams.map(t=>t.score);
    if(tile&&el){const b=el.getBoundingClientRect();move(el,[{transform:`translate(${tile.x+tile.width/2-b.x-b.width/2}px,${tile.y+tile.height/2-b.y-b.height/2}px) scale(${Math.max(.12,tile.width/b.width)})`,opacity:0},{opacity:1,offset:.35},{transform:'none',opacity:1}],520)}
    if(now.length===tallies.length)now.forEach((v,i)=>{if(v!==tallies[i])bump(app.querySelector(`.score.c${i} .num`))});
    tile=null;tallies=now;
  }
  function beep(){try{ac??=new AudioContext();ac.resume?.().catch?.(()=>{});const o=ac.createOscillator(),g=ac.createGain();o.type='square';o.frequency.value=520;g.gain.setValueAtTime(.15,ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+.35);o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+.36)}catch{}}
  function ask(c,r){
    if(G.used[c+'-'+r])return;tile=app.querySelector(`.cell[data-c="${c}"][data-r="${r}"]`)?.getBoundingClientRect();snap();const kind=G.dd.includes(c+'-'+r)?'double':'normal';
    G.used[c+'-'+r]=1;G.phase='clue';
    G.q={at:Date.now(),id:rid(6),c,r,kind,val:vals()[r],stage:kind==='double'?'wager':'clue',typed:kind==='normal'&&G.mode==='all',open:kind==='normal',buzz:null,locked:[],answers:{},wagers:{},judged:{},shown:false,ans:false,done:false,ctl:G.turn};if(G.auto)mkOpts();upd();
  }
  function score(i,ok){
    const q=G.q;if(q.judged[i]!=null)return;snap();const v=q.kind==='normal'?q.val:(q.wagers[i]||0);
    G.teams[i].score+=ok?v:-v;q.judged[i]=ok;
    if(q.typed){if(ok&&q.kind==='normal'&&!Object.entries(q.judged).some(([k,x])=>x&&+k!==i))G.turn=i;}
    else if(ok){G.turn=i;q.ans=q.done=true;q.open=false}
    else{q.locked.push(i);q.buzz=null;if(q.kind==='double'||(G.auto?players().every(x=>q.locked.includes(x)):q.locked.length>=G.teams.length)){q.ans=q.done=true;q.open=false}}
    upd();
  }
  // Swap in a new list of teams. Whose turn it is and which phones are connected follow each team to its new place.
  function useTeams(list,turnId){
    const was=G.teams,seenAt=last;
    last=list.map(t=>seenAt[was.findIndex(x=>x.id===t.id)]||0);
    G.teams=list.map((t,i)=>({...t,name:/^Team \d+$/.test(t.name)?'Team '+(i+1):t.name}));
    G.turn=Math.max(0,G.teams.findIndex(t=>t.id===turnId));
  }
  // The number typed in the lobby's team box. False when that many teams can't be set.
  function setTeams(){
    const e=$('nt');if(!e||G.phase!=='lobby')return true;
    const want=Math.round(+e.value),n=e.value.trim()===''||!Number.isFinite(want)?G.teams.length:Math.max(1,Math.min(MAXT,want)),keep=n===G.teams.length?null:fitTeams(G.teams,n),joined=G.teams.filter(t=>t.cid).length,stuck=n!==G.teams.length&&!keep;
    tnote=stuck?joined+' teams have joined. Remove one to go lower.':want>MAXT?'The most is '+MAXT+' teams.':'';
    if(keep){
      if(G.begun){const p=G.phase;G.phase='board';snap();G.phase=p}else undo=[];
      const was=G.teams,stay=keep.filter(k=>k>=0).map(k=>was[k]);
      for(const t of was)if(!stay.includes(t))gone[t.id]=t;
      // Typing the old number again brings back the teams that just left, points included.
      const free=Array.from({length:MAXT},(_,i)=>i).filter(i=>!stay.some(t=>t.id===i)).sort((a,b)=>!!gone[b]?.score-!!gone[a]?.score||!!gone[b]-!!gone[a]||a-b);
      while(stay.length<n){const i=free.shift();stay.push(gone[i]||newTeam(i));delete gone[i]}
      useTeams(stay.sort((a,b)=>a.id-b.id),was[G.turn].id);
      save('jgn-teams',n);
    }
    e.value=G.teams.length;if(keep)upd();else render();
    return !stuck;
  }
  // Waits a moment, so that a tap on a button that also ends the typing still lands on that button.
  document.addEventListener('change',e=>{if(e.target.id==='nt'&&!dead)setTimeout(setTeams,250)});
  const acts={
    start(){
      if(!setTeams())return;
      if(!G.board||(G.auto&&!G.teams.some(t=>t.cid)))return;
      gone={};if(G.auto&&!G.teams[G.turn].cid)G.turn=players()[0]; // only a phone can pick
      if(!G.begun){G.begun=true;const P=players();G.turn=P[rnd(P.length)];if(!G.auto)G.turn=0;save('jgn-oseen',[...new Set([...load('jgn-oseen',[]),...G.board.r.flat().flatMap(c=>c.q.map(x=>key(x[0]))),key(G.board.final.q[0])])]);save('jgn-pool',poolOf());save('jgn-cats',[kinds(G.board),...past()].slice(0,60));refill()}
      G.phase='board';upd()},
    play(d){G.judge=d.m==='judge';G.auto=d.m==='auto';if(G.auto){G.jcid=null;G.jkey=mkKey();rebind()}upd();if(dlg.open&&dlg.dataset.view==='settings')acts.settings()},
    settings(){
      const u=base(),curMode=G.auto?'auto':G.judge?'judge':'host';
      dlg.dataset.view='settings';
      dlg.onclose=()=>{delete dlg.dataset.view;dlg.onclose=null;render()};
      swap(dlg,`<div class="row top"><h2 id="dlgt">Settings</h2><button class="main" data-a="close">Done</button></div>
      <div class="set-sec"><h3>Play style</h3><div class="row">${[['buzz','First to buzz'],['all','Every team answers']].map(([m,l])=>btn('mode',l,'seg',`data-m="${m}" aria-pressed="${G.mode===m}"`)).join('')}</div></div>
      <div class="set-sec"><h3>Judge</h3><div class="row">${[['judge','Judge on a phone'],['host','Judge on this screen'],['auto','No judge']].map(([m,l])=>btn('play',l,'seg',`data-m="${m}" aria-pressed="${curMode===m}"`)).join('')}</div>${G.jcid?`<div class="row"><span>Judge ${jOn()?'connected':'offline'}</span>${btn('jfree','Remove judge','quiet')}</div>`:G.judge&&u&&hasCrypto()?`<div class="row">${btn('jlink','Set up judge screen','quiet')}</div>`:''}${G.auto?'<p class="note">The game runs itself. Teams pick clues and answer on their phones, and you can play too.</p>':G.judge&&!G.jcid?'<p class="note">Until a judge joins, questions show on this screen.</p>':''}</div>
      ${G.board||G.begun||G.phase==='board'?`<div class="set-sec"><h3>Questions and game</h3><div class="row">${G.board?btn('edit','Edit questions','quiet'):''}${G.begun||G.phase==='board'?btn('again','New game','quiet'):''}</div></div>`:''}
      <div class="set-sec"><h3>Timers</h3>${Object.keys(TMS).map(k=>`<div class="tmr"><span>${TMS[k][0]}</span><button data-a="tm" data-k="${k}" data-v="-1" aria-label="Less time: ${TMS[k][0]}" ${TM[k]<=3?'disabled':''}>−</button><b>${TM[k]} sec</b><button data-a="tm" data-k="${k}" data-v="1" aria-label="More time: ${TMS[k][0]}" ${TM[k]>=120?'disabled':''}>+</button></div>`).join('')}<div class="row"><button class="quiet" data-a="tmreset">Reset to normal</button></div></div>`);
      if(!dlg.open)dlg.showModal();
    },
    timers(){acts.settings()},
    tm(d){if(!(d.k in TMS))return;const v=TM[d.k],up=d.v==='1',n=up?(v<10?v+1:v+5-v%5):(v<=10?v-1:v%5?v-v%5:v-5);TM[d.k]=Math.max(3,Math.min(120,n));save('jgn-timers',TM);render();acts.settings();dlg.querySelector(`[data-k="${d.k}"][data-v="${d.v}"]`)?.focus()},
    tmreset(){for(const k in TMS)TM[k]=TMS[k][1];save('jgn-timers',TM);render();acts.settings()},
    skip(){sched();if(fire){const f=fire.fn;fire=null;f()}},
    pause(){G.paused=!G.paused;upd()},
    round2(){snap();const P=players(),s=G.teams.map((t,i)=>P.includes(i)?t.score:Infinity);G.round=2;G.used={};G.dd=hide(2);G.turn=s.indexOf(Math.min(...s));G.phase='board';upd()},
    lobby(){G.phase='lobby';upd()},
    cell(d){ask(+d.c,+d.r)},
    open(){G.q.open=true;upd()},
    bz(d){buzz(+d.i)},
    ok(d){score(+d.i,true)},no(d){score(+d.i,false)},
    ans(){snap();G.q.ans=true;G.q.open=false;if(!G.q.typed)G.q.done=true;upd()},
    shown(){G.q.shown=true;upd()},
    back(){snap();const f=G.q.kind==='final';G.q=null;G.phase=f?'over':'board';upd()},
    ctl(d){G.q.ctl=+d.i;G.q.wagers={};upd()},
    setw(d){const e=$('w'+d.i);if(e&&e.value!==''){setW(+d.i,e.value);upd()}},
    go(){const q=G.q;q.stage='clue';q.at=Date.now();if(q.kind==='double')q.buzz=q.ctl;else q.typed=true;upd()},
    final(){snap();G.phase='clue';G.q={id:rid(6),kind:'final',val:0,stage:'wager',typed:true,open:false,buzz:null,locked:[],answers:{},wagers:{},judged:{},shown:false,ans:false,done:false,ctl:null};if(G.auto)mkOpts();upd()},
    reveal(){G.q.vis=true;upd()},
    jmode(){G.judge=!G.judge;upd()},
    jlink(){
      if(!hasCrypto())return;const u=base();if(!u)return;const l=u+'#judge-'+G.room+'-'+G.jkey,k=qrcode(0,'M');k.addData(l);k.make();
      delete dlg.dataset.view;
      swap(dlg,`<h2 id="dlgt">Judge screen</h2><p style="margin:10px 0">Scan with the judge's phone. Only the first device gets in, so scan it before the teams look.</p><div class="qr" style="max-width:300px">${k.createSvgTag({cellSize:8,margin:0,scalable:true})}</div><div class="row" style="margin-top:14px"><a href="${esc(l)}" target="_blank" rel="noopener noreferrer" style="color:var(--ink)">Or open it in a new tab here</a><button class="quiet" data-a="settings">Back</button><button data-a="close">Close</button></div>`);
      dlg.onclose=null;if(!dlg.open)dlg.showModal();
    },
    jfree(){G.jcid=null;jlast=0;G.jkey=mkKey();rebind();upd();if(dlg.open&&dlg.dataset.view==='settings')acts.settings()},
    mode(d){G.mode=d?.m==='buzz'||d?.m==='all'?d.m:(G.mode==='buzz'?'all':'buzz');upd();if(dlg.open&&dlg.dataset.view==='settings')acts.settings()},
    adj(d){snap();G.teams[+d.i].score+=+d.v;upd()},
    free(d){G.teams[+d.i].cid=null;last[+d.i]=0;tnote='';upd()},
    undo(){const s=undo.pop();if(!s)return;const tm=G.teams,G0=G;G=JSON.parse(s);gone={};const jc=G0.jcid,jk=G0.jkey,jm=G0.judge;Object.assign(G,{ek:G0.ek,jcid:jc,jkey:jk,judge:jm,auto:G0.auto,paused:G0.paused,mode:G0.mode});
      // Points go back, but every phone stays with its team, even if the number of teams changed since.
      const back=G.teams;G.teams=tm;useTeams([...back.map(t=>{const x=tm.find(y=>y.id===t.id);return {...t,cid:x?x.cid:null,name:x?x.name:t.name}}),...tm.filter(x=>x.cid&&!back.some(t=>t.id===x.id))],back[G.turn].id);
      save('jgn-teams',G.teams.length);if(G.q)G.q.up=upKey();upd()},
    full(){document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.().catch(()=>{})},
    again(){delete dlg.dataset.view;dlg.onclose=null;swap(dlg,'<h2 id="dlgt">Start a new game?</h2><p style="margin:12px 0">Scores go back to $0 and you get all new questions. Teams stay connected.</p><div class="row"><button class="main" data-a="reset">New game</button><button data-a="close">Cancel</button></div>');if(!dlg.open)dlg.showModal()},
    reset(){dlg.close();again(G);upd();refill()},
    close(){delete dlg.dataset.view;dlg.close()},
    url(){const v=$('u').value.trim();if(/^https?:\/\//.test(v)){save('jgn-url',v);render()}},
    edit(){editor()},
    savebd(){readBoard();G.edited=true;G.board.r.flat().forEach((c,i)=>{c.n=D.cats[i].n;c.q=D.cats[i].q});Object.assign(G.board.final,D.final);dlg.close();upd()},
    paste(){
      const rows=$('bulk').value.trim().split('\n').map(l=>l.split('\t').map(s=>s.trim())).filter(r=>r.length>=3);
      const m=new Map();rows.forEach(r=>{if(!m.has(r[0]))m.set(r[0],[]);m.get(r[0]).push([r[1],r[2]])});
      const cats=[...m].slice(0,10);
      if(![5,10].includes(cats.length)||cats.some(c=>c[1].length<5)){$('perr').textContent='Found '+rows.length+' usable rows in '+m.size+' categories. It needs 5 or 10 categories with 5 rows each.';return}
      readBoard();cats.forEach(([n,q],i)=>D.cats[i]={n,q:q.slice(0,5)});editor(1);
    }
  };
  function editor(keep){
    if(!keep)D={cats:G.board.r.flat().map(c=>({n:c.n,q:c.q})),final:{n:B.final.n,q:B.final.q}};
    delete dlg.dataset.view;
    const qa=(k,q,l)=>`<div class="qa"><span>${l}</span><input id="${k}q" aria-label="${l} clue" value="${esc(q[0])}"><input id="${k}a" aria-label="${l} answer" value="${esc(q[1])}"></div>`;
    swap(dlg,`<div class="row top"><h2 id="dlgt">Edit questions</h2><div class="row"><button class="main" data-a="savebd">Save</button><button data-a="close">Cancel</button></div></div>
    <details><summary>Paste from a spreadsheet</summary><p class="note">Three columns: category, clue, answer. List each category's clues from easiest to hardest. Use 5 categories for round one, or 10 for both rounds.</p><textarea id="bulk" rows="5" aria-label="Rows from a spreadsheet"></textarea><p id="perr" role="alert"></p><button data-a="paste">Use these</button></details>
    ${D.cats.map((c,i)=>(i===0?'<h2>Round one</h2>':i===5?'<h2>Double Jeopardy</h2>':'')+`<fieldset><input id="c${i}" aria-label="Category ${i+1}" value="${esc(c.n)}" style="font-weight:700">${c.q.map((q,r)=>qa('c'+i+r,q,'$'+VALS[r]*(i<5?1:2))).join('')}</fieldset>`).join('')}
    <fieldset><input id="cf" aria-label="Final category" value="${esc(D.final.n)}" style="font-weight:700">${qa('cff',D.final.q,'Final')}</fieldset><p class="note">Edits last for this game. A new game brings new questions.</p>`);
    if(!dlg.open){dlg.showModal();dlg.onclose=null}
  }
  function readBoard(){const ow=(i,r,a)=>{const x=(i<0?D.final.q:D.cats[i].q[r]);return x[1]===a&&x[2]?[x[2]]:[]};const g=k=>$(k).value.trim();D={cats:D.cats.map((c,i)=>({n:g('c'+i),q:c.q.map((_,r)=>[g('c'+i+r+'q'),g('c'+i+r+'a'),...ow(i,r,g('c'+i+r+'a'))])})),final:{n:g('cf'),q:[g('cffq'),g('cffa'),...ow(-1,0,g('cffa'))]}}}
  document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b&&!dead&&!b.disabled)acts[b.dataset.a]?.(b.dataset)});
  document.addEventListener('keydown',e=>{
    if(/INPUT|TEXTAREA/.test(e.target.tagName)||dlg.open||dead||G.phase!=='clue')return;
    if(/^\d$/.test(e.key)&&all().includes((+e.key+9)%10))buzz((+e.key+9)%10); // 1 to 9, and 0 for team 10
    if(e.key===' '&&e.target.tagName!=='BUTTON'){e.preventDefault();if(!G.q.typed&&G.q.kind==='normal'&&!G.q.open&&!G.q.done)acts.open()}
  });
  const btn=(a,l,c='',x='')=>`<button class="${c}" data-a="${a}" ${x}>${l}</button>`;
  // Column counts for a row of teams: --n on a big screen, --m on a small one.
  const cols=(n=G.teams.length)=>`--n:${n>5?Math.ceil(n/2):n};--m:${n<3?n:n===4?2:3}`;
  function scores(){const q=G.q;return (!online()&&G.teams.some(t=>t.cid)?'<p class="warn" data-say style="margin-top:12px">Phones are disconnected. Reconnecting…</p>':'')+`<div class="scores ${G.teams.length>5?'many':''}" style="${cols()}">${G.teams.map((t,i)=>`<div class="score c${i} ${q&&q.buzz===i||G.phase==='board'&&G.turn===i?'lit':''} ${q&&q.locked.includes(i)?'out':''}"><b>${esc(t.name)} <small>${G.phase==='board'&&G.turn===i?'picks next':t.cid&&!on(i)?'phone offline':''}</small></b><span class="num" data-say="${esc(t.name)} ${money(t.score)}">${money(t.score)}</span><span class="adj">${btn('adj','+','',`data-i="${i}" data-v="100" aria-label="Add 100 to ${esc(t.name)}"`)}${btn('adj','−','',`data-i="${i}" data-v="-100" aria-label="Subtract 100 from ${esc(t.name)}"`)}</span></div>`).join('')}</div>`}
  const tbar=()=>`<div class="timer"><i style="animation-duration:${dur}ms;animation-delay:-${Math.max(0,dur-(due-Date.now()))}ms"></i></div>`;
  function render(){
    if(dead)return;
    let h='';const q=G.q,u=base();
    if(G.phase==='lobby'){
      let svg='';if(u&&hasCrypto()){const k=qrcode(0,'M');k.addData(u+'#j-'+G.room+'-'+G.ek);k.make();svg=k.createSvgTag({cellSize:8,margin:0,scalable:true})}
      const n=G.teams.filter(t=>t.cid).length;
      h=`<div class="lobby"><div>${!hasCrypto()?`<div class="warn"><p><b>Secure link needed.</b> Open this page over <code>https://</code> before phones join.</p></div>`:svg?`<div class="qr" role="img" aria-label="QR code to join">${svg}</div><p class="note" style="margin-top:10px;overflow-wrap:anywhere">Scan with your phone camera to join.</p>`:`<div class="warn"><p><b>This copy isn't online yet.</b> Phones can't scan into a file on your computer. Put it online, then open it from its web address.</p><p>Already online? Paste the address:</p><div class="row"><input id="u" aria-label="Web address of this page" style="color:var(--ink)" placeholder="https://">${btn('url','Show QR code')}</div></div>`}</div>
      <div><p><a href="#" style="color:var(--soft)">All games</a></p><h1>Jeopardy Game Night</h1><p style="font-size:20px">Scan the code, pick a team, play from your phone. One phone per team.</p>
      <div class="tcount"><label for="nt">How many teams?</label><input id="nt" type="number" inputmode="numeric" min="1" max="${MAXT}" value="${G.teams.length}" aria-describedby="ntn"><span class="note" id="ntn">1 to ${MAXT}</span></div>${tnote?`<p class="tnote" data-say>${tnote}</p>`:''}
      <div class="slots ${G.teams.length>4?'many':''}">${G.teams.map((t,i)=>`<div class="slot c${i} ${t.cid?'in':''}" ${t.cid?`data-say="${esc(t.name)} is ${on(i)?'ready':'offline'}"`:''}><span>${t.cid?esc(t.name):'Team '+(i+1)+' is open'}</span>${t.cid?(on(i)?'Ready':'Offline')+' '+btn('free','Remove','',`data-i="${i}" aria-label="Remove ${esc(t.name)}"`):''}</div>`).join('')}</div>
      <div class="row" style="margin-top:20px">${G.auto&&!n||!G.board?`<button class="main" data-a="start" disabled>${G.board?'Waiting for a team':'Getting questions…'}</button>`:btn('start',G.begun?'Back to the board':n?'Start game':'Start without phones','main')}${btn('settings','Settings','quiet')}</div>
      <p class="note" data-say style="margin-top:10px">${!online()?'Connecting to phones…':net2==='loading'&&!G.board?'Getting new questions…':net2==='off'?'Can\'t reach new questions, trying again…':G.board?'Ready to play.':'Looking for new questions…'}</p></div></div>`;
    }else if(G.phase==='board'){
      const left=25-Object.keys(G.used).length;
      h=`<h1 class="sr" data-say>${G.round>1?'Double Jeopardy board':'Jeopardy board'}. ${esc(G.teams[G.turn].name)} picks next.</h1><div class="row top"><div class="row">${G.round>1?'<h2>Double Jeopardy</h2>':''}${btn('lobby','Show QR code')}</div><div class="row">${G.auto&&G.paused?btn('pause','Resume',left?'main':''):''}${btn('settings','Settings','quiet')}${btn('undo','Undo','quiet',undo.length?'':'disabled')}${btn('full','Full screen','quiet')}${G.round<2?btn('round2','Double Jeopardy',left?'':'main'):btn('final','Final round',left?'':'main')}</div></div>
      <div class="grid">${B.cats.map(c=>`<div class="cat">${esc(c.n)}</div>`).join('')}${vals().map((v,r)=>B.cats.map((c,i)=>G.used[i+'-'+r]?'<div class="cell used"></div>':`<button class="cell" data-a="cell" data-c="${i}" data-r="${r}" aria-label="${esc(c.n)} for $${v}">$${v}</button>`).join('')).join('')}</div>${scores()}`;
    }else if(G.phase==='clue'){
      const c=clueOf(),T=i=>esc(G.teams[i].name);let body,bar='';
      if(q.stage==='wager'){
        const who=q.kind==='final'?all():[q.ctl];
        body=`<h1 data-say style="font-size:clamp(34px,5vw,72px)">${q.kind==='final'?'Final round':'Daily Double!'}</h1><p data-say style="font-size:24px">${esc(c.n)}</p>
        <div class="subs" style="${who.length<2?'max-width:380px;--n:1':cols()}">${who.map(i=>`<div class="sub c${i}"><b>${T(i)}</b><span>${q.wagers[i]!=null?(q.kind==='final'?'Wager locked in':'Wager '+money(q.wagers[i])):'Wager on your phone, up to '+money(maxW(i))}</span>${G.teams[i].cid?'':`<div class="row" style="flex-wrap:nowrap"><input id="w${i}" type="number" inputmode="numeric" style="color:var(--ink)" aria-label="Wager for ${T(i)}">${btn('setw','Set','',`data-i="${i}" aria-label="Set wager for ${T(i)}"`)}</div>`}</div>`).join('')}</div>`;
        bar=(q.kind==='double'?all().filter(i=>i!==q.ctl).map(i=>btn('ctl','Give to '+T(i),'quiet',`data-i="${i}"`)).join(''):'')+btn('go','Show clue','main',q.kind==='double'&&q.wagers[q.ctl]==null?'disabled':'')+btn('undo','Undo','quiet');
      }else{
        body=`<p data-say style="font-size:20px">${esc(c.n)}${q.kind==='final'?', Final':' for '+money(q.kind==='double'?q.wagers[q.ctl]:q.val)}</p><div class="big" data-say>${hidden()?'Listen to the judge':esc(c.q[0])}</div>`;
        const secs=limit();if(G.auto){if(q.late)body+=`<div class="late" data-say>${esc(q.late)}</div>`;if(fire&&!q.done)body+=tbar()}else if(timing()&&q.up===upKey())body+='<div class="late" data-say>Time\'s up!</div>';else if(timing())body+=`<div class="timer"><i style="animation-duration:${secs}s;animation-delay:-${Math.max(0,(Date.now()-q.at)/1000)}s"></i></div>`;
        if(q.typed){
          if(q.shown)body+=`<div class="subs" style="${cols()}">${all().map(i=>`<div class="sub c${i}" data-say="${T(i)}: ${esc(q.answers[i]??'no answer')}${q.judged[i]!=null?q.judged[i]?', right':', wrong':''}"><b>${T(i)}</b><span>${esc(q.answers[i]??'(no answer)')}</span>${q.kind==='final'?`<span>Wager ${money(q.wagers[i]||0)}</span>`:''}${q.judged[i]!=null?`<b>${q.judged[i]?'Right':'Wrong'}</b>`:G.auto||q.kind==='normal'&&q.answers[i]==null?'':`<div class="row">${btn('ok','Right','',`data-i="${i}" aria-label="${T(i)} right"`)}${btn('no','Wrong','',`data-i="${i}" aria-label="${T(i)} wrong"`)}</div>`}</div>`).join('')}</div>`;
          else body+=`<div class="subs" style="${cols()}">${all().map(i=>`<div class="sub c${i}"><b>${T(i)}</b><span>${q.answers[i]!=null?'Answer in':'Thinking…'}</span></div>`).join('')}</div>`;
          if(q.ans)body+=`<div class="ans" data-say="Answer: ${esc(c.q[1])}">${esc(c.q[1])}</div>`;
          bar=(q.shown?(q.ans?'':btn('ans','Show correct answer','main')):btn('shown','Reveal team answers','main'))+btn('back',q.kind==='final'?'Final scores':'Back to board',q.shown&&q.ans?'main':'');
        }else{
          if(G.auto&&q.buzz==null&&!q.done)body+='<p style="font-size:22px">Buzz in on your phone</p>';
          if(q.buzz!=null&&!q.done)body+=`<div class="who c${q.buzz}" data-say="${T(q.buzz)} ${q.kind==='double'?'is answering':'buzzed'}">${T(q.buzz)}</div>`;
          if(q.ans)body+=`<div class="ans" data-say="Answer: ${esc(c.q[1])}">${esc(c.q[1])}</div>`;
          if(q.done)bar=btn('back','Back to board','main');
          else if(q.buzz!=null)bar=btn('ok','Right','main',`data-i="${q.buzz}"`)+btn('no','Wrong','',`data-i="${q.buzz}"`);
          else bar=(q.open?'<span class="open-lbl" data-say>Buzzers are open</span>'+all().filter(i=>!q.locked.includes(i)&&!on(i)).map(i=>btn('bz',T(i)+' buzzed','quiet',`data-i="${i}"`)).join(''):btn('open','Open buzzers','main'))+btn('ans','No one knows');
        }
        bar+=(hidden()?btn('reveal','Show question to everyone','quiet'):'')+btn('undo','Undo','quiet',undo.length?'':'disabled');
      }
      if(G.auto){bar=btn('skip','Skip ahead','',G.paused?'disabled':'')+btn('pause',G.paused?'Resume':'Pause',G.paused?'main':'quiet')+btn('undo','Undo','quiet',undo.length?'':'disabled');if(q.stage==='wager'&&fire)body+=tbar()}
      h=`<div class="clue">${body}</div><div class="row bar">${bar}</div>${scores()}`;
    }else{
      const o=all().sort((a,b)=>G.teams[b].score-G.teams[a].score),top=G.teams[o[0]].score,w=o.filter(i=>G.teams[i].score===top);
      h=`<div class="clue"><h1 data-say style="font-size:clamp(40px,7vw,100px)">${w.length>1?'It\'s a tie!':'Winner: '+esc(G.teams[o[0]].name)}</h1><div class="subs" style="${cols()}">${o.map(i=>`<div class="sub c${i}"><b>${esc(G.teams[i].name)}</b><span class="num" style="font-size:${G.teams.length>3?'clamp(24px,3.2vw,44px)':'48px'}">${money(G.teams[i].score)}</span></div>`).join('')}</div></div><div class="row bar">${btn('again','New game','main')}${btn('undo','Undo','quiet',undo.length?'':'disabled')}</div>`;
    }
    paint(h);moves();
  }
  let wasOn='',net=null;
  save('jgn-tab',tab);window.keepGame?.(()=>'jgn-game',()=>all().some(on)||jOn(),()=>dead);
  addEventListener('storage',e=>{if(e.key==='jgn-tab'&&!dead&&e.newValue!==JSON.stringify(tab)){dead=true;conns.forEach(c=>c.end(true));if(dlg.open)dlg.close();app.innerHTML='<div class="phone"><h1>This game is open in another tab</h1><p>Close one of them so they don\'t compete.</p><button class="main" data-reload>Use this tab</button></div>'}});
  const wake=()=>{if(!document.hidden)navigator.wakeLock?.request('screen').catch(()=>{})};
  document.addEventListener('visibilitychange',wake);document.addEventListener('click',wake,{once:true});wake();
  rebind=connect(()=>[{key:G.ek,ch:'t'},{key:G.jkey,ch:'jt'}],onMsg,()=>{const n=online();if(n!==net){net=n;render()}pub()});
  setInterval(()=>{const s=all().map(on).join()+jOn();if(s!==wasOn){wasOn=s;render()}pub()},2500);
  save('jgn-game',G);render();refill();
}

// ================= JUDGE =================
function judge(room,key){
  document.title='Jeopardy judge | Game Night';
  if(!room||!isKey(key))return qrOnly('Scan the new judge QR code on the main screen.');
  if(!hasCrypto())return paint('<div class="phone"><h1 data-say>Secure link needed</h1><p>Open this page over <code>https://</code> to join the game.</p></div>');
  const cid=load('jgn-jcid',null)||rid(12);save('jgn-jcid',cid);
  let S=null,at=0,sig='';
  const tx=x=>send(key,'jt',{t:'judge',key,cid,q:S?.q?.id||'',...x});
  const wake=()=>navigator.wakeLock?.request('screen').catch(()=>{});
  connect(()=>[{key,ch:'js'}],m=>{if(S&&m.seq<=S.seq)return;S=m;at=Date.now();render()},()=>{tx({a:'hi'});render()});
  setInterval(()=>{tx({a:'hi'});render()},3000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)wake()});
  app.addEventListener('click',e=>{wake();const b=e.target.closest('button');if(!b)return;const d=b.dataset;
    if(d.c!=null)tx({a:'cell',c:+d.c,r:+d.r});else if(d.j)tx({a:d.j,...(d.i!==''?{i:+d.i}:{})})});
  function render(){
    const lost=!S||Date.now()-at>11000,k=JSON.stringify([lost,S&&{...S,seq:0,mid:0}]);if(k===sig)return;sig=k;
    if(!S)return paint('<div class="phone"><h1 data-say>Connecting the judge screen…</h1><p>Keep the main screen open.</p></div>');
    if(S.jcid!==cid)return paint('<div class="phone"><h1 data-say>There is already a judge</h1><p>Remove them on the main screen, then scan the new code.</p></div>');
    const q=S.q,T=i=>esc(S.teams[i].name),btns=l=>l.map(x=>`<button class="${'ok start go shown back'.split(' ').includes(x.a)?'main':x.a==='undo'||x.a==='reveal'?'quiet':''}" style="flex:1 1 130px;min-height:58px" data-j="${esc(x.a)}" data-i="${x.i??''}">${esc(x.l)}</button>`).join('');
    const status=f=>'<p>'+(q.kind==='double'?[q.ctl]:S.teams.map((_,i)=>i)).map(i=>T(i)+': '+(f(i)?'in':'waiting')).join('<br>')+'</p>';
    let b='',rest=S.acts;
    if(S.phase==='board')b=`<div><h1 data-say style="font-size:24px">${T(S.turn)} picks next</h1><p>Tap their choice.${S.round>1?' Double Jeopardy!':''}</p></div>`+S.cats.map((n,c)=>`<div><b>${esc(n)}</b><div style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px;margin-top:4px">${S.vals.map((v,r)=>`<button style="padding:0" data-c="${c}" data-r="${r}" aria-label="${esc(n)} for $${v}" ${S.used[c+'-'+r]?'disabled':''}>${v}</button>`).join('')}</div></div>`).join('');
    else if(q){
      b=`<p data-say>${esc(q.cat)}${q.kind==='final'?', final round':q.val?' for '+money(q.val):''}</p><h1 data-say style="font-size:28px">${esc(q.clue)}</h1><div class="ans" data-say="Answer: ${esc(q.ans)}" style="font-size:26px">${esc(q.ans)}</div>`;
      if(q.stage==='wager')b=`<h1 data-say style="font-size:clamp(44px,14vw,72px);color:var(--buzz)">${q.kind==='final'?'Final round':'Daily Double!'}</h1><p style="font-size:20px">${esc(q.cat)}</p><p>${q.kind==='final'?'Wagers come first. The question appears after you start the clue.':T(q.ctl)+' wagers first. The question appears after you start the clue.'}</p>`+status(i=>q.gotW[i]);
      else if(q.typed){if(q.shown)b+=S.teams.map((_,i)=>{const a=S.acts.filter(x=>x.i===i);return `<div class="sub c${i}"><b>${T(i)}${q.judged[i]!=null?': '+(q.judged[i]?'right':'wrong'):''}</b><span>${esc(q.answers[i]??'(no answer)')}</span>${a.length?`<div class="row">${btns(a)}</div>`:''}</div>`}).join('');if(!q.shown)b+=status(i=>q.answers[i]!=null);rest=rest.filter(x=>x.i==null)}
      else b+=q.buzz!=null&&!q.done?`<div class="who c${q.buzz}" data-say>${q.up?'Time\'s up, '+T(q.buzz)+'!':T(q.buzz)+' buzzed'}</div>`:q.done?'':'<p data-say>Buzzers are open.</p>';
    }else b=S.phase==='over'?'<h1 data-say>Game over</h1>':'<h1 data-say>You\'re the judge</h1><p>Questions and answers show up here, and only here.</p>';
    paint(`<div class="phone" style="justify-content:flex-start">${lost?'<p class="warn" data-say>Lost the main screen. Reconnecting…</p>':''}${b}<div class="row" style="align-items:stretch">${btns(rest)}</div><p class="note">${S.teams.map((t,i)=>T(i)+' '+money(t.score)).join(' &nbsp; ')}</p></div>`);
  }
  render();
}

// ================= PHONE =================
function phone(room,ek){
  document.title='Jeopardy | Game Night';
  if(!room||!isKey(ek))return qrOnly();
  if(!hasCrypto())return paint('<div class="phone"><h1>Secure link needed</h1><p>Open this page over <code>https://</code> to join the game.</p></div>');
  const cid=load('jgn-cid',null)||rid(12);save('jgn-cid',cid);
  let S=null,at=0,sig='',pick=null,busy='',editing='',had=null;
  const mine=()=>S?S.teams.findIndex(t=>t.cid===cid):-1;
  const tx=(t,x={})=>send(ek,'t',{t,cid,slot:mine(),q:S?.q?.id,...x});
  connect(()=>[{key:ek,ch:'s'}],m=>{if(S&&m.seq<=S.seq)return;const b=S?.q?.buzz;S=m;at=Date.now();if(pick>=S.teams.length)pick=null;if(S.q&&S.q.buzz!==b&&S.q.buzz===mine()&&mine()>=0)navigator.vibrate?.(120);if(mine()>=0)busy='';render()},()=>render());
  setInterval(()=>{if(mine()>=0)tx('hi');render()},3500);
  const wake=()=>navigator.wakeLock?.request('screen').catch(()=>{});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){wake();if(mine()>=0)tx('hi')}});
  let buzzAt=0;const hit=()=>{if(Date.now()-buzzAt<400)return;buzzAt=Date.now();tx('buzz');navigator.vibrate?.(40)};
  // Buzz on touch-down for speed. Screen readers only send a click, so that counts too.
  for(const t of ['pointerdown','click'])app.addEventListener(t,e=>{const b=e.target.closest('.buzz');if(b&&!b.disabled)hit()});
  app.addEventListener('keydown',e=>{if(e.target.matches('.buzz')&&!e.repeat&&(e.key===' '||e.key==='Enter'))hit()});
  app.addEventListener('click',e=>{const o=e.target.closest('[data-o]');if(o&&!o.disabled){app.querySelectorAll('[data-o]').forEach(x=>x.disabled=true);setTimeout(()=>app.querySelectorAll('[data-o]').forEach(x=>x.disabled=false),2500);tx('pick',{v:+o.dataset.o})}const pc=e.target.closest('[data-pc]');if(pc)tx('cell',{c:+pc.dataset.pc,r:+pc.dataset.pr});const b=e.target.closest('[data-p]');if(b){pick=+b.dataset.p;sig='';render()}if(e.target.closest('[data-change]')&&S?.q){editing=S.q.id+S.q.stage;sig='';render()}});
  app.addEventListener('submit',e=>{e.preventDefault();wake();const f=e.target.id;
    if(f==='fj'&&pick!=null&&$('nm')){busy='Joining…';send(ek,'t',{t:'join',cid,slot:pick,name:$('nm').value});setTimeout(()=>{if(mine()<0){busy='That didn\'t go through. Try again or pick another team.';sig='';render()}},4000)}
    if(f==='fa'&&S?.q){const v=$('fv-'+S.q.id)?.value.trim();if(v){tx('ans',{v});editing=''}}
    if(f==='fw'&&S?.q){const v=$('fw-'+S.q.id)?.value;if(v!=null&&v!==''){tx('wager',{v:+v});editing=''}}
    sig='';render()});
  function render(){
    const lost=!S||Date.now()-at>11000;
    const k=JSON.stringify([lost,S&&!at,S&&[S.phase,S.mode,S.auto,S.paused,S.cats,S.used,S.round,S.turn,S.teams,S.q],pick,busy,editing]);if(k===sig)return;sig=k;
    if(!S)return paint(`<div class="phone"><h1 data-say>Finding the game…</h1><p>Keep the main screen open to game <b>${esc(room.toUpperCase())}</b>.</p></div>`);
    const i=mine(),q=S.q;
    if(i<0)return paint(`<form id="fj" class="phone"><h1>Pick your team</h1><div class="picks ${S.teams.length>4?'many':''}">${S.teams.map((t,n)=>`<button type="button" class="pick c${n}" data-p="${n}" aria-pressed="${pick===n}" ${t.cid&&t.on?'disabled':''}>${t.cid&&t.on?esc(t.name)+' (taken)':'Team '+(n+1)}</button>`).join('')}</div><input id="nm" aria-label="Team name" maxlength="18" autocomplete="off" enterkeyhint="go" placeholder="Team name"><p class="note">Use a nickname.</p><button class="main" ${pick==null?'disabled':''}>Join game</button><p data-say>${esc(busy)}</p></form>`);
    const me=S.teams[i];let b='';const msg=(t,s='')=>`<div style="flex:1;display:grid;place-content:center;text-align:center;gap:10px"><h1 data-say>${t}</h1><p data-say>${s}</p></div>`;
    if(S.phase==='lobby')b=msg('You\'re in','Waiting for the host to start.');
    else if(S.phase==='board')b=`<div><h1 data-say style="font-size:26px">${S.turn===i?'Your pick':esc(S.teams[S.turn].name)+' is picking'}</h1><p data-say>${S.turn===i?(S.auto?'Tap a dollar amount.':'Call out a category and dollar amount.'):S.round>1?'Double Jeopardy':''}</p></div>`+(S.cats||[]).map((n,c)=>{const left=S.vals.filter((v,r)=>!S.used[c+'-'+r]).length;return `<div class="mini"><b ${left?'':'class="gone"'}>${esc(n)}</b><div>${S.vals.map((v,r)=>S.used[c+'-'+r]?`<span class="gone">$${v}<i class="sr"> taken</i></span>`:S.auto&&S.turn===i?`<button data-pc="${c}" data-pr="${r}" aria-label="${esc(n)} for $${v}">$${v}</button>`:`<span>$${v}</span>`).join('')}</div></div>`}).join('');
    else if(S.phase==='over'){const t=Math.max(...S.teams.map(x=>x.score)),n=S.teams.filter(x=>x.score===t).length;b=me.score===t?msg(n>1?'You tied for first!':'You won!'):msg('Good game')}
    else if(q){
      const tb=S.tm?`<div class="timer" style="width:100%"><i style="animation-duration:${S.tm.ms}ms;animation-delay:-${S.tm.ms-S.tm.left}ms"></i></div>`:'',choose=()=>tb+`<p data-say style="font-size:20px">${esc(q.clue)}</p>`+q.opts.map((o,n)=>`<button class="opt" data-o="${n}">${esc(o)}</button>`).join('');
      const redo=editing===q.id+q.stage;
      if(q.stage==='wager'){
        const mx=q.kind==='final'?Math.max(0,me.score):Math.max(S.top,me.score);
        if(q.kind==='double'&&q.ctl!==i)b=msg('Daily Double',esc(S.teams[q.ctl].name)+' is making a wager.');
        else if(q.gotW[i]&&!redo)b=msg('Wager locked in')+'<button data-change>Change it</button>';
        else b=`<form id="fw" style="display:grid;gap:14px"><h1 data-say>${esc(q.cat)}</h1><p data-say>How much will you wager? Up to ${money(mx)}.</p><input id="fw-${q.id}" type="number" inputmode="numeric" min="0" max="${mx}" aria-label="Wager" required enterkeyhint="done"><button class="main">Lock in wager</button></form>`;
      }else if(q.typed){
        if(q.judged[i]!=null)b=msg(q.judged[i]?'Right!':'Not this time',q.ans?'Answer: '+esc(q.ans):'');
        else if(q.shown)b=msg(q.gotA[i]?'Answer in':'Time\'s up');
        else if(S.auto)b=q.gotA[i]||!q.opts?msg('Answer in','Waiting for the others.'):choose();
        else if(q.gotA[i]&&!redo)b=msg('Answer in')+'<button data-change>Change it</button>';
        else b=`<form id="fa" style="display:grid;gap:14px"><p data-say style="font-size:21px">${q.hid?'Listen to the judge, then type your answer.':esc(q.clue)}</p><input id="fv-${q.id}" maxlength="80" autocomplete="off" placeholder="Your answer" aria-label="Your answer" required enterkeyhint="send"><button class="main">Send answer</button></form>`;
      }else if(S.auto&&q.buzz===i&&q.opts)b=choose();
      else{
        const st=q.done?(q.judged[i]?'Right!':'Look up'):q.buzz===i?(q.up?'Time\'s up!':'Your answer!'):q.buzz!=null?esc(S.teams[q.buzz].name)+(q.kind==='double'?' is answering':' buzzed'):q.locked.includes(i)?'Locked out':!q.open?'Wait for it…':'';
        b=`<p data-say style="font-size:19px">${q.hid?esc(q.cat)+' for '+money(q.val):esc(q.clue)}</p><button class="buzz" ${st?'disabled data-say':'data-focus data-say="Buzz now."'} ${q.buzz===i&&!q.done?'style="background:var(--c);color:var(--deep)"':''}>${st||'BUZZ'}</button>`;
      }
    }
    paint(`<div class="phone c${i}" style="justify-content:flex-start;padding-bottom:10px"><div class="me"><span>${esc(me.name)}</span><span class="num" data-say="Your score: ${money(me.score)}">${money(me.score)}</span></div>${lost?'<p class="warn" data-say>Lost the main screen. Reconnecting…</p>':S.paused?'<p class="warn" data-say>Game paused</p>':''}${S.auto&&q&&q.done&&q.ans?`<div class="ans" data-say="Answer: ${esc(q.ans)}" style="text-align:center">${esc(q.ans)}</div>`:''}${b}</div>`);
    if(had!=null&&had!==me.score)bump(app.querySelector('.me .num'));had=me.score;
  }
  wake();render();
}
}
