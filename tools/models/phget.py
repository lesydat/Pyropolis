import sys,json,subprocess,os
from concurrent.futures import ThreadPoolExecutor
UA='asset-fetch/1.0'; out=sys.argv[1]; res=sys.argv[2]
def cu(u,o=None): return subprocess.run(['curl','-s','-f','-m','60','--retry','2','-A',UA]+(['-o',o] if o else [])+[u],capture_output=True).stdout
def one(n):
    d=f'{out}/{n}'; 
    if os.path.exists(d+'/ok'): return n,'có'
    j=json.loads(cu(f'https://api.polyhaven.com/files/{n}')); g=j.get('gltf',{}).get(res) or list(j['gltf'].values())[0]; g=g['gltf']; os.makedirs(d,exist_ok=True); cu(g['url'],f'{d}/{n}.gltf')
    for p,f in g['include'].items():
        q=os.path.normpath(f'{d}/{p}'); assert q.startswith(os.path.abspath(d) if os.path.isabs(d) else d); os.makedirs(os.path.dirname(q),exist_ok=True); cu(f['url'],q)
    open(d+'/ok','w').close(); return n,sum(f['size'] for f in g['include'].values())//1024
with ThreadPoolExecutor(8) as ex:
    for r in ex.map(one,sys.argv[3:]): print(*r,end='; ')
