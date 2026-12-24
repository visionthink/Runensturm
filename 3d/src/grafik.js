// ---------- 3D-Grafik ----------
const glc=$('gl');let ren,scene,camera,composer=null,bloom=null,sun,hemi,q3=2,qAuto=true,PR=1,rt=0,fps=0;
const U={t:{value:0},tex:{value:null},ps:{value:new THREE.Vector4(0,0,0,1)},pl:{value:new THREE.Vector3()},gl:{value:new THREE.Color()},glp:{value:new THREE.Vector4()},ice:{value:Array.from({length:16},()=>new THREE.Vector3())},night:{value:0},rain:{value:0},rim:{value:new THREE.Color()},cloud:{value:.4},burn:{value:null}};
// Eine Kachel mit vier Grauwert-Mustern: R Gras, G Erde, B Fels, A feines Rauschen
function makeTex(){const S=512,d=new Uint8Array(S*S*4);
  const lat={};const pn=(x,y,per,k)=>{const L=lat[per+'_'+k]||(lat[per+'_'+k]=Float32Array.from({length:per*per},R)),xi=x|0,yi=y|0,u=x-xi,v=y-yi,U1=u*u*(3-2*u),V1=v*v*(3-2*v),a=L[(yi%per)*per+xi%per],b=L[(yi%per)*per+(xi+1)%per],c=L[((yi+1)%per)*per+xi%per],e=L[((yi+1)%per)*per+(xi+1)%per];return a+(b-a)*U1+(c-a)*V1+(a-b-c+e)*U1*V1};
  const fb=(x,y,per,o,k)=>{let f=0,a=.5,s=0;for(let i=0;i<o;i++){f+=pn(x/S*per,y/S*per,per,k+i)*a;s+=a;a*=.5;per*=2}return f/s};
  const cg=document.createElement('canvas');cg.width=cg.height=S;const x=cg.getContext('2d',{willReadFrequently:true});x.fillStyle='#6a6a6a';x.fillRect(0,0,S,S);x.lineCap='round';
  for(let i=0;i<5200;i++){const px=R()*S,py=R()*S,l=rr(8,22),a=-1.57+rr(-.8,.8),v=70+i/5200*130+rr(-32,32)|0;x.strokeStyle='rgb('+v+','+v+','+v+')';x.lineWidth=rr(1,2.6);for(const ox of [0,-S,S])for(const oy of [0,-S,S]){if(px+ox<-30||px+ox>S+30||py+oy<-30||py+oy>S+30)continue;x.beginPath();x.moveTo(px+ox,py+oy);x.lineTo(px+ox+Math.cos(a)*l,py+oy+Math.sin(a)*l);x.stroke()}}
  const gd=x.getImageData(0,0,S,S).data;x.fillStyle='#808080';x.fillRect(0,0,S,S);
  for(let i=0;i<420;i++){const px=R()*S,py=R()*S,r=rr(1.5,7),v=rr(120,205)|0;for(const ox of [0,-S,S])for(const oy of [0,-S,S]){x.fillStyle='rgba(20,20,20,.5)';x.beginPath();x.ellipse(px+ox+1.5,py+oy+2,r,r*.75,0,0,TAU);x.fill();x.fillStyle='rgb('+v+','+v+','+v+')';x.beginPath();x.ellipse(px+ox,py+oy,r,r*.75,0,0,TAU);x.fill()}}
  const dd=x.getImageData(0,0,S,S).data;
  for(let j=0;j<S;j++)for(let i=0;i<S;i++){const k=(j*S+i)*4,n=fb(i,j,8,5,1),rg=1-Math.abs(fb(i,j,5,5,20)*2-1),st=.5+.5*Math.sin((j/S*10+fb(i,j,4,3,40)*2)*TAU);
    d[k]=gd[k]*(.75+n*.5);d[k+1]=clamp(dd[k]*.6+n*150-20,0,255);d[k+2]=clamp((Math.pow(rg,3)*.55+st*.2+n*.35)*235,0,255);d[k+3]=n*255}
  const t=new THREE.DataTexture(d,S,S,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=TOUCH?2:4;t.needsUpdate=true;return t}
const FADE=`{vec2 dq=(gl_FragCoord.xy-uPS.xy)/uPS.w;float fd=length(dq*vec2(1.,.75));if(vViewPosition.z<uPS.z-34.&&fd<1.){vec2 bq=mod(floor(gl_FragCoord.xy),4.);float th=mod(bq.x*5.+bq.y*3.+floor(bq.x*bq.y*.5),8.)/8.;if(th>smoothstep(.45,1.,fd)+.12)discard;}}`;
// Lambert-Material mit eigenen Zusätzen
function mat(o,vHead,vBody,fHead,fBody,uni,emis){const m=new THREE.MeshLambertMaterial(o);m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uT:U.t,uTex:U.tex,uPS:U.ps,uP:U.pl,uRim:U.rim,uCloud:U.cloud,uBurn:U.burn},uni||{});
    s.vertexShader='uniform float uT;uniform vec3 uP;varying vec3 vW;varying vec3 vNW;\n'+vHead+'\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n{mat4 mm=modelMatrix;\n#ifdef USE_INSTANCING\nmm=modelMatrix*instanceMatrix;\n#endif\n'+vBody+'\nvW=(mm*vec4(transformed,1.)).xyz;vNW=normalize(mat3(mm)*objectNormal);}');
    s.fragmentShader='uniform float uT;uniform sampler2D uTex,uBurn;uniform vec4 uPS;uniform vec3 uP,uRim;uniform float uCloud;varying vec3 vW;varying vec3 vNW;\n'+fHead+'\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+fBody).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+(emis||''))};
  m.customProgramCacheKey=()=>vBody+fBody+(emis||'');return m}
const CLOUD=`{float cl=texture2D(uTex,vW.xz/2600.+uT*vec2(.0045,.002)).a*.65+texture2D(uTex,vW.xz/1150.-uT*vec2(.003,-.002)).a*.35;diffuseColor.rgb*=1.-uCloud*smoothstep(.47,.6,cl);}`;
let lights=[],flashes=[],terrainM;
const m4=new THREE.Matrix4(),v3=new THREE.Vector3(),v3b=new THREE.Vector3(),qt=new THREE.Quaternion(),eu=new THREE.Euler(),sc3=new THREE.Vector3(),c3=new THREE.Color();
const setM=(im,i,x,y,z,ry,sx,sy,sz,rx,rz)=>{eu.set(rx||0,ry||0,rz||0);qt.setFromEuler(eu);m4.compose(v3.set(x,y,z),qt,sc3.set(sx,sy==null?sx:sy,sz==null?sx:sz));im.setMatrixAt(i,m4)};
// Viele gleiche Dinge, in Kacheln aufgeteilt, damit Unsichtbares nicht gezeichnet wird
const scatterAll=[];
function scatter(geo,m,list,o={}){const cell=o.cell||650,g2={};for(const e of list){const k=Math.floor(e.x/cell)+'_'+Math.floor(e.z/cell);(g2[k]=g2[k]||[]).push(e)}
  for(const k in g2){const l=g2[k],im=new THREE.InstancedMesh(geo,m,l.length);l.forEach((e,i)=>{setM(im,i,e.x,e.y,e.z,e.r||0,e.s,e.sy||e.s,e.sz||e.s,e.rx,e.rz);if(e.c)im.setColorAt(i,e.c)});im.castShadow=!!o.cast;im.receiveShadow=o.recv!==false;im.computeBoundingSphere();scene.add(im);if(o.dens){im.userData.full=l.length;scatterAll.push(im)}}}
