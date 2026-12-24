// Spielregeln (aus der 2D-Version übernommen, mit Haken für die 3D-Effekte)
// ---------- Grundlagen ----------
const cv=document.getElementById('c'),g=cv.getContext('2d');
const $=id=>document.getElementById(id);
const WW=2300,WH=1500,topY=118;const TAU=Math.PI*2;
let W=0,H=0,DPR=1,zoom=1,UI={btn:[]};
const rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>v<a?a:v>b?b:v,hyp=Math.hypot;
function angDiff(a,b){let d=a-b;while(d>Math.PI)d-=TAU;while(d<-Math.PI)d+=TAU;return d}
const store={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},
  set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};

// ---------- Ton & Musik ----------
let AC=null,soundOn=true,musT=null,musStep=0,musNext=0;
function initAudio(){if(AC)return;try{AC=new (window.AudioContext||window.webkitAudioContext)();startMusic()}catch(e){AC=null}}
function tone(f,d,type,v,slide,when){if(!AC||!soundOn)return;try{const t=when||AC.currentTime,o=AC.createOscillator(),ga=AC.createGain();
  o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,f+slide),t+d);
  ga.gain.setValueAtTime(v||.05,t);ga.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(ga);ga.connect(AC.destination);o.start(t);o.stop(t+d+.03)}catch(e){}}
const snd=(f,d=.08,type='sine',v=.05,slide=0)=>tone(f,d,type,v,slide);
const CHORDS=[[220,261.6,329.6],[174.6,220,261.6],[196,246.9,293.7],[164.8,207.7,246.9]];
function startMusic(){if(musT)return;musNext=AC.currentTime+.1;musT=setInterval(()=>{if(!AC||!soundOn||state!=='play'){if(AC)musNext=Math.max(musNext,AC.currentTime+.1);return}
  const boss=wave%5===0,stepLen=boss?.17:.22;
  while(musNext<AC.currentTime+.3){const bar=(musStep>>3)%4,s=musStep%8,ch=CHORDS[bar];
    if(s===0||s===4||(boss&&s===6))tone(ch[0]/2,.38,'triangle',.07,0,musNext);
    const arp=[0,1,2,1,0,2,1,2][s];tone(ch[arp]*(s===5?2:1),.2,'sine',.028,0,musNext);
    if(boss&&s%2===0)tone(90,.05,'square',.02,-40,musNext);
    musNext+=stepLen;musStep++}},90)}

// ---------- Elemente & Zauber ----------
const ELS=['F','W','K','B','E','L'];
const EL={F:{n:'Feuer',c:'#ff7b39',i:'🔥'},W:{n:'Wasser',c:'#3fa9f5',i:'💧'},K:{n:'Frost',c:'#a8ecff',i:'❄️'},
  B:{n:'Blitz',c:'#ffe14a',i:'⚡'},E:{n:'Erde',c:'#b98f5c',i:'⛰️'},L:{n:'Leben',c:'#6fdc6f',i:'💚'}};
const OPP={F:'K',K:'F',W:'B',B:'W'},ORDER='EFWKBL';
const NAMES={E:'Felsbrocken',F:'Flammenstrahl',W:'Wasserstrahl',K:'Frosthauch',B:'Kettenblitz',L:'Heilung',
  EF:'Meteor',EW:'Schlammkugel',EK:'Eisbrocken',EB:'Donnerstein',EL:'Moosfels',
  FW:'Dampfstrahl',FB:'Feuerblitz',FL:'Wärmende Glut',WK:'Eissplitter',WL:'Heilquelle',KB:'Frostblitz',KL:'Winterschutz',BL:'Lebensfunke',
  EFW:'Geysirbombe',EFB:'Sturmmeteor',EFL:'Phönixstein',EWK:'Gletscherbrocken',EWL:'Quellstein',EKB:'Frostdonner',EKL:'Kristallfels',EBL:'Sternenstein',
  FWL:'Heilender Dampf',FBL:'Phönixblitz',WKL:'Eissegen',KBL:'Polarlicht'};
const SPELL_KEYS=Object.keys(NAMES);
let found=store.get('fh_found',{}),bests=[{score:0,wave:0},store.get('rs3_best',{score:0,wave:0}),store.get('rs3_best_v',{score:0,wave:0})];
function spellOf(q){const c={F:0,W:0,K:0,B:0,E:0,L:0};for(const e of q)c[e]++;
  let key='';for(const ch of ORDER)if(c[ch])key+=ch;
  const shape=c.E?'rock':(c.W&&c.K)?'shard':c.B?'bolt':(c.F||c.W||c.K)?'spray':'heal';
  return {c,key,shape,name:NAMES[key]||'',n:q.length}}

// ---------- Gegnertypen ----------
const TYPES={
  kobold:{hp:36,sp:96,r:15,dmg:9,pts:10,cost:1,col:'#86c45a',aff:{}},
  glut:{hp:40,sp:118,r:14,dmg:11,pts:20,cost:2,col:'#ff6a3d',aff:{F:0,S:.5,W:4,K:1.5,I:1.5},noBurn:1},
  frost:{hp:50,sp:88,r:15,dmg:10,pts:20,cost:2,col:'#c4f1ff',aff:{K:0,I:.3,F:2,S:1.6},noFreeze:1},
  slime:{hp:66,sp:72,r:19,dmg:10,pts:20,cost:2,col:'#4fb59e',aff:{E:.6},wet:1,split:1},
  slimeS:{hp:20,sp:112,r:11,dmg:6,pts:8,cost:1,col:'#7ed6c0',aff:{E:.6},wet:1},
  archer:{hp:30,sp:78,r:14,dmg:8,pts:25,cost:2,col:'#b98cff',aff:{},ranged:1},
  golem:{hp:180,sp:54,r:26,dmg:20,pts:60,cost:4,col:'#8d909c',aff:{F:.4,W:.4,K:.4,B:.4,S:.4,I:.4,E:1.3},thr:5,heavy:1},
  boss:{hp:700,sp:50,r:42,dmg:22,pts:500,cost:0,col:'#3b3350',aff:{},thr:8,heavy:1}};
const BOSS_AFF={F:{F:0,S:.5,W:5,K:2,I:2},K:{K:0,I:.3,F:2,S:2},B:{B:0,E:2,W:1}};
const BOSS_WEAK={F:'W',K:'F',B:'E'};
const TIPS={1:'Tippe rechts ein Element an und halte dann rechts gedrückt!',2:'Glutlinge hassen Wasser 💧',3:'Frostlinge schmelzen im Feuer 🔥',
  4:'Schlammis sind nass – Blitz ⚡ trifft doppelt!',5:'Der Wächter wechselt sein Element. Achte auf das Symbol über ihm!',
  6:'Funkenwerfer schießen aus der Ferne – weich aus!',7:'Steingolem: erst 💧 nass machen, dann ❄️ einfrieren, dann ⛰️ zerschmettern!',
  8:'Die Nova 💥 stößt alle Gegner um dich herum weg.'};

// ---------- Spielzustand ----------
let state='menu',P,enemies=[],shots=[],parts=[],texts=[],bolts=[],rings=[],picks=[],toasts=[],decals=[],queue=[],
  wave=0,score=0,spawnQ=[],spawnT=0,clearT=0,time=0,shake=0,banner=null,cam={x:0,y:0},hintT=0,healAcc=0,healT=0,bookBack='menu';
const ptr={move:null,aim:null},mouse={x:0,y:0,down:false,seen:false},keys={};
let aimAuto=false,aimOn=false;

