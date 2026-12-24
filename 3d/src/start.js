// ---------- Schleife ----------
if(!g.roundRect)g.roundRect=function(x,y,w,h,r){this.moveTo(x+r,y);this.arcTo(x+w,y,x+w,y+h,r);this.arcTo(x+w,y+h,x,y+h,r);this.arcTo(x,y+h,x,y,r);this.arcTo(x,y,x+w,y,r);this.closePath()};
let last=0;
function frame(t){const raw=(t-last)/1000||0,dt=Math.min(.05,raw);last=t;watchFps(raw);if(state==='play')update(dt);draw(dt);if(state==='pause'&&$('fps'))$('fps').textContent=fps?'Zuletzt '+Math.round(fps)+' Bilder pro Sekunde · '+glc.width+' × '+glc.height:'';if(!window.__halt)requestAnimationFrame(frame)}
function boot(){try{resize();init3D();const sq=store.get('rs3_q',-1);qAuto=sq<0;setQ(sq<0?(TOUCH?1:2):sq);resize();menuBest();newGame();state='menu';banner=null;spawnQ=[];camSnap=true;
    $('bQual').onclick=()=>{const n=qAuto?0:q3+1;if(n>3){qAuto=true;everLow=false;store.set('rs3_q',-1);rsc=1;setQ(TOUCH?1:2)}else{qAuto=false;rsc=1;store.set('rs3_q',n);setQ(n)}};
    const st=$('bStart').onclick;for(const b of ['bStart','bAgain','bQuit']){const f=$(b).onclick;$(b).onclick=()=>{camSnap=true;ices.length=0;chunks=[];f();sky(0,true)}}
    for(const b of ['bMenu1','bMenu2']){const f=$(b).onclick;$(b).onclick=()=>{f();enemies=[];shots=[];parts=[];picks=[];rings=[];decals=[];chunks=[];camSnap=true;sky(0,true)}}
    {const go=h=>{try{sessionStorage.setItem('rs3_go','1')}catch(e){}location.hash=h;location.reload()};$('bTal').onclick=()=>VK?go('flusstal'):$('bStart').click();$('bVulkan').onclick=()=>VK?$('bStart').click():go('vulkan')}
    $('load').remove();let au=false;try{au=sessionStorage.getItem('rs3_go')==='1';sessionStorage.removeItem('rs3_go')}catch(e){}
    if(au)$('bStart').click();else show('menu');requestAnimationFrame(t=>{last=t;frame(t)})}
  catch(e){console.error(e);$('load').innerHTML='<div class="panel"><h2>3D geht hier leider nicht</h2><p>Dieser Browser konnte die 3D-Grafik nicht starten.</p><p style="font-size:13px;opacity:.7">'+String(e.message||e).replace(/</g,'&lt;')+'</p></div>'}}
// Als App installieren (nur auf der eigenen Seite, nicht in Vorschauen)
let instEv=null;window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();instEv=e;$('bInst').style.display=''});
window.addEventListener('appinstalled',()=>{instEv=null;$('bInst').style.display='none'});
$('bInst').onclick=async()=>{if(!instEv)return;const e=instEv;instEv=null;$('bInst').style.display='none';try{await e.prompt()}catch(_){}};
try{if('serviceWorker' in navigator&&location.protocol==='https:'&&location.hostname.endsWith('github.io')&&window.top===window)navigator.serviceWorker.register('./sw.js').catch(()=>{})}catch(e){}
// Versionsanzeige und Prüfung, ob es online eine neuere gibt
const VER='@VERSION@',VDAT='@DATUM@';let verT=0;
function verShow(t){for(const e of document.querySelectorAll('.ver'))e.textContent='Version '+VER+' vom '+VDAT+(t?' · '+t:'')}
const verNum=v=>String(v).split('.').reduce((a,b)=>a*1000+(+b||0),0);
async function verCheck(){if(!location.hostname.endsWith('github.io')&&!window.__ver)return;if(Date.now()-verT<20000)return;verT=Date.now();
  try{const r=await fetch('./version.json?t='+Date.now(),{cache:'no-store'});if(!r.ok)throw 0;const n=await r.json(),neu=verNum(n.version)>verNum(VER);verShow(neu?'⚠️ Version '+n.version+' ist verfügbar':'✅ aktuell');$('bUpd').style.display=neu?'':'none'}
  catch(e){verShow('offline, nicht geprüft');verT=0}}
$('bUpd').onclick=()=>location.reload();verShow('');verCheck();document.addEventListener('visibilitychange',()=>{if(!document.hidden)verCheck()});window.addEventListener('online',verCheck);
setTimeout(boot,60);
if(window.__test)window.__g=x=>eval(x);