function buildWorld(){
  // Boden
  const n=GNX*GNY,pos=new Float32Array(n*3),col=new Float32Array(n*3),spl=new Float32Array(n*4),idx=new Uint32Array((GNX-1)*(GNY-1)*6),c=new THREE.Color(),A=C('#4f9a35'),B=C('#8fb83e'),D=C('#2f7a3a'),E=C('#c0ad4e');
  for(let j=0,k=0;j<GNY;j++)for(let i=0;i<GNX;i++,k++){const x=GX0+i*GS,y=GY0+j*GS,d=riverD(x,y),hw=riverHW(x);pos.set([x,HG[k],y],k*3);
    const a=NZ(x*.004+30,y*.004,4),b=NZ(x*.006+9,y*.006+50,3);c.copy(D).lerp(A,sm(.3,.52,a)).lerp(B,sm(.5,.68,a)).lerp(E,sm(.56,.72,b)*.6);col.set([c.r,c.g,c.b],k*3);
    const rc=hyp(x-wcx,y-wcy);spl.set([Math.max(sm(52,20,Math.abs(x-roadX(y))),sm(.6,.72,b)*.45,sm(172,140,rc)*.95),sm(cliff(x)+24,cliff(x)-6,y),sm(hw+56,hw+18,d),0],k*4)}
  let q=0;for(let j=0;j<GNY-1;j++)for(let i=0;i<GNX-1;i++){const k=j*GNX+i;idx[q++]=k;idx[q++]=k+GNX;idx[q++]=k+1;idx[q++]=k+1;idx[q++]=k+GNX;idx[q++]=k+GNX+1}
  const tg=new THREE.BufferGeometry();tg.setAttribute('position',new THREE.BufferAttribute(pos,3));tg.setAttribute('color',new THREE.BufferAttribute(col,3));tg.setAttribute('aS',new THREE.BufferAttribute(spl,4));tg.setIndex(new THREE.BufferAttribute(idx,1));tg.computeVertexNormals();
  const tm=mat({vertexColors:true},'attribute vec4 aS;varying vec4 vS;varying float vCl;uniform sampler2D uTexV;uniform float uCloudV;','vS=aS;{vec2 cx=position.xz;float cl=textureLod(uTexV,cx/2600.+uT*vec2(.0045,.002),0.).a*.65+textureLod(uTexV,cx/1150.-uT*vec2(.003,-.002),0.).a*.35;vCl=1.-uCloudV*smoothstep(.47,.6,cl);}','varying vec4 vS;varying float vCl;',`
    vec2 uv=vW.xz;vec4 t1=texture2D(uTex,uv/150.),t2=texture2D(uTex,uv.yx/470.+.3);vec3 nn=normalize(vNW),an=abs(nn);
    float rk=texture2D(uTex,(an.y>.66?uv:an.x>an.z?vW.zy:vW.xy)/195.).b;
    vec3 gr=vColor.rgb*(.25+1.45*t1.r)*(.72+.56*t2.a);
    vec3 di=mix(vec3(.17,.115,.065),vec3(.40,.30,.185),t1.g)*(.55+.75*t1.g);
    vec3 ro=mix(vec3(.10,.095,.11),vec3(.52,.47,.42),rk)*(.8+.4*t2.a);
    vec3 sa=mix(vec3(.36,.30,.19),vec3(.66,.57,.40),t1.a)*(.75+.35*t1.g);
    vec3 co=mix(gr,sa,smoothstep(.35,.65,vS.z+(t1.g-.5)*.5));
    co=mix(co,di,smoothstep(.36,.64,vS.x+(t1.g-.5)*.55+(t2.a-.5)*.3));
    co=mix(co,ro,smoothstep(.4,.6,max(vS.y,smoothstep(.24,.42,1.-nn.y)*step(-2.,vW.y))+(rk-.5)*.35-smoothstep(.72,.95,nn.y)*.25));
    float wt=smoothstep(4.,-6.,vW.y);co*=mix(1.,.42,wt);co=mix(co,co*vec3(.55,.8,.8),smoothstep(-8.,-28.,vW.y));
    ${VK?`float b1=texture2D(uTex,uv/170.).b;vec3 ba=mix(vec3(.045,.038,.048),vec3(.26,.225,.235),b1)*(.6+.8*t2.a);vec3 as=mix(vec3(.10,.075,.07),vec3(.30,.23,.20),t1.g);ba=mix(ba,as,smoothstep(.36,.64,vS.x+(t1.g-.5)*.5));vec3 cw=mix(vec3(.05,.04,.055),vec3(.25,.19,.2),rk);ba=mix(ba,cw,smoothstep(.4,.6,max(vS.y,smoothstep(.24,.42,1.-nn.y))));co=ba*mix(1.,.45,smoothstep(.3,.9,vS.z));`:`vec2 bn=texture2D(uBurn,vW.xz/vec2(${BW*BC}.,${BH*BC}.)).rg;co=mix(co,vec3(.035,.026,.02)*(.5+t1.g*1.6),smoothstep(.15,.75,bn.r+(t1.a-.5)*.5)*.88);co+=vec3(1.1,.28,.03)*bn.g*smoothstep(.45,.75,t1.b)*.8;`}
    diffuseColor.rgb=co*vCl;`,{uTexV:U.tex,uCloudV:U.cloud},VK?`{vec2 uv=vW.xz;float a=texture2D(uTex,uv/170.).b,b=texture2D(uTex,uv.yx/95.).a;float z=smoothstep(.05,1.,vS.z);float cr=smoothstep(.60,.74,a+(b-.5)*.25);totalEmissiveRadiance+=vec3(1.5,.30,.035)*cr*(z*1.3+.12*smoothstep(.55,.7,texture2D(uTex,uv/900.).a));totalEmissiveRadiance+=vec3(.42,.085,.015)*z*z*(.5+b);totalEmissiveRadiance+=vec3(.8,.16,.015)*smoothstep(-3.,-9.,vW.y)*step(.02,vS.z);}`:'');
  tg.setIndex(null);const CT=36;for(let cj=0;cj<GNY-1;cj+=CT)for(let ci=0;ci<GNX-1;ci+=CT){const ix=[];for(let j=cj;j<Math.min(cj+CT,GNY-1);j++)for(let i=ci;i<Math.min(ci+CT,GNX-1);i++){const k=(j*(GNX-1)+i)*6;for(let e=0;e<6;e++)ix.push(idx[k+e])}
    const q=new THREE.BufferGeometry();for(const a of ['position','normal','color','aS'])q.setAttribute(a,tg.attributes[a]);q.setIndex(ix);const bx=new THREE.Box3();for(const k of ix)bx.expandByPoint(v3.fromBufferAttribute(tg.attributes.position,k));q.boundingBox=bx;q.boundingSphere=bx.getBoundingSphere(new THREE.Sphere());const T=new THREE.Mesh(q,tm);T.renderOrder=.5;T.receiveShadow=true;scene.add(T)}
  // Stein mit Moos
  const stone=mat({vertexColors:true},'','','',`vec3 nn=normalize(vNW),an=abs(nn);float a1=an.y>.6?texture2D(uTex,vW.xz/95.).b:an.x>an.z?texture2D(uTex,vW.zy/95.).b:texture2D(uTex,vW.xy/95.).b;float f1=texture2D(uTex,(vW.xz+vW.y)/140.).a;
    vec3 so=mix(vec3(.17,.165,.18),vec3(.66,.62,.56),a1)*(.8+.4*f1);so=mix(so,vec3(.17,.33,.09)*(.6+f1),smoothstep(.62,.95,nn.y*.9+(f1-.5)*1.9)*.62);${VK?'so=mix(vec3(.05,.042,.055),vec3(.34,.29,.31),a1)*(.8+.4*f1);':''}diffuseColor.rgb*=so;`+FADE);
  const fol=mat({vertexColors:true},'',VK?'':'float wk=max(0.,transformed.y-20.)*.0011;vec3 ip=mm[3].xyz;transformed.x+=sin(uT*1.3+ip.x*.02+transformed.y*.03)*wk*14.;transformed.z+=sin(uT*1.7+ip.z*.02)*wk*9.;','',FADE);
  const okH=(x,z)=>hT(x,z);
  // Bäume
  const pines=[[],[]],oaks=[],rocks=[[],[],[]],leaf=VK?['#6a5a66','#7a6a70','#8a6a62','#5f5668','#7a5a58','#6a6478']:['#5fa83a','#7dbb3c','#4c9440','#e0a234','#d9702c','#8fc044'];
  const TG=VK?{p:geoStal(1),o:geoStal(5)}:{p:geoPine(1),o:geoOak(3)};for(const o of obst){if(o.k==='pine'||o.k==='oak'){const m=new THREE.InstancedMesh(o.k==='pine'?TG.p:TG.o,fol,1);setM(m,0,0,0,0,rr(0,6),o.k==='oak'?o.s*.95:o.s);m.setColorAt(0,o.k==='oak'?C(leaf[R()*6|0]).multiplyScalar(1.7):C('#fff'));m.castShadow=m.receiveShadow=true;m.frustumCulled=false;scene.add(m);addTree(o,m)}
    if(o.k==='rock')rocks[R()*3|0].push({x:o.x,y:okH(o.x,o.y)+o.s*.22,z:o.y,s:o.s,sy:o.s*rr(.8,1.15),r:rr(0,6)})}
  const pts=[];for(let k=0;k<5200&&pts.length<620;k++){const x=rr(-560,WW+560),y=rr(-430,WH+330);if(x>-30&&x<WW+30&&y>10&&y<WH+36)continue;const cl=cliff(x);if(y<cl+30&&y>cl-105)continue;if(riverD(x,y)<riverHW(x)+46)continue;if(Math.abs(x-roadX(y))<44&&y>0)continue;
    const mn=y>WH?50:44;if(pts.some(p=>Math.abs(p[0]-x)<mn&&hyp(p[0]-x,p[1]-y)<mn))continue;pts.push([x,y]);
    const s=rr(.85,1.5);if(NZ(x*.003+7,y*.003,2)>.57)oaks.push({x,y:okH(x,y)-4,z:y,s,r:rr(0,6),c:C(leaf[R()*6|0]).multiplyScalar(rr(1.3,1.8))});else pines[R()*2|0].push({x,y:okH(x,y)-4,z:y,s:s*1.08,sy:s*rr(1,1.35),r:rr(0,6)})}
  scatter(TG.p,fol,pines[0],{cast:1});scatter(VK?geoStal(8):geoPine(4),fol,pines[1],{cast:1});scatter(TG.o,fol,oaks,{cast:1});
  // Felsen an Klippe, Ufer und Rand
  for(let x=-500;x<WW+500;x+=rr(34,90)){const cl=cliff(x),y=cl-rr(-8,20),s=rr(10,34);rocks[R()*3|0].push({x,y:okH(x,y)+s*.1,z:y,s,sy:s*rr(.7,1.2),r:rr(0,6)})}
  for(let i=0;i<150;i++){const x=rr(-300,WW+300),sd=R()<.5?-1:1,y=riverY(x)+sd*(riverHW(x)+rr(-34,26))*1.1;if(Math.abs(x-bridge.x)<84)continue;const s=R()<.25?rr(9,17):rr(2.5,7);rocks[R()*3|0].push({x,y:okH(x,y)+s*.15,z:y,s,sy:s*.8,r:rr(0,6)})}
  for(let i=0;i<110;i++){const x=rr(0,WW),y=rr(140,WH),s=rr(2,6);if(riverD(x,y)<riverHW(x))continue;rocks[R()*3|0].push({x,y:okH(x,y)+s*.1,z:y,s,sy:s*.7,r:rr(0,6)})}
  rocks.forEach((l,i)=>{scatter(geoRock(2+i*5,2),stone,l.filter(e=>e.s>=12),{cast:1});scatter(geoRock(3+i*5,0),stone,l.filter(e=>e.s<12))});
  // Steinkreis, Säulen, Brücke
  const sl=[],sg=box(1,1,1);noisy(sg,.05,1,3);const stoneG=colorize(new THREE.BoxGeometry(1,1,1,2,2,2),(k,x,y,z)=>k.setScalar(.95+NZ(x*3+4,y*3+z*2,2)*.25)),pav=[];
  for(let i=0;i<18;i++){const a=i/18*TAU;pav.push({x:wcx+Math.cos(a)*136,y:7+rr(-1,1),z:wcy+Math.sin(a)*136,s:30,sy:9,sz:42,r:-a,rx:rr(-.04,.04),rz:rr(-.05,.05)})}
  for(let r=34;r<112;r+=25)for(let i=0,m=Math.round(r*TAU/27);i<m;i++){if(R()<.1)continue;const a=(i+(r%2)*.5)/m*TAU;pav.push({x:wcx+Math.cos(a)*r,y:4.2+rr(-.7,.5),z:wcy+Math.sin(a)*r,s:22.5,sy:6,sz:TAU*r/m*.92,r:-a})}
  for(let i=0;i<6;i++){const a=i/6*TAU;pav.push({x:wcx+Math.cos(a)*112,y:15,z:wcy+Math.sin(a)*112,s:20,sy:24,sz:20,r:-a})}
  const B2=bridge,NB=16;for(let i=0;i<NB;i++){const y0=B2.y-B2.hl+(i+.5)*2*B2.hl/NB,h=deckH(y0),sp=Math.atan2(deckH(y0+4)-deckH(y0-4),8),len=2*B2.hl/NB;
    for(let k=0;k<4;k++)pav.push({x:B2.x-30+k*20+rr(-.5,.5),y:h-5+rr(-.6,.4),z:y0+(k%2?len*.25:-len*.25),s:19.4,sy:11,sz:len*1.0,rx:-sp});
    for(const sd of [-1,1])pav.push({x:B2.x+sd*41,y:h+6,z:y0,s:11,sy:23,sz:len*.97,rx:-sp,r:rr(-.03,.03)},{x:B2.x+sd*41,y:h+19,z:y0,s:14,sy:5,sz:len*1.0,rx:-sp})}
  for(const sd of [-1,1])for(const e of [-1,1])pav.push({x:B2.x+sd*42,y:16,z:B2.y+e*(B2.hl+4),s:21,sy:52,sz:21},{x:B2.x+sd*42,y:44,z:B2.y+e*(B2.hl+4),s:26,sy:7,sz:26});
  scatter(stoneG,stone,pav,{cast:1,cell:4000});
  {const sh=new THREE.Shape(),hl=B2.hl;sh.moveTo(-hl,-40);sh.lineTo(-hl,2);for(let i=0;i<=16;i++){const t=-1+i/8;sh.lineTo(t*hl,deckH(B2.y+t*hl)-6)}sh.lineTo(hl,-40);for(const cx of [hl*.45,-hl*.45]){sh.lineTo(cx+hl*.33,-40);for(let i=0;i<=10;i++){const a=i/10*Math.PI;sh.lineTo(cx+Math.cos(a)*hl*.33,-16+Math.sin(a)*22)}sh.lineTo(cx-hl*.33,-40)}
    const eg=new THREE.ExtrudeGeometry(sh,{depth:82,bevelEnabled:false}).rotateY(-Math.PI/2).translate(41,0,0);const mb=new THREE.Mesh(colorize(eg,k=>k.setScalar(.9)),stone);mb.position.set(B2.x,0,B2.y);mb.castShadow=mb.receiveShadow=true;scene.add(mb)}
  for(const o of obst)if(o.k==='pillar'){const hh=o.h,l=[box(38,9,38).translate(0,3,0),box(30,6,30).translate(0,10,0)],n2=14,cy=new THREE.CylinderGeometry(11.5,13,hh,n2*2,6),p=cy.attributes.position;for(let i=0;i<p.count;i++){const a=Math.atan2(p.getZ(i),p.getX(i)),f=Math.round(a/TAU*n2*2)%2?1:.88,top=p.getY(i)>hh/2-1?(NZ(a*1.4+hh,hh,2)-.5)*26:0;p.setX(i,p.getX(i)*f);p.setZ(i,p.getZ(i)*f);p.setY(i,p.getY(i)+top)}l.push(cy.translate(0,hh/2+12,0));if(hh>85)l.push(box(36,8,36).translate(0,hh+17,0),box(30,6,30).translate(0,hh+10,0));
    const pm=new THREE.Mesh(colorize(mergeGeometries(l.map(k=>k.toNonIndexed())),k=>k.setScalar(1.25)),stone);pm.position.set(o.x,okH(o.x,o.y),o.y);pm.rotation.set(hh<50?.06:0,rr(0,3),hh<75?-.05:0);pm.castShadow=pm.receiveShadow=true;scene.add(pm)}
  if(VK)buildCave(stone);else{ // Gras, Blumen, Büsche, Schilf
  const gm=mat({vertexColors:true,side:THREE.DoubleSide},'','vec3 ip=mm[3].xyz;float k=transformed.y/14.;float gu=textureLod(uTexV,ip.xz/900.+uT*.03,0.).a-.35;float a1=sin(uT*2.4+ip.x*.03+ip.z*.02);transformed.x+=k*k*(a1*1.6+gu*14.);transformed.z+=k*k*(cos(uT*1.9+ip.x*.04)*1.4+gu*5.);vec2 pd=ip.xz-uP.xz;float pl=length(pd);if(pl<34.){transformed.xz+=normalize(pd+.01)*k*(34.-pl)*.42;transformed.y*=mix(.45,1.,pl/34.);}float bu=textureLod(uBurnV,ip.xz/vec2('+BW*BC+'.,'+BH*BC+'.),0.).r;transformed.y*=1.-.86*bu;transformed.xz*=1.-.4*bu;vColor.rgb*=mix(vec3(1.),vec3(.10,.07,.05),smoothstep(.05,.6,bu));vec4 cw=mm*vec4(0.,0.,0.,1.);float cl=textureLod(uTexV,cw.xz/2600.+uT*vec2(.0045,.002),0.).a*.65+textureLod(uTexV,cw.xz/1150.-uT*vec2(.003,-.002),0.).a*.35;vColor.rgb*=1.-uCloudV*smoothstep(.47,.6,cl);','','',{uTexV:U.tex,uBurnV:U.burn,uCloudV:U.cloud});
  {const ob=gm.onBeforeCompile;gm.onBeforeCompile=s=>{ob(s);s.vertexShader='uniform sampler2D uTexV,uBurnV;uniform float uCloudV;\n'+s.vertexShader;s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);')}}
  const gl=[],fl=[],bu=[],re=[];const dryOK=(x,y)=>riverD(x,y)>riverHW(x)+26&&Math.abs(x-roadX(y))>30&&hyp(x-wcx,y-wcy)>158&&y>cliff(x)+26&&!(Math.abs(x-bridge.x)<52&&Math.abs(y-bridge.y)<bridge.hl+16);
  for(let i=0;i<60000&&gl.length<27000;i++){const x=rr(-240,WW+240),y=rr(60,WH+240);if(!dryOK(x,y))continue;const b=NZ(x*.006+9,y*.006+50,3),den=NZ(x*.011+70,y*.011,3);if(b>.63||R()>sm(.3,.55,den)*.85+.15)continue;const a=NZ(x*.004+30,y*.004,4);c.copy(D).lerp(A,sm(.3,.52,a)).lerp(B,sm(.5,.68,a)).lerp(E,sm(.56,.72,b)*.6);
    gl.push({x,y:hT(x,y)-.5,z:y,s:rr(.75,1.15)*(.65+den*.8),sy:rr(.7,1.3)*(.6+den),r:rr(0,6),c:c.clone().multiplyScalar(rr(1.9,2.8))})}
  scatter(geoGrass(7,15,1.7,6),gm,gl,{dens:1,cell:420});
  const fcol=['#ffffff','#ffd83a','#ff7aa8','#a98bff','#ff6a4a','#7ac0ff'];for(let i=0;i<120;i++){const cx=rr(0,WW),cy=rr(130,WH),k=C(fcol[R()*6|0]);for(let j=0;j<9;j++){const x=cx+rr(-34,34),y=cy+rr(-30,30);if(dryOK(x,y))fl.push({x,y:hT(x,y),z:y,s:rr(.8,1.35),r:rr(0,6),c:k})}}
  {const pe=[];for(let i=0;i<5;i++){const a=i/5*TAU;pe.push(colorize(new THREE.SphereGeometry(1.7,6,4).scale(1,.45,.75).translate(1.9,0,0).rotateY(a).translate(0,10,0),k=>k.setScalar(1)))}pe.push(colorize(sph(1.3,6,5).translate(0,10.6,0),k=>k.set('#ffcf30')),colorize(cyl(.35,.45,10,4).translate(0,5,0),k=>k.set('#4c8a2e')));scatter(mergeGeometries(pe),gm,fl,{dens:1,cell:900})}
  for(let i=0;i<150;i++){const x=rr(-100,WW+100),y=rr(130,WH+120);if(!dryOK(x,y)||hyp(x-wcx,y-wcy)<230)continue;const s=rr(9,19);bu.push({x,y:hT(x,y)+s*.35,z:y,s:s*1.2,sy:s*.9,r:rr(0,6),c:C(leaf[R()*3|0]).multiplyScalar(rr(1.2,1.6))})}
  {const l=[];for(const [x,y,z,r] of [[0,.25,0,.8],[.7,0,.2,.6],[-.65,0,.25,.62],[.1,0,-.7,.6],[.1,-.05,.7,.55]])l.push(colorize(noisy(new THREE.IcosahedronGeometry(r,2),.34,3,x+9).translate(x,y,z),(k,X,Y)=>k.setScalar(.4+.55*clamp((Y+.6)/1.6,0,1))));scatter(mergeGeometries(l),fol,bu,{cast:1})}
  for(let i=0;i<620;i++){const x=rr(-250,WW+250),sd=R()<.5?-1:1,y=riverY(x)+sd*(riverHW(x)+rr(-6,13))*1.06;if(Math.abs(x-bridge.x)<76||NZ(x*.02,sd+5,2)<.47)continue;re.push({x,y:hT(x,y)-1,z:y,s:rr(.9,1.4),sy:rr(1.6,2.5),r:rr(0,6),c:C('#9fae52').multiplyScalar(rr(1,1.5))})}
  scatter(geoGrass(7,17,1.1,5),gm,re,{cell:900});
  }
  // Wasser (oder Lava) als Band entlang des Flusses
  {const NX=260,NY=14,vp=[],vd=[],vi=[];for(let i=0;i<=NX;i++){const x=-900+i/NX*(WW+1800),s=(riverY(x+4)-riverY(x-4))/8,l=Math.sqrt(1+s*s),nx=-s/l,ny=1/l,w=riverHW(x)+26;for(let j=0;j<=NY;j++){const t=(j/NY*2-1)*w,X=x+nx*t,Y=riverY(x)+ny*t;vp.push(X,WL,Y);vd.push(x*1.05,t,WL-hT(X,Y))}}
    for(let i=0;i<NX;i++)for(let j=0;j<NY;j++){const k=i*(NY+1)+j;vi.push(k,k+1,k+NY+1,k+1,k+NY+2,k+NY+1)}
    const wg=new THREE.BufferGeometry();wg.setAttribute('position',new THREE.Float32BufferAttribute(vp,3));wg.setAttribute('aD',new THREE.Float32BufferAttribute(vd,3));wg.setIndex(vi);
    const wm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:U.t,uTex:U.tex,uIce:U.ice,uGl:U.gl,uGp:U.glp,uRain:U.rain,uSun:{value:new THREE.Vector3()},uSunC:{value:new THREE.Color()},uSky:{value:new THREE.Color()},uAmb:{value:1}},
      vertexShader:'attribute vec3 aD;varying vec3 vD,vW;void main(){vD=aD;vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
      fragmentShader:VK?LAVA:`uniform float uT,uRain,uAmb;uniform sampler2D uTex;uniform vec3 uIce[16];uniform vec3 uSun,uSunC,uSky,uGl;uniform vec4 uGp;varying vec3 vD,vW;
      float H(vec2 p){return texture2D(uTex,p/vec2(520.,190.)-vec2(uT*.085,0.)).a+texture2D(uTex,p/vec2(230.,120.)-vec2(uT*.13,uT*.02)).a*.6+texture2D(uTex,p.yx/77.-vec2(uT*.03,uT*.2)).a*(.22+uRain*.4);}
      void main(){vec2 p=vD.xy;float h=H(p),hx=H(p+vec2(2.5,0.)),hy=H(p+vec2(0.,2.5));vec3 n=normalize(vec3((h-hx)*2.6,1.,(h-hy)*2.6));vec3 V=normalize(cameraPosition-vW);
        float dep=vD.z,d01=smoothstep(0.,19.,dep);vec3 col=mix(vec3(.10,.42,.38),vec3(.008,.13,.17),d01)*uAmb;
        float fr=.05+.95*pow(1.-max(dot(n,V),0.),4.);vec3 rf=reflect(-V,n);col=mix(col,uSky*(.75+.5*rf.y),clamp(fr*1.3+.05,0.,.7));
        vec3 Hh=normalize(V+uSun);col+=uSunC*(pow(max(dot(n,Hh),0.),260.)*3.+pow(max(dot(n,Hh),0.),36.)*.16);
        vec3 L=uGp.xyz-vW;float ld=length(L);col+=uGl*uGp.w*(pow(max(dot(n,normalize(V+L/ld)),0.),50.)*2.2+.12)*exp(-ld/130.);
        float fo=texture2D(uTex,p/vec2(130.,60.)-vec2(uT*.11,0.)).g,f2=texture2D(uTex,p/vec2(300.,42.)-vec2(uT*.16,.3)).a;float edge=smoothstep(9.,0.,dep+sin(uT*1.6+p.x*.03)*1.6);
        float foam=smoothstep(.52,.7,edge*.75+fo*.5)*edge+smoothstep(.70,.86,f2+fo*.16)*.22;col=mix(col,vec3(.9,.97,1.)*uAmb,clamp(foam,0.,.92));
        float al=mix(.35,.93,smoothstep(-1.,9.,dep));al=max(al,foam);
        float ic=0.,eg=0.;float nz=texture2D(uTex,vW.xz/90.).a;for(int i=0;i<16;i++){float r=uIce[i].z;if(r<1.)continue;float q=distance(vW.xz,uIce[i].xy)+(nz-.5)*46.;ic=max(ic,smoothstep(r,r-5.,q));}
        if(ic>0.){vec4 t=texture2D(uTex,vW.xz/120.);float cr=smoothstep(.62,.8,t.b);vec3 I=mix(vec3(.38,.66,.82),vec3(.86,.96,1.),t.a*.75+cr*.6)*uAmb;vec3 ni=normalize(vec3((t.a-.5)*.25,1.,(t.g-.5)*.25));I+=uSunC*pow(max(dot(ni,Hh),0.),90.)*.8+uGl*uGp.w*.25*exp(-ld/120.);col=mix(col,I,ic);al=mix(al,.97,ic);}
        gl_FragColor=vec4(col,al*smoothstep(-.8,2.6,dep));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});water=new THREE.Mesh(wg,wm);water.renderOrder=1;scene.add(water)}
}
let water,camJump=true;const TOUCH=(navigator.maxTouchPoints||0)>0&&matchMedia('(pointer:coarse)').matches;
const LAVA=`uniform float uT;uniform sampler2D uTex;uniform vec3 uIce[16];varying vec3 vD,vW;
  void main(){vec2 p=vD.xy;float w1=texture2D(uTex,p/vec2(620.,300.)-vec2(uT*.012,0.)).a;vec2 q=p+(w1-.5)*90.;
    float a=texture2D(uTex,q/vec2(330.,190.)-vec2(uT*.03,uT*.004)).b,b=texture2D(uTex,q/vec2(150.,110.)-vec2(uT*.05,0.)).a,c=texture2D(uTex,q.yx/vec2(210.,300.)-vec2(0.,uT*.022)).a;
    float pu=.5+.5*sin(uT*1.1+w1*14.);float hot=smoothstep(.30,.72,c*.75+b*.4+pu*.06),cr=smoothstep(.42,.66,a);
    vec3 col=mix(vec3(.10,.018,.012),vec3(.62,.075,.006),hot);col=mix(col,vec3(1.15,.30,.025),smoothstep(.62,1.,hot)*(.3+.7*cr));col+=vec3(1.1,.62,.13)*smoothstep(.93,1.08,hot*.8+cr*.3);
    float ed=smoothstep(12.,0.,vD.z);col=mix(col,vec3(1.3,.42,.05),ed*.7);
    float ic=0.,rim=0.;float nz=texture2D(uTex,vW.xz/90.).a;for(int i=0;i<16;i++){float r=uIce[i].z;if(r<1.)continue;float d=distance(vW.xz,uIce[i].xy)+(nz-.5)*46.;ic=max(ic,smoothstep(r,r-5.,d));rim=max(rim,smoothstep(r-26.,r,d)*step(d,r));}
    if(ic>0.){vec4 t=texture2D(uTex,vW.xz/110.);vec3 k=mix(vec3(.035,.03,.04),vec3(.24,.20,.22),t.b*.7+t.a*.4);k+=vec3(.8,.15,.015)*smoothstep(.66,.8,t.b)*.5;float inn=0.;for(int i=0;i<16;i++){float r=uIce[i].z;if(r<1.)continue;inn=max(inn,smoothstep(r,r-22.,distance(vW.xz,uIce[i].xy)+(nz-.5)*46.));}k=mix(vec3(1.0,.22,.02),k,inn);col=mix(col,k,ic);}
    gl_FragColor=vec4(col,smoothstep(-1.,2.,vD.z));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
// ---------- Figuren-Darstellung ----------
class Trupp{constructor(geo,max,alphaFade){this.max=max;this.a=new THREE.InstancedBufferAttribute(new Float32Array(max*4),4);this.b=new THREE.InstancedBufferAttribute(new Float32Array(max*4),4);geo.setAttribute('iA',this.a);geo.setAttribute('iE',this.b);
    this.m=new THREE.InstancedMesh(geo,Trupp.mat||(Trupp.mat=mat({vertexColors:true,side:THREE.DoubleSide},`attribute vec4 aP,iA,iE;attribute float aG;varying float vG;varying vec4 vI,vE;`,`
      vG=aG;vI=iA;vE=iE;float ph=iA.x;
      if(aP.w<.5){float an=aP.z*sin(ph)*iA.y,cs=cos(an),sn=sin(an);vec2 yz=transformed.yz-aP.xy;transformed.yz=aP.xy+vec2(cs*yz.x-sn*yz.y,sn*yz.x+cs*yz.y);}
      else if(aP.w<1.5){float k=max(0.,aP.x-transformed.y);transformed.z-=k*(.42*iA.y+.07*sin(uT*3.+k*.16)+.1*iA.y*sin(ph*2.-k*.2));transformed.x+=sin(uT*2.3+k*.14)*k*.05;transformed.y+=k*.2*iA.y;}
      else if(aP.w>2.5){float an=aP.z*sin(ph)+aP.z*.25,cs=cos(an),sn=sin(an);vec2 q=transformed.xy-aP.xy;transformed.xy=aP.xy+vec2(cs*q.x-sn*q.y,sn*q.x+cs*q.y);}
      else{float k=max(0.,transformed.y-aP.x);transformed.x+=sin(uT*9.+transformed.y*.22+ph)*k*.16;transformed.z+=cos(uT*7.+transformed.y*.2+ph)*k*.16;transformed.y*=1.+.09*sin(uT*13.+position.x+ph);}`,
      'varying float vG;varying vec4 vI,vE;',`if(vI.w>0.)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5,.78,.95),vI.w*.75);if(vE.a>0.)diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.55,.75,1.),vE.a*.6);`,null,
      `if(vG>0.)totalEmissiveRadiance+=vColor.rgb*vG;else if(vG<0.)totalEmissiveRadiance+=vE.rgb*-vG;
       {float rm=pow(1.-abs(dot(normalize(vNW),normalize(cameraPosition-vW))),2.6);totalEmissiveRadiance+=uRim*rm*(.35+.65*smoothstep(-.2,.8,normalize(vNW).y));}totalEmissiveRadiance+=vec3(1.4,1.3,1.2)*vI.z;`)),max);
    this.m.count=0;this.m.frustumCulled=false;this.m.castShadow=this.m.receiveShadow=true;scene.add(this.m);this.n=0}
  start(){this.n=0}
  put(x,y,z,ry,sx,sy,rx,phase,mv,fl,fr,e,wet){const i=this.n;if(i>=this.max)return;this.n++;setM(this.m,i,x,y,z,ry,sx,sy,sx,rx);this.a.setXYZW(i,phase,mv,fl,fr);this.b.setXYZW(i,e?e.r:0,e?e.g:0,e?e.b:0,wet||0)}
  end(){this.m.count=this.n;if(this.n){this.m.instanceMatrix.needsUpdate=this.a.needsUpdate=this.b.needsUpdate=true}}}
const T3={};let iceM,rockM,iceD,shardM,orbM,heartM,runeM,puffA,puffN,boltM,rainM;const ringPool=[],decPool=[];let decSeen=new WeakMap(),decI=0;
// ---------- Leuchtpunkte und Rauch ----------
class Puffs{constructor(max,additive){this.max=max;const q=new THREE.BufferGeometry();this.p=new THREE.BufferAttribute(new Float32Array(max*3),3);this.c=new THREE.BufferAttribute(new Float32Array(max*4),4);this.s=new THREE.BufferAttribute(new Float32Array(max*3),3);
    for(const a of [this.p,this.c,this.s])a.setUsage(THREE.DynamicDrawUsage);q.setAttribute('position',this.p);q.setAttribute('aC',this.c);q.setAttribute('aS',this.s);
    const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:additive?THREE.AdditiveBlending:THREE.NormalBlending,uniforms:{uTex:U.tex,uH:Puffs.h},
      vertexShader:'attribute vec4 aC;attribute vec3 aS;uniform float uH;varying vec4 vC;varying vec3 vS;void main(){vC=aC;vS=aS;vec4 v=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=min(aS.x*uH/-v.z,300.);}',
      fragmentShader:`uniform sampler2D uTex;varying vec4 vC;varying vec3 vS;void main(){vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);if(r>1.)discard;float a=1.-r;a*=a;
        if(vS.z>.5){float cs=cos(vS.y*6.),sn=sin(vS.y*6.);vec2 q=mat2(cs,-sn,sn,cs)*p*.16+vS.y*vec2(3.1,7.7);float n=texture2D(uTex,q).a;a=smoothstep(.22,.85,(1.-sqrt(r))*1.15+(n-.5)*1.7)*(1.-r);}
        gl_FragColor=vec4(vC.rgb,vC.a*a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});this.o=new THREE.Points(q,m);this.o.frustumCulled=false;this.o.renderOrder=additive?6:5;scene.add(this.o);this.n=0}
  put(x,y,z,size,r,g,b,a,seed,cloud){const i=this.n;if(i>=this.max)return;this.n++;this.p.setXYZ(i,x,y,z);this.c.setXYZW(i,r,g,b,a);this.s.setXYZ(i,size,seed||0,cloud?1:0)}
  end(){this.o.geometry.setDrawRange(0,this.n);if(this.n)this.p.needsUpdate=this.c.needsUpdate=this.s.needsUpdate=true;this.n=0}}
Puffs.h={value:800};
const _lc={};const lin=h=>_lc[h]||(_lc[h]=C(h));
const SMOKY={'#f2f2f2':1,'#cfd8dc':1,'#8a6a45':1,'#b98f5c':1,'#dddddd':1,'#eeeeee':1,'#86c45a':1,'#8d909c':1,'#3b3350':1},FIRE={'#ff8a3c':1,'#ffd15a':1,'#ff6a3d':1};
let chunks=[];
function debris(x,y,k,n,sp){for(let i=0;i<n;i++){if(chunks.length>110)chunks.shift();const a=Math.random()*TAU,v=rnd(sp*.25,sp);chunks.push({k,x,y,z:gH(x,y)+rnd(12,50),vx:Math.cos(a)*v,vy:Math.sin(a)*v,vz:rnd(110,330),s:rnd(2.5,k==='ice'?8:7),r:rnd(0,6),w:rnd(-9,9),life:rnd(1.1,2)})}}
function flash(x,y,col,i){flashes.push({x,y,z:gH(x,y)+40,c:col,i,life:.32,max:.32})}
function boom(x,y,rad,col,o){flash(x,y,col,3);const f=o.F&&!o.W;for(let i=0;i<(f?26:14);i++){const a=rnd(0,TAU),v=rnd(20,rad*2.2);part(x,y,Math.cos(a)*v,Math.sin(a)*v,rnd(.45,.95),rnd(9,17),f?(i%2?'#ff8a3c':'#ffd15a'):col,20,rnd(6,30),rnd(40,190),60)}
  if(f)for(let i=0;i<12;i++){const a=rnd(0,TAU),v=rnd(10,rad);part(x,y,Math.cos(a)*v,Math.sin(a)*v,rnd(.9,1.6),rnd(12,20),'#smoke',24,30,rnd(50,110),0)}if(o.K)iceAt(x,y,rad);if(o.F)meltAt(x,y,rad)}
function buildDyn(){
  const mx={kobold:30,glut:26,frost:26,slime:26,slimeS:40,archer:20,golem:12,boss:3,magier:1};for(const k in mx)T3[k]=new Trupp(MODELS[k](),mx[k]);
  const im=(g2,m,n,cast)=>{const q=new THREE.InstancedMesh(g2,m,n);q.count=0;q.frustumCulled=false;q.castShadow=!!cast;scene.add(q);return q};
  const iceMat=new THREE.MeshPhongMaterial({color:'#9fdcff',emissive:'#1f5f8a',specular:'#ffffff',shininess:120,transparent:true,opacity:.62,flatShading:true,depthWrite:false});
  const ib=noisy(new THREE.IcosahedronGeometry(1,1),.35,1.3,8);iceM=im(ib,iceMat,32);iceM.renderOrder=3;
  iceD=im(new THREE.OctahedronGeometry(1,0),new THREE.MeshPhongMaterial({color:'#c4efff',emissive:'#3f9ad0',emissiveIntensity:.7,specular:'#fff',shininess:100,flatShading:true}),160,1);
  rockM=im(noisy(new THREE.IcosahedronGeometry(1,1),.4,1.4,4),new THREE.MeshLambertMaterial({color:'#8d7458',flatShading:true}),160,1);rockM.setColorAt(0,C('#fff'));iceD.setColorAt(0,C('#fff'));
  orbM=im(sph(1,14,10),new THREE.MeshBasicMaterial({color:'#fff'}),90);orbM.setColorAt(0,C('#fff'));
  {const s=new THREE.Shape();s.moveTo(0,-9);s.bezierCurveTo(-14,1,-9,11,-4.5,10);s.bezierCurveTo(-1.5,9.5,0,7,0,5.5);s.bezierCurveTo(0,7,1.5,9.5,4.5,10);s.bezierCurveTo(9,11,14,1,0,-9);heartM=im(new THREE.ExtrudeGeometry(s,{depth:3,bevelEnabled:true,bevelSize:1.6,bevelThickness:1.6,bevelSegments:3}).translate(0,0,-1.5),new THREE.MeshPhongMaterial({color:'#ff2f55',emissive:'#b3102f',emissiveIntensity:1.1,specular:'#fff',shininess:80}),12,1)}
  runeM=im(new THREE.OctahedronGeometry(6),new THREE.MeshBasicMaterial({color:'#fff'}),6);runeM.count=6;for(let i=0;i<6;i++)runeM.setColorAt(i,C(EL[ELS[i]].c));
  puffN=new Puffs(1100);puffA=new Puffs(2500,true);
  // Druckwellen
  for(let i=0;i<14;i++){const m=new THREE.Mesh(new THREE.PlaneGeometry(2,2).rotateX(-Math.PI/2),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:{c:{value:new THREE.Color()},k:{value:0}},vertexShader:'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`uniform vec3 c;uniform float k;varying vec2 u;void main(){float r=length(u),w=mix(.32,.06,k);float a=smoothstep(w,0.,abs(r-(1.-w)))+.25*smoothstep(1.,.2,r)*(1.-k);if(r>1.)discard;gl_FragColor=vec4(c*(1.6-k),a*(1.-k));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }`}));m.visible=false;m.renderOrder=4;scene.add(m);ringPool.push(m)}
  for(let i=0;i<36;i++){const m=new THREE.Mesh(new THREE.PlaneGeometry(2,2,8,8).rotateX(-Math.PI/2),new THREE.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8,uniforms:{c:{value:new THREE.Color()},a:{value:0},uTex:U.tex},vertexShader:'varying vec2 u;varying vec3 w;void main(){u=uv*2.-1.;w=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',fragmentShader:`uniform vec3 c;uniform float a;uniform sampler2D uTex;varying vec2 u;varying vec3 w;void main(){float r=length(u)+(texture2D(uTex,w.xz/110.).a-.5)*.9;gl_FragColor=vec4(c,a*smoothstep(1.,.35,r));
    #include <colorspace_fragment>
    }`}));m.visible=false;m.frustumCulled=false;m.renderOrder=2;scene.add(m);decPool.push(m)}
  {const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.BufferAttribute(new Float32Array(3*6*400),3).setUsage(THREE.DynamicDrawUsage));q.setAttribute('color',new THREE.BufferAttribute(new Float32Array(3*6*400),3).setUsage(THREE.DynamicDrawUsage));boltM=new THREE.Mesh(q,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));boltM.frustumCulled=false;boltM.renderOrder=7;scene.add(boltM)}
  {const n=900,p=new Float32Array(n*6),e=new Float32Array(n*2);for(let i=0;i<n;i++){const x=Math.random()*1400,y=Math.random()*700,z=Math.random()*1200;p.set([x,y,z,x,y,z],i*6);e[i*2+1]=1}const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.BufferAttribute(p,3));q.setAttribute('e',new THREE.BufferAttribute(e,1));
    rainM=new THREE.LineSegments(q,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:U.t,uP:U.pl,uRain:U.rain},vertexShader:'attribute float e;uniform float uT;uniform vec3 uP;varying float a;void main(){vec3 q=position;q.y=mod(q.y-uT*980.,700.);q.x=mod(q.x-uP.x+uT*120.,1400.)+uP.x-700.;q.z=mod(q.z-uP.z,1200.)+uP.z-700.;q.y+=e*26.;q.x-=e*3.2;a=e;gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}',fragmentShader:'uniform float uRain;varying float a;void main(){gl_FragColor=vec4(.75,.87,1.,(.12+.3*a)*uRain);}'}));rainM.frustumCulled=false;rainM.renderOrder=8;scene.add(rainM)}
  for(let i=0;i<4;i++){const l=new THREE.PointLight('#fff',0,380,1.6);scene.add(l);lights.push(l)}}
// ---------- Tageszeiten ----------
const DAY=(VK?[0,1,2].map(i=>({d:[-.4,1,.45],s:'#ffb488',si:1.25,h:'#7a66a8',g:'#d2491c',hi:1.45,f:'#210e12',n:.8,c:0,rim:'#ff5a1e'})):[{d:[-.55,1,.42],s:'#fff0d0',si:3.1,h:'#b7dcff',g:'#5d6b3a',hi:1.55,f:'#a8cfe0',n:0,c:.42,rim:'#5a7a90'},{d:[-.95,.5,.22],s:'#ffb879',si:3.1,h:'#b3a6e6',g:'#5a4438',hi:1.05,f:'#d8a083',n:.35,c:.3,rim:'#a05a30'},{d:[.55,1,.3],s:'#7fa4ff',si:1.7,h:'#6a86d8',g:'#26385a',hi:1.15,f:'#14203f',n:1,c:.3,rim:'#4a78d8'}]).map(o=>({...o,d:new THREE.Vector3(...o.d).normalize(),s:C(o.s),h:C(o.h),g:C(o.g),f:C(o.f),rim:C(o.rim)}));
const cur={d:DAY[0].d.clone(),s:DAY[0].s.clone(),si:3.1,h:DAY[0].h.clone(),g:DAY[0].g.clone(),hi:1.55,f:DAY[0].f.clone(),n:0,c:.4,rim:DAY[0].rim.clone(),rain:0,bolt:0,lt:5};
function sky(dt,snap){const t=DAY[state==='menu'?1:stage()],k=snap?1:1-Math.exp(-dt*.7);for(const p of ['s','h','g','f','rim'])cur[p].lerp(t[p],k);cur.d.lerp(t.d,k).normalize();for(const p of ['si','hi','n','c'])cur[p]+=(t[p]-cur[p])*k;
  const rn=raining()&&state!=='menu'?1:0;cur.rain+=(rn-cur.rain)*(snap?1:Math.min(1,dt));if(cur.rain>.5&&state==='play'){cur.lt-=dt;if(cur.lt<0){cur.lt=rnd(5,12);cur.bolt=1;snd(60,1.2,'sawtooth',.05,-25)}}cur.bolt=Math.max(0,cur.bolt-dt*3);
  const b=cur.bolt>.65||cur.bolt>.2&&cur.bolt<.4?cur.bolt*3:0,r=1-cur.rain*.5;sun.color.copy(cur.s);sun.intensity=cur.si*r+b;hemi.color.copy(cur.h);hemi.groundColor.copy(cur.g);hemi.intensity=cur.hi*(1-cur.rain*.15)+b*.5;scene.fog.color.copy(cur.f).multiplyScalar(1-cur.rain*.45);scene.background.copy(scene.fog.color);
  U.night.value=cur.n;U.rain.value=cur.rain;U.rim.value.copy(cur.rim).multiplyScalar(.55);U.cloud.value=cur.c*(1-cur.n*.5);rainM.visible=cur.rain>.02;
  if(water){const u=water.material.uniforms;u.uSun.value.copy(cur.d);u.uSunC.value.copy(cur.s).multiplyScalar(cur.si*.33*r);u.uSky.value.copy(cur.h).multiplyScalar(.32*cur.hi*r+.05);u.uAmb.value=mixn(1,.24,cur.n)*r+b*.2}}
// ---------- Qualität ----------
const QN=['Niedrig','Mittel','Hoch','Ultra'];
// Pixelbudget je Stufe, dazu eine Auflösungs-Bremse für die Automatik
let rsc=1,fc=0;function setPR(){PR=Math.min(window.devicePixelRatio||1,[1,1.3,1.75,2][q3],Math.sqrt([.5e6,.95e6,1.5e6,2.2e6][q3]/(W*H)))*rsc;ren.setPixelRatio(PR)}
function setQ(q){q3=clamp(q,0,3);const st=q3<2?THREE.BasicShadowMap:THREE.PCFShadowMap;if(ren.shadowMap.type!==st){ren.shadowMap.type=st;if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}scene.traverse(o=>{if(o.material)o.material.needsUpdate=true})}setPR();
  const ss=[1024,1024,2048,2048][q3];if(sun.shadow.mapSize.x!==ss){sun.shadow.mapSize.set(ss,ss);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}}
  for(const im of scatterAll)im.count=Math.max(1,Math.floor(im.userData.full*[.14,.4,.75,1][q3]));lights.forEach((l,i)=>l.visible=i<[1,2,2,3][q3]);resize3D();qLabel()}
function qLabel(){const b=$('bQual');if(b)b.textContent='Grafik: '+(qAuto?'Automatisch ('+QN[q3]+')':QN[q3])}
let fT=0,fN=0,fLow=0,fHi=0,everLow=false;
function watchFps(raw){if(state!=='play'||raw>2||document.hidden){fT=fN=0;return}fT+=raw;fN++;if(fT<2)return;fLog.push([fN,fT]);if(fLog.length>30)fLog.shift();const jetzt=fN/fT;fT=fN=0;if(!qAuto)return;
  // Entscheidung nach dem Mittel der letzten sechs Sekunden, nur bei starkem Ruckeln sofort
  fDec.push(jetzt);if(fDec.length>3)fDec.shift();if(fDec.length<3&&jetzt>=20)return;fps=jetzt<20?jetzt:fDec.reduce((a,b)=>a+b,0)/fDec.length;const vor=q3+rsc*10;watchDecide();if(q3+rsc*10!==vor)fDec.length=0}
let fLog=[];const fDec=[];
function fpsText(){if(!fLog.length)return '';let n=0,t=0,m=1e9;for(const [a,b] of fLog){n+=a;t+=b;m=Math.min(m,a/b)}return 'Ø '+Math.round(n/t)+' Bilder pro Sekunde (niedrigster Wert '+Math.round(m)+') · letzte '+Math.round(t)+' s · '+glc.width+' × '+glc.height}
function watchDecide(){
  if(fps<44){fHi=0;everLow=true;if(fps<20&&q3>0){rsc=1;setQ(q3-1)}else if(rsc>.75){rsc-=.12;resize3D()}else if(q3>0){rsc=1;setQ(q3-1)}else if(rsc>.6){rsc-=.12;resize3D()}}else if(fps>55){if(++fHi>=3){fHi=0;if(rsc<1&&!everLow){rsc=Math.min(1,rsc+.12);resize3D()}else if(!everLow&&q3<3)setQ(q3+1)}}else fHi=0}
const cT=new THREE.Vector3(),cP=new THREE.Vector3();let zoomB=0,camSnap=true;
function resize3D(){if(!ren)return;setPR();ren.setSize(W,H,false);camera.aspect=W/H;camera.updateProjectionMatrix();Puffs.h.value=H*PR/(2*Math.tan(camera.fov*Math.PI/360));
  if(q3>=2){if(!composer){const rtg=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:TOUCH?2:4});composer=new EffectComposer(ren,rtg);composer.addPass(new RenderPass(scene,camera));bloom=new UnrealBloomPass(new THREE.Vector2(256,256),.5,.55,1.05);composer.addPass(bloom);composer.addPass(new OutputPass())}
    composer.setPixelRatio(PR);composer.setSize(W,H);bloom.setSize(W*PR/3,H*PR/3)}}
function init3D(){ren=new THREE.WebGLRenderer({canvas:glc,antialias:true,powerPreference:'high-performance'});ren.toneMapping=THREE.ACESFilmicToneMapping;ren.toneMappingExposure=1.12;ren.shadowMap.enabled=true;ren.shadowMap.autoUpdate=false;ren.shadowMap.type=THREE.PCFShadowMap;
  scene=new THREE.Scene();scene.background=new THREE.Color();scene.fog=new THREE.Fog('#fff',1250,2300);camera=new THREE.PerspectiveCamera(31,1,60,3600);U.tex.value=makeTex();{const t=new THREE.DataTexture(burnD,BW,BH,THREE.RGBAFormat);t.magFilter=t.minFilter=THREE.LinearFilter;t.needsUpdate=true;U.burn.value=t}
  sun=new THREE.DirectionalLight('#fff',3);sun.castShadow=true;const s=sun.shadow.camera;s.left=-690;s.right=690;s.top=690;s.bottom=-690;s.near=100;s.far=2600;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0006;sun.shadow.normalBias=1.6;scene.add(sun,sun.target);hemi=new THREE.HemisphereLight('#fff','#444',1);scene.add(hemi);
  buildWorld();buildDyn();buildExtra();sky(0,true)}
function camStep(dt){const boss=enemies.some(e=>e.type==='boss');zoomB+=((boss?1:0)-zoomB)*(1-Math.exp(-dt*1.5));const asp=W/H,D=(1080+zoomB*210)*clamp(1.3/asp,1,1.55),el=(50+zoomB*2)*Math.PI/180;
  let tx=P.x,ty=P.y;if(aimOn){tx+=Math.cos(P.dir)*40;ty+=Math.sin(P.dir)*30}const bo=enemies.find(e=>e.type==='boss');if(bo){const dd=hyp(bo.x-P.x,bo.y-P.y),k=Math.min(.32,150/(dd+1));tx+=(bo.x-P.x)*k;ty+=(bo.y-P.y)*k-(bo.y<P.y?55:0)}tx=clamp(tx,mixn(P.x,340,.6),mixn(P.x,WW-340,.6));ty=clamp(ty,mixn(P.x*0+P.y,300,.35),mixn(P.y,WH-260,.6));
  let a=0;if(state==='menu'){const m=rt*.05;tx=bridge.x+Math.sin(m)*160;ty=bridge.y-60+Math.cos(m*.8)*70;a=Math.sin(rt*.04)*.35}
  v3.set(tx,0,ty);if(camSnap){cT.copy(v3);camSnap=false;camJump=true}else cT.lerp(v3,1-Math.exp(-dt*6));scene.fog.near=D+190;scene.fog.far=D+1250;const d=state==='menu'?D*.86:D,e2=state==='menu'?.66:el;
  camera.position.set(cT.x+Math.sin(a)*Math.cos(e2)*d,Math.sin(e2)*d+10,cT.z+Math.cos(a)*Math.cos(e2)*d);camera.lookAt(cT.x,14,cT.z);if(shake&&state!=='pause'){camera.position.x+=rnd(-shake,shake)*.8;camera.position.y+=rnd(-shake,shake)*.8}camera.updateMatrixWorld();
  const st=1380/sun.shadow.mapSize.x;sun.target.position.set(Math.round(cT.x/st/8)*st*8,0,Math.round((cT.z-70)/st/8)*st*8);sun.position.copy(sun.target.position).addScaledVector(cur.d,1300);U.pl.value.set(P.x,P.hz||0,P.y)}
const _p=new THREE.Vector3();function proj(x,h,y){_p.set(x,h,y).project(camera);return [(_p.x*.5+.5)*W,(-_p.y*.5+.5)*H]}
const ray=new THREE.Raycaster();function mouseDir(){ray.setFromCamera({x:mouse.x/W*2-1,y:1-mouse.y/H*2},camera);const o=ray.ray.origin,d=ray.ray.direction,t=((P.hz||0)+20-o.y)/d.y;return Math.atan2(o.z+d.z*t-P.y,o.x+d.x*t-P.x)}
const HEAD={kobold:52,glut:66,frost:66,slime:44,slimeS:28,archer:72,golem:82,boss:176};
let bossStep=0;const ZERO=new THREE.Color(0,0,0);
function syncActors(dt){for(const k in T3)T3[k].start();let ni=0;const ease=(o,h,k)=>{o.hz=o.hz==null?h:o.hz+(h-o.hz)*Math.min(1,dt*k)};
  if(P&&state!=='menu'){ease(P,gH(P.x,P.y),14);const qc=queue.length?lin(EL[queue[queue.length-1]].c):lin('#fff2b0');P.mv=(P.mv||0)+((P.moving?1:0)-(P.mv||0))*Math.min(1,dt*10);const tr=Math.PI/2-P.dir;P.ry=P.ry==null?tr:P.ry+angDiff(tr,P.ry)*Math.min(1,dt*18);
    const bob=P.moving?Math.abs(Math.sin(P.walk))*2.6:Math.sin(rt*2)*.6;T3.magier.put(P.x,P.hz+bob,P.y,P.ry,VS,state==='over'?VS*.55:VS,P.mv*.1,P.walk,P.mv,P.inv>0&&(P.inv*16|0)%2?.5:0,0,qc,0)}
  for(const en of enemies){const T=TYPES[en.type];ease(en,gH(en.x,en.y),12);const fz=en.frozen>0,mvv=fz||en.stun>0?0:1;if(!fz)en.ph=(en.ph||en.wob)+dt*(en.type==='boss'?4.2:en.type==='golem'?5.5:9)*mvv*(state==='play'?1:0);
    const tr=Math.atan2(P.x-en.x,P.y-en.y);if(!fz)en.ry=en.ry==null?tr:en.ry+angDiff(tr,en.ry)*Math.min(1,dt*7);const k=en.born>0?1-en.born/.45:1;let sx=VS*k,sy=VS*k,h=en.hz;const ph=en.ph||0;
    if(en.type==='slime'||en.type==='slimeS'){const j=Math.sin(ph*.8);if(!fz)h+=Math.max(0,j)*13;sy*=1+j*.2;sx*=1-j*.11}else if(en.type==='glut'||en.type==='archer')h+=4+Math.sin(ph*.5)*3;else h+=Math.abs(Math.sin(ph))*(T.heavy?2:3);
    if(en.type==='boss'){const s=Math.floor(ph/Math.PI);if(s!==bossStep){bossStep=s;if(mvv&&state==='play'){shake=Math.max(shake,3.4);for(let i=0;i<8;i++)part(en.x+rnd(-26,26),en.y+rnd(-20,20),rnd(-60,60),rnd(-60,60),.8,9,'#8a6a45',16,3,30)}}}
    if(en.lift>1){h+=en.lift;en.ry+=dt*9}
    T3[en.type].put(en.x,h,en.y,en.ry,sx,sy,T.heavy?.03:.08,ph,mvv*(en.type==='boss'?.9:1),en.flash>0?(T.heavy?.12:.5):0,fz?1:Math.min(.7,en.chill/(T.thr||3)*.7),en.type==='boss'?lin(EL[en.aura].c):ZERO,!T.wet&&en.wet>0?1:0);
    if(fz&&ni<32){const w=en.r*VS*1.18;setM(iceM,ni++,en.x,h+HEAD[en.type]*.48,en.y,en.wob%1*6,w,HEAD[en.type]*.66,w)}}
  syncSuper(dt);iceM.count=ni;iceM.instanceMatrix.needsUpdate=true;for(const k in T3)T3[k].end()}
function syncFX(dt){let nr=0,nd=0,no=0;const WHT=lin('#ffffff');
  for(const c of chunks){if(state!=='pause'){c.life-=dt;c.vz-=620*dt;c.x+=c.vx*dt;c.y+=c.vy*dt;c.z+=c.vz*dt;const h=gH(c.x,c.y)+c.s*.5;if(c.z<h){c.z=h;c.vz*=-.38;c.vx*=.6;c.vy*=.6;c.w*=.6}c.r+=c.w*dt}const s=c.s*Math.min(1,c.life*3);if(s<=0)continue;if(c.k==='ice'&&nd<160){setM(iceD,nd,c.x,c.z,c.y,c.r,s*.6,s*1.5,s*.6,c.r*1.3);iceD.setColorAt(nd++,WHT)}else if(c.k==='rock'&&nr<160){setM(rockM,nr,c.x,c.z,c.y,c.r,s,s,s,c.r*1.3);rockM.setColorAt(nr++,WHT)}}
  chunks=chunks.filter(c=>c.life>0);
  for(const s of shots){const gz=gH(s.x,s.y),tz=gz+(s.k==='orb'?26:28);s.z=s.z==null?Math.max(tz,(P.hz||0)+34):s.z+(tz-s.z)*Math.min(1,dt*6);
    if(s.k==='rock'){const c=s.c,cl=c.F&&c.W?'#eeeeee':c.F?'#ff8a3c':c.K?'#c9f3ff':c.B?'#ffe14a':c.W?'#49b3ff':null,r=s.r*1.35;if(nr<160){setM(rockM,nr,s.x,s.z,s.y,s.rot,r,r,r,s.rot*.8);rockM.setColorAt(nr++,cl?c3.copy(lin(cl)).multiplyScalar(2.2):WHT)}if(cl){const q=lin(cl);puffA.put(s.x,s.z,s.y,r*7,q.r,q.g,q.b,.8,0,0)}}
    else if(s.k==='shard'){if(nd<160){setM(iceD,nd,s.x,s.z,s.y,Math.PI/2-s.a,3.6,3.6,17);iceD.setColorAt(nd++,WHT)}puffA.put(s.x,s.z,s.y,34,.25,.6,.9,.7,0,0)}
    else{const q=lin(s.col);if(no<90){setM(orbM,no,s.x,s.z,s.y,0,s.r*.75);orbM.setColorAt(no++,c3.copy(q).multiplyScalar(1.4).addScalar(.9))}puffA.put(s.x,s.z,s.y,s.r*7.5,q.r,q.g,q.b,.95,0,0)}}
  const up=(m,n)=>{m.count=n;if(n){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}};nr=superRocks(nr);up(rockM,nr);up(iceD,nd);up(orbM,no);
  let nh=0;for(const p of picks){if(nh>=12||p.life<3&&(p.life*6|0)%2)continue;const h=gH(p.x,p.y)+24+Math.sin(rt*3+p.x)*4;setM(heartM,nh++,p.x,h,p.y,rt*2,1.05);puffA.put(p.x,h,p.y,60,1,.15,.25,.5,0,0)}up(heartM,nh);
  for(let i=0;i<6;i++){const a=i/6*TAU,x=wcx+Math.cos(a)*112,y=wcy+Math.sin(a)*112,act=queue.includes(ELS[i]),h=45+Math.sin(rt*1.6+i)*4,q=lin(EL[ELS[i]].c);setM(runeM,i,x,h,y,rt+i,act?1.35:1);puffA.put(x,h,y,act?90:48,q.r,q.g,q.b,act?.9:.5,0,0)}runeM.instanceMatrix.needsUpdate=true;
  // Partikel
  for(const p of parts){const k=clamp(p.life/p.max,0,1);if(p.col==='#smoke'){puffN.put(p.x,p.z,p.y,p.r*2.8,.07,.06,.06,k*.55,p.s,1);continue}
    if(SMOKY[p.col]){const q=lin(p.col);puffN.put(p.x,p.z,p.y,Math.max(3,p.r)*2.7,q.r,q.g,q.b,k*.6,p.s,1);continue}
    if(FIRE[p.col]){const h=k>.6?(k-.6)/.4:0;puffA.put(p.x,p.z,p.y,p.r*(2.6+1.2*(1-k)),1.0*(.3+.7*k),(.2+.42*h)*(.25+.75*k),.02+.16*h*h,.42*Math.min(1,k*2.2),p.s,1);if(k<.35&&p.s<.3&&p.r>6)puffN.put(p.x,p.z+8,p.y,p.r*3,.06,.05,.05,.3*k*2,p.s,1);continue}
    const q=lin(p.col),cd=p.col==='#c9f3ff'||p.col==='#ffffff'||p.col==='#9ad7ff'||p.col==='#49b3ff';if(cd&&p.r>5){const w=p.col==='#49b3ff'||p.col==='#9ad7ff';puffA.put(p.x,p.z,p.y,p.r*2.9,w?.06:.16,w?.34:.42,w?.85:.72,k*.42,p.s,1);continue}
    puffA.put(p.x,p.z,p.y,Math.max(1.5,p.r)*(p.r>5?3:3.4),q.r*1.25,q.g*1.25,q.b*1.25,k*(p.r>6?.3:.85),p.s,p.r>6)}
  if(P&&state!=='menu'){const c=Math.cos(P.dir),s=Math.sin(P.dir),lx=P.x+c*23.6*VS-s*12.6*VS,ly=P.y+s*23.6*VS+c*12.6*VS,q=queue.length?lin(EL[queue[queue.length-1]].c):lin('#fff2b0');P.tip=[lx,(P.hz||0)+57*VS,ly];puffA.put(lx,P.tip[1],ly,aimOn&&queue.length?74+Math.sin(rt*30)*12:40,q.r,q.g,q.b,.85,0,0)}
  if(VK)syncCave();else if(cur.n>.5)for(let i=0;i<70;i++){const x=wcx+((i*397+Math.sin(rt*.3+i)*60)%1900)-850,y=((i*613)%1350)+110+Math.cos(rt*.4+i*2)*40;puffA.put(x,hT(x,y)+16+Math.sin(rt+i)*10,y,15,.75,1,.25,clamp(.5+.5*Math.sin(rt*2.2+i*1.9),0,1)*(cur.n-.4)*1.5,0,0)}
  syncExtraFX();puffA.end();puffN.end();
  // Wellen, Spuren, Blitze
  ringPool.forEach((m,i)=>{const r=rings[rings.length-1-i];m.visible=!!r;if(!r)return;const k=1-r.life/r.max,s=r.R*(.25+.75*Math.sqrt(k));m.position.set(r.x,Math.max(gH(r.x,r.y),WL)+7,r.y);m.scale.set(s,1,s);m.material.uniforms.c.value.copy(lin(r.col));m.material.uniforms.k.value=k});
  for(const d of decals)if(!decSeen.has(d)){const m=decPool[decI++%36];decSeen.set(d,m);m.userData.d=d;const a=m.geometry.attributes.position,b=m.userData.b||(m.userData.b=a.array.slice());for(let i=0;i<a.count;i++){const x=d.x+b[i*3]*d.r,y=d.y+b[i*3+2]*d.r;a.setXYZ(i,x,onBridge(x,y)&&onBridge(d.x,d.y)?deckH(y)+2:hT(x,y)+1.6,y)}a.needsUpdate=true;const q=d.col.match(/[\d.]+/g);m.material.uniforms.c.value.setRGB(q[0]/255,q[1]/255,q[2]/255,THREE.SRGBColorSpace)}
  for(const m of decPool){const d=m.userData.d;m.visible=!!d&&d.life>0&&decals.includes(d);if(m.visible)m.material.uniforms.a.value=d.a*clamp(d.life/2,0,1)}
  {const pa=boltM.geometry.attributes.position,ca=boltM.geometry.attributes.color;let n=0;const seg=(a,b,w,c,k)=>{if(n>390*6)return;v3.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);v3b.copy(camera.position).sub(_p.set(a[0],a[1],a[2]));v3.cross(v3b).normalize().multiplyScalar(w);const q=[[a,-1],[a,1],[b,-1],[b,-1],[a,1],[b,1]];for(const [e,s] of q){pa.setXYZ(n,e[0]+v3.x*s,e[1]+v3.y*s,e[2]+v3.z*s);ca.setXYZ(n,c.r*k,c.g*k,c.b*k);n++}};
    for(const b of bolts){const k=clamp(b.life/.2,0,1),c=lin(b.col),q=b.pts.map((p,i)=>i===0&&P.tip&&!b.flat?P.tip:[p[0],gH(p[0],p[1])+(b.flat?(inWater(p[0],p[1])?20:6):30),p[1]]);for(let i=1;i<q.length;i++){const A=q[i-1],B=q[i],L=hyp(B[0]-A[0],B[1]-A[1],B[2]-A[2]),N=Math.max(3,Math.min(9,L/26|0));let pr=A;for(let j=1;j<=N;j++){const t=j/N,o=j<N?11:0,nx=[A[0]+(B[0]-A[0])*t+rnd(-o,o),A[1]+(B[1]-A[1])*t+rnd(-o,o),A[2]+(B[2]-A[2])*t+rnd(-o,o)];seg(pr,nx,6,c,(b.flat?.14:.35)*k);seg(pr,nx,1.9,b.flat?c:lin('#ffffff'),(b.flat?1.3:2)*k);if(j<N&&Math.random()<.35)seg(nx,[nx[0]+rnd(-34,34),nx[1]+rnd(-22,26),nx[2]+rnd(-34,34)],1.2,c,1.6*k);pr=nx}}}
    boltM.geometry.setDrawRange(0,n);boltM.visible=n>0;pa.needsUpdate=ca.needsUpdate=true}
  // Lichter: die wichtigsten vier
  const L=[];if(P&&P.tip&&state!=='menu'){const q=queue.length?lin(EL[queue[queue.length-1]].c):lin('#ffe0a0'),sp=queue.length&&aimOn?spellOf(queue):null,sh=sp&&sp.shape==='spray';L.push({x:P.tip[0]+(sh?Math.cos(P.dir)*70:0),h:P.tip[1]+6,y:P.tip[2]+(sh?Math.sin(P.dir)*70:0),c:q,i:(sh?1.5+Math.random()*.5:.45)*(.6+cur.n*.7),w:9});U.gl.value.copy(q);U.glp.value.set(P.tip[0]+(sh?Math.cos(P.dir)*90:0),P.tip[1],P.tip[2]+(sh?Math.sin(P.dir)*90:0),sh?1.5:.5)}
  for(const f of flashes){if(state!=='pause')f.life-=dt;const k=f.life/f.max;L.push({x:f.x,h:f.z,y:f.y,c:lin(f.c),i:f.i*k*k*1.0,w:f.i*4*k})}flashes=flashes.filter(f=>f.life>0);
  for(const e of enemies)if(e.type==='boss')L.push({x:e.x,h:(e.hz||0)+90,y:e.y+50,c:lin(EL[e.aura].c),i:1.2+cur.n*.8,w:5});else if(e.type==='glut')L.push({x:e.x,h:(e.hz||0)+30,y:e.y,c:lin('#ff7b39'),i:.35+cur.n*.6,w:.8});for(const s of shots)L.push({x:s.x,h:s.z||30,y:s.y,c:s.k==='orb'?lin(s.col):s.k==='rock'&&s.c.F?lin('#ff7a30'):lin('#9fd8ff'),i:s.k==='rock'&&s.c.F?1.3:.5,w:s.k==='rock'&&s.c.F?4:1});
  superLights(L);L.sort((a,b)=>b.w-a.w);lights.forEach((l,i)=>{const e=L[i];if(e){l.position.set(e.x,e.h,e.y);l.color.copy(e.c);l.intensity=e.i*1500}else l.intensity=0})}
function overlay(){g.setTransform(DPR,0,0,DPR,0,0);g.clearRect(0,0,W,H);if(!P||state==='menu')return;const k=clamp(H/760,.7,1.25);
  for(const en of enemies){if(en.hp>=en.max&&en.type!=='boss')continue;const big=en.type==='boss';let [x,y]=proj(en.x,(en.hz||0)+(en.lift||0)+HEAD[en.type]*VS+8,en.y);if(big){if(x<-80||x>W+80||y>H+60)continue;y=Math.max(y,142)}const w=(big?120:Math.max(34,en.r*2.3))*k,q=clamp(en.hp/en.max,0,1);g.fillStyle='rgba(8,14,16,.72)';g.beginPath();g.roundRect(x-w/2-2,y-2,w+4,(big?11:7)+2,5);g.fill();if(q>0){g.fillStyle=big?'#ffb23c':'#ff5a52';g.beginPath();g.roundRect(x-w/2,y,Math.max(4,w*q),big?9:5,3);g.fill()}
    if(big){g.fillStyle='rgba(8,14,16,.75)';g.beginPath();g.roundRect(x-56,y-36,112,29,14);g.fill();label('Schwach',x-15,y-21,14,'#fff');emoji(EL[BOSS_WEAK[en.aura]].i,x+37,y-20,20)}}
  for(const t of texts){const [x,y]=proj(t.x,gH(t.x,t.y)+58+(.8-t.life)*30,t.y);g.globalAlpha=clamp(t.life/.4,0,1);label(t.s,x,y,t.size*k*1.12,t.col)}g.globalAlpha=1;
  drawUI()}
function draw(dt){rt+=dt;U.t.value=rt;for(const i of ices){if(state==='play')i.life-=dt;i.g=clamp(i.g+(i.life>0?dt*3:-dt*1.5),0,1)}for(let i=ices.length-1;i>=0;i--)if(ices[i].life<=0&&ices[i].g<=0)ices.splice(i,1);
  U.ice.value.forEach((v,i)=>{const c=ices[i];c?v.set(c.x,c.y,c.r*c.g):v.set(0,0,0)});sky(dt);camStep(dt);syncActors(dt);syncFX(dt);
  const [sx,sy]=proj(P.x,(P.hz||0)+32,P.y);_p.set(P.x,(P.hz||0)+25,P.y).applyMatrix4(camera.matrixWorldInverse);U.ps.value.set(sx*PR,(H-sy)*PR,state==='menu'?-1e6:-_p.z,96*PR*H/760);
  fc++;ren.shadowMap.needsUpdate=camJump||fc%[3,3,2,2][q3]===0;camJump=false;if(q3>=2){bloom.strength=VK?.34:.42+cur.n*.22;composer.render()}else ren.render(scene,camera);if(!TOUCH||fc%2||state!=='play')overlay()}