function newGame(){P={x:wcx,y:wcy,r:16,hp:100,max:100,sp:215,inv:0,dir:-Math.PI/2,castCd:0,novaCd:0,novaMax:5,cdMul:1,
    mast:{F:1,W:1,K:1,B:1,E:1,L:1},sprayT:0,walk:0,moving:false};
  enemies=[];shots=[];parts=[];texts=[];bolts=[];rings=[];picks=[];toasts=[];decals=[];queue=[];wave=0;score=0;time=0;shake=0;clearT=0;
  ptr.move=ptr.aim=null;mouse.down=false;resetEnv();cam.x=P.x-W/zoom/2;cam.y=P.y-H/zoom/2;startWave()}

function startWave(){wave++;spawnQ=[];clearT=0;placeScroll();const boss=wave%5===0;let budget=6+wave*4;
  const pool=['kobold'];if(VK)pool.push('glut');if(VK&&wave>=5)pool.push('golem');if(wave>=2)pool.push('glut');if(wave>=3)pool.push('frost');if(wave>=4)pool.push('slime');
  if(wave>=6)pool.push('archer');if(wave>=7)pool.push('golem');
  const debut={2:'glut',3:'frost',4:'slime',6:'archer',7:'golem'}[wave];
  if(debut){const k=debut==='golem'?1:2;for(let i=0;i<k;i++){spawnQ.push(debut);budget-=TYPES[debut].cost}}
  if(boss)budget=Math.floor(budget*.45);
  while(budget>0){let t=pool[Math.random()*pool.length|0];if(TYPES[t].cost>budget)t='kobold';spawnQ.push(t);budget-=TYPES[t].cost}
  for(let i=spawnQ.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[spawnQ[i],spawnQ[j]]=[spawnQ[j],spawnQ[i]]}
  if(boss)spawnQ.unshift('boss');
  spawnT=1.2;banner={t:boss?'Welle '+wave+' – Der Elementarwächter!':'Welle '+wave,s:erupting()?'Der Vulkan bricht aus! Weich den roten Kreisen aus 🔴':VK&&wave===1?'Stoß Gegner in die Lava! Frost ❄️ macht sie begehbar':raining()?'Regen! Alle Gegner sind nass 💧 – Zeit für Blitz ⚡':wave===1?'Im Fluss werden alle nass 💧 – dann trifft der Blitz ⚡ doppelt!':TIPS[wave]||(wave===9?'Frost ❄️ lässt den Fluss zufrieren!':''),life:4.5};
  snd(330,.15,'triangle',.06);setTimeout(()=>snd(440,.2,'triangle',.06),140)}

function spawn(type,x,y){const T=TYPES[type];if(x==null){for(let i=0;i<20;i++){const side=Math.random()*4|0;
      x=side===0?20:side===1?WW-20:rnd(20,WW-20);y=side===2?topY:side===3?WH-20:rnd(topY,WH-20);if(hyp(x-P.x,y-P.y)>380)break}}
  if(VK&&riverD(x,y)<riverHW(x)+50&&!onBridge(x,y))y=riverY(x)+sideOf(x,y)*(riverHW(x)+75);
  let hp=T.hp*(1+.1*(wave-1));if(type==='boss')hp=T.hp*(wave/5)*(1+.05*wave);
  const en={type,x,y,hp,max:hp,r:T.r,wet:0,burn:0,burnP:0,chill:0,frozen:0,freezeImm:0,stun:0,atkT:.4,shootT:rnd(1,2.5),kx:0,ky:0,
    acc:0,accT:0,accFlag:0,wob:rnd(0,TAU),flash:0,born:.45,aura:'F',auraT:7,ringT:3.5,sumT:8};
  enemies.push(en);ring(x,y,T.r*2.2,'#b58cff');burst(x,y,'#b58cff',8,150);return en}

// ---------- Effekte ----------
function part(x,y,vx,vy,life,r,col,grow,z,vz,gr){if(parts.length<(q3<2?480:1100)&&(q3>1||Math.random()<.68))parts.push({x,y,vx,vy,life,max:life,r,col,grow:grow||0,z:gH(x,y)+(z==null?20:z),vz:vz||0,gr:gr||0,s:Math.random()})}
function burst(x,y,col,n,sp){for(let i=0;i<n;i++){const a=rnd(0,TAU),v=rnd(40,sp||200);part(x,y,Math.cos(a)*v,Math.sin(a)*v,rnd(.35,.8),rnd(2,5),col,0,rnd(14,34),rnd(40,230),420)}}
function txt(x,y,s,col,size){texts.push({x:x+rnd(-6,6),y,s,col:col||'#fff',life:.8,size:size||15})}
function toast(s){toasts.push({s,life:3.2});if(toasts.length>3)toasts.shift()}
function decal(x,y,r,col,a){decals.push({x,y,r,col,a:a||.6,life:7});if(decals.length>36)decals.shift()}
function ring(x,y,R,col){rings.push({x,y,R,col,life:.35,max:.35})}

// ---------- Schaden ----------
function aff(en,el){const t=en.type==='boss'?BOSS_AFF[en.aura]:TYPES[en.type].aff;const v=t[el];return v==null?1:v}
function hurt(en,d,flag){if(d<=0){if(flag<0&&en.acc<1)en.accFlag=-1;return}
  en.hp-=d;en.acc+=d;if(en.accFlag<0)en.accFlag=0;if(flag>en.accFlag)en.accFlag=flag;if(d>=2)en.flash=.08}
function freeze(en){const T=TYPES[en.type];en.frozen=en.type==='boss'?1.3:3;en.chill=0;if(!T.wet)en.wet=0;en.burn=0;
  burst(en.x,en.y,'#d9f7ff',8,120);snd(900,.12,'sine',.04,400)}
function addChill(en,a){const T=TYPES[en.type];if(T.noFreeze||en.freezeImm>0||en.frozen>0)return;
  if(en.wet>0){freeze(en);return}en.chill+=a;if(en.chill>=(T.thr||3))freeze(en)}
function knock(en,dx,dy,f){const T=TYPES[en.type],d=hyp(dx,dy)||1,m=T.heavy?.25:1;en.kx+=dx/d*f*m;en.ky+=dy/d*f*m}
// c: Element-Mengen, scale: Stärke des Treffers
function elemHit(en,c,scale,dx,dy){const T=TYPES[en.type],M=P.mast;let f=c.F||0,w=c.W||0,k=c.K||0,b=c.B||0,e=c.E||0;
  const s=Math.min(f,w);f-=s;w-=s;const ic=Math.min(w,k);w-=ic;k-=ic;
  let dmg=0,top=0,zero=false;const use=(el,x)=>{const m=aff(en,el)*x;if(m===0)zero=true;if(m>top)top=m;return m};
  if(s){dmg+=14*s*scale*use('S',1)*(M.F+M.W)/2;en.wet=Math.max(en.wet,3);en.burn=0;if(en.frozen>0){en.frozen=0;en.freezeImm=1}}
  if(w){dmg+=3*w*scale*use('W',1)*M.W;en.wet=6;en.burn=0;if(dx!=null)knock(en,dx,dy,60*scale)}
  if(ic){const m=use('I',1);dmg+=12*ic*scale*m*(M.W+M.K)/2;if(m>0)addChill(en,ic*scale)}
  if(k){const m=use('K',1);dmg+=5*k*scale*m*M.K;if(m>0)addChill(en,k*scale*1.5*M.K)}
  if(b){const m=use('B',en.wet>0?2:1);dmg+=12*b*scale*m*M.B;if(m>0)en.stun=Math.max(en.stun,.25*Math.min(1,scale*2))}
  if(e){let x=1;if(en.frozen>0){x=2.5;en.frozen=0;en.freezeImm=1.5;burst(en.x,en.y,'#e8fbff',14,260);txt(en.x,en.y-en.r-22,'KLIRR!','#bff2ff',20);debris(en.x,en.y,'ice',16,260);flash(en.x,en.y,'#bff2ff',1.2);snd(1200,.15,'square',.04,-800)}
    dmg+=16*e*scale*use('E',x)*M.E;if(dx!=null)knock(en,dx,dy,150)}
  if(f){let x=1;if(en.frozen>0){en.frozen=0;en.freezeImm=1}
    if(en.wet>0&&!T.wet){en.wet=0;x=.5}else if(aff(en,'F')>0&&!T.noBurn&&!(en.type==='boss'&&en.aura==='F')){en.burn=3;en.burnP=5*M.F}
    dmg+=10*f*scale*use('F',x)*M.F}
  hurt(en,dmg,dmg<=0&&zero?-1:top>=1.5?1:0);return dmg}
