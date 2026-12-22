// ---------- Figuren: aus Grundformen zu je einem Netz verschmolzen ----------
const C=h=>new THREE.Color(h);
function noisy(geo,amp,fr,seed){const p=geo.attributes.position,v=new THREE.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const l=v.length()||1,n=NZ(v.x*fr+seed,v.y*fr+v.z*fr*1.7+seed,2)-.5;v.multiplyScalar(1+n*amp*2);p.setXYZ(i,v.x,v.y,v.z)}geo.computeVertexNormals();return geo}
const boulder=(r,seed,det=1,amp=.35)=>noisy(new THREE.IcosahedronGeometry(r,det),amp,1.6/r,seed);
const sph=(r,a=14,b=10)=>new THREE.SphereGeometry(r,a,b),cone=(r,h,n=12)=>new THREE.ConeGeometry(r,h,n),cyl=(a,b,h,n=10)=>new THREE.CylinderGeometry(a,b,h,n),caps=(r,h)=>new THREE.CapsuleGeometry(r,h,4,10),box=(a,b,c)=>new THREE.BoxGeometry(a,b,c),lathe=(pts,n=18)=>new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(p[0],p[1])),n);
// add(form,farbe,{p,r,s,sw:[drehpunktY,drehpunktZ,ausschlag],k:art,g:leuchten})
class Bau{constructor(){this.l=[]}
  add(geo,col,o={}){let q=geo.index?geo.toNonIndexed():geo.clone();const n=q.attributes.position.count;
    const m=new THREE.Matrix4().compose(new THREE.Vector3(...(o.p||[0,0,0])),new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.r||[0,0,0]))),new THREE.Vector3(...(o.s==null?[1,1,1]:Array.isArray(o.s)?o.s:[o.s,o.s,o.s])));
    q.applyMatrix4(m);q.computeBoundingBox();const bb=q.boundingBox,c=C(col),c2=o.c2?C(o.c2):null,ca=new Float32Array(n*3),ap=new Float32Array(n*4),ag=new Float32Array(n),sw=o.sw||[0,0,0];
    for(let i=0;i<n;i++){const y=q.attributes.position.getY(i),t=(y-bb.min.y)/(bb.max.y-bb.min.y||1),sh=o.g?1:.62+.42*t,a=c2?1-t:0;
      ca[i*3]=mixn(c.r,c2?c2.r:0,a)*sh;ca[i*3+1]=mixn(c.g,c2?c2.g:0,a)*sh;ca[i*3+2]=mixn(c.b,c2?c2.b:0,a)*sh;ap.set([sw[0],sw[1],sw[2],o.k||0],i*4);ag[i]=o.g||0}
    const out=new THREE.BufferGeometry();out.setAttribute('position',q.attributes.position);out.setAttribute('normal',q.attributes.normal);out.setAttribute('color',new THREE.BufferAttribute(ca,3));out.setAttribute('aP',new THREE.BufferAttribute(ap,4));out.setAttribute('aG',new THREE.BufferAttribute(ag,1));
    this.l.push(out);return this}
  both(geo,col,o){this.add(geo,col,o);const m={...o,p:[-o.p[0],o.p[1],o.p[2]]};if(o.r)m.r=[o.r[0],-o.r[1],-o.r[2]];if(o.sw)m.sw=[o.sw[0],o.sw[1],-o.sw[2]];return this.add(geo,col,m)}
  done(){return mergeGeometries(this.l)}}
