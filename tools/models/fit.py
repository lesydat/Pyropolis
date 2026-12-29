import re,base64,struct,json,sys,os,io
from PIL import Image,ImageDraw
src,out=sys.argv[1:3]
for f in sorted(os.listdir(src)):
    if not f.endswith('.js') or f.endswith('-lite.js'): continue
    n=f[:-3]; b=base64.b64decode(re.search(r'"([A-Za-z0-9+/=]+)"',open(f'{src}/{f}').read()).group(1)); jl=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+jl]); bo=20+jl+8; open(f'{out}/{n}.glb','wb').write(b)
    mats=j.get('materials',[])
    if n.split('.')[0] in('wall','floor','timber','fabric'):
        m=mats[0]; p=m['pbrMetallicRoughness']; T={'c':p.get('baseColorTexture'),'r':p.get('metallicRoughnessTexture'),'n':m.get('normalTexture')}
        for k,t in T.items():
            if not t: continue
            tx=j['textures'][t['index']]; im=j['images'][tx.get('source',tx.get('extensions',{}).get('EXT_texture_webp',{}).get('source'))]; bv=j['bufferViews'][im['bufferView']]; d=b[bo+bv.get('byteOffset',0):][:bv['byteLength']]; Image.open(io.BytesIO(d)).convert('RGB').save(f'{out}/{n}_{k}.png')
    else: print(n,[ (m.get('name'),list(m.get('extensions',{}))) for m in mats][:3], sum(j['accessors'][p['indices']]['count'] for q in j['meshes'] for p in q['primitives'])//3)
