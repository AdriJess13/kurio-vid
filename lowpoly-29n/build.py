import sys
t=open('template.html').read()
t=t.replace('/*STAGE*/',open('lib/stage.js').read()).replace('/*SOUND*/',open('lib/sound.js').read()).replace('/*STYLE*/',open('style.js').read())
open('index.html','w').write(t)
v=t.replace('<html lang="es">','<html lang="es" data-format="vertical">').replace('<canvas id="c" width="1920" height="1080">','<canvas id="c" width="1080" height="1920">')
v=v.replace('#stage { width: min(100%, calc((100vh - 110px) * 16 / 9)); aspect-ratio: 16 / 9;','#stage { width: min(100%, calc((100vh - 110px) * 9 / 16)); aspect-ratio: 9 / 16;').replace('#bar { width: min(100%, calc((100vh - 110px) * 16 / 9));','#bar { width: min(100%, max(320px, calc((100vh - 110px) * 9 / 16)));')
assert 'data-format="vertical"' in v and 'aspect-ratio: 9 / 16' in v
open('vertical.html','w').write(v)
