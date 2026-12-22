// ---------- Vulkanhöhle ----------
const sideOf=(x,y)=>y<riverY(x)?-1:1,lavaAt=(x,y)=>VK&&riverD(x,y)<riverHW(x)-6&&!onBridge(x,y)&&!onIce(x,y),erupting=()=>VK&&wave>0&&wave%4===0;
const onB=(o,m)=>Math.abs(o.x-bridge.x)<bridge.hw+6&&Math.abs(o.y-bridge.y)<bridge.hl+(m||0);
// Gegner meiden die Lava und nehmen die Brücke
function steer(en){const a=sideOf(en.x,en.y),b=sideOf(P.x,P.y),pb=onB(P,0),B=bridge,to=(x,y)=>{const l=hyp(x-en.x,y-en.y)||1;return [(x-en.x)/l,(y-en.y)/l]};
  if(onB(en,2))return pb?null:to(B.x,B.y+b*(B.hl+30));const ex=B.x,ey=B.y+a*(B.hl+24);
  if(pb||a!==b){if(pb&&onIce(en.x,en.y))return null;return Math.abs(en.x-ex)<24&&Math.abs(en.y-ey)<44?to(B.x,B.y):avoid(en,to(ex,ey),a)}return avoid(en,to(P.x,P.y),a)}
function avoid(en,d,a){const x=en.x+d[0]*50,y=en.y+d[1]*50,g=riverHW(x)+en.r+12-riverD(x,y);if(g>0&&Math.abs(en.x-bridge.x)>30){const k=Math.min(1.6,g/22);d[1]+=a*k;const l=hyp(d[0],d[1])||1;d[0]/=l;d[1]/=l}return d}
let lavT=0,bombT=0;
function stepLava(dt){if(!VK)return;lavT-=dt;
  if(lavaAt(P.x,P.y)){if(P.inv<=0){hurtP(12);if(lavT<=0){lavT=5;toast('🔥 Raus aus der Lava! Frost macht sie fest')}}if(Math.random()<dt*30)part(P.x+rnd(-12,12),P.y+rnd(-8,8),rnd(-20,20),0,.6,7,'#ff8a3c',0,10,80)}
  for(const e of enemies){if(e.type==='glut'||e.type==='boss'||e.type==='archer'||e.up>0||!lavaAt(e.x,e.y))continue;hurt(e,(TYPES[e.type].heavy?70:85)*dt,1);e.wet=0;e.frozen=0;e.lav=1;if(Math.random()<dt*28)part(e.x+rnd(-12,12),e.y+rnd(-8,8),rnd(-20,20),0,.6,8,'#ff8a3c',0,14,90);if(e.hp<=0){score+=15;boom(e.x,e.y,50,'#ff8a3c',{});if(lavT<=0){lavT=6;toast('🌋 In die Lava gestoßen! +15')}}}
  if(erupting()&&enemies.length+spawnQ.length){bombT-=dt;if(bombT<=0){bombT=rnd(.75,1.35);let s=sups.find(q=>q.k==='bombe');if(!s)sups.push(s={k:'bombe',t:0,n:0,m:[]});const c=Math.random()<.45,a=rnd(0,TAU),r=c?rnd(0,60):rnd(120,420),x=clamp(P.x+Math.cos(a)*r,30,WW-30),y=clamp(P.y+Math.sin(a)*r,topY,WH-30);s.m.push({x,y,t:0,r:rnd(15,21)});rings.push({x,y,R:74,col:'#ff4a22',life:1.35,max:1.35},{x,y,R:40,col:'#ff4a22',life:1.35,max:1.35});snd(500,.8,'sine',.018,-330);if(Math.random()<.4)shake=Math.max(shake,3)}}}
function stepBombs(s,dt){for(const m of s.m){m.t+=dt/1.35;const k=1-m.t;m.X=m.x+k*220;m.Y=m.y-k*260;m.h=gH(m.x,m.y)+Math.max(0,k)*(520+k*300);part(m.X+rnd(-6,6),m.Y+rnd(-6,6),0,0,.6,rnd(9,13),'#ff8a3c',-10,m.h-gH(m.X,m.Y),0,0);
    if(m.t>=1){m.dead=1;boom(m.x,m.y,80,'#ff8a3c',{F:1});debris(m.x,m.y,'rock',7,260);decal(m.x,m.y,66,'rgba(10,6,5,.9)',.7);shake=Math.max(shake,5);snd(70,.35,'sawtooth',.07,-35);if(hyp(P.x-m.x,P.y-m.y)<66)hurtP(14);for(const e of enemies)if(e.type!=='glut'&&hyp(e.x-m.x,e.y-m.y)<72+e.r)hurt(e,26,0)}}
  s.m=s.m.filter(m=>!m.dead);if(!erupting()&&!s.m.length)s.dead=1}
