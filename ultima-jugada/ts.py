# tiempos de prueba: 30 % y 85 % de cada frase
import json,sys
J=json.load(open(sys.argv[1]+'.json',encoding='utf8')); L=J['lines']+[J['dur']]
print(*(round(a+(b-a)*k,2) for a,b in zip(L,L[1:]) for k in (.3,.85)))
