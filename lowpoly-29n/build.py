import sys
t=open('template.html').read()
t=t.replace('/*STAGE*/',open('lib/stage.js').read()).replace('/*SOUND*/',open('lib/sound.js').read()).replace('/*STYLE*/',open('style.js').read())
open(sys.argv[1] if len(sys.argv)>1 else 'index.html','w').write(t)