// Stalagmiten statt Bäume
function geoStal(seed){const l=[],q=(x,z,r,h,k)=>{const g2=new THREE.CylinderGeometry(.5,r,h,9,8),p=g2.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i)/h+.5,a=Math.atan2(p.getZ(i),p.getX(i)),n=NZ(Math.cos(a)*1.6+seed*7+k,y*7+Math.sin(a)*1.6,2),w=(.72+n*.62)*(1-y*.12);p.setX(i,p.getX(i)*w+x);p.setZ(i,p.getZ(i)*w+z);p.setY(i,p.getY(i)+h/2)}l.push(colorize(g2,(c,X,Y)=>{const t=clamp(Y/h,0,1);c.set('#5b2a1c').lerp(C('#4b434f'),sm(0,.28,t)).lerp(C('#8a7f8c'),t*.75)}))};
  q(0,0,25,128,0);q(20,9,13,62,3);q(-17,12,12,48,5);q(5,-19,12,74,8);return mergeGeometries(l)}
let emberN=70;
function buildCave(stone,rocks){
  // Leuchtende Kristalle
  const oc=[];for(const [x,z,r,h,rx,rz] of [[0,0,5,20,0,0],[6,2,3.6,14,.15,-.42],[-6,1,3.6,13,-.1,.46],[1,-6,3.2,12,-.45,0],[2,6,2.8,9,.5,-.1]]){const q=new THREE.CylinderGeometry(.2,r,h*.4,6).translate(0,h*.8,0),w=new THREE.CylinderGeometry(r,r*.75,h*.6,6).translate(0,h*.3,0);for(const k of [q,w])oc.push(colorize(k.rotateX(rx).rotateZ(rz).translate(x,0,z),(c,X,Y)=>c.setScalar(.5+Y/h*.7)))}
  const cg=mergeGeometries(oc),cm=new THREE.MeshLambertMaterial({vertexColors:true,emissive:'#ffffff',flatShading:true});cm.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','totalEmissiveRadiance=vColor.rgb*.85;')};cm.customProgramCacheKey=()=>'kristall';
  const cr=[],cc=['#7a3cff','#b03cff','#2f8cff','#ff4a8a'];for(let i=0;i<70;i++){const x=rr(-60,WW+60),y=rr(100,WH+130);if(riverD(x,y)<riverHW(x)+50||Math.abs(x-roadX(y))<46||hyp(x-wcx,y-wcy)<200||obst.some(o=>hyp(o.x-x,o.y-y)<o.r+26))continue;const c=cc[R()*4|0],n=1+R()*3|0;for(let k=0;k<n;k++){const X=x+rr(-24,24),Y=y+rr(-20,20);cr.push({x:X,y:hT(X,Y)-2,z:Y,s:rr(.7,1.9),r:rr(0,6),rx:rr(-.15,.15),rz:rr(-.15,.15),c:C(c)})}}
  scatter(cg,cm,cr,{cast:1});
  // Lavafälle an der Felswand
  const vm=new THREE.ShaderMaterial({side:THREE.DoubleSide,transparent:true,uniforms:{uT:U.t,uTex:U.tex},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`uniform float uT;uniform sampler2D uTex;varying vec2 u;void main(){float t=texture2D(uTex,vec2(u.x*.22,u.y*.6+uT*.16)).a*.6+texture2D(uTex,vec2(u.x*.5+.3,u.y*1.3+uT*.3)).a*.4;float e=abs(u.x-.5)*2.;vec3 c=mix(vec3(.55,.05,.01),vec3(1.4,.36,.035),smoothstep(.36,.62,t+.12*(1.-e)));c=mix(c,vec3(1.9,.95,.2),smoothstep(.6,.72,t));gl_FragColor=vec4(c,smoothstep(1.,.75,e+(t-.5)*.5));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }`});
  for(const [fx,fw] of [[430,30],[1010,22],[1560,38],[2060,26]]){const N=26,cl=cliff(fx),vp=[],uv=[],ix=[];for(let i=0;i<=N;i++){const y=cl+14-i/N*230;for(let j=0;j<=6;j++){const x=fx+(j/6*2-1)*fw*(1+.35*(1-i/N));vp.push(x,hT(x,y)+4.5,y+4);uv.push(j/6,i/N*2)}}for(let i=0;i<N;i++)for(let j=0;j<6;j++){const k=i*7+j;ix.push(k,k+1,k+7,k+1,k+8,k+7)}
    const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(vp,3));q.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));q.setIndex(ix);const m=new THREE.Mesh(q,vm);m.renderOrder=1;scene.add(m);falls.push([fx,cl])}}
const falls=[];
function syncCave(){for(let i=0;i<emberN;i++){const s=(i*.618)%1,x=cT.x+(((i*173.3+Math.sin(rt*.5+i)*30)%1300)+1300)%1300-650,z=cT.z+((i*271.7)%1000)-650,k=(rt*(.10+s*.10)+s*7)%1;puffA.put(x+Math.sin(rt+i*3)*14,k*260,z,5+s*6,1.6,.5,.08,Math.sin(k*3.14)*.8,0,0)}
  for(let i=0;i<16;i++){const x=cT.x+((i*97)%1100)-550,s=Math.sin(rt*.7+i*2.3);if(s>.1&&Math.abs(x-bridge.x)>50)puffA.put(x,WL+10,riverY(x)+Math.sin(i*5)*36,110+s*50,.5,.10,.01,.13*s,s,1)}
  for(const [fx,cl] of falls)puffA.put(fx,22,cl+16,150+Math.sin(rt*3+fx)*12,.8,.22,.03,.3,0,0)}