function hurtP(d){if(P.inv>0||state!=='play')return;P.hp-=d;P.inv=.55;shake=8;snd(140,.2,'sawtooth',.07,-60);txt(P.x,P.y-30,'-'+Math.round(d),'#ff6b6b',18);
  burst(P.x,P.y,'#ff6b6b',8,160);if(P.hp<=0){P.hp=0;gameOver()}}
function heal(a){a*=P.mast.L;const b=P.hp;P.hp=Math.min(P.max,P.hp+a);healAcc+=P.hp-b;
  if(Math.random()<.5)part(P.x+rnd(-14,14),P.y+rnd(-10,10),0,0,.8,4,'#7dff8a',0,8,70)}

// ---------- Zaubern ----------
function addEl(el){const o=OPP[el];const i=o?queue.lastIndexOf(o):-1;
  if(i>=0){queue.splice(i,1);toast(EL[el].n+' und '+EL[o].n+' löschen sich aus!');burst(P.x,P.y-20,'#dddddd',10,120);snd(200,.15,'sawtooth',.04,-100);return}
  if(queue.length>=3)queue.shift();queue.push(el);snd(420+ELS.indexOf(el)*70,.07,'triangle',.05)}
function discover(sp){if(!sp.name||found[sp.key])return;found[sp.key]=1;store.set('fh_found',found);score+=50;
  toast('✨ Neuer Zauber: '+sp.name+'  ('+Object.keys(found).length+'/'+SPELL_KEYS.length+')');
  [523,659,784].forEach((f,i)=>setTimeout(()=>snd(f,.14,'triangle',.05),i*90))}
function sprayCol(c){if(c.F&&c.W)return ['#f2f2f2','#cfd8dc'];if(c.F)return ['#ff8a3c','#ffd15a'];if(c.K)return ['#c9f3ff','#ffffff'];return ['#49b3ff','#9ad7ff']}
function doSpray(dt,sp){const c=sp.c,range=205+15*sp.n,half=.4,cols=sprayCol(c),ca=Math.cos(P.dir),sa=Math.sin(P.dir);
  for(let i=0;i<6;i++){const a=P.dir+rnd(-half,half)*.8,v=rnd(.75,1.05)*range/.42;part(P.x+ca*40,P.y+sa*40,Math.cos(a)*v*1.25,Math.sin(a)*v*1.25,rnd(.38,.55),rnd(5,9),cols[i%2],c.W&&!c.F?14:34,44,c.F?rnd(-20,50):rnd(-30,20),c.W&&!c.F?90:0)}
  P.sprayT-=dt;if(P.sprayT>0)return;P.sprayT=.15*P.cdMul;discover(sp);
  if(Math.random()<.5)snd(c.F?140:c.K?800:300,.12,'sawtooth',.012,rnd(-40,40));
  for(const en of enemies){const dx=en.x-P.x,dy=en.y-P.y,d=hyp(dx,dy);if(d>range+en.r)continue;
    if(Math.abs(angDiff(Math.atan2(dy,dx),P.dir))>half+Math.atan2(en.r,d))continue;elemHit(en,{F:c.F,W:c.W,K:c.K},.22,dx,dy)}
  if((c.K||VK&&c.W)&&!c.F)for(const d of [55,110,165])iceAt(P.x+ca*d,P.y+sa*d,44);if(c.F)meltAt(P.x+ca*110,P.y+sa*110,90);for(const d of [75,130,185]){if(c.F&&!c.W)ignite(P.x+ca*d,P.y+sa*d,20);if(c.W||c.K)douse(P.x+ca*d,P.y+sa*d,40)}
  if(c.L)heal(.8*c.L)}
function castBolt(sp){const c=sp.c,range=350,pts=[[P.x+Math.cos(P.dir)*20,P.y+Math.sin(P.dir)*20]],hit=new Set();flash(P.x+Math.cos(P.dir)*60,P.y+Math.sin(P.dir)*60,'#fff7a8',.8);let t=null,bestS=1e9;
  for(const en of enemies){const dx=en.x-P.x,dy=en.y-P.y,d=hyp(dx,dy);if(d>range+en.r)continue;
    const da=Math.abs(angDiff(Math.atan2(dy,dx),P.dir));if(da>.6+Math.atan2(en.r,d))continue;const sc=d*(1+da);if(sc<bestS){bestS=sc;t=en}}
  if(!t)pts.push([P.x+Math.cos(P.dir)*range*.7+rnd(-20,20),P.y+Math.sin(P.dir)*range*.7+rnd(-20,20)]);
  let jumps=1+c.B*2,sc=1,sw=0;if(!t&&inWater(pts[1][0],pts[1][1])){sw=1;shockWater(pts[1][0],pts[1][1],hit,c.B)}while(t&&jumps-->0){hit.add(t);if(!sw&&inWater(t.x,t.y)){sw=1;shockWater(t.x,t.y,hit,c.B)}pts.push([t.x,t.y]);elemHit(t,{B:c.B,F:c.F,K:c.K},sc);burst(t.x,t.y,'#fff7a8',7,190);flash(t.x,t.y,'#fff27a',.45);sc*=.8;
    let nt=null,nb=160;for(const en of enemies){if(hit.has(en))continue;const d=hyp(en.x-t.x,en.y-t.y);if(d<nb){nb=d;nt=en}}t=nt}
  bolts.push({pts,life:.2,col:c.F?'#ffb060':c.K?'#c8f4ff':'#fff27a'});snd(900,.12,'square',.04,-700)}
function castSpell(sp){discover(sp);const c=sp.c,ca=Math.cos(P.dir),sa=Math.sin(P.dir);let cd=.5;
  if(sp.shape==='rock'){shots.push({k:'rock',x:P.x+ca*22,y:P.y+sa*22,vx:ca*540,vy:sa*540,r:9+4*c.E,life:.95,c,rot:0});cd=.75;snd(160,.12,'triangle',.06,-60)}
  else if(sp.shape==='shard'){const n=sp.n+1,sc=1+(c.W+c.K-2)*.5;for(let i=0;i<n;i++){const a=P.dir+(i-(n-1)/2)*.13;
      shots.push({k:'shard',x:P.x+ca*20,y:P.y+sa*20,vx:Math.cos(a)*660,vy:Math.sin(a)*660,r:6,life:.55,pierce:2,hit:new Set(),sc,a})}cd=.5;snd(1100,.08,'triangle',.04,500)}
  else if(sp.shape==='bolt'){castBolt(sp);cd=.6}
  else if(sp.shape==='heal'){ring(P.x,P.y,110,'#7dff8a');for(const en of enemies){const dx=en.x-P.x,dy=en.y-P.y;if(hyp(dx,dy)<110+en.r)knock(en,dx,dy,260)}snd(520,.25,'sine',.05,260)}
  if(c.L)heal(10*c.L);P.castCd=(cd+.6*c.L)*P.cdMul}
