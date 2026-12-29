# Đưa kết quả chuyển đổi vào assets/: merge.py guns <thư mục kết quả> [tên...] | merge.py hands <thư mục kết quả>
import json,base64,os,sys
A=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../assets'); kind,src,only=sys.argv[1],sys.argv[2],sys.argv[3:]
NAME=dict(mp5='calabrone',awp='aquila',m249='martello',beretta='doppia') # tên tệp dựng -> mã súng trong game
if kind=='guns':
    P=A+'/gun/meshes.json'; o=json.load(open(P))
    for k in only or [f[:-4] for f in sorted(os.listdir(src)) if f.endswith('.bin')]:
        o[NAME.get(k,k)]={'j':json.load(open(f'{src}/{k}.json')),'b':base64.b64encode(open(f'{src}/{k}.bin','rb').read()).decode()}
    json.dump(o,open(P,'w'),separators=(',',':')); print(list(o))
else:
    json.dump({n:json.load(open(f'{src}/hand_{n}.json')) for n in('guardia','lupi')},open(A+'/char/hands.json','w'),separators=(',',':'))
