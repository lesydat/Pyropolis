import py7zr,sys,os,glob
for z in sys.argv[1:]:
    n=z.split('/')[1]; o=os.path.abspath('x7/'+n); os.makedirs(o,exist_ok=True)
    with py7zr.SevenZipFile(z) as Z:
        N=Z.getnames(); assert not any('..' in q or q.startswith('/') for q in N); Z.extractall(o)
    print(n,len(N)); print('  ',[os.path.basename(q) for q in N][:80])
