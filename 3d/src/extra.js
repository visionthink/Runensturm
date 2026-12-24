// ---------- Schnellzauber ----------
let quick=store.get('rs3_quick',[null,null,null]),qHold=null;const QK=['e','r','f'];
function qDown(i,id){if(!qHold)qHold={i,id,t:performance.now(),done:false}}
function qUp(id){if(!qHold||qHold.id!==id)return;const h=qHold;qHold=null;if(h.done||state!=='play')return;const q=quick[h.i];
  if(!q){toast('Mische einen Zauber und halte den Knopf gedrückt');return}queue=q.slice();snd(620,.09,'triangle',.05,200)}
function qStep(){if(!qHold||qHold.done||performance.now()-qHold.t<450)return;qHold.done=true;if(!queue.length){toast('Mische zuerst einen Zauber');return}
  quick[qHold.i]=queue.slice();store.set('rs3_quick',quick);const su=superOf(queue);toast('Gespeichert: '+(su&&scrolls[su.k]?su.n:spellOf(queue).name));snd(784,.18,'triangle',.06)}
function drawQuick(){UI.quick.forEach((b,i)=>{const q=quick[i],h=qHold&&qHold.i===i&&!qHold.done?clamp((performance.now()-qHold.t)/450,0,1):0;g.fillStyle='rgba(8,16,15,.7)';circ(b.x,b.y,b.r+3);g.fill();g.strokeStyle=q&&q.join()===queue.join()?'#fff':'rgba(233,196,106,.8)';g.lineWidth=2.5;g.stroke();
    if(q){const n=q.length;q.forEach((e,j)=>{const a=-Math.PI/2+j/n*TAU,d=n>1?b.r*.43:0,x=b.x+Math.cos(a)*d,y=b.y+Math.sin(a)*d,r=b.r*(n>1?.42:.72);g.fillStyle=EL[e].c;circ(x,y,r);g.fill();emoji(EL[e].i,x,y+1,r*1.15)})}
    else label('+',b.x,b.y+1,24,'rgba(255,255,255,.55)');
    if(h>0){g.strokeStyle='#ffe14a';g.lineWidth=5;g.beginPath();g.arc(b.x,b.y,b.r+3,-Math.PI/2,-Math.PI/2+h*TAU);g.stroke()}
    if(mouse.seen)label(QK[i].toUpperCase(),b.x+b.r*.8,b.y-b.r*.8,12,'#ffe9a8')})}
// ---------- Brennendes Gras ----------
const BC=20,BW=Math.ceil(WW/BC),BH=Math.ceil(WH/BC),fuel=new Uint8Array(BW*BH),fire=new Float32Array(BW*BH),scor=new Float32Array(BW*BH);let burnN=0,burnT=0,burnDirty=true;const burnD=new Uint8Array(BW*BH*4);
for(let j=0;j<BH;j++)for(let i=0;i<BW;i++){const x=(i+.5)*BC,y=(j+.5)*BC;fuel[j*BW+i]=!VK&&riverD(x,y)>riverHW(x)+32&&Math.abs(x-roadX(y))>34&&hyp(x-wcx,y-wcy)>165&&y>cliff(x)+30&&NZ(x*.006+9,y*.006+50,3)<.62&&!onBridge(x,y)?1:0}
function cells(x,y,r,f){const a=Math.max(0,(x-r)/BC|0),b=Math.min(BW-1,(x+r)/BC|0),c=Math.max(0,(y-r)/BC|0),d=Math.min(BH-1,(y+r)/BC|0);for(let j=c;j<=d;j++)for(let i=a;i<=b;i++)if(hyp((i+.5)*BC-x,(j+.5)*BC-y)<r+6)f(j*BW+i)}
function ignite(x,y,r){if(raining())return;cells(x,y,r,k=>{if(fuel[k]&&fire[k]<=0&&scor[k]<.15&&burnN<130){fire[k]=rnd(1.8,3);burnN++}})}
function douse(x,y,r){cells(x,y,r,k=>{if(fire[k]>0){fire[k]=0;scor[k]=Math.max(scor[k],.6);burnDirty=true;const X=(k%BW+.5)*BC,Y=((k/BW|0)+.5)*BC;part(X,Y,rnd(-15,15),rnd(-15,15),.9,8,'#f2f2f2',14,14,55)}})}
const fireAt=(x,y)=>{const i=x/BC|0,j=y/BC|0;return i>=0&&j>=0&&i<BW&&j<BH&&fire[j*BW+i]>0};
function stepBurn(dt){burnT+=dt;if(burnT<.1)return;const d=burnT;burnT=0;burnN=0;const rn=raining();
  for(let k=0;k<fire.length;k++){if(fire[k]>0){burnN++;fire[k]-=rn?d*4:d;scor[k]=Math.min(1,scor[k]+d*.8);burnDirty=true;const i=k%BW;
      if(!rn&&Math.random()<d*.36){const n=k+[1,-1,BW,-BW][Math.random()*4|0];if(n>=0&&n<fire.length&&Math.abs(n%BW-i)<2&&fuel[n]&&fire[n]<=0&&scor[n]<.15&&burnN<130)fire[n]=rnd(1.8,3)}}
    else if(scor[k]>0){scor[k]=Math.max(0,scor[k]-d*.022);burnDirty=true}}
  for(const en of enemies)if(fireAt(en.x,en.y)&&!TYPES[en.type].noBurn&&aff(en,'F')>0&&en.wet<=0){en.burn=Math.max(en.burn,.8);en.burnP=Math.max(en.burnP,4*P.mast.F)}}
