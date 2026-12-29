import json,glob,os,base64,sys,shutil
S,D=sys.argv[1:3]; o={}
for f in sorted(glob.glob(S+'/*.bin')): n=os.path.basename(f)[:-4]; o[n]={'j':json.load(open(f'{S}/{n}.json')),'b':base64.b64encode(open(f,'rb').read()).decode()}
json.dump(o,open(D+'/meshes.json','w'),separators=(',',':')); [shutil.copy(f,D) for f in glob.glob(S+'/*.webp')]; print(len(o))