// Blickrichtung aller Modelle: +z. leuchten: 1=weiß/gelb fest, 2=Farbe je Figur
const MODELS={
 kobold(){const b=new Bau(),g1='#7fc24e';
  b.both(caps(3.4,6),'#5d9238',{p:[5,7,0],sw:[12,0,.8]}).both(sph(4.4),'#4a3524',{p:[5,2.6,2],s:[1,.6,1.5],sw:[12,0,.8]});
  b.add(sph(10),g1,{p:[0,17,0],s:[1,1.05,.85],c2:'#4d8131'}).add(cyl(8.2,11.5,10,12),'#7a4b26',{p:[0,13,0],c2:'#42260f'}).add(new THREE.TorusGeometry(9.4,1.3,6,16),'#d9a441',{p:[0,17,0],r:[1.57,0,0],s:[1,.88,1]});
  b.add(sph(11.5,16,12),g1,{p:[0,32,2.5],s:[1.08,.9,.95],c2:'#5a9a38'}).both(cone(4.6,19,8),g1,{p:[16.5,35.5,0],r:[0,0,-1.25],s:[1,1,.35],c2:'#e79a8a'});
  b.add(cone(2.6,9,8),'#6aa93f',{p:[0,30.5,15],r:[1.75,0,0]}).both(sph(3.3),'#ffe36a',{p:[4.6,34,10.6],g:.7}).both(sph(1.5),'#1a0d05',{p:[4.8,34,13.3]}).both(box(6.4,1.5,2),'#3c6420',{p:[4.8,37.6,11.5],r:[0,0,.38]});
  b.add(sph(5),'#2a1410',{p:[0,26.6,9.6],s:[1.1,.4,.7]}).both(cone(1.1,3.4,5),'#fffbe8',{p:[2.6,26.8,13]});
  b.both(caps(2.7,8),g1,{p:[11.6,18,3],r:[-.5,0,.35],sw:[24,0,-.7]});
  b.add(cyl(3.9,1.7,17,8),'#8a5a30',{p:[13.6,20,13],r:[1.1,0,0],sw:[24,0,-.7]}).add(cone(1.4,4,5),'#d8d8d0',{p:[13.6,27,18],r:[.2,0,0],sw:[24,0,-.7]}).add(cone(1.4,4,5),'#d8d8d0',{p:[17,23,18.5],r:[1,0,-1.2],sw:[24,0,-.7]});return b.done()},
 glut(){const b=new Bau();b.add(boulder(11,3,2,.3),'#4a1508',{p:[0,17,0],c2:'#ff5a10'}).add(sph(8.6),'#ff7a18',{p:[0,16,2],g:1.6});
  for(let i=0;i<9;i++){const a=i/9*TAU,q=i%2;b.add(cone(4.6,q?19:27,7),i%3?'#ff6a12':'#ffb52e',{p:[Math.cos(a)*6.5,q?28:31,Math.sin(a)*6.5-1],r:[Math.sin(a)*.28,0,-Math.cos(a)*.28],k:2,sw:[20,0,0],g:1.7})}
  b.add(cone(6,32,8),'#ffd55a',{p:[0,36,0],k:2,sw:[22,0,0],g:2});b.both(sph(3),'#fffbd0',{p:[4.4,20,9.4],s:[1,1.4,.6],r:[0,0,.35],g:2.6}).add(sph(4),'#fff0a0',{p:[0,12.4,10],s:[1.2,.6,.4],g:2.4});
  b.both(boulder(4,8,1),'#5a1c0c',{p:[15,15,4],sw:[20,0,.9]}).both(cone(2.4,9,6),'#ff8a20',{p:[15,20,4],sw:[20,0,.9],g:1.7});return b.done()},
 frost(){const b=new Bau(),oc=(r)=>new THREE.OctahedronGeometry(r,0);b.add(oc(11),'#bfeeff',{p:[0,19,0],s:[1,1.35,.8],c2:'#3f8fd0'}).add(oc(8.5),'#e8fbff',{p:[0,37,2],s:[1.05,1,.95],c2:'#79c6ee'});
  for(const [x,y,z,s,rz,rx] of [[10,30,-3,1.15,-.7,-.2],[-10,30,-3,1.15,.7,-.2],[6,46,-2,.9,-.35,-.2],[-6,46,-2,.9,.35,-.2],[0,50,-1,1.2,0,-.15],[7,34,-9,.9,-.5,-.8],[-7,34,-9,.9,.5,-.8]])b.add(oc(5),'#ffffff',{p:[x,y,z],s:[.55*s,2.2*s,.55*s],r:[rx,0,rz],c2:'#5fb4ea',g:.25});
  b.both(sph(2),'#0a4a9a',{p:[3.6,38,8.2],g:0}).both(sph(1.7),'#8af0ff',{p:[3.6,38,9.2],g:2.4}).both(oc(4.4),'#a5e2fb',{p:[14,20,4],s:[.8,2,.8],r:[-.4,0,.3],c2:'#4a9ad8',sw:[28,0,.7]}).both(oc(4.6),'#8fd6f7',{p:[5.4,6,0],s:[.85,1.6,.85],c2:'#3a86c6',sw:[13,0,.8]});return b.done()},
 slime(){const b=new Bau();b.add(lathe([[0,34],[7,33],[13,29],[18,21],[20.5,12],[21,5],[19,1],[0,0]],22),'#5fe0bd',{c2:'#0f6d60'}).both(sph(4.6),'#ffffff',{p:[7,21,15]}).both(sph(2.5),'#0b2a26',{p:[7.2,21,19]}).add(sph(5),'#0a3f38',{p:[0,12.5,18.4],s:[1.3,.55,.6]});
  b.add(sph(4),'#eafff8',{p:[-8,28,7],s:[1.4,.6,1],r:[0,0,.5],g:.5});for(const [x,y,z,r] of [[12,10,14,2.2],[-14,13,10,1.8],[-4,6,19,1.6],[16,17,2,1.6]])b.add(sph(r,8,6),'#a8ffe6',{p:[x,y,z],g:.35});b.add(cone(3.2,8,10),'#5fe0bd',{p:[1,36,0],r:[0,0,-.4]});return b.done()},
 archer(){const b=new Bau();b.add(lathe([[0,40],[6,37],[8.5,30],[8,24],[11,12],[15,1],[13,0],[0,2]],14),'#7a45d6',{c2:'#2a1260'}).add(new THREE.TorusGeometry(9,1.5,6,16),'#e8b84a',{p:[0,22,0],r:[1.57,0,0]});
  b.add(sph(10.5,16,12),'#6232bd',{p:[0,41,-1.5],s:[1,1.05,1]}).add(cone(8.5,22,12),'#6232bd',{p:[0,53,-7],r:[-.75,0,0],c2:'#4a2296'}).add(sph(8.6),'#0a0518',{p:[0,40.5,3],s:[.9,.95,.85]}).both(sph(1.9),'#ffd84a',{p:[3.4,41.5,9.3],s:[1.25,.8,.8],r:[0,0,.35],g:3});
  b.both(cone(5,17,10),'#7a45d6',{p:[11.5,27,6],r:[-2.2,0,.35],c2:'#2a1260',sw:[33,0,.35]}).both(sph(2.6),'#c9a0ff',{p:[13.5,22,12],sw:[33,0,.35]});
  b.add(cyl(1.1,1.4,46,7),'#3a2418',{p:[14.5,26,13]}).add(new THREE.OctahedronGeometry(4.6,0),'#d9a8ff',{p:[14.5,54,13],s:[.8,1.3,.8],g:2.6});return b.done()},
 golem(){const b=new Bau(),s='#8a8f9c';b.both(boulder(9.5,2,1),'#666c7a',{p:[11,9,0],s:[1,1.05,1.1],sw:[20,0,.5]});b.add(boulder(23,5,2,.3),s,{p:[0,36,0],s:[1.1,.95,.85],c2:'#50545f'}).add(boulder(10.5,9,1,.25),'#9da2ae',{p:[0,60,7]});
  b.both(boulder(12,6,1),'#7b808d',{p:[27,48,0]}).both(boulder(8,12,1),'#6b707d',{p:[33,32,4],s:[1,1.3,1],sw:[48,0,-.55]}).both(boulder(12,4,1),s,{p:[35,16,8],sw:[48,0,-.55]});
  b.both(sph(2.6),'#ffb03a',{p:[4.3,61.5,16],s:[1.4,.8,.7],g:3});for(const [x,y,z,l,r] of [[-7,42,18.5,13,.5],[2,34,19.5,12,-.6],[-3,27,18,9,.9],[9,43,17,8,-.3]])b.add(box(1.8,l,2),'#ff9a2e',{p:[x,y,z],r:[0,0,r],g:2.2});
  b.add(boulder(12,7,1),'#4f8a3a',{p:[-12,56,-6],s:[1.2,.45,1]}).add(boulder(8,3,1),'#5c9a42',{p:[29,58,0],s:[1.2,.4,1.1]}).add(boulder(6,1,1),'#5c9a42',{p:[2,69,4],s:[1.2,.4,1]});return b.done()},
 boss(){const b=new Bau(),d='#4a4263';b.both(boulder(16,2,1),'#332d49',{p:[19,15,0],s:[1,1.1,1.15],sw:[36,0,.45]}).both(boulder(12,8,1),'#3d3657',{p:[17,34,0],sw:[36,0,.45]});
  b.add(boulder(36,5,2,.28),d,{p:[0,72,0],s:[1.15,1,.85],c2:'#231e36'}).add(boulder(18,9,2,.2),'#5b5278',{p:[0,113,13],s:[1,.95,1]}).add(boulder(11,3,1),'#3d3657',{p:[0,102,20],s:[1.1,.6,.9]});
  b.both(boulder(20,6,1),'#544b72',{p:[46,96,0]}).both(boulder(13,12,1),'#3d3657',{p:[56,68,6],s:[1,1.35,1],sw:[92,0,-.4]}).both(boulder(20,4,1),d,{p:[59,38,13],sw:[92,0,-.4]});
  b.both(cone(6.5,38,8),'#d9d0c0',{p:[17,134,8],r:[-.2,0,-.5],c2:'#5b4a44'}).both(cone(4,18,7),'#d9d0c0',{p:[25,116,9],r:[-.2,0,-1.2],c2:'#5b4a44'});
  b.both(sph(3.9),'#ffffff',{p:[7,115,29.5],s:[1.5,.8,.7],r:[0,0,.3],g:-3.4}).add(sph(9.5),'#ffffff',{p:[0,76,29],s:[1,1.1,.6],g:-3});
  for(const [x,y,z,l,r] of [[-15,84,27,24,.6],[16,86,26,22,-.6],[-12,60,27,20,-.5],[13,58,27,20,.5],[0,54,28,14,0]])b.add(box(2.7,l,3),'#ffffff',{p:[x,y,z],r:[0,0,r],g:-2.4});
  for(const [x,y,z,s,rz] of [[44,120,-4,1.5,-.25],[56,114,-6,1.05,-.6],[36,116,-12,1.1,.1],[-44,120,-4,1.5,.25],[-56,114,-6,1.05,.6],[-36,116,-12,1.1,-.1],[0,112,-26,1.5,0],[14,104,-30,1.1,-.4],[-14,104,-30,1.1,.4]])b.add(new THREE.OctahedronGeometry(9,0),'#ffffff',{p:[x,y,z],s:[.55*s,2*s,.55*s],r:[-.15,0,rz],g:-1.5});return b.done()},
 magier(){const b=new Bau();
  b.both(sph(4.2),'#4a2c16',{p:[5,3,2],s:[1,.75,1.6],sw:[16,0,.75]});
  b.add(lathe([[0,33],[5.5,32],[8.6,28],[8.4,22],[10,14],[13.6,4],[14.2,2.4],[12.5,2.2],[0,8]],20),'#6d50f0',{c2:'#2f1d9c'}).add(new THREE.TorusGeometry(13.6,1,6,24),'#f0c050',{p:[0,3,0],r:[1.57,0,0]}).add(new THREE.TorusGeometry(8.7,1.5,6,18),'#8a4f22',{p:[0,19,0],r:[1.57,0,0]}).add(box(4,4,2),'#ffd35a',{p:[0,19,9.2],g:.3});
  b.add(new THREE.PlaneGeometry(21,30,6,7),'#d43a34',{p:[0,16.5,-9.6],r:[.16,Math.PI,0],k:1,sw:[30,0,0],c2:'#8c1a1c'}).add(new THREE.PlaneGeometry(21,30,6,7),'#a52824',{p:[0,16.5,-9.4],r:[-.16,0,0],k:1,sw:[30,0,0],c2:'#6c1214'}).add(new THREE.TorusGeometry(7.6,2.4,7,16),'#d43a34',{p:[0,31,0],r:[1.57,0,0]});
  b.add(sph(8.4,18,14),'#ffd3a6',{p:[0,39,1.5]}).add(sph(2,8,8),'#f0a878',{p:[0,38,10]}).both(sph(1.9),'#ffffff',{p:[3.4,40.5,8.4]}).both(sph(1.1),'#16264a',{p:[3.5,40.5,10]}).both(caps(1.1,3.4),'#f4f4f4',{p:[3.5,43.6,9],r:[0,0,1.35]});
  b.add(cone(7.8,19,14),'#f6f6fa',{p:[0,29,6.8],r:[Math.PI-.2,0,0],s:[1,1,.65]}).both(sph(3.2),'#ffffff',{p:[3,35,8.8],s:[1.3,.7,.8]}).add(sph(8.7),'#ececf4',{p:[0,38.4,-1.2],s:[1,.95,.9]});
  b.add(cyl(17.5,18.5,1.8,22),'#5636d8',{p:[0,45,0],r:[-.1,0,0]}).add(cone(10.4,17,16),'#5f40e6',{p:[0,53.5,-1],r:[-.12,0,0],c2:'#4326b8'}).add(cone(6,17,14),'#6a4cf0',{p:[1.4,64,-4.4],r:[-.45,0,-.12]}).add(cone(3.2,11,10),'#7a5cff',{p:[3.6,71.6,-9.8],r:[-1.1,0,-.3]}).add(cyl(9.9,10.8,3.4,18),'#ffcb45',{p:[0,47.6,-.4],r:[-.1,0,0]}).add(new THREE.OctahedronGeometry(2.8),'#ffe97a',{p:[5.2,73.6,-14.6],g:2.2});
  // Linker Arm pendelt, rechter hält den Stab nach vorn
  b.add(cone(4.8,14,10),'#6d50f0',{p:[-10,24.5,2],r:[-.35,0,-.45],c2:'#3a25b0',sw:[31,0,.7]}).add(sph(2.7),'#ffd3a6',{p:[-13,17.4,4.8],sw:[31,0,.7]});
  b.add(cone(4.8,16,10),'#6d50f0',{p:[10,26.6,6.6],r:[-1.35,0,.3],c2:'#3a25b0'}).add(sph(2.9),'#ffd3a6',{p:[12.4,25,14.4]});
  b.add(cyl(1.5,1.9,54,8),'#8a5a30',{p:[12.6,27,17],r:[.22,0,0],c2:'#4a2c14'}).add(new THREE.TorusGeometry(5.2,1.3,6,14,4.4),'#9a6636',{p:[12.6,57,23.6],r:[0,0,-.65]}).add(new THREE.OctahedronGeometry(4.2),'#ffffff',{p:[12.6,57.4,23.6],s:[.85,1.25,.85],g:-3.2});return b.done()}};