function syncBurn(){if(burnDirty){burnDirty=false;for(let k=0;k<fire.length;k++){burnD[k*4]=scor[k]*255;burnD[k*4+1]=fire[k]>0?255:0}U.burn.value.needsUpdate=true}
  if(burnN)for(let k=0;k<fire.length;k++){if(fire[k]<=0)continue;const s=(k*.618)%1,x=(k%BW+.5)*BC,y=((k/BW|0)+.5)*BC,h=hT(x,y),a=Math.min(1,fire[k]*1.6);
    for(let j=0;j<(q3<2?1:2);j++){const t=(rt*1.5+s*7+j*.5)%1;puffA.put(x+Math.sin(s*40+j*3+rt*2)*7,h+5+t*36,y+Math.cos(s*50+j*2)*7,41*(1.15-t*.6),1.05*(1-t*.5),.36*(1-t),.05*(1-t),.55*a*Math.sin(Math.min(1,t*1.4+.15)*Math.PI),s+j*.3,1)}
    if((k&3)===0)puffN.put(x,h+42+((rt*.7+s)%1)*46,y,38,.05,.045,.04,.26*a*(1-(rt*.7+s)%1),s,1)}}
// ---------- Strom im Fluss ----------
function shockWater(x,y,skip,c){const hit=enemies.filter(e=>!skip.has(e)&&inWater(e.x,e.y)&&hyp(e.x-x,e.y-y)<300);for(let i=0;i<4;i++){const a=rnd(-.5,.5)+(i%2?Math.PI:0),l=rnd(90,230),X=x+Math.cos(a)*l,Y=riverY(X)+(y-riverY(x))*.6+rnd(-26,26);bolts.push({pts:[[x,y],[(x+X)/2+rnd(-20,20),(y+Y)/2+rnd(-20,20)],[X,Y]],life:.32,col:'#8fd8ff',flat:1})}
  ring(x,y,150,'#8fd8ff');flash(x,y,'#8fd8ff',.35);for(const e of hit){bolts.push({pts:[[x,y],[e.x,e.y]],life:.3,col:'#8fd8ff',flat:1});elemHit(e,{B:c},.8);burst(e.x,e.y,'#8fd8ff',6,150)}
  if(hit.length&&!store.get('rs3_h1',0)){store.set('rs3_h1',1);toast('⚡ Der Blitz läuft durchs Wasser!')}}