function nova(){if(P.novaCd>0)return;if(!queue.length){toast('Wähle zuerst ein Element!');return}
  const su=superOf(queue);if(su){castSuper(su);return}
  const sp=spellOf(queue),c=sp.c,R=175;discover(sp);
  for(const en of enemies){const dx=en.x-P.x,dy=en.y-P.y;if(hyp(dx,dy)<R+en.r){elemHit(en,c,1.6);knock(en,dx,dy,320)}}
  for(const s of shots)if(s.k==='orb'&&hyp(s.x-P.x,s.y-P.y)<R)s.life=0;
  if(c.L)heal(15*c.L);const col=EL[queue[queue.length-1]].c;ring(P.x,P.y,R,col);ring(P.x,P.y,R*.6,'#fff');
  for(let i=0;i<40;i++){const a=i/40*TAU;part(P.x,P.y,Math.cos(a)*400,Math.sin(a)*400,.4,6,EL[queue[i%queue.length]].c)}
  P.novaCd=P.novaMax;shake=7;flash(P.x,P.y,col,2.6);if(c.K||VK&&c.W)iceAt(P.x,P.y,R);if(c.F)meltAt(P.x,P.y,R);if(c.F&&!c.W)ignite(P.x,P.y,R*.8);if(c.W||c.K)douse(P.x,P.y,R);decal(P.x,P.y+10,R*.8,c.F?'rgba(25,14,8,.9)':c.K?'rgba(225,248,255,.9)':c.W?'rgba(40,110,190,.8)':'rgba(255,240,180,.6)',.45);snd(110,.4,'sawtooth',.08,-60);snd(660,.3,'triangle',.05,-400)}
function rockHit(s,en){const c=s.c;if(en)elemHit(en,{E:c.E},1,s.vx,s.vy);const o={F:c.F,W:c.W,K:c.K,B:c.B},cnt=o.F+o.W+o.K+o.B;
  let col='#b98f5c';
  if(cnt){const R=62+24*cnt;col=o.F&&o.W?'#eeeeee':o.F?'#ff8a3c':o.B?'#ffe14a':o.K?'#c9f3ff':'#49b3ff';ring(s.x,s.y,R,col);
    for(const e2 of enemies)if(hyp(e2.x-s.x,e2.y-s.y)<R+e2.r)elemHit(e2,o,1,e2.x-s.x,e2.y-s.y);burst(s.x,s.y,col,30,320);boom(s.x,s.y,R,col,o);if(o.F&&!o.W)ignite(s.x,s.y,R*.75);if(o.W||o.K)douse(s.x,s.y,R);if(o.B&&inWater(s.x,s.y))shockWater(s.x,s.y,new Set(),o.B);shake=Math.max(shake,4);decal(s.x,s.y,R*.9,o.F&&!o.W?'rgba(25,14,8,.9)':o.K?'rgba(225,248,255,.9)':o.B?'rgba(60,50,10,.8)':'rgba(40,110,190,.8)',o.F&&!o.W?.7:.5)}
  else decal(s.x,s.y,s.r*2.4,'rgba(60,40,20,.9)',.5);
  debris(s.x,s.y,'rock',cnt?12:7,cnt?300:190);burst(s.x,s.y,'#8a6a45',8,180);snd(90,.18,'sawtooth',.06,-40)}

// ---------- Update ----------
function getAim(){aimAuto=false;let on=false,manual=false;
  if(ptr.aim){on=true;const dx=ptr.aim.x-ptr.aim.ox,dy=ptr.aim.y-ptr.aim.oy;if(hyp(dx,dy)>14){P.dir=Math.atan2(dy,dx);manual=true}}
  else if(mouse.down){on=true;manual=true;P.dir=mouseDir()}
  if(on&&!manual){let t=null,b=1e9;for(const en of enemies){const d=hyp(en.x-P.x,en.y-P.y)-en.r;if(d<b){b=d;t=en}}
    if(t&&b<520){P.dir=Math.atan2(t.y-P.y,t.x-P.x);aimAuto=true}}
  return on}
function update(dt){time+=dt;
  // Spieler
  let mx=0,my=0;if(ptr.move){const dx=ptr.move.x-ptr.move.ox,dy=ptr.move.y-ptr.move.oy,d=hyp(dx,dy);if(d>8){const m=Math.min(1,d/55);mx=dx/d*m;my=dy/d*m}}
  if(keys.a||keys.arrowleft)mx-=1;if(keys.d||keys.arrowright)mx+=1;if(keys.w||keys.arrowup)my-=1;if(keys.s||keys.arrowdown)my+=1;
  const ml=hyp(mx,my);if(ml>1){mx/=ml;my/=ml}
  const wet=inWater(P.x,P.y),psp=P.sp*(wet||lavaAt(P.x,P.y)?.78:1);P.moving=ml>.1;P.x=clamp(P.x+mx*psp*dt,30,WW-30);P.y=clamp(P.y+my*psp*dt,topY,WH-30);pushOut(P,P.r);rail(P);
  if(wet&&P.moving&&Math.random()<dt*14){part(P.x+rnd(-10,10),P.y+6,rnd(-60,60),rnd(-60,60),.5,rnd(2,4),'#bfefff',0,18,rnd(60,130),420);if(Math.random()<.15)ring(P.x,P.y+12,26,'#bfefff')}
  if(P.moving){P.walk+=dt*10;if(!ptr.aim&&!mouse.down&&!mouse.seen)P.dir=Math.atan2(my,mx)}
  if(P.inv>0)P.inv-=dt;if(P.castCd>0)P.castCd-=dt;if(P.novaCd>0)P.novaCd-=dt;
  aimOn=getAim();
  if(aimOn){if(!queue.length){if(hintT<=0){toast('Wähle zuerst ein Element!');hintT=2.5}}
    else{const sp=spellOf(queue);if(sp.shape==='spray')doSpray(dt,sp);else if(P.castCd<=0)castSpell(sp)}}
  if(hintT>0)hintT-=dt;
  healT+=dt;if(healT>.45){if(healAcc>=1)txt(P.x,P.y-34,'+'+Math.round(healAcc),'#7dff8a',16);healAcc=0;healT=0}
  // Nachschub
  if(spawnQ.length){spawnT-=dt;if(spawnT<=0&&enemies.length<30){spawn(spawnQ.shift());spawnT=Math.max(.22,.85-wave*.05)}}
  else if(!enemies.length){clearT+=dt;if(clearT>1.1){showUpgrades();return}}
  updEnemies(dt);stepExtra(dt);
  // Geschosse
  for(const s of shots){s.x+=s.vx*dt;s.y+=s.vy*dt;s.life-=dt;
    if(obst.length&&s.life>0)for(const b of obst)if(hyp(s.x-b.x,s.y-b.y)<b.r+s.r*.5){if(s.k==='rock'){rockHit(s,null);hitTree(b,s.vx,s.vy,s.c.E+(s.c.F||s.c.B||s.c.K||s.c.W?1:0))}else burst(s.x,s.y,'#dddddd',4,90);s.life=-1;break}
    if(s.life===-1)continue;
    if(s.k==='orb'){part(s.x,s.y,0,0,.25,4,s.col);if(hyp(s.x-P.x,s.y-P.y)<s.r+P.r){hurtP(s.dmg);s.life=0}continue}
    if(s.k==='rock'){s.rot+=dt*8;part(s.x,s.y,rnd(-20,20),rnd(-20,20),.3,rnd(3,6),s.c.F?'#ff8a3c':s.c.K?'#c9f3ff':s.c.B?'#ffe14a':s.c.W?'#49b3ff':'#8a6a45');let hitEn=null;for(const en of enemies)if(hyp(en.x-s.x,en.y-s.y)<en.r+s.r){hitEn=en;break}
      if(hitEn||s.life<=0||s.x<0||s.y<0||s.x>WW||s.y>WH){rockHit(s,hitEn);s.life=0}}
    else{part(s.x,s.y,0,0,.2,3,'#d9f7ff');for(const en of enemies){if(s.hit.has(en)||hyp(en.x-s.x,en.y-s.y)>en.r+s.r)continue;
        s.hit.add(en);elemHit(en,{W:1,K:1},.6*s.sc,s.vx,s.vy);burst(s.x,s.y,'#d9f7ff',4,120);if(s.pierce--<=0){s.life=0;break}}}}
  shots=shots.filter(s=>s.life>0);
  // Tote Gegner
  const dead=enemies.filter(e=>e.hp<=0);if(dead.length){enemies=enemies.filter(e=>e.hp>0);dead.forEach(kill)}
  // Herzen
  for(const p of picks){p.life-=dt;if(hyp(p.x-P.x,p.y-P.y)<34){p.life=0;heal(18/P.mast.L);snd(700,.15,'sine',.06,300)}}
  picks=picks.filter(p=>p.life>0);
  // Effekte
  for(const p of parts){p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vz-=p.gr*dt;p.vx*=.94;p.vy*=.94;p.r+=p.grow*dt;p.life-=dt}parts=parts.filter(p=>p.life>0);
  for(const t of texts){t.y-=38*dt;t.life-=dt}texts=texts.filter(t=>t.life>0);
  for(const b of bolts)b.life-=dt;bolts=bolts.filter(b=>b.life>0);
  for(const r of rings)r.life-=dt;rings=rings.filter(r=>r.life>0);
  for(const d of decals)d.life-=dt;decals=decals.filter(d=>d.life>0);
  for(const t of toasts)t.life-=dt;toasts=toasts.filter(t=>t.life>0);
  if(banner){banner.life-=dt;if(banner.life<=0)banner=null}
  if(shake>0)shake=Math.max(0,shake-dt*30);
  const vw=W/zoom,vh=H/zoom;cam.x=vw>=WW+80?(WW-vw)/2:clamp(P.x-vw/2,-40,WW-vw+40);cam.y=vh>=WH+80?(WH-vh)/2:clamp(P.y-vh/2,-40,WH-vh+40)}

