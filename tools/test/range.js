module.exports=async(p,shot)=>{console.log(await p.evaluate(()=>{const R=[],G=__g.game,I=__g.I,V=__g.THREE.Vector3;__g.play();__g.step(80);const me=G.me,ms=__g.ms;const aim=(t)=>{const e=me.eye(),d=t.clone().sub(e);me.yaw=Math.atan2(-d.x,-d.z);me.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z))};const at=(x,z)=>{me.pos.set(x,4.05,z);me.vel.set(0,0,0);__g.step(5)};
const shoot=(t)=>{me.punch.p=me.punch.y=0;me.shots=0;me.cd=0;aim(t);__g.step(8);aim(t);ms.l=true;__g.step(1);ms.l=false;__g.step(12)};
at(49,75.2);me.give('falco');me.cur='falco';me.sw=0;const B=I.by.biaNguoi.items.filter(i=>!i.run&&i.home.st===0);for(const [z,dy] of [[66,.08],[66,.69],[51,.08],[26,.08],[10,.08]]){const b=B.find(i=>Math.abs(i.p.z-z)<.5);at(b.p.x,75);if(b.p.x>38)me.pos.y=5.05;shoot(b.p.clone().add(new V(0,dy,0)));R.push(`bia z${z}: ${G.rs.last}`)}
const t=I.by.biaThep.items[0];at(t.p.x,60);shoot(t.p);R.push('thép: '+G.rs.last);const n=I.by.biaNga.items[0];at(n.p.x,66);shoot(n.p.clone());const f=n.fall;__g.step(30);const f1=n.fall;__g.step(300);R.push(`bia ngã: ${f.toFixed(2)}→${f1.toFixed(2)}→${n.fall.toFixed(2)}`);const c=G.info.chay[0].it,x0=c.p.x;__g.step(60);R.push('bia chạy '+x0.toFixed(1)+'→'+c.p.x.toFixed(1)+' còn='+(c.st));
R.push('trúng/bắn '+G.rs.hits+'/'+G.rs.shots);
// lấy súng trên bàn
for(const r of G.info.rack){at(r.p[0],77.2);aim(r.v);__g.step(2);const q=G.focus(me);if(!q||q.k!=='rack'||q.x!==r)R.push('KHÔNG lấy được '+r.id+' '+(q&&q.k+' '+(q.x.id||'')));else G.interact(me,false)}R.push('đang cầm '+me.cur+' '+JSON.stringify(me.inv));
R.push('mua: '+['lupo','falco','ap','gl','m40','helm','he'].map(k=>k+':'+(G.buy(me,k)||'OK')).join(' '));
// đạn vô hạn
me.give('zanzara');me.cur='zanzara';me.sw=0;let s=0;at(49,60);for(let k=0;k<900;k++){ms.l=true;__g.step(1)}ms.l=false;R.push('sau 15 giây giữ cò: đạn '+JSON.stringify(me.ammo.zanzara)+' bắn '+G.rs.shots);
// vật liệu & sập
const cnt=()=>{let n=0;for(let i=0;i<__g.W.v.length;i+=1)if(__g.W.v[i]===1)n++;return n};me.give('aquila');G.explode(new V(8+7.2+1,5.2,62.2),{r:1.6,dmg:720,R:4,D:0,by:me,name:'x'});G.info.structs.forEach((s,i)=>{for(const c of s.cols.slice(0,2)){const o=[];for(let q=0;q<9;q++)__g.W.blast((c[0]+c[2])/2,5.3,(c[1]+c[3])/2,.9,2500,o);G.broke(o,null,me)}});__g.step(260);R.push('sập '+G.info.structs.map(s=>s.down)+' voxel vỡ '+cnt());
at(49,74);const pz=me.pos.z;G.rebuild();__g.step(5);R.push('dựng lại: voxel vỡ '+cnt()+' đứng z '+me.pos.z.toFixed(1)+' súng '+me.cur+' sập '+G.info.structs.map(s=>s.down));
G.damage(me,500,null,'x',null,'fall');__g.step(200);R.push('chết rồi sống lại '+me.alive+' hp '+Math.round(me.hp));__g.step(1500);R.push('trạng thái '+G.state+' hiệp '+G.round);return R.join('\n')}))}