// ---------- Umstürzende Bäume ----------
const trees=[];
function addTree(o,mesh){o.mesh=mesh;o.hp=2;o.st=0;o.a=0;o.v=0;o.t=0;o.wk=0;o.L=(o.k==='pine'?128:104)*o.s;trees.push(o)}
function hitTree(o,dx,dy,p){if(!o.mesh||o.st)return;o.hp-=p;o.wk=.5;for(let i=0;i<12;i++)part(o.x+rnd(-30,30),o.y+rnd(-26,26),rnd(-40,40),rnd(-40,40),1.1,rnd(3,5),VK?'#8a6a45':'#4c9440',0,rnd(40,90),rnd(-10,60),120);
  if(o.hp>0){snd(130,.12,'square',.04,-40);return}const l=hyp(dx,dy)||1;o.dx=dx/l;o.dy=dy/l;o.st=1;o.a=.03;o.v=.25;const i=obst.indexOf(o);if(i>=0)obst.splice(i,1);snd(95,.7,'sawtooth',.05,-45)}
function stepTrees(dt){for(const o of trees){if(o.wk>0)o.wk-=dt;if(o.st===1){o.v+=(1.3+Math.sin(o.a)*8)*dt;o.a+=o.v*dt;if(o.a>=1.5){o.a=1.5;o.st=2;o.t=0;shake=Math.max(shake,8);snd(60,.5,'sawtooth',.1,-25);
        for(let i=0;i<26;i++){const l=rnd(.1,1)*o.L,s=rnd(-1,1);part(o.x+o.dx*l-o.dy*s*20,o.y+o.dy*l+o.dx*s*20,-o.dy*s*120,o.dx*s*120,rnd(.7,1.3),rnd(9,15),i%3||VK?'#8a6a45':'#4c9440',18,6,rnd(20,70),30)}
        let n=0;for(const e of enemies){const ex=e.x-o.x,ey=e.y-o.y,l=ex*o.dx+ey*o.dy,q=-ex*o.dy+ey*o.dx;if(l>-10&&l<o.L+e.r&&Math.abs(q)<e.r+32){hurt(e,85*P.mast.E,1);e.stun=Math.max(e.stun,1.3);knock(e,-o.dy*Math.sign(q||1),o.dx*Math.sign(q||1),130);n++}}if(n){toast((VK?'🪨 Tropfstein fällt! ':'🌲 Baum fällt! ')+n+(n>1?' Gegner':' Gegner')+' getroffen');score+=n*10}if(burnN&&fireAt(o.x+o.dx*50,o.y+o.dy*50))ignite(o.x+o.dx*60,o.y+o.dy*60,50)}}
    else if(o.st===2){o.t+=dt;if(o.t>7){o.st=3;o.t=0}}else if(o.st===3){o.t+=dt;if(o.t>32&&hyp(P.x-o.x,P.y-o.y)>70){o.st=4;o.t=0;o.a=0}}
    else if(o.st===4){o.t+=dt;if(o.t>1.6){o.st=0;o.hp=2;obst.push(o)}}}}
const _ax=new THREE.Vector3();function syncTrees(){for(const o of trees){const m=o.mesh;m.visible=!(o.st===3&&o.t>2);if(!m.visible)continue;let a=o.st===0||o.st===4?0:o.a,sc=o.st===4?clamp(o.t/1.6,.02,1):1,y=hT(o.x,o.y)-3+Math.min(1,a/1.5)*15-(o.st===3?o.t*32:0);
    if(o.wk>0&&!o.st){_ax.set(1,0,.6).normalize();a=Math.sin(rt*34)*.05*o.wk*2}else _ax.set(o.dy||0,0,-(o.dx||1));m.quaternion.setFromAxisAngle(_ax,a);m.position.set(o.x,y,o.y);m.scale.setScalar(sc)}}
