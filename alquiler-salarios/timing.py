import json,re
SP=1.15;OFF=0.3
d=json.load(open('resp.json'));a=d['alignment'];c=a['characters'];s=a['character_start_times_seconds'];e=a['character_end_times_seconds']
txt=''.join(c)
# words
words=[];i=0
for m in re.finditer(r'\S+',txt):
    words.append((m.group(),OFF+s[m.start()]/SP,OFF+e[m.end()-1]/SP))
lines=[l.strip() for l in open('guion.txt') if l.strip()]
starts=[];pos=0
for l in lines:
    k=txt.find(l[:12],pos);starts.append(OFF+s[k]/SP);pos=k+1
end=OFF+e[-1]/SP
# subtitle chunks
chunks=[];cur=[]
for w in words:
    cur.append(w)
    t=' '.join(x[0] for x in cur)
    if len(t)>=26 or re.search(r'[.,:?!]$',w[0]) and len(t)>=10:
        chunks.append(cur);cur=[]
if cur: chunks.append(cur)
json.dump({'starts':starts,'end':end,'chunks':[[' '.join(x[0] for x in ch),ch[0][1],ch[-1][2]] for ch in chunks]},open('timing.json','w'),ensure_ascii=False,indent=0)
print([round(x,2) for x in starts],round(end,2),len(chunks))