function updEnemies(dt){const dS=1+.045*(wave-1),pend=[];
  for(const en of enemies){const T=TYPES[en.type],thr=T.thr||3;
    if(T.wet)en.wet=1;else if(raining())en.wet=Math.max(en.wet,1);else if(en.wet>0)en.wet-=dt;
    if(en.burn>0){en.burn-=dt;hurt(en,en.burnP*dt,0);if(Math.random()<dt*26)part(en.x+rnd(-10,10),en.y+rnd(-8,8),rnd(-10,10),0,.5,6,'#ff8a3c',0,rnd(10,en.r*2.4),90)}
    if(en.chill>0)en.chill=Math.max(0,en.chill-dt*.5);if(en.freezeImm>0)en.freezeImm-=dt;if(en.flash>0)en.flash-=dt;if(en.atkT>0)en.atkT-=dt;if(en.born>0)en.born-=dt;
    en.accT+=dt;if(en.accT>.28&&(en.acc>=1||en.accFlag<0)){if(en.acc>=1)txt(en.x,en.y-en.r-8,Math.round(en.acc)+(en.accFlag>0?'!':''),en.accFlag>0?'#ffe14a':'#fff',en.accFlag>0?19:14);
      else txt(en.x,en.y-en.r-8,'immun','#b9c2c9',14);en.acc=0;en.accFlag=0;en.accT=0}
    en.x+=en.kx*dt;en.y+=en.ky*dt;const dec=Math.pow(.01,dt);en.kx*=dec;en.ky*=dec;en.wob+=dt*6;
    const dx=P.x-en.x,dy=P.y-en.y,d=hyp(dx,dy)||1;
    if(en.frozen>0){en.frozen-=dt;if(en.frozen<=0)en.freezeImm=1.5}
    else if(en.stun>0)en.stun-=dt;
    else{let sp=T.sp*(1+Math.min(.45,wave*.014))*(1-Math.min(.6,en.chill/thr*.6)),ux=dx/d,uy=dy/d;if(VK&&!T.ranged&&en.type!=='glut'&&en.type!=='boss'){const s=steer(en);if(s){ux=s[0];uy=s[1]}}
      if(T.ranged){if(d<220){ux=-ux;uy=-uy}else if(d<320){const t=ux;ux=-uy;uy=t;sp*=.6}
        en.shootT-=dt;if(en.shootT<=0&&d<480){en.shootT=2.3;shots.push({k:'orb',x:en.x,y:en.y,vx:dx/d*205,vy:dy/d*205,r:7,life:3,dmg:T.dmg*dS,col:'#d2a8ff'});snd(600,.08,'square',.025,-200)}}
      if(en.type==='boss'){en.auraT-=dt;if(en.auraT<=0){en.auraT=7;en.aura={F:'K',K:'B',B:'F'}[en.aura];txt(en.x,en.y-en.r-40,'Wechsel!','#fff',20);ring(en.x,en.y,90,EL[en.aura].c);snd(260,.3,'triangle',.06,200)}
        en.ringT-=dt;if(en.ringT<=0){en.ringT=3.8;const n=10+Math.min(8,wave/5*2|0),o=rnd(0,TAU);for(let i=0;i<n;i++){const a=o+i/n*TAU;
            shots.push({k:'orb',x:en.x,y:en.y,vx:Math.cos(a)*165,vy:Math.sin(a)*165,r:8,life:4,dmg:12*dS,col:EL[en.aura].c})}snd(200,.2,'square',.04,-80)}
        en.sumT-=dt;if(en.sumT<=0){en.sumT=9;if(enemies.length<14){const t={F:'glut',K:'frost',B:'kobold'}[en.aura];
            pend.push([t,en.x+60,en.y],[t,en.x-60,en.y])}}}
      en.x+=ux*sp*dt;en.y+=uy*sp*dt;
      if(d<en.r+P.r+3&&en.atkT<=0){hurtP(T.dmg*dS);en.atkT=.85}}
    if(d<en.r+P.r-2){en.x-=dx/d*60*dt;en.y-=dy/d*60*dt}
    if(obst.length)pushOut(en,en.r*.8);
    if(world===1&&inWater(en.x,en.y)){if(!T.wet)en.wet=Math.max(en.wet,2.5);en.burn=0;if(en.type==='glut'){hurt(en,9*dt,1);if(Math.random()<dt*8)part(en.x,en.y,rnd(-15,15),0,.8,7,'#f2f2f2',16,20,70)}}
    en.x=clamp(en.x,10,WW-10);en.y=clamp(en.y,topY-14,WH-10)}
  for(const p of pend)spawn(p[0],p[1],p[2]);
  for(let i=0;i<enemies.length;i++)for(let j=i+1;j<enemies.length;j++){const a=enemies[i],b=enemies[j],dx=b.x-a.x,dy=b.y-a.y,d=hyp(dx,dy)||.01,o=a.r+b.r-d;
    if(o>0){const px=dx/d*o*.5,py=dy/d*o*.5;a.x-=px;a.y-=py;b.x+=px;b.y+=py}}}