function resetEnv(){fire.fill(0);scor.fill(0);burnN=0;burnDirty=true;sups=[];scroll=null;for(const o of trees){if(o.st){o.st=0;o.a=0;if(!obst.includes(o))obst.push(o)}o.hp=2}}
// ---------- Superzauber ----------
const SUPER=[{k:'drache',n:'Feuerdrache',i:'🐉',q:'BFF',c:'#ff7b39',d:'Ein Drache kreist um dich und speit Feuer'},{k:'tornado',n:'Tornado',i:'🌪️',q:'BKK',c:'#a8ecff',d:'Saugt Gegner an und wirbelt sie durch die Luft'},{k:'meteor',n:'Meteorregen',i:'☄️',q:'EEF',c:'#ffb52e',d:'Brennende Brocken fallen vom Himmel'}];
let scrolls=store.get('rs3_scrolls',{}),sups=[],scroll=null;
const superOf=q=>q.length===3?SUPER.find(s=>s.q===q.slice().sort().join(''))||null:null;
function castSuper(su){if(!scrolls[su.k]){scrolls[su.k]=1;store.set('rs3_scrolls',scrolls);score+=300;if(scroll&&scroll.k===su.k)scroll=null}
  banner={t:su.i+' '+su.n+'!',s:'',life:2};shake=9;ring(P.x,P.y,230,su.c);flash(P.x,P.y,su.c,3);snd(70,1.1,'sawtooth',.09,60);[392,523,659,784].forEach((f,i)=>setTimeout(()=>snd(f,.3,'triangle',.06),i*80));
  sups.push({k:su.k,t:0,x:P.x+Math.cos(P.dir)*90,y:P.y+Math.sin(P.dir)*90,a:P.dir+2,n:0,m:[],hx:0,hy:0});P.novaCd=18*P.novaMax/5}
