// ---------- Gelände: Höhen, Fluss, Hindernisse ----------
const world=VK?2:1,WORLDS=[{},{name:'Flusstal'},{name:'Vulkanhöhle'}];
let srnd=20261222;const R=()=>(srnd=(Math.imul(srnd,1664525)+1013904223)>>>0)/4294967296,rr=(a,b)=>a+R()*(b-a);
const NZ=makeNoise(VK?37:11),sm=(a,b,v)=>{const k=clamp((v-a)/(b-a),0,1);return k*k*(3-2*k)},mixn=(a,b,k)=>a+(b-a)*k;
const WL=-9; // Wasserspiegel
const riverY=VK?x=>WH*.6+Math.sin(x*.0036+3.4)*150+Math.sin(x*.0083+1)*46:x=>WH*.62+Math.sin(x*.0028+.5)*185+Math.sin(x*.0071)*50,riverHW=x=>64+Math.sin(x*.004+2)*18,roadX=y=>WW*.5+Math.sin(y*.004+1)*110;
function riverD(x,y){const s=(riverY(x+4)-riverY(x-4))/8;return Math.abs(y-riverY(x))/Math.sqrt(1+s*s)}
const bridge=(()=>{let bx=WW*.5,by=0;for(let k=0;k<5;k++){by=riverY(bx);bx=roadX(by)}return {x:bx,y:by,hw:40,hl:riverHW(bx)+46}})();
const wcy=WH*.27,wcx=roadX(wcy);
function onBridge(x,y){return Math.abs(x-bridge.x)<bridge.hw&&Math.abs(y-bridge.y)<bridge.hl}
const deckH=y=>{const t=(y-bridge.y)/bridge.hl;return 5+24*Math.max(0,1-t*t)};
const cliff=x=>34+NZ(x*.01,3.3,3)*80;
// Höhe des Geländes (langsam, wird einmal in ein Raster geschrieben)
function hRaw(x,y){
  let h=4+(NZ(x*.0035,y*.0035,4)-.5)*52;
  h=mixn(h,5,sm(260,150,hyp(x-wcx,y-wcy)));
  h=mixn(h,5,sm(90,40,Math.abs(x-bridge.x))*sm(bridge.hl+110,bridge.hl+20,Math.abs(y-bridge.y)));
  const d=riverD(x,y),hw=riverHW(x),val=sm(hw+30,hw+260,d);
  const out=VK?Math.max(sm(0,-150,x),sm(WW,WW+150,x))*2+sm(WH+70,WH+300,y)*.5:Math.max(sm(-40,-420,x),sm(WW+40,WW+420,x),sm(WH+60,WH+420,y));
  h+=out*(90+NZ(x*.006,y*.006,3)*130)*val;
  const cl=cliff(x);
  if(y<cl+20){const st=sm(cl,cl-62,y),st2=sm(cl-120,cl-190,y);h+=st*(105+NZ(x*.008,7,3)*95)+st2*(50+NZ(x*.01,1.5,2)*70)+st*(NZ(x*.03,y*.03,3)-.5)*46}
  if(VK)h=Math.max(h,-1);
  const bank=mixn(h,5,sm(hw+90,hw+26,d)*.8);
  return mixn(bank,-32+(NZ(x*.03,y*.03,2)-.5)*8,sm(hw+26,hw-31,d))}
const GS=13,GX0=-900,GY0=-720,GNX=Math.ceil((WW+1800)/GS)+1,GNY=Math.ceil((WH+720+520)/GS)+1,HG=new Float32Array(GNX*GNY);
for(let j=0;j<GNY;j++)for(let i=0;i<GNX;i++)HG[j*GNX+i]=hRaw(GX0+i*GS,GY0+j*GS);
function hT(x,y){const fx=clamp((x-GX0)/GS,0,GNX-1.01),fy=clamp((y-GY0)/GS,0,GNY-1.01),i=fx|0,j=fy|0,u=fx-i,v=fy-j,k=j*GNX+i;
  return (HG[k]*(1-u)+HG[k+1]*u)*(1-v)+(HG[k+GNX]*(1-u)+HG[k+GNX+1]*u)*v}
// Eisschollen auf dem Fluss
const ices=[];
function iceAt(x,y,r){if(riverD(x,y)>riverHW(x)+10)return;for(const i of ices)if(hyp(i.x-x,i.y-y)<34){i.life=10;i.r=Math.min(180,Math.max(i.r,Math.min(r,i.r+8)));return}
  if(ices.length>=16)ices.shift();ices.push({x,y,r,life:10,g:0});if(VK)for(let i=0;i<7;i++)part(x+rnd(-r,r)*.7,y+rnd(-r,r)*.7,rnd(-20,20),rnd(-20,20),1.2,10,'#f2f2f2',20,0,rnd(40,90))}
function meltAt(x,y,r){for(const i of ices)if(hyp(i.x-x,i.y-y)<r+i.r*.5)i.life=Math.min(i.life,.5)}
function onIce(x,y){for(const i of ices)if(i.g>.5&&hyp(i.x-x,i.y-y)<i.r)return true;return false}
function inWater(x,y){return !VK&&riverD(x,y)<riverHW(x)-4&&!onBridge(x,y)&&!onIce(x,y)}
// Standhöhe für Figuren
function gH(x,y){if(onBridge(x,y))return deckH(y);const h=hT(x,y);return h<WL&&ices.length&&onIce(x,y)?WL+1:Math.max(h,VK?-15:-25)}
// Brückengeländer hält den Spieler auf
let railOn=false;
function rail(o){const dy=Math.abs(o.y-bridge.y),dx=o.x-bridge.x;if(dy<bridge.hl-6){if(railOn)o.x=bridge.x+clamp(dx,-27,27);else if(Math.abs(dx)<56)o.x=bridge.x+(dx<0?-56:56)}
  else railOn=Math.abs(dx)<40}
const obst=[];
function pushOut(o,rad){for(const b of obst){const dx=o.x-b.x,dy=o.y-b.y,d=hyp(dx,dy),m=b.r+rad;if(d<m&&d>0){o.x=b.x+dx/d*m;o.y=b.y+dy/d*m}}}
{const free=(x,y,gap)=>riverD(x,y)>riverHW(x)+70&&Math.abs(x-roadX(y))>72&&hyp(x-wcx,y-wcy)>255&&!obst.some(o=>hyp(o.x-x,o.y-y)<gap);
  const place=gap=>{for(let k=0;k<300;k++){const x=rr(90,WW-90),y=rr(200,WH-90);if(free(x,y,gap))return [x,y]}return null};
  for(let i=0;i<6;i++){const a=i/6*TAU+.35,x=wcx+Math.cos(a)*192,y=wcy+Math.sin(a)*170;if(Math.abs(x-roadX(y))>50)obst.push({x,y,r:16,k:'pillar',h:[92,38,70,104,30,60][i]})}
  for(let i=0;i<12;i++){const p=place(165);if(p){const s=rr(30,50);obst.push({x:p[0],y:p[1],r:s*.85,k:'rock',s})}}
  for(let i=0;i<16;i++){const p=place(120);if(p)obst.push({x:p[0],y:p[1],r:14,k:i%4===3?'oak':'pine',s:rr(1,1.4)})}}
const raining=()=>!VK&&wave>0&&wave%4===0;