function kill(en){const T=TYPES[en.type];score+=T.pts;burst(en.x,en.y,T.col,16,240);if(en.type==='golem'||en.type==='boss')debris(en.x,en.y,'rock',en.type==='boss'?34:16,320);if(en.type==='frost')debris(en.x,en.y,'ice',10,220);snd(220,.14,'triangle',.05,-120);
  if(T.split)for(let i=0;i<2;i++)spawn('slimeS',en.x+rnd(-14,14),en.y+rnd(-14,14));
  if(en.type==='boss'){burst(en.x,en.y,'#ffd97a',90,480);boom(en.x,en.y,170,'#ffd97a',{F:1});shake=14;for(let i=0;i<3;i++)picks.push({x:en.x+rnd(-50,50),y:en.y+rnd(-50,50),life:15});toast('🏆 Wächter besiegt!')}
  else if(Math.random()<.085)picks.push({x:en.x,y:en.y,life:12})}

// ---------- Menüs ----------
function show(id){for(const o of ['menu','upg','pause','over','book'])$(o).classList.toggle('on',o===id)}
const UPG=[{i:'❤️',t:'Großes Herz',d:'+25 Leben und volle Heilung',f(){P.max+=25;P.hp=P.max}},
  {i:'👟',t:'Flinke Füße',d:'+12 % Lauftempo',f(){P.sp*=1.12}},
  {i:'⏱️',t:'Schnellzauber',d:'Zauber laden 15 % schneller',f(){P.cdMul*=.85}},
  {i:'💥',t:'Nova-Kern',d:'Nova lädt 25 % schneller',f(){P.novaMax*=.75}},
  ...ELS.map(el=>({i:EL[el].i,t:EL[el].n+'-Meister',d:'+30 % Kraft für '+EL[el].n,f(){P.mast[el]+=.3}}))];
function showUpgrades(){state='upg';ptr.move=ptr.aim=null;mouse.down=false;$('upgT').textContent='Welle '+wave+' geschafft!';
  const pool=UPG.slice(),box=$('cards');box.innerHTML='';
  for(let i=0;i<3;i++){const u=pool.splice(Math.random()*pool.length|0,1)[0],b=document.createElement('button');b.className='card';
    b.innerHTML='<i>'+u.i+'</i>'+u.t+'<small>'+u.d+'</small>';
    b.onclick=()=>{u.f();P.hp=Math.min(P.max,P.hp+P.max*.2);show(null);state='play';startWave()};box.appendChild(b)}
  show('upg');snd(523,.12,'triangle',.06);setTimeout(()=>snd(784,.2,'triangle',.06),120)}
function gameOver(){state='over';let best=bests[world];const rec=score>best.score;if(rec){best=bests[world]={score,wave};store.set(VK?'rs3_best_v':'rs3_best',best)}
  $('overT').textContent=WORLDS[world].name+' · Welle '+wave+' · '+score+' Punkte'+(rec?' · Neuer Rekord! 🏆':'');
  $('overB').textContent='Rekord: '+best.score+' Punkte (Welle '+best.wave+') · Zauber entdeckt: '+Object.keys(found).length+'/'+SPELL_KEYS.length;
  setTimeout(()=>show('over'),700)}
function showBook(back){bookBack=back;const L=$('bookL');L.innerHTML='';$('bookN').textContent='('+Object.keys(found).length+'/'+SPELL_KEYS.length+')';
  for(const k of SPELL_KEYS){const d=document.createElement('div');if(found[k])d.className='new';
    d.innerHTML='<span>'+[...k].map(e=>EL[e].i).join(' ')+'</span>'+(found[k]?NAMES[k]:'???');L.appendChild(d)}
  const S=$('bookS');S.innerHTML='';for(const s of SUPER){const d=document.createElement('div'),k=scrolls[s.k];if(k)d.className='new';d.innerHTML='<span>'+(k?s.i+' '+recipe(s):'📜')+'</span><b>'+(k?s.n:'???')+'</b><br>'+(k?s.d:'Finde die Schriftrolle!');S.appendChild(d)}show('book')}
function menuBest(){$('best').textContent=bests.map((b,i)=>b.score?WORLDS[i].name+': Rekord '+b.score+' Punkte (Welle '+b.wave+')':'').filter(Boolean).join('  ·  ')}
$('bStart').onclick=()=>{initAudio();show(null);newGame();state='play'};
$('bMenu1').onclick=$('bMenu2').onclick=()=>{menuBest();state='menu';show('menu')};
$('bAgain').onclick=()=>{initAudio();show(null);newGame();state='play'};
$('bResume').onclick=()=>{show(null);state='play'};
$('bQuit').onclick=()=>{show(null);newGame();state='play'};
$('bSound').onclick=()=>{soundOn=!soundOn;$('bSound').textContent='Ton: '+(soundOn?'an':'aus')};
$('bBook1').onclick=()=>showBook('menu');$('bBook2').onclick=()=>showBook('pause');$('bBook3').onclick=()=>showBook('over');
$('bBookX').onclick=()=>show(bookBack);
function pause(){if(state!=='play')return;qHold=null;state='pause';ptr.move=ptr.aim=null;mouse.down=false;show('pause')}

// ---------- Eingabe ----------
function layoutUI(){const bs=clamp(H*.1,50,78),gap=10,mx=14,my=16;UI.bs=bs;UI.btn=[];
  for(let i=0;i<6;i++){const col=i%2,row=i/2|0;UI.btn.push({el:ELS[i],x:W-mx-bs/2-(1-col)*(bs+gap),y:H-my-bs/2-(2-row)*(bs+gap)})}
  UI.nova={x:W-mx-2*(bs+gap)-bs*.6-34,y:H-my-bs*.6-24,r:bs*.6};
  UI.plate={x:W-mx-2*bs-gap-12,y:H-my-3*bs-2*gap-34,w:2*bs+gap+24,h:3*bs+2*gap+46};UI.pause={x:W-32,y:32,r:21};
  {const r=Math.min(bs*.42,UI.plate.w/6-7);UI.quick=[0,1,2].map(i=>({x:UI.plate.x+UI.plate.w/2+(i-1)*(r*2+11),y:UI.plate.y-r-14,r}))}
  UI.slots=[0,1,2].map(i=>({x:W/2+(i-1)*52,y:38,r:21}))}
function resize(){DPR=Math.min(window.devicePixelRatio||1,1.5);W=window.innerWidth;H=window.innerHeight;cv.width=Math.round(W*DPR);cv.height=Math.round(H*DPR);resize3D();
  zoom=clamp(Math.min(H/700,W/900),.5,1.5);layoutUI()}
