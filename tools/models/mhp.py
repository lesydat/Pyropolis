import os,gzip,json,struct,numpy as np
D=os.environ.get('MH_DATA','dl/ara3d-data_1.4.0/package/assets')+'/' # dữ liệu MakeHuman (CC0)
TY={'Uint32Array':np.uint32,'Float32Array':np.float32,'Uint8Array':np.uint8,'Uint16Array':np.uint16,'Int16Array':np.int16,'Int32Array':np.int32,'Int8Array':np.int8}
def load(f):
    b=gzip.decompress(open(D+f,'rb').read()); assert b[:4]==b'MHP1'; n=struct.unpack('<I',b[4:8])[0]; h=json.loads(b[8:8+n]); o=8+n
    return h['meta'],{a['name']:np.frombuffer(b,TY[a['type']],a['length'],o+a['offset']) for a in h['arrays']}
