# Baut ../index.html aus den Quelldateien. Braucht: npm i three esbuild (Ordner als 1. Argument)
import subprocess,sys,os,re,json,datetime
N=sys.argv[1] if len(sys.argv)>1 else '.';here=os.path.dirname(os.path.abspath(__file__));rd=lambda f:open(os.path.join(here,f),encoding='utf-8').read()
sp=rd('spiel.js');i=sp.index('function makeNoise');noise=sp[i:];sp=sp[:i]
# Versionsnummer steht in version.txt und wird bei jeder Veröffentlichung erhöht
ver=rd('version.txt').strip();dat=datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=1))).strftime('%d.%m.%Y')
js=rd('kopf.js')+sp+noise+'\n'+rd('welt.js')+rd('figuren.js')+rd('extra.js')+rd('vulkan.js')+rd('grafik.js')+rd('start.js')
src=os.path.join(N,'_haupt.js');open(src,'w',encoding='utf-8').write(js)
test='--test' in sys.argv
cmd=[os.path.join(N,'node_modules/.bin/esbuild'),src,'--bundle','--format=iife','--target=es2020','--legal-comments=none','--charset=utf8']+([] if test else ['--minify'])
out=subprocess.run(cmd,capture_output=True,text=True,encoding='utf-8')
if out.returncode:print(out.stderr);sys.exit(1)
b=out.stdout.replace('</script','<\\/script')
h=rd('seite.html').replace('/*SPIEL*/',b).replace('@VERSION@',ver).replace('@DATUM@',dat)
if not test:json.dump({'version':ver,'datum':dat},open(os.path.join(here,'..','version.json'),'w'))
o=os.path.join(N,'test.html') if test else os.path.join(here,'..','index.html');open(o,'w',encoding='utf-8').write(h);print(o,len(h)//1024,'KB')