function stepSuper(dt){for(const s of sups){s.t+=dt;s.n-=dt;
    if(s.k==='bombe')stepBombs(s,dt);
    else if(s.k==='drache'){s.a+=dt*2.1;const r=s.t<1.1?170+Math.pow(1-s.t/1.1,2)*760:s.t>7?170+Math.pow(s.t-7,2)*620:170,px=s.x,py=s.y;s.x=P.x+Math.cos(s.a)*r;s.y=P.y+Math.sin(s.a)*r;s.h=gH(P.x,P.y)+112+Math.sin(s.t*2)*8+(s.t>7?(s.t-7)*120:0);if(s.t>dt*1.5){const w=Math.atan2(s.x-px,s.y-py);s.ry=s.ry==null?w:s.ry+angDiff(w,s.ry)*Math.min(1,dt*9)}
      if(s.t>1&&s.t<7.1){const fx=Math.sin(s.ry||0),fy=Math.cos(s.ry||0),ox=(s.x-P.x)/r,oy=(s.y-P.y)/r,mx=s.x+fx*74,my=s.y+fy*74;s.hx=s.x+fx*165+ox*45;s.hy=s.y+fy*165+oy*45;const gz=gH(mx,my);
        for(let i=0;i<4;i++){const tx=s.hx+rnd(-34,34),ty=s.hy+rnd(-34,34),l=.42;part(mx,my,(tx-mx)/l*1.45,(ty-my)/l*1.45,rnd(.42,.58),rnd(8,12),i%2?'#ff8a3c':'#ffd15a',26,s.h-gz+6,-(s.h-gz)/l*.95,0)}
        if(s.n<=0){s.n=.12;ignite(s.hx,s.hy,46);meltAt(s.hx,s.hy,60);if(Math.random()<.5)snd(120,.2,'sawtooth',.03,-30);for(const e of enemies)if(hyp(e.x-s.hx,e.y-s.hy)<100+e.r){elemHit(e,{F:1},.75);hurt(e,3.5*P.mast.F,0)}}}
      if(s.t>8.3)s.dead=1}
    else if(s.k==='tornado'){let t=null,b=1e9;for(const e of enemies){const d=hyp(e.x-s.x,e.y-s.y)+(TYPES[e.type].heavy?120:0);if(d>70&&d<b){b=d;t=e}}if(t){const d=hyp(t.x-s.x,t.y-s.y);s.x+=(t.x-s.x)/d*115*dt;s.y+=(t.y-s.y)/d*115*dt}s.x=clamp(s.x,60,WW-60);s.y=clamp(s.y,topY,WH-60);
      const fi=s.t<7;for(const e of enemies){const dx=s.x-e.x,dy=s.y-e.y,d=hyp(dx,dy)||1,hv=TYPES[e.type].heavy;if(!fi||d>210)continue;const f=(1-d/230)*(hv?70:330);e.x+=(dx/d*f-dy/d*f*1.1)*dt;e.y+=(dy/d*f+dx/d*f*1.1)*dt;if(d<74){e.stun=Math.max(e.stun,.2);hurt(e,(hv?15:20)*dt*P.mast.B,0);if(!hv)e.up=.25}}
      if(fi&&s.n<=0){s.n=.55;const c=enemies.filter(e=>hyp(e.x-s.x,e.y-s.y)<150);if(c.length){const e=c[Math.random()*c.length|0];bolts.push({pts:[[s.x,s.y],[e.x,e.y]],life:.2,col:'#c8f4ff'});elemHit(e,{B:1},1);flash(e.x,e.y,'#c8f4ff',.6)}snd(rnd(90,150),.5,'sawtooth',.025,40);for(const o of obst.slice())if(o.mesh&&hyp(o.x-s.x,o.y-s.y)<62)hitTree(o,-(o.y-s.y),o.x-s.x,2);douse(s.x,s.y,60)}
      if(s.t>7.8)s.dead=1}
    else{if(s.t<4.6&&s.n<=0){s.n=.24;const near=enemies.filter(e=>hyp(e.x-P.x,e.y-P.y)<430);let x,y;if(near.length&&Math.random()<.75){const e=near[Math.random()*near.length|0];x=e.x+rnd(-24,24);y=e.y+rnd(-24,24)}else{const a=rnd(0,TAU),r=rnd(120,340);x=P.x+Math.cos(a)*r;y=P.y+Math.sin(a)*r}x=clamp(x,20,WW-20);y=clamp(y,topY,WH-20);s.m.push({x,y,t:0,r:rnd(15,24)});snd(700,.5,'sine',.02,-450)}
      for(const m of s.m){m.t+=dt/.75;const k=1-m.t;m.X=m.x+k*300;m.Y=m.y-k*160;m.h=gH(m.x,m.y)+Math.max(0,k)*640;for(let i=0;i<2;i++)part(m.X+rnd(-7,7),m.Y+rnd(-7,7),0,0,.55,rnd(9,14),i?'#ff8a3c':'#ffd15a',-12,m.h-gH(m.X,m.Y),0,0);
        if(m.t>=1){m.dead=1;boom(m.x,m.y,95,'#ff8a3c',{F:1});ring(m.x,m.y,95,'#ff8a3c');debris(m.x,m.y,'rock',9,300);decal(m.x,m.y,80,'rgba(25,14,8,.9)',.7);ignite(m.x,m.y,62);shake=Math.max(shake,6);snd(70,.4,'sawtooth',.08,-35);for(const e of enemies){const d=hyp(e.x-m.x,e.y-m.y);if(d<88+e.r)elemHit(e,{E:1,F:1},1.05,e.x-m.x,e.y-m.y)}for(const o of obst.slice())if(o.mesh&&hyp(o.x-m.x,o.y-m.y)<80)hitTree(o,o.x-m.x||1,o.y-m.y,2)}}
      s.m=s.m.filter(m=>!m.dead);if(s.t>4.6&&!s.m.length)s.dead=1}}
  sups=sups.filter(s=>!s.dead);for(const e of enemies){const t=e.up>0?58:0;if(e.up>0)e.up-=dt;e.lift=(e.lift||0)+(t-(e.lift||0))*Math.min(1,dt*(t?4:7))}}
// Schriftrollen verraten die Rezepte
function placeScroll(){scroll=null;if(!(wave%2))return;const l=SUPER.find(s=>!scrolls[s.k]);if(!l)return;for(let i=0;i<60;i++){const a=rnd(0,TAU),r=rnd(330,620),x=P.x+Math.cos(a)*r,y=P.y+Math.sin(a)*r;if(x<90||x>WW-90||y<170||y>WH-90||riverD(x,y)<riverHW(x)+30||obst.some(o=>hyp(o.x-x,o.y-y)<o.r+34))continue;scroll={k:l.k,x,y};break}
  if(scroll)setTimeout(()=>{if(scroll&&state==='play')toast('📜 Irgendwo liegt eine geheime Schriftrolle!')},4700)}
