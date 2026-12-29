// đi thẳng vào từng loại vật đang đặt tự do: đo có đi xuyên khi vật đứng yên không, vật có bị hích đi không
module.exports=async(p)=>{const r=await p.evaluate(()=>{__g.play();const G=__g.game,me=G.me,I=G.items;G.state='live';G.frozen=false;G.t=999;for(const a of G.actors)if(a!==me){a.alive=false;a.bot=null}const seen={},out=[];let stuck=0;
for(const it of I.block){if((seen[it.type]||0)>=2||it.st>1||it.d.door)continue;const b=it.bb;if(b[1]>it.p.y+9)continue;let ok=null;
 for(let k=0;k<8&&!ok;k++){const a=k*Math.PI/4,dx=Math.cos(a),dz=Math.sin(a),d=1.1+Math.max(b[3]-b[0],b[5]-b[2])/2;const x=it.p.x-dx*d,z=it.p.z-dz*d;for(const y of [4.02,3.77,4.77,8.02])if(b[1]<y+1.2&&b[4]>y+.06&&!me.collide(x,y,z)&&me.collide(x,y-.3,z)&&!me.C.it){ok=[x,y,z,dx,dz];break}}
 if(!ok)continue;seen[it.type]=(seen[it.type]||0)+1;const [x,y,z,dx,dz]=ok;me.pos.set(x,y,z);me.vel.set(0,0,0);me.yaw=Math.atan2(-dx,-dz);const p0=it.p.clone();let thru=0,mx=0;
 for(let i=0;i<70;i++){me.in.f=1;me.in.s=0;me.in.jump=false;me.in.walk=false;me.in.crouch=false;G.t+=1/60;me.move(1/60);I.step(1/60);const c=it.bb,q=me.pos;const pen=Math.min(q.x-c[0],c[3]-q.x,q.z-c[2],c[5]-q.z);if(it.st<3&&q.y+.05<c[4]&&q.y+1.7>c[1]&&pen>0.0)thru++;mx=Math.max(mx,(q.x-x)*dx+(q.z-z)*dz)}
 me.in.f=0;out.push(it.type+(it.soft?' (hích)':' (chắn)')+' vật dời '+it.p.distanceTo(p0).toFixed(2)+' m, người đi '+mx.toFixed(2)+' m, khung xuyên '+thru+' st'+it.st)}
 return out});console.log(r.join('\n'))}
