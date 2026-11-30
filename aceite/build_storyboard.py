import base64, io, subprocess, sys, os
here = os.path.dirname(os.path.abspath(__file__))
P = [
  dict(n=1, still='2.40', t='0,0 – 3,0 s', title='Aceite nuevo', cap='Aceite nuevo en la freidora: limpio y dorado',
       move='Las bolitas llegan en un chorro desde una nube, se pasan un poco y se asientan formando la cubeta de acero y el aceite dorado.',
       cam='Cerca, un poco a la izquierda y por debajo; empieza un travelling lento hacia atrás.',
       snd='Soplo de aire, lluvia de clics de cristal al aterrizar, un "tin" metálico suave cuando se asienta la cubeta, ambiente de sala.'),
  dict(n=2, still='5.30', t='3,0 – 6,0 s', title='A freír', cap='Cada tanda, a unos 180 °C, suelta agua y migas',
       move='Tres tandas de migas caen desde arriba al aceite. Sube una luz naranja del quemador, el calor recorre el aceite de abajo arriba y las bolitas empiezan a hervir.',
       cam='Sigue el mismo travelling, acercándose al eje.',
       snd='Tres "plof" con chisporroteo, crepitar de fritura constante, zumbido grave del quemador.'),
  dict(n=3, still='8.40', t='6,0 – 9,0 s', title='Pasan los días', cap='Con los días se oxida y se oscurece',
       move='Un frente de color sube desde el fondo: dorado, ámbar, marrón casi negro. Las migas se queman y el aceite tiembla más.',
       cam='Casi de frente, sigue alejándose muy despacio.',
       snd='El crepitar se apaga un poco, nota grave que crece y un riser suave.'),
  dict(n=4, still='9.55', t='9,0 – 10,5 s', title='Fuera el aceite viejo', cap='Más del 25 % de compuestos polares: hay que cambiarlo',
       move='El aceite oscuro y las migas salen hacia la derecha en una cinta y caen formando el bidón de aceite usado.',
       cam='Se abre y se desplaza a la derecha para encuadrar la cubeta y el bidón.',
       snd='Clic de la válvula, gluglús, whoosh y un golpe sordo al caer en el bidón.'),
  dict(n=5, still='13.20', t='10,5 – 14,0 s', title='Aceite nuevo otra vez', cap='Más del 25 % de compuestos polares: hay que cambiarlo (se mantiene)',
       move='Aceite dorado nuevo cae desde arriba y llena la cubeta vacía; vuelve un poco de luz cálida. Final: cubeta limpia a la izquierda, aceite usado a la derecha.',
       cam='Plano general fijo, aguanta el último segundo.',
       snd='Vertido largo, lluvia de clics y un "ding" de dos notas de cierre.'),
]
def img(still):
  raw = subprocess.run(['ffmpeg','-loglevel','error','-i',f'{here}/frames/still_{still}.jpg','-vf','scale=1280:-1','-q:v','4','-f','mjpeg','-'],capture_output=True,check=True).stdout
  return 'data:image/jpeg;base64,' + base64.b64encode(raw).decode()
out = []
for i, p in enumerate(P):
  wide = ' wide' if i == len(P) - 1 else ''
  out.append(f'''<article class="p{wide}"><img src="{img(p['still'])}" alt="Momento {p['n']}: {p['title']}">
<div class="meta"><div class="head"><h2>{p['n']}. {p['title']}</h2><span class="time">{p['t']}</span></div>
<div class="cap">{p['cap']}</div>
<dl><dt>Qué pasa</dt><dd>{p['move']}</dd><dt>Cámara</dt><dd>{p['cam']}</dd><dt>Sonido</dt><dd>{p['snd']}</dd></dl></div></article>''')
tpl = open(f'{here}/storyboard.tpl.html').read()
open(f'{here}/storyboard.html','w').write(tpl.replace('%%PANELS%%', '\n'.join(out)))
print('ok', os.path.getsize(f'{here}/storyboard.html'))