window.addEventListener('resize',resize);
const inC=(o,x,y,pad)=>hyp(x-o.x,y-o.y)<(o.r||UI.bs/2)+(pad||6);
cv.addEventListener('pointerdown',e=>{e.preventDefault();initAudio();if(state!=='play')return;const x=e.clientX,y=e.clientY;
  if(inC(UI.pause,x,y,10)){pause();return}
  for(let i=0;i<3;i++)if(inC(UI.quick[i],x,y,4)){qDown(i,e.pointerId);return}
  for(const b of UI.btn)if(inC(b,x,y)){addEl(b.el);return}
  if(inC(UI.nova,x,y)){nova();return}
  if(x>UI.slots[0].x-34&&x<UI.slots[2].x+34&&y<74){queue=[];snd(250,.06,'sine',.04);return}
  if(e.pointerType==='mouse'){mouse.down=true;mouse.seen=true;mouse.x=x;mouse.y=y;return}
  try{cv.setPointerCapture(e.pointerId)}catch(_){}
  if(x<W*.45&&!ptr.move)ptr.move={id:e.pointerId,ox:x,oy:y,x,y};
  else if(!ptr.aim)ptr.aim={id:e.pointerId,ox:x,oy:y,x,y};
  else if(!ptr.move)ptr.move={id:e.pointerId,ox:x,oy:y,x,y}});
cv.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){mouse.x=e.clientX;mouse.y=e.clientY;mouse.seen=true}
  for(const k of ['move','aim']){const p=ptr[k];if(p&&p.id===e.pointerId){p.x=e.clientX;p.y=e.clientY;
      const dx=p.x-p.ox,dy=p.y-p.oy,d=hyp(dx,dy),m=70;if(d>m){p.ox=p.x-dx/d*m;p.oy=p.y-dy/d*m}}}});
function pUp(e){qUp(e.pointerId);if(e.pointerType==='mouse')mouse.down=false;for(const k of ['move','aim'])if(ptr[k]&&ptr[k].id===e.pointerId)ptr[k]=null}
cv.addEventListener('pointerup',pUp);cv.addEventListener('pointercancel',pUp);
window.addEventListener('keydown',e=>{const k=e.key.toLowerCase();keys[k]=true;if(state!=='play'||e.repeat)return;const qi=QK.indexOf(k);if(qi>=0){qDown(qi,'k'+k);return}
  if(k>='1'&&k<='6')addEl(ELS[+k-1]);else if(k===' '){nova();e.preventDefault()}else if(k==='q')queue=[];else if(k==='escape'||k==='p')pause()});
window.addEventListener('keyup',e=>{qUp('k'+e.key.toLowerCase());keys[e.key.toLowerCase()]=false});
document.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('gesturestart',e=>e.preventDefault());
cv.addEventListener('touchmove',e=>e.preventDefault(),{passive:false});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});

// ---------- Bedienelemente ----------
const FONT='"Fredoka","Trebuchet MS","Segoe UI",sans-serif',OUT='rgba(12,20,22,.85)';
const _mx={};function mix(c,t){const k=c+t;if(_mx[k])return _mx[k];if(c.length===4)c='#'+c[1]+c[1]+c[2]+c[2]+c[3]+c[3];const n=parseInt(c.slice(1),16),r=n>>16,gg=n>>8&255,b=n&255,T=t>0?255:0,a=Math.abs(t);
  return _mx[k]='rgb('+Math.round(r+(T-r)*a)+','+Math.round(gg+(T-gg)*a)+','+Math.round(b+(T-b)*a)+')'}
const _gl={};function glowSpr(col){if(_gl[col])return _gl[col];let h=col;if(h.length===4)h='#'+h[1]+h[1]+h[2]+h[2]+h[3]+h[3];
  const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),gr=x.createRadialGradient(32,32,0,32,32,32);
  gr.addColorStop(0,mix(h,.65));gr.addColorStop(.3,h+'d0');gr.addColorStop(.65,h+'40');gr.addColorStop(1,h+'00');x.fillStyle=gr;x.fillRect(0,0,64,64);return _gl[col]=c}
function glow(col,x,y,r,a){g.globalAlpha=a;g.drawImage(glowSpr(col),x-r,y-r,r*2,r*2);g.globalAlpha=1}
const add=()=>{g.globalCompositeOperation='lighter'},norm=()=>{g.globalCompositeOperation='source-over'};
function emoji(s,x,y,size){g.font=size+'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff';g.fillText(s,x,y)}
function label(s,x,y,size,col,align,bold){g.font=(bold===false?'500 ':'600 ')+size+'px '+FONT;g.textAlign=align||'center';g.textBaseline='middle';
  g.lineWidth=Math.max(3,size/4.5);g.strokeStyle='rgba(8,18,16,.88)';g.lineJoin='round';g.strokeText(s,x,y);g.fillStyle=col||'#fff';g.fillText(s,x,y)}
function circ(x,y,r){g.beginPath();g.arc(x,y,r,0,TAU)}
function ell(x,y,rx,ry,rot){g.beginPath();g.ellipse(x,y,rx,ry,rot||0,0,TAU)}
function stage(){return wave?((wave-1)/5|0)%3:0}
function orb(x,y,r,col,act){g.fillStyle='rgba(0,0,0,.4)';circ(x,y+4,r+4);g.fill();
  if(act){add();glow(col,x,y,r*1.9,.8);norm()}
  const rim=g.createLinearGradient(x,y-r,x,y+r);rim.addColorStop(0,act?'#fffbe0':'#e3cc93');rim.addColorStop(1,act?'#f0a92a':'#5e4a26');g.fillStyle=rim;circ(x,y,r+4);g.fill();
  g.fillStyle='rgba(10,16,18,.9)';circ(x,y,r+.8);g.fill();
  const gr=g.createRadialGradient(x-r*.3,y-r*.4,r*.08,x,y,r);gr.addColorStop(0,mix(col,.6));gr.addColorStop(.55,col);gr.addColorStop(1,mix(col,-.55));g.fillStyle=gr;circ(x,y,r-.8);g.fill();
  const gl=g.createLinearGradient(0,y-r,0,y);gl.addColorStop(0,'rgba(255,255,255,.5)');gl.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gl;ell(x,y-r*.42,r*.68,r*.4);g.fill()}
function drawStick(p,col){if(!p)return;g.strokeStyle='rgba(255,255,255,.45)';g.lineWidth=3;g.fillStyle='rgba(255,255,255,.12)';circ(p.ox,p.oy,60);g.fill();g.stroke();
  const gr=g.createRadialGradient(p.x-8,p.y-10,2,p.x,p.y,28);gr.addColorStop(0,'#fff');gr.addColorStop(1,col);g.globalAlpha=.8;g.fillStyle=gr;circ(p.x,p.y,27);g.fill();g.globalAlpha=1}
