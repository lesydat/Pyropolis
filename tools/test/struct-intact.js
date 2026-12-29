// nhà nguyên vẹn: quét toàn bản đồ, không mảng nào được rơi; đo thời gian và ứng suất gốc
module.exports=async(p)=>{console.log(process.env.MAP,await p.evaluate(()=>{__g.play();const G=__g.game,W=__g.W,s=G.st,O=[];for(const a of G.actors)a.bot=null;s.log=[];let T=0,n=0,mx=0;const H={};
for(let z=20;z<384;z+=64)for(let x=20;x<384;x+=64){const t=performance.now();for(const _ of s.run({lx:x,lz:z,hx:Math.min(383,x+24),hz:Math.min(383,z+24)})){}const q=performance.now()-t;T+=q;n++;mx=Math.max(mx,q)}
const bad=s.log.filter(l=>l.sets.length||l.wr>1);
// ứng suất gốc theo vật liệu trong một cửa sổ
let top={};for(const b of s.base.values())for(let i=0;i<b.st.length;i++)if(b.st[i]>(top[b.g[i]]||0))top[b.g[i]]=Math.round(b.st[i]);
return JSON.stringify({cửa_sổ:n,tb_ms:Math.round(T/n),max_ms:Math.round(mx),sai:bad.length,vd:bad.slice(0,3),ứng_suất_gốc:top})}))}