function stepScroll(){if(!scroll||hyp(scroll.x-P.x,scroll.y-P.y)>42)return;const s=SUPER.find(q=>q.k===scroll.k);scroll=null;scrolls[s.k]=1;store.set('rs3_scrolls',scrolls);score+=100;ring(P.x,P.y,120,'#ffd97a');flash(P.x,P.y,'#ffd97a',2);[523,659,784,1046].forEach((f,i)=>setTimeout(()=>snd(f,.22,'triangle',.06),i*100));
  banner={t:'📜 '+s.i+' '+s.n+'!',s:'Mische '+recipe(s)+' und drücke dann den Nova-Knopf',life:7}}
const recipe=s=>[...s.q].sort((a,b)=>'EFKB'.indexOf(a)-'EFKB'.indexOf(b)).map(e=>EL[e].i).join(' ');
function stepExtra(dt){qStep();stepLava(dt);stepBurn(dt);stepTrees(dt);stepSuper(dt);stepScroll()}
// ---------- Darstellung ----------
MODELS.drache=()=>{const b=new Bau(),r='#c42a1e',d='#6e100e',o='#f2a13a';b.add(sph(15,14,10),r,{p:[0,0,0],s:[.95,.85,1.7],c2:o}).add(sph(11),r,{p:[0,3,25],s:[.8,.8,1.3],c2:o}).add(sph(8),r,{p:[0,9,42],s:[.75,.8,1.4],c2:o});
  b.add(sph(10),r,{p:[0,14,58],s:[.95,.8,1.15],c2:d}).add(sph(6.5),r,{p:[0,12,69],s:[.95,.65,1.3],c2:d}).add(sph(5.5),'#ff8a20',{p:[0,7.5,68],s:[.9,.4,1.3],g:2}).both(sph(2.1),'#ffe36a',{p:[5.6,17.5,64],g:2.6}).both(cone(2.6,19,7),'#f3e6c8',{p:[5.4,24,50],r:[-1.0,0,-.2]}).both(cone(1.3,4,5),'#fff8e0',{p:[3,8.6,76],r:[Math.PI,0,0]});
  for(let i=0;i<7;i++)b.add(sph(10-i*1.25,10,8),r,{p:[Math.sin(i*.6)*3,-1+i*.5,-22-i*11],s:[.8,.75,1.25],c2:o});b.add(cone(8,17,4),d,{p:[-1,2.5,-102],r:[-1.57,0,0],s:[1,1,.35]});
  for(let i=0;i<10;i++)b.add(cone(2.8,9,4),d,{p:[0,14-Math.abs(i-4)*.8,34-i*11.5],r:[-.35,0,0],s:[.5,1,1]});b.both(cone(3.6,15,7),d,{p:[8,-11,-9],r:[Math.PI-.5,0,0]});
  for(const s of [1,-1]){const v=[[0,0,17],[34,9,27],[86,4,5],[70,0,-14],[56,-2,-25],[42,0,-17],[28,-2,-29],[14,0,-20],[0,0,-14]],q=[];for(let i=1;i<v.length-1;i++)for(const k of [0,i,i+1])q.push(v[k][0]*s,v[k][1],v[k][2]);const wg=new THREE.BufferGeometry();wg.setAttribute('position',new THREE.Float32BufferAttribute(q,3));wg.computeVertexNormals();b.add(wg,'#e2562c',{p:[9*s,7,0],k:3,sw:[9*s,7,.62*s],c2:'#8c1c14'});
    for(const [x,y,z] of [[86,4,5],[56,-2,-25],[28,-2,-29]]){const l=hyp(x,z);b.add(cyl(1,1.9,l,5).rotateX(Math.PI/2),d,{p:[(9+x/2)*s,8.4+y/2,z/2],r:[0,Math.atan2(x*s,z),0],k:3,sw:[9*s,7,.62*s]})}}return b.done()};