MODELS.slimeS=()=>{const q=MODELS.slime();return q.scale(.62,.62,.62)};
const VS=1.22; // Figuren etwas größer als ihre Trefferfläche

// ---------- Bäume, Felsen, Pflanzen ----------
function colorize(geo,fn){const q=geo.index?geo.toNonIndexed():geo;q.computeVertexNormals();q.deleteAttribute('uv');const p=q.attributes.position,a=new Float32Array(p.count*3),c=new THREE.Color();for(let i=0;i<p.count;i++){fn(c,p.getX(i),p.getY(i),p.getZ(i));a.set([c.r,c.g,c.b],i*3)}q.setAttribute('color',new THREE.BufferAttribute(a,3));return q}
function geoPine(seed){const l=[],bark=C('#5a3a20'),lo=C('#123f2a'),hi=C('#3f8f4c');l.push(colorize(cyl(3.2,5.4,30,7).translate(0,13,0),c=>c.copy(bark)));
  for(let k=0;k<5;k++){const n=14,r=36-k*6.6,h=36-k*2.6,y=20+k*20,q=new THREE.ConeGeometry(r,h,n,1,true),p=q.attributes.position;
    for(let i=0;i<p.count;i++){const yy=p.getY(i),t=.5-yy/h,ang=Math.atan2(p.getZ(i),p.getX(i)),kk=Math.round(ang/TAU*n),z=(kk%2?1:.74)+(NZ(kk*.7+seed*9,k*3.1,1)-.5)*.35,m=mixn(1,z,t);p.setX(i,p.getX(i)*m);p.setZ(i,p.getZ(i)*m);p.setY(i,yy-t*(kk%2?6:0))}
    l.push(colorize(q.translate(0,y+h/2,0).rotateY(k*1.3),(c,x,yy,z)=>{const t=clamp((yy-y+4)/h,0,1),o=hyp(x,z)/r;c.copy(lo).lerp(hi,clamp(.12+o*.62+k*.07,0,1)).multiplyScalar(.65+.45*(1-t)*o+.25*t)}))}
  return mergeGeometries(l)}