function drawUI(){
  // Leben
  const bw=clamp(W*.2,120,230),k=clamp(P.hp/P.max,0,1);g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.roundRect(42,21,bw+12,28,14);g.fill();
  const fr=g.createLinearGradient(0,17,0,45);fr.addColorStop(0,'#f1d68e');fr.addColorStop(1,'#7c5f2a');g.fillStyle=fr;g.beginPath();g.roundRect(42,18,bw+12,28,14);g.fill();
  g.fillStyle='#14201d';g.beginPath();g.roundRect(45,21,bw+6,22,11);g.fill();
  if(k>0){const hg=g.createLinearGradient(0,23,0,41);if(k>.35){hg.addColorStop(0,'#a4f08a');hg.addColorStop(1,'#2fa84f')}else{hg.addColorStop(0,'#ff9a8a');hg.addColorStop(1,'#d42f2f')}g.fillStyle=hg;g.beginPath();g.roundRect(47,23,Math.max(14,(bw+2)*k),18,9);g.fill();
    g.fillStyle='rgba(255,255,255,.3)';g.beginPath();g.roundRect(51,25,Math.max(6,(bw+2)*k-8),5,2.5);g.fill()}
  emoji('❤️',30,33,30);label(Math.ceil(P.hp)+' / '+P.max,48+bw/2,33,14,'#fff');
  label('Welle '+wave,18,68,19,'#ffd97a','left');label('Gegner: '+(enemies.length+spawnQ.length),18,92,14,'#d6efe6','left',false);
  label(score+' ★',W-66,33,22,'#ffd97a','right');
  orb(UI.pause.x,UI.pause.y,UI.pause.r-4,'#55706a',false);g.fillStyle='#fff';g.beginPath();g.roundRect(UI.pause.x-7,UI.pause.y-8,5,16,2);g.fill();g.beginPath();g.roundRect(UI.pause.x+2,UI.pause.y-8,5,16,2);g.fill();
  // Zauberleiste
  const s0=UI.slots[0],s2=UI.slots[2];g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.roundRect(s0.x-34,s0.y-25,s2.x-s0.x+68,56,28);g.fill();
  const pf=g.createLinearGradient(0,s0.y-28,0,s0.y+28);pf.addColorStop(0,'#f1d68e');pf.addColorStop(1,'#7c5f2a');g.fillStyle=pf;g.beginPath();g.roundRect(s0.x-34,s0.y-28,s2.x-s0.x+68,56,28);g.fill();
  g.fillStyle='#1a2a26';g.beginPath();g.roundRect(s0.x-31,s0.y-25,s2.x-s0.x+62,50,25);g.fill();
  for(let i=0;i<3;i++){const s=UI.slots[i],el=queue[i];if(el){orb(s.x,s.y,s.r-3,EL[el].c,true);emoji(EL[el].i,s.x,s.y+1,22)}else{g.fillStyle='rgba(0,0,0,.45)';circ(s.x,s.y,s.r-3);g.fill();g.strokeStyle='rgba(255,255,255,.18)';g.lineWidth=2;g.stroke()}}
  if(queue.length){const sp=spellOf(queue);label(sp.name,W/2,84,20,'#fff')}else label('Zauber mischen →',W/2,84,15,'rgba(255,255,255,.8)');
  let ty=112;for(const t of toasts){g.globalAlpha=clamp(t.life,0,1);label(t.s,W/2,ty,16,'#ffe9a8');ty+=24}g.globalAlpha=1;
  if(banner){const a=clamp(banner.life,0,1),fs=clamp(W*.05,26,46);g.globalAlpha=a*.55;const bgd=g.createLinearGradient(0,0,W,0);bgd.addColorStop(0,'rgba(0,0,0,0)');bgd.addColorStop(.5,'rgba(0,0,0,.8)');bgd.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=bgd;g.fillRect(0,H*.3-fs*.9,W,fs*1.8+(banner.s?34:0));
    g.globalAlpha=a;label(banner.t,W/2,H*.3,fs,'#ffd97a');if(banner.s)label(banner.s,W/2,H*.3+fs*.9+6,clamp(W*.022,14,19),'#fff');g.globalAlpha=1}
  // Elementknöpfe
  const pl=UI.plate;g.fillStyle='rgba(8,16,15,.62)';g.beginPath();g.roundRect(pl.x,pl.y,pl.w,pl.h,26);g.fill();g.strokeStyle='rgba(233,196,106,.75)';g.lineWidth=2;g.stroke();
  label('Elemente mischen',pl.x+pl.w/2,pl.y+15,13,'#ffe9a8');
  const r=UI.bs/2;for(const b of UI.btn){const act=queue.includes(b.el);orb(b.x,b.y,r-2,EL[b.el].c,act);emoji(EL[b.el].i,b.x,b.y+2,r*.9)}
  // Nova: eigener Sonderknopf, bewusst andere Form als die Elemente
  const s0u=superOf(queue),su=s0u&&scrolls[s0u.k]?s0u:null,n=UI.nova,rdy=P.novaCd<=0,star=(R,ri)=>{g.beginPath();for(let i=0;i<24;i++){const a=i/24*TAU-Math.PI/2+(rdy?time*.3:0),rr=i%2?ri:R;g.lineTo(n.x+Math.cos(a)*rr,n.y+Math.sin(a)*rr)}g.closePath()};
  if(rdy){add();glow('#ff5fa2',n.x,n.y,n.r*(1.9+Math.sin(time*4)*.15),.7);norm()}
  g.fillStyle='rgba(0,0,0,.4)';g.save();g.translate(0,4);star(n.r+5,n.r*.82+5);g.fill();g.restore();
  g.fillStyle=rdy?'#fff3c0':'#8d8a80';star(n.r+4,n.r*.82+4);g.fill();
  const ng=g.createRadialGradient(n.x-n.r*.3,n.y-n.r*.4,2,n.x,n.y,n.r);if(rdy){ng.addColorStop(0,'#ffb3d9');ng.addColorStop(.5,'#e0388a');ng.addColorStop(1,'#6a1452')}else{ng.addColorStop(0,'#77747a');ng.addColorStop(1,'#34323a')}
  g.fillStyle=ng;star(n.r,n.r*.82);g.fill();
  if(!rdy){g.save();star(n.r,n.r*.82);g.clip();g.fillStyle='rgba(0,0,0,.55)';g.beginPath();g.moveTo(n.x,n.y);g.arc(n.x,n.y,n.r+2,-Math.PI/2,-Math.PI/2+TAU*(P.novaCd/P.novaMax));g.closePath();g.fill();g.restore();
    label(Math.ceil(P.novaCd)+'',n.x,n.y-4,22,'#fff')}else emoji(su?su.i:'💥',n.x,n.y-6,n.r*(su?.95:.75));
  label(su?'SUPER':'NOVA',n.x,n.y+n.r*.5,13,'#fff');label(su?su.n:'Schockwelle',n.x,n.y+n.r+16,su?14:12,su?'#ffe14a':'#ffd0e8');drawQuick();drawArrow();
  drawStick(ptr.move,'#9fd8c6');drawStick(ptr.aim,'#ffd97a');
  if(wave===1&&time<7&&!mouse.seen){g.globalAlpha=clamp(7-time,0,1)*.85;label('← hier ziehen: laufen',W*.2,H*.72,17,'#fff');label('hier halten: zaubern →',W*.58,H*.72,17,'#fff');g.globalAlpha=1}
  if(k<.3&&state==='play'){const a=.2+Math.sin(time*6)*.08;const v=g.createRadialGradient(W/2,H/2,H*.35,W/2,H/2,H*.8);v.addColorStop(0,'rgba(255,0,0,0)');v.addColorStop(1,'rgba(255,30,30,'+a+')');g.fillStyle=v;g.fillRect(0,0,W,H)}}
function makeNoise(seed){let s=seed>>>0;const r=()=>(s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296,p=new Uint8Array(512),gr=new Float32Array(256),pm=[];
  for(let i=0;i<256;i++){pm[i]=i;gr[i]=r()}for(let i=255;i>0;i--){const j=r()*(i+1)|0,t=pm[i];pm[i]=pm[j];pm[j]=t}for(let i=0;i<512;i++)p[i]=pm[i&255];
  const n=(x,y)=>{const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf),X=xi&255,Y=yi&255,a=gr[p[X+p[Y]]],b=gr[p[X+1+p[Y]]],c=gr[p[X+p[Y+1]]],d=gr[p[X+1+p[Y+1]]];return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v};
  return (x,y,o)=>{let f=0,amp=.5,fr=1;for(let k=0;k<o;k++){f+=n(x*fr+100,y*fr+100)*amp;amp*=.5;fr*=2}return f/(1-Math.pow(.5,o))}}