let scrollM=null,torM=null;
function buildExtra(){T3.drache=new Trupp(MODELS.drache(),1);const l=[colorize(cyl(4.6,4.6,26,14).rotateZ(1.5708),c=>c.set('#f3dfae'))];for(const s of [-1,1])l.push(colorize(cyl(2.2,2.2,8,8).rotateZ(1.5708).translate(s*17,0,0),c=>c.set('#8a4a22')),colorize(sph(3.4,8,6).translate(s*21,0,0),c=>c.set('#e8b84a')));l.push(colorize(cyl(4.9,4.9,4,14).rotateZ(1.5708),c=>c.set('#c4281e')));
  scrollM=new THREE.Mesh(mergeGeometries(l),new THREE.MeshLambertMaterial({vertexColors:true,emissive:'#5a3c10'}));scrollM.castShadow=true;scrollM.scale.setScalar(1.25);scene.add(scrollM);
  // Tornado: zwei ineinander drehende Trichter
  torM=new THREE.Group();for(const [k,a] of [[1,1],[.72,-1]]){const q=new THREE.CylinderGeometry(96*k,11*k,230,36,14,true),p=q.attributes.position;for(let i=0;i<p.count;i++){const u=p.getY(i)/230+.5,w=11+Math.pow(u,1.7)*85,l=hyp(p.getX(i),p.getZ(i))||1;p.setX(i,p.getX(i)/l*w*k);p.setZ(i,p.getZ(i)/l*w*k)}
    const m=new THREE.Mesh(q,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uT:U.t,uTex:U.tex,a:{value:1},n:U.night,s:{value:a}},vertexShader:'uniform float uT;varying vec2 u;varying vec3 nn,vv;void main(){u=uv;vec3 p=position;p.x+=sin(uT*2.6+uv.y*4.)*uv.y*26.;p.z+=cos(uT*2.1+uv.y*3.5)*uv.y*20.;vec4 w=modelViewMatrix*vec4(p,1.);nn=normalMatrix*normal;vv=-w.xyz;gl_Position=projectionMatrix*w;}',
      fragmentShader:`uniform float uT,a,n,s;uniform sampler2D uTex;varying vec2 u;varying vec3 nn,vv;void main(){vec2 q=vec2(u.x*2.+u.y*1.1-uT*1.25,u.y*.85-uT*.35);float t=texture2D(uTex,q).a*.6+texture2D(uTex,q*2.+.3).a*.4;float b=smoothstep(.38,.66,t);float e=1.-abs(dot(normalize(nn),normalize(vv)));vec3 c=mix(vec3(.17,.21,.27),vec3(.80,.88,.95),b)*mix(1.,.35,n);gl_FragColor=vec4(c,a*(.30+.55*b+.25*e)*smoothstep(1.,.72,u.y)*smoothstep(0.,.05,u.y));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`}));m.position.y=115;m.renderOrder=4;torM.add(m)}torM.visible=false;scene.add(torM)}