function geoOak(seed){const l=[];l.push(colorize(noisy(cyl(4.5,8,46,8,3).translate(0,21,0),.12,.1,seed),c=>c.set('#5e4128')));
  for(const [x,y,z,r] of [[0,76,0,28],[21,62,6,20],[-20,64,-4,21],[4,60,20,19],[-4,64,-20,20],[8,92,-4,18]])l.push(colorize(noisy(new THREE.IcosahedronGeometry(r,1),.3,.09,seed+x).translate(x,y,z),(c,X,Y,Z)=>{const t=clamp((Y-y+r)/(2*r),0,1);c.setRGB(.55,.55,.55).multiplyScalar(.45+.95*t)}));return mergeGeometries(l)}
function geoRock(seed,det){return colorize(noisy(new THREE.IcosahedronGeometry(1,det),.42,1.25,seed),(c,x,y,z)=>c.setRGB(1,1,1).multiplyScalar(.72+.3*clamp(y+.4,0,1)))}
function geoGrass(n,h,w,lean){const v=[],col=[],lo=C('#2c5a22'),hi=C('#a9d45a');for(let i=0;i<n;i++){const a=i/n*TAU+i,cx=Math.cos(a)*w*1.6,cz=Math.sin(a)*w*1.6,dx=Math.cos(a+1.3)*w,dz=Math.sin(a+1.3)*w,hh=h*(.7+(i*37%10)/22),tx=cx+Math.cos(a)*lean,tz=cz+Math.sin(a)*lean;
    v.push(cx-dx,0,cz-dz,cx+dx,0,cz+dz,tx,hh,tz);col.push(lo.r,lo.g,lo.b,lo.r,lo.g,lo.b,hi.r,hi.g,hi.b)}
  const q=new THREE.BufferGeometry(),nn=new Float32Array(v.length);for(let i=1;i<nn.length;i+=3)nn[i]=1;q.setAttribute('position',new THREE.Float32BufferAttribute(v,3));q.setAttribute('normal',new THREE.BufferAttribute(nn,3));q.setAttribute('color',new THREE.Float32BufferAttribute(col,3));return q}