function syncSuper(dt){for(const s of sups)if(s.k==='drache'&&s.h)T3.drache.put(s.x,s.h,s.y,s.ry||0,1.3,1.3,s.t>7?-.25:.06,rt*7.5,1,0,0,null,0)}
function syncExtraFX(){torM.visible=false;syncBurn();syncTrees();scrollM.visible=!!scroll&&state!=='menu';
  if(scrollM.visible){const h=hT(scroll.x,scroll.y);scrollM.position.set(scroll.x,h+26+Math.sin(rt*2)*4,scroll.y);scrollM.rotation.set(.35,rt*1.3,.12);for(let i=0;i<9;i++)puffA.put(scroll.x,h+i*19,scroll.y,46,1,.72,.22,.3*(1-i/9),0,0);puffA.put(scroll.x,h+26,scroll.y,84,1,.75,.3,.5,0,0)}
  for(const s of sups){if(s.k==='tornado'){const g0=gH(s.x,s.y),a=Math.min(1,s.t*2)*clamp((7.8-s.t)*1.4,0,1);torM.visible=true;torM.position.set(s.x,g0,s.y);torM.scale.set(.4+.6*a,a,.4+.6*a);torM.children.forEach(m=>m.material.uniforms.a.value=a);for(let i=0;i<44;i++){const u=(i*.618+rt*.5)%1,w=10+Math.pow(u,1.35)*78,q=i*2.4+rt*(11-u*5),x=s.x+Math.cos(q)*w+Math.sin(rt*2+u*5)*u*20,y=s.y+Math.sin(q)*w,c=.2+.2*u+(Math.sin(q)>0?.12:-.05);puffN.put(x,g0+4+u*200,y,36+u*62,c*.82,c*.94,c*1.08,.4*a*(1-u*.7),(i*.37)%1,1)}
      for(let i=0;i<16;i++){const u=(i*.37+rt*.33)%1,q=i*1.9+rt*8,w=22+u*88;puffA.put(s.x+Math.cos(q)*w,g0+8+u*170,s.y+Math.sin(q)*w,13,.4,.8,1,.7*a,0,0)}}}
  if(P&&state==='play'){const su=superOf(queue);if(su&&P.novaCd<=0&&scrolls[su.k])for(let i=0;i<10;i++){const q=i/10*TAU+rt*3,c=lin(su.c);puffA.put(P.x+Math.cos(q)*34,(P.hz||0)+10+((i*.3+rt)%1)*50,P.y+Math.sin(q)*34,15,c.r,c.g,c.b,.9,0,0)}}}
function superLights(L){if(VK&&state!=='menu'){const d=riverD(P.x,P.y);L.push({x:P.x,h:30,y:riverY(P.x),c:lin('#ff5a1a'),i:1.5,w:d<260?7:.5})}for(const s of sups){if(s.k==='drache'&&s.hx)L.push({x:s.hx,h:60,y:s.hy,c:lin('#ff8a3c'),i:2.2,w:12});if(s.k==='tornado')L.push({x:s.x,h:90,y:s.y,c:lin('#a8ecff'),i:.9,w:6});if(s.m&&s.m[0])L.push({x:s.m[0].X,h:s.m[0].h,y:s.m[0].Y,c:lin('#ff8a3c'),i:2,w:8})}
  if(burnN){let b=1e9,k0=-1;for(let k=0;k<fire.length;k++)if(fire[k]>0){const d=hyp((k%BW+.5)*BC-P.x,((k/BW|0)+.5)*BC-P.y);if(d<b){b=d;k0=k}}if(k0>=0)L.push({x:(k0%BW+.5)*BC,h:45,y:((k0/BW|0)+.5)*BC,c:lin('#ff7a30'),i:Math.min(1.6,.5+burnN*.03)*(.85+Math.random()*.3),w:3})}}
function superRocks(n){for(const s of sups)for(const m of s.m)if(m.h&&n<160){setM(rockM,n,m.X,m.h,m.Y,rt*7,m.r,m.r,m.r,rt*5);rockM.setColorAt(n++,c3.setRGB(3.2,1.1,.35))}return n}
function drawArrow(){if(!scroll||state!=='play')return;const [x,y]=proj(scroll.x,30,scroll.y);if(x>30&&x<W-30&&y>90&&y<H-30)return;const a=Math.atan2(scroll.y-P.y,scroll.x-P.x),c=Math.cos(a),s=Math.sin(a),k=Math.min((W/2-70)/Math.abs(c||.01),(H/2-120)/Math.abs(s||.01)),X=clamp(W/2+c*k,50,UI.plate.x-50),Y=H/2+s*k;
  g.save();g.translate(X,Y);g.fillStyle='rgba(8,16,15,.7)';circ(0,0,24);g.fill();g.strokeStyle='#e9c46a';g.lineWidth=2.5;g.stroke();g.rotate(a);g.fillStyle='#ffd97a';g.beginPath();g.moveTo(38,0);g.lineTo(27,-9);g.lineTo(27,9);g.closePath();g.fill();g.restore();emoji('📜',X,Y+1,24)}
