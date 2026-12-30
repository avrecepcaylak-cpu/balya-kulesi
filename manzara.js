// Yolculuk manzaraları (her bölüm ayrı) ve kaçış haritası.
(function () {
const {TAU,grad,top_,isik,elips,kutu,cizgi,sekil}=window.Cizim;
const W=360,H=720,EN=420; // EN: geniş ekranda iki yandaki fazladan alan
let tohum=7;const rnd=()=>(tohum=(tohum*16807)%2147483647)/2147483647;
const serp=(n,f)=>Array.from({length:n},f);
// Bulutlar renk başına bir kez hazır resme çizilir: her karede onlarca geçişli dolgu telefonu kastırıyordu.
const bulutResmi={};
function bulut(x,a,b,o,r1='#ffffff',r2='#eaf3ff'){const ad=r1+r2;let r=bulutResmi[ad];
 if(!r){r=bulutResmi[ad]=document.createElement('canvas');r.width=300;r.height=198;const g=r.getContext('2d');g.setTransform(3,0,0,3,144,87);
  const p=[[-28,6,17],[-8,-4,23],[18,0,19],[36,8,13],[4,9,21]];p.forEach(([c,d,y])=>elips(g,c,d+4,y,y,'#9fbfe044'));p.forEach(([c,d,y])=>top_(g,c,d,y,r1,r2))}
 x.drawImage(r,a-48*o,b-29*o,100*o,66*o)}
function tepe(x,y,gen,faz,renk,alt=H+300){const yf=a=>y+Math.sin(a/61+faz)*gen+Math.sin(a/23+faz*2)*gen*.18;x.fillStyle=grad(x,y-gen,y+110,renk);x.beginPath();x.moveTo(-EN,alt);for(let a=-EN;a<=W+EN;a+=6)x.lineTo(a,yf(a));x.lineTo(W+EN,alt);x.fill();
 x.strokeStyle='#ffffff2e';x.lineWidth=2;x.beginPath();for(let a=-EN;a<=W+EN;a+=6)x.lineTo(a,yf(a)+1);x.stroke()}
function agac(x,a,b,o,t,yap=['#8fcf5a','#3c7a30'],meyve){x.save();x.translate(a,b);x.scale(o,o);elips(x,8,2,24,6,'#00000030');
 sekil(x,[-6,2,-3,-26,3,-26,6,2],'#6d4423');cizgi(x,[-1,-20,-2,-2],'#9a6c40',2);cizgi(x,[0,-18,9,-30],'#6d4423',3);const s=Math.sin(t*1.4+a)*1.2;
 [[-15,-30,14],[15,-30,14],[0,-47,18],[-9,-40,15],[10,-40,14],[0,-30,16]].forEach(([c,d,r])=>top_(x,c+s,d,r,yap[0],yap[1]));
 if(meyve)[[-14,-34],[8,-48],[15,-28],[-3,-30],[-6,-50]].forEach(([c,d])=>top_(x,c+s,d,4,'#ff8a70',meyve));x.restore()}
function cam(x,a,b,o,kar){x.save();x.translate(a,b);x.scale(o,o);elips(x,6,1,20,5,'#00000030');kutu(x,-3,-10,6,12,2,'#5a3a18');
 [0,1,2,3].forEach(j=>{const w=24-j*4,y=-8-j*14;sekil(x,[-w,y,0,y-24,w,y],j%2?'#2f6a50':'#3a7d5e');sekil(x,[0,y-24,w,y,4,y],'#00000022');if(kar)sekil(x,[-9+j,y-15,0,y-24,9-j,y-15,3,y-17,-2,y-14],'#fff')});x.restore()}
function ev(x,a,b,o,{duvar=['#d9604a','#98301f'],cati='#6e2a20',kar,pencere='#ffe9a8'}={}){x.save();x.translate(a,b);x.scale(o,o);elips(x,8,1,48,7,'#00000030');
 kutu(x,-32,-42,64,43,3,grad(x,-42,0,duvar));for(let i=-24;i<32;i+=9)cizgi(x,[i,-40,i,-2],'#00000018',1);
 sekil(x,[-40,-38,-22,-66,22,-66,40,-38],kar?'#f4f9ff':cati);cizgi(x,[-40,-38,40,-38],kar?'#cfe0f2':'#4a1a12',3);
 kutu(x,-9,-26,18,26,8,'#4a2414');cizgi(x,[-8,-22,8,-3],'#e9c9a0',1.4);cizgi(x,[8,-22,-8,-3],'#e9c9a0',1.4);
 [[-25,-30],[15,-30]].forEach(([c,d])=>{kutu(x,c-1,d-1,13,13,3,'#fff6df');kutu(x,c+1,d+1,9,9,2,pencere)});kutu(x,-6,-58,12,12,6,pencere);x.restore()}
function degirmen(x,a,b,o,t){x.save();x.translate(a,b);x.scale(o,o);
 elips(x,10,1,46,8,'#00000030');x.fillStyle=grad(x,-110,0,['#fbf3df','#d8c6a0']);x.beginPath();x.moveTo(-30,0);x.lineTo(-19,-98);x.lineTo(19,-98);x.lineTo(30,0);x.fill();
 sekil(x,[8,-98,19,-98,30,0,12,0],'#00000018');
 for(let j=0;j<9;j++)for(let i=0;i<3;i++){const u=19+j*1.1;kutu(x,-u+7+i*13+(j%2)*5,-90+j*10,7,3,1,'#b59f7755')}
 x.fillStyle=grad(x,-128,-96,['#d2604a','#8a3224']);x.beginPath();x.moveTo(-25,-96);x.quadraticCurveTo(0,-142,25,-96);x.fill();
 kutu(x,-8,-28,16,28,8,'#6b4124');kutu(x,-7,-66,14,15,7,'#5d7fa6');cizgi(x,[0,-66,0,-51],'#fbf3df',1.5);
 x.translate(0,-100);x.rotate(t*.55);
 for(let i=0;i<4;i++){x.rotate(TAU/4);cizgi(x,[0,0,66,0],'#6b4527',3.5);kutu(x,16,2,48,15,2,'#fff9eacc');x.strokeStyle='#9a7349';x.lineWidth=1;x.strokeRect(16,2,48,15);for(let k=24;k<64;k+=8)cizgi(x,[k,2,k,17],'#9a7349',1);cizgi(x,[16,9.5,64,9.5],'#9a7349',1)}
 top_(x,0,0,7,'#c9914f','#5a351a');x.restore()}
function cit(x,a,b,n){[b-19,b-9].forEach(y=>{cizgi(x,[a,y,a+n*24,y],'#7c4f28',5);cizgi(x,[a,y-1,a+n*24,y-1],'#c38d55',2)});
 for(let i=0;i<=n;i++){kutu(x,a+i*24-4,b-28,8,31,3,'#8d5c30');kutu(x,a+i*24-3,b-27,3,28,2,'#c38d55')}}
function basak(x,a,b,u,t){const s=Math.sin(t*1.8+a*.05+b*.03)*4;x.strokeStyle='#b8892a';x.lineWidth=1.3;x.beginPath();x.moveTo(a,b);x.quadraticCurveTo(a,b-u*.6,a+s,b-u);x.stroke();elips(x,a+s,b-u-3,2,5,'#eec75a',s*.06)}
function cicek(x,a,b,r,t){const s=Math.sin(t*2+a)*1.5;cizgi(x,[a,b,a+s,b-10],'#3f7a2c',1.4);for(let i=0;i<5;i++)elips(x,a+s+Math.cos(i*1.256)*3,b-10+Math.sin(i*1.256)*3,2.6,2.6,r);elips(x,a+s,b-10,2,2,'#ffd23f')}
function kardanAdam(x,a,b){elips(x,a+4,b,22,5,'#00000025');top_(x,a,b-15,17,'#fff','#c4d6ea');top_(x,a,b-40,12,'#fff','#c4d6ea');elips(x,a-4,b-43,1.7,1.7,'#222');elips(x,a+5,b-43,1.7,1.7,'#222');sekil(x,[a,b-40,a+14,b-37,a,b-35],'#e8891c');kutu(x,a-13,b-51,26,4,2,'#2c2430');kutu(x,a-8,b-64,16,14,2,'#2c2430');cizgi(x,[a-9,b-29,a+10,b-29],'#c8372d',5)}

// ---- bölüme özel eşyalar ----
function yalak(x,a,b){elips(x,a+4,b+2,50,7,'#00000030');[-34,28].forEach(d=>kutu(x,a+d,b-14,7,16,2,'#5a3618'));sekil(x,[a-46,b-32,a+46,b-32,a+36,b-10,a-36,b-10],'#8d5c30');cizgi(x,[a-44,b-31,a+44,b-31],'#c38d55',4);for(let i=-34;i<36;i+=7)cizgi(x,[a+i,b-32,a+i+((i%3)*3),b-44-(i%2)*4],'#e8c154',2.4)}
function rulo(x,a,b,o){x.save();x.translate(a,b);x.scale(o,o);elips(x,6,2,30,6,'#00000030');top_(x,0,-22,24,'#ffe28a','#b98420');x.strokeStyle='#8a601455';x.lineWidth=1.6;[18,12,6].forEach(r=>{x.beginPath();x.arc(0,-22,r,0,TAU);x.stroke()});x.restore()}
function kuyu(x,a,b){elips(x,a+5,b+2,44,8,'#00000030');kutu(x,a-30,b-34,60,36,8,'#9a948a');for(let j=0;j<3;j++)for(let i=0;i<4;i++)kutu(x,a-28+i*15+(j%2)*6,b-31+j*11,11,8,3,'#bdb7ac');elips(x,a,b-34,30,7,'#3a3530');[-26,22].forEach(d=>kutu(x,a+d,b-78,5,46,2,'#6d4423'));sekil(x,[a-40,b-74,a,b-100,a+40,b-74],'#8a3224');cizgi(x,[a,b-76,a,b-52],'#5a4a3a',1.6);kutu(x,a-8,b-54,16,14,3,'#8d5c30')}
function tavuk(x,a,b,yon,t){x.save();x.translate(a,b);x.scale(yon,1);const g=Math.max(0,Math.sin(t*3+a))*5;cizgi(x,[-3,-7,-3,0],'#e8891c',2);cizgi(x,[4,-7,4,0],'#e8891c',2);elips(x,0,-13,12,9,'#fffdf5');sekil(x,[-9,-15,-18,-25,-7,-20],'#e8e0cc');top_(x,10,-22+g,6.5,'#fffdf5','#e0d8c0');sekil(x,[15,-23+g,22,-20+g,15,-19+g],'#f0a32c');elips(x,10,-29+g,3.5,3,'#d8362f');elips(x,12,-23+g,1.3,1.3,'#1c100b');x.restore()}
function kumes(x,a,b){elips(x,a+5,b+2,48,8,'#00000030');[-30,24].forEach(d=>kutu(x,a+d,b-20,6,22,1,'#5a3618'));kutu(x,a-36,b-62,72,44,4,'#c98a52');for(let i=-28;i<34;i+=11)cizgi(x,[a+i,b-60,a+i,b-20],'#00000022',1.4);sekil(x,[a-44,b-60,a,b-90,a+44,b-60],'#6e2a20');kutu(x,a-9,b-42,18,22,9,'#3a2010');cizgi(x,[a-6,b-18,a-26,b],'#8d5c30',7);elips(x,a+20,b-48,7,7,'#3a2010')}
function kovan(x,a,b,o,t){x.save();x.translate(a,b);x.scale(o,o);elips(x,5,2,28,6,'#00000030');[-18,14].forEach(d=>kutu(x,d,-10,5,12,1,'#5a3618'));[['#f4c14a',-30],['#8fc6e8',-50],['#f28a6a',-70]].forEach(([r,y])=>{kutu(x,-22,y,44,20,3,r);kutu(x,-25,y-3,50,5,2,'#fff8e0');elips(x,0,y+12,3,3,'#3a2408')});sekil(x,[-28,-73,0,-88,28,-73],'#8a5a22');for(let i=0;i<3;i++){const p=t*2+i*2.1,c=Math.cos(p)*34,d=-55+Math.sin(p*1.7)*18;elips(x,c,d,4,3,'#ffd23f');cizgi(x,[c,d-2,c,d+2],'#3a2408',1.4);elips(x,c-1,d-4,3,2,'#ffffffcc')}x.restore()}
function kopru(x,a,b){kutu(x,-EN,b-8,W+EN*2,34,0,'#8fbfe6');for(let i=-EN;i<W+EN;i+=46){cizgi(x,[i,b+4,i+22,b+2],'#ffffffaa',2);cizgi(x,[i+20,b+17,i+34,b+16],'#ffffff77',1.6)}
 x.strokeStyle='#7a4d26';x.lineWidth=12;x.beginPath();x.moveTo(a-58,b+12);x.quadraticCurveTo(a,b-34,a+58,b+12);x.stroke();x.strokeStyle='#c4915a';x.lineWidth=7;x.stroke();for(let i=-44;i<=44;i+=22){const y=b+12-23*(1-(i/58)**2);cizgi(x,[a+i,y,a+i,y-18],'#6d4423',4)}x.strokeStyle='#8d5c30';x.lineWidth=4;x.beginPath();x.moveTo(a-48,b-9);x.quadraticCurveTo(a,b-48,a+48,b-9);x.stroke()}
function kus(x,a,b){elips(x,a,b,11,7,'#f4f1e6');top_(x,a+10,b-8,5,'#3f8a5a','#245a3a');sekil(x,[a+14,b-9,a+21,b-7,a+14,b-6],'#f0a32c')}

// ---- gök ve zemin renkleri ----
const P={
 gun:{gok:['#2f7fd8','#8cc8f2','#ffe3b8'],gunes:['#fffbe0','#ffd04a'],gy:190,dag:['#7c86bd','#c3bfdc'],t1:['#c4e58e','#7fb556'],t2:['#98cd5f','#4f8d35'],on:['#77b845','#316a22']},
 sabah:{gok:['#6aa8e0','#ffd9c0','#fff0d0'],gunes:['#fffbe0','#ffb86a'],gy:300,dag:['#9a86b8','#e0c4d0'],t1:['#cfe08a','#8aae52'],t2:['#a6c860','#5c8a34'],on:['#86b042','#3c6a22']},
 altin:{gok:['#e08a4a','#ffc778','#fff0c0'],gunes:['#fffbe0','#ff9a3c'],gy:330,dag:['#a06a7a','#e0a890'],t1:['#e8c05a','#a97a32'],t2:['#c4b044','#7a7028'],on:['#a09634','#565218']},
 ogle:{gok:['#1f8ad0','#7fd4e8','#e8fbf0'],gunes:['#ffffff','#ffe27a'],gy:150,dag:['#5f9aa8','#b8dcd8'],t1:['#b4e88a','#62ac52'],t2:['#86d062','#3c8e3a'],on:['#66bc46','#24701e']},
 aksam:{gok:['#4b3f8f','#d9668a','#ffc778'],gunes:['#fff1c0','#ff8a3c'],gy:350,dag:['#7a4a7e','#c4788f'],t1:['#d9a85a','#9a6a3a'],t2:['#9aa845','#55702a'],on:['#7f9a38','#3a5520']},
 kis:{gok:['#6f8fc4','#b9d0ec','#f4e8ee'],gunes:['#ffffff','#ffe9b8'],gy:190,dag:['#7f95bd','#dbe6f6'],t1:['#f4f9ff','#c3d5ee'],t2:['#ffffff','#cfdff3'],on:['#f8fbff','#b6cbe8']},
 cam:{gok:['#1c2c5c','#5a6ab0','#f0b0a0'],gunes:['#fff6e0','#ffb4a0'],gy:340,dag:['#34406e','#8a86b8'],t1:['#5a9a78','#2c5c4a'],t2:['#3f8060','#1c4434'],on:['#2e6a48','#0e2c1e']},
 yel:{gok:['#2a8ad8','#a6dcf6','#fff4d8'],gunes:['#ffffff','#ffd86a'],gy:220,dag:['#6a8ab0','#bcd4e4'],t1:['#dcd878','#9a9a3a'],t2:['#b8cc54','#6a8a2c'],on:['#98b838','#4a6a1c']},
 mor:{gok:['#5a6ad0','#c8a8e8','#ffe0d8'],gunes:['#fff8e0','#ffb0a0'],gy:300,dag:['#6a5a9a','#c0a8d0'],t1:['#c0a8e0','#7a5ab0'],t2:['#9aa860','#5a7034'],on:['#7a9848','#365422']},
 yagmur:{gok:['#4a5a74','#8a9ab0','#c4d0d8'],gunes:['#dfe8f0','#aab8c8'],gy:200,dag:['#506070','#98a8b4'],t1:['#90b878','#547a4c'],t2:['#74a058','#3a5c34'],on:['#5a8a42','#244422']},
 sis:{gok:['#8aa0b4','#c4d4d8','#eef2ec'],gunes:['#ffffff','#f0f0d8'],gy:240,dag:['#8a9ea8','#d0dcdc'],t1:['#b8cca0','#7e9a70'],t2:['#98b478','#567448'],on:['#769a54','#36562c']},
 turuncu:{gok:['#7a8ad0','#f0b488','#ffe6b0'],gunes:['#fffbe0','#ff9a3c'],gy:310,dag:['#8a5a74','#d49a8a'],t1:['#e89a44','#a05a24'],t2:['#c87c30','#7a4618'],on:['#a8662a','#4e2c10']},
 kutup:{gok:['#2a3c78','#6a90c8','#d8e8f8'],gunes:['#ffffff','#bfe0ff'],gy:260,dag:['#4a5c94','#aabce0'],t1:['#e4eefc','#a8c0e4'],t2:['#f4f8ff','#bcd0ec'],on:['#e8f0fc','#98b0d8']},
 gece:{gok:['#0a1030','#1e2c60','#4a5a98'],gunes:['#fdfbe8','#b8c8f0'],gy:170,dag:['#141c40','#38467c'],t1:['#355a64','#1a343c'],t2:['#2a4c48','#122a26'],on:['#1e3c32','#08160f']},
 lacivert:{gok:['#141450','#3a3080','#a06098'],gunes:['#fff6e0','#e0b8ff'],gy:230,dag:['#2a2060','#6a4a94'],t1:['#4a5a74','#26344c'],t2:['#3a5050','#1a2c2c'],on:['#2a4236','#0e1c16']},
 safak:{gok:['#2c3a88','#e8708a','#ffd488'],gunes:['#fffbe0','#ffb04a'],gy:350,dag:['#5a3a74','#c87890'],t1:['#c89a64','#7e5a3c'],t2:['#8a9a4a','#4c5c28'],on:['#6a8438','#2e4418']}};

// ---- bölgeye ve bölüme özel süsler ----
function balkabagi(x,a,b,o){x.save();x.translate(a,b);x.scale(o,o);elips(x,3,2,22,5,'#00000030');[-10,10,0].forEach(d=>top_(x,d,-14,d?13:15,'#ffb050','#c8621a'));kutu(x,-2,-34,4,9,2,'#4f6420');x.restore()}
function mantar(x,a,b,o){x.save();x.translate(a,b);x.scale(o,o);elips(x,2,1,14,4,'#00000030');kutu(x,-4,-16,8,17,3,'#f4e8d0');x.fillStyle=grad(x,-30,-12,['#ff6a5a','#b3231c']);x.beginPath();x.ellipse(0,-15,16,13,0,Math.PI,TAU);x.fill();[[-8,-20],[3,-24],[9,-18]].forEach(([c,d])=>elips(x,c,d,2.4,2,'#fff'));x.restore()}
function saz(x,a,b,t){for(let i=0;i<7;i++){const c=a+i*6-18,u=22+(i*13)%18,s=Math.sin(t*1.5+i+a)*3;cizgi(x,[c,b,c+s,b-u],'#5c8a34',2);if(i%2)kutu(x,c+s-2.5,b-u-9,5,12,3,'#8a5a2a')}}
function golet(x,a,b,buz){elips(x,a,b,66,18,buz?'#dbe9f8':'#c9b277');elips(x,a,b,58,14,buz?'#a9cdee':'#4fa8d8');elips(x,a-18,b-4,22,4,'#ffffff99');cizgi(x,[a+6,b+3,a+30,b+1],'#ffffff88',1.6)}
function feneri(x,a,b,t){elips(x,a+2,b+1,9,3,'#00000030');kutu(x,a-2,b-54,4,55,1,'#4a3424');isik(x,a,b-60,30+Math.sin(t*3+a)*3,'#ffd98acc');kutu(x,a-7,b-70,14,18,4,'#ffcf5a');cizgi(x,[a-8,b-70,a+8,b-70],'#4a3424',3)}
function atesyeri(x,a,b,t){isik(x,a,b-12,55,'#ff9a3c88');[-12,0,12].forEach(d=>cizgi(x,[a+d-12,b+2,a-d+12,b-6],'#6d4423',5));[[0,30,'#ff7a2a'],[-7,19,'#ff9a3c'],[7,21,'#ffb43c'],[0,16,'#ffe27a']].forEach(([d,u,r],i)=>{const s=Math.sin(t*9+i*2)*3;sekil(x,[a+d-7,b-3,a+d+s,b-u-6,a+d+7,b-3],r)})}
function cadir(x,a,b,o,r){x.save();x.translate(a,b);x.scale(o,o);elips(x,4,2,44,7,'#00000030');sekil(x,[-38,0,0,-58,38,0],r);for(let i=-20;i<=20;i+=20)sekil(x,[i-5,0,0,-58,i+5,0],'#ffffff66');sekil(x,[-9,0,0,-26,9,0],'#3a2010');cizgi(x,[0,-58,0,-72],'#6d4423',2);sekil(x,[0,-72,14,-68,0,-63],'#e4574c');x.restore()}
function bayrakip(x,y){cizgi(x,[-60,y,100,y+22,260,y+4,420,y+24],'#6b4a2caa',1.4);for(let i=0;i<20;i++){const a=-50+i*24,b=y+8+Math.sin(i*.8)*9;sekil(x,[a,b,a+12,b+1,a+6,b+15],['#e4574c','#ffd25e','#6aa8ff','#8fdd6a'][i%4])}}
function gokkusagi(x,y){['#ff6a5a','#ffab4a','#ffe25a','#7fd66a','#5ab4f0','#9a7ae8'].forEach((r,i)=>{x.strokeStyle=r+'99';x.lineWidth=9;x.beginPath();x.arc(180,y,236-i*9,Math.PI*1.08,Math.PI*1.92);x.stroke()})}
function gozetleme(x,a,b){elips(x,a+4,b+1,30,6,'#00000030');[-18,18].forEach(d=>cizgi(x,[a+d,b,a+d*.55,b-70],'#6d4423',5));cizgi(x,[a-15,b-20,a+13,b-48],'#6d4423',3);cizgi(x,[a+15,b-20,a-13,b-48],'#6d4423',3);kutu(x,a-20,b-92,40,24,3,'#a9774e');sekil(x,[a-26,b-90,a,b-112,a+26,b-90],'#6e2a20');kutu(x,a-9,b-85,18,11,2,'#ffe9a8')}
function yagmur(x,t){x.strokeStyle='#d8ecff88';x.lineWidth=1.4;x.beginPath();nokta.forEach(([a,c,d])=>{const px=(a*(W+80)-t*60)%(W+80),py=(c*H+t*(420+d*160))%H;x.moveTo((px+W+80)%(W+80)-40,py);x.lineTo((px+W+80)%(W+80)-44,py+13)});x.stroke()}

// ---- 60 bölüm: her biri ayrı görünüm ----
const sol=62,sag=306;
const cift=(f,o=1)=>(x,t)=>{f(x,sol,590,t,o);f(x,sag,588,t+1,o*.85)};
const orman=(renk,meyve)=>(x,t)=>{[[30,505,.7],[318,510,.75]].forEach(([a,b,o])=>agac(x,a,b,o,t,renk,meyve))};
const camlik=kar=>(x)=>{[[28,510,.75],[330,508,.7]].forEach(a=>cam(x,...a,kar))};
const koy=(kar)=>(x,t)=>{[[52,500,.5],[316,504,.55]].forEach(([a,b,o])=>ev(x,a,b,o,{kar}))};
const yap={
 agil:(x,a,b,t,o)=>{ev(x,a,b-12,.9*o,{duvar:['#a9774e','#6e4526'],cati:'#5a3a18'});cit(x,a-40,b,3)},
 yalak:(x,a,b)=>{yalak(x,a,b);cit(x,a-44,b-20,4)},
 ambar:(x,a,b,t,o)=>{ev(x,a,b-12,1.05*o);rulo(x,a+44,b+4,.8)},
 kumes:(x,a,b,t)=>{kumes(x,a,b);tavuk(x,a+52,b+6,-1,t);tavuk(x,a-46,b+8,1,t)},
 kuyu:(x,a,b,t,o)=>{kuyu(x,a,b);agac(x,a+40,b-6,.7*o,t)},
 sagim:(x,a,b,t,o)=>{ev(x,a,b-12,.9*o,{duvar:['#f4efe4','#cbbfa8'],cati:'#3f6a8a'});[[-34,0],[-20,4],[-6,0]].forEach(([c,d])=>{kutu(x,a+c,b+d-24,12,24,4,'#cfd6dc');kutu(x,a+c+2,b+d-29,8,6,2,'#9aa4ac')})},
 traktor:(x,a,b)=>{elips(x,a,b+2,46,7,'#00000030');kutu(x,a-24,b-36,46,22,5,'#d8362f');kutu(x,a-6,b-62,26,28,4,'#b0261f');kutu(x,a-2,b-58,18,16,3,'#bfe4ff');kutu(x,a-30,b-50,4,16,2,'#444');[[10,-10,18],[-20,-6,11]].forEach(([c,d,r])=>{top_(x,a+c,b+d,r,'#555','#222');top_(x,a+c,b+d,r*.45,'#ffd25e','#c8921a')})},
 elma:(x,a,b,t,o)=>agac(x,a,b-6,1.3*o,t,['#c9d05a','#4f6420'],'#c0281e'),
 tarla:(x,a,b,t)=>{for(let i=0;i<60;i++)basak(x,a-50+(i*37)%100,b+(i%5)*3,20+(i*7)%14,t)},
 rulo:(x,a,b,t,o)=>{rulo(x,a-20,b,1.15*o);rulo(x,a+22,b+4,.9*o);rulo(x,a,b-32,.8*o)},
 degirmen:(x,a,b,t,o)=>degirmen(x,a,b,.9*o,t),
 lavanta:(x,a,b,t)=>{for(let i=0;i<34;i++){const c=a-52+(i*29)%104,d=b+(i%4)*5,s=Math.sin(t*2+i)*2;cizgi(x,[c,d,c+s,d-22],'#4f7a2c',1.4);for(let j=0;j<3;j++)elips(x,c+s,d-22+j*4,2.6,3,'#9a6ae0')}},
 kaya:(x,a,b)=>{elips(x,a,b+2,52,9,'#00000030');[[-22,-16,24],[16,-24,30],[36,-9,15],[-2,-7,16]].forEach(([c,d,r])=>top_(x,a+c,b+d,r,'#c9c5ba','#6f6a60'))},
 kazan:(x,a,b,t)=>{atesyeri(x,a,b,t);kutu(x,a-22,b-42,44,24,10,'#4a4a52');elips(x,a,b-42,22,6,'#7a2a10');[0,1,2].forEach(i=>elips(x,a-8+i*8,b-54-((t*14+i*9)%26),5,5,'#ffffff55'))},
 odun:(x,a,b)=>{elips(x,a,b+2,50,7,'#00000030');[[-30,-9],[-10,-9],[10,-9],[30,-9],[-20,-25],[0,-25],[20,-25],[-10,-41],[10,-41]].forEach(([c,d])=>{top_(x,a+c,b+d,10,'#d9a86a','#7c4f28');elips(x,a+c,b+d,3,3,'#7c4f2899')})},
 balkabagi:(x,a,b,t,o)=>{balkabagi(x,a-28,b,o);balkabagi(x,a+6,b+6,1.2*o);balkabagi(x,a+34,b-2,.8*o)},
 mantar:(x,a,b,t,o)=>{mantar(x,a-24,b,o);mantar(x,a+4,b+6,1.6*o);mantar(x,a+32,b+2,1.1*o)},
 golet:(x,a,b,t)=>{golet(x,a,b);saz(x,a-42,b+2,t);kus(x,a+10,b-2+Math.sin(t*2)*2)},
 buzgolet:(x,a,b)=>{golet(x,a,b,true);kardanAdam(x,a+42,b+8)},
 kopru:(x,a,b)=>{golet(x,a,b+2);sekil(x,[a-52,b+4,a-36,b-24,a+36,b-24,a+52,b+4,a+24,b+4,a,b-12,a-24,b+4],'#9a948a');cizgi(x,[a-40,b-30,a+40,b-30],'#6f6a60',5);for(let i=-36;i<=36;i+=18)cizgi(x,[a+i,b-30,a+i,b-22],'#6f6a60',3)},
 kovan:(x,a,b,t,o)=>{kovan(x,a-22,b,.8*o,t);kovan(x,a+24,b+6,.65*o,t+2)},
 cadir:(x,a,b,t,o)=>cadir(x,a,b,1.1*o,a<180?'#d8572a':'#4f86c6'),
 kamp:(x,a,b,t)=>{cadir(x,a-22,b-4,.8,'#4f86c6');atesyeri(x,a+30,b+8,t)},
 kule:(x,a,b)=>gozetleme(x,a,b),
 fener:(x,a,b,t)=>{feneri(x,a-30,b+4,t);feneri(x,a+28,b,t+1);cit(x,a-46,b+6,4)},
 kardanadam:(x,a,b,t,o)=>{kardanAdam(x,a,b);cam(x,a+38,b-6,.9*o,true)},
 cam:(x,a,b,t,o)=>{cam(x,a-20,b,1.3*o);cam(x,a+20,b+8,1*o)},
 karcam:(x,a,b,t,o)=>{cam(x,a-20,b,1.3*o,true);cam(x,a+20,b+8,1*o,true)},
 karev:(x,a,b,t,o)=>ev(x,a,b-10,1*o,{duvar:['#c9604a','#8a3224'],kar:true}),
 sogut:(x,a,b,t,o)=>{agac(x,a,b-6,1.3*o,t,['#b4d86a','#5a7a2a']);for(let i=-28;i<=28;i+=8)cizgi(x,[a+i,b-62,a+i+Math.sin(t+i)*3,b-30],'#8aae44',1.6)},
 ceviz:(x,a,b,t,o)=>agac(x,a,b-6,1.35*o,t,['#e0a83c','#8a5a14'],'#6a4018'),
 kapi:(x,a,b)=>{[-34,34].forEach(d=>kutu(x,a+d-5,b-66,10,68,3,'#7c4f28'));kutu(x,a-44,b-76,88,14,4,'#a9774e');for(let i=-24;i<=24;i+=12)kutu(x,a+i-2,b-44,5,42,2,'#c38d55');cizgi(x,[a-30,b-30,a+30,b-30],'#8d5c30',4)},
};
const buyut=(x,ad,a,b,t,o)=>{x.save();x.translate(a,b);x.scale(1.3,1.3);yap[ad](x,0,0,t,o);x.restore()};
const tek=(sol_,s1,s2)=>(x,t)=>{const ad=sol_?s1:s2;x.save();x.translate(sol_?50:310,600);x.scale(1.1,1.1);yap[ad](x,0,0,t,1);x.restore()};
// gök, uzaktaki görünüm, yakındaki iki yapı, ek özellikler
let sayac=0;
const B=(p,uzak,a,b,ek={})=>({p,uzak,yakin:tek(sayac++%2===1,a,b),...ek});
const yazc=['#d9c25a','#8a7a22'],kizil=['#e8823c','#8a3a14'],gecey=['#4a7a68','#1c3a34'];
const BOLUM=[
 // Ağıl ve Çiftlik
 B('sabah',koy(),'agil','yalak'),B('gun',orman(),'yalak','rulo'),B('altin',(x,t)=>{rulo(x,210,500,.55);rulo(x,250,505,.7);agac(x,40,505,.7,t)},'ambar','rulo'),
 B('ogle',koy(),'kumes','agil'),B('altin',orman(yazc),'kuyu','elma'),B('sabah',koy(),'sagim','yalak'),B('gun',(x,t)=>{rulo(x,60,500,.5);ev(x,290,500,.55)},'traktor','tarla',{basakli:true}),
 B('aksam',orman(['#b9c455','#566c24'],'#b3231c'),'elma','elma'),B('altin',orman(yazc),'tarla','traktor',{basakli:true}),B('gun',koy(),'kapi','agil',{bayrak:true}),
 // Rüzgârlı Tepe
 B('yel',(x,t)=>{degirmen(x,62,515,.95,t);degirmen(x,300,505,.6,t+2)},'degirmen','rulo',{basakli:true}),B('mor',orman(),'lavanta','kovan'),B('yel',camlik(),'kaya','cam'),
 B('aksam',koy(),'ambar','odun'),B('ogle',(x,t)=>degirmen(x,300,510,.7,t),'kamp','kaya',{bayrak:true}),B('mor',orman(yazc),'kovan','lavanta'),
 B('sabah',camlik(),'kuyu','yalak'),B('aksam',(x,t)=>{degirmen(x,70,515,.7,t);camlik()(x,t)},'kaya','kule'),B('yel',orman(),'golet','kazan'),B('altin',koy(),'agil','cadir',{bayrak:true}),
 // Yağmurlu Vadi
 B('yagmur',orman(['#7ab86a','#2c5c3a']),'golet','mantar',{yagmur:true}),B('sis',camlik(),'golet','sogut'),B('yagmur',koy(),'kopru','golet',{yagmur:true}),
 B('sis',orman(),'golet','tarla',{basakli:true}),B('gun',koy(),'sagim','sogut'),B('yagmur',orman(['#9ac864','#3c6a2a']),'sogut','golet',{yagmur:true,kusak:true}),
 B('ogle',camlik(),'golet','kopru'),B('yagmur',camlik(),'kopru','odun',{yagmur:true}),B('sis',orman(['#8ab870','#35603a']),'mantar','mantar'),B('gun',orman(),'golet','elma',{kusak:true}),
 // Sonbahar Ormanı
 B('altin',orman(kizil),'ceviz','odun'),B('turuncu',orman(yazc),'balkabagi','agil'),B('aksam',orman(kizil,'#6a2a8a'),'agil','elma'),
 B('turuncu',orman(kizil),'ceviz','kazan'),B('sis',orman(yazc),'mantar','kaya'),B('turuncu',koy(),'kazan','balkabagi'),B('altin',camlik(),'odun','agil'),
 B('yel',orman(kizil),'ambar','yalak',{basakli:true}),B('turuncu',orman(yazc),'kumes','balkabagi'),B('aksam',orman(kizil),'kapi','ceviz',{bayrak:true}),
 // Karlı Yayla
 B('kis',camlik(true),'buzgolet','karcam',{kar:true}),B('kutup',camlik(true),'karcam','karcam',{kar:true}),B('kis',koy(true),'karev','kardanadam',{kar:true}),
 B('kutup',camlik(true),'kardanadam','karcam',{kar:true}),B('kis',(x,t)=>{camlik(true)(x,t)},'buzgolet','karcam',{kar:true}),B('kutup',camlik(true),'karcam','kaya',{kar:true}),
 B('kis',koy(true),'karev','fener',{kar:true}),B('kutup',camlik(true),'fener','karcam',{kar:true}),B('kis',koy(true),'karev','karev',{kar:true}),B('kutup',camlik(true),'kule','karev',{kar:true,bayrak:true}),
 // Yıldızlı Gece
 B('gece',orman(gecey),'yalak','fener',{gece:true}),B('gece',orman(gecey,'#ffd25e'),'ceviz','mantar',{gece:true}),B('lacivert',camlik(),'kamp','cadir',{gece:true}),
 B('gece',orman(gecey),'golet','sogut',{gece:true}),B('lacivert',koy(),'rulo','tarla',{gece:true,basakli:true}),B('gece',camlik(),'kule','fener',{gece:true}),
 B('lacivert',(x,t)=>degirmen(x,300,510,.7,t),'cadir','kamp',{gece:true}),B('safak',koy(),'cadir','cadir',{bayrak:true}),B('safak',(x,t)=>{rulo(x,210,500,.55);koy()(x,t)},'tarla','rulo',{basakli:true,bayrak:true}),B('safak',koy(),'kapi','kapi',{kusak:true,bayrak:true})];

const basaklar=serp(180,()=>[rnd()*(W+240)-120,585+rnd()*40,10+rnd()*14]).sort((a,b)=>a[1]-b[1]);
const otlar=serp(36,()=>[rnd()*(W+240)-120,640+rnd()*80,6+rnd()*11]).sort((a,b)=>a[1]-b[1]);
const cicekler=serp(9,()=>[rnd()*(W+240)-120,652+rnd()*62,['#fff','#f28ab8','#ff7a6b','#b79cf0'][Math.floor(rnd()*4)]]).sort((a,b)=>a[1]-b[1]);
const nokta=serp(70,()=>[rnd(),rnd(),rnd()]);

// Ön zemin her bölümde başka: patika, dere, ekili sıralar, çiçek bahçesi, taş yol, çit ya da gölet kıyısı.
const ZEMINLER=['patika','dere','sira','bahce','tas','cit','kiyi'];
const zeminAdi=n=>ZEMINLER[(n*3+Math.floor((n-1)/10))%ZEMINLER.length];
function zeminSusu(x,n,b,t){const tur=zeminAdi(n),kis=b.kar,yon=n%2?1:-1;
 const kivrim=(gen,renk,kay=0)=>{x.strokeStyle=renk;x.lineCap='round';x.lineWidth=gen;x.beginPath();x.moveTo(180+yon*(-40+kay),648);x.bezierCurveTo(180+yon*(120+kay),676,180-yon*(150-kay),706,180+yon*(30+kay),800);x.stroke()};
 if(tur==='patika'){kivrim(46,kis?'#c4d4ea':'#b98c54');kivrim(34,kis?'#dde8f6':'#dab57c');for(let i=0;i<10;i++)elips(x,180+yon*Math.sin(i*1.9)*46,662+i*11,4,2.5,'#00000022')}
 else if(tur==='dere'){kivrim(54,kis?'#a8c4e4':'#7a9a6a');kivrim(42,kis?'#d4ecff':'#5ab4e0');for(let i=0;i<9;i++){const a=180+yon*Math.sin(i*1.7)*52,c=660+i*13+(t*14)%13;cizgi(x,[a,c,a+15,c+1],'#ffffffaa',2)}}
 else if(tur==='sira'){const r=kis?['#c8d8ee','#f4f8ff']:n%3?['#8a5c30','#7fb83a']:['#a87430','#e8b838'];for(let i=-7;i<=7;i++){sekil(x,[180+i*30-7,656,180+i*30+7,656,180+i*96+24,780,180+i*96-24,780],r[0]);for(let j=1;j<6;j++){const u=j/6,a=180+i*(30+66*u),c=656+124*u;elips(x,a,c,3+u*6,2+u*4,r[1])}}}
 else if(tur==='bahce'){const r=kis?['#ffffff','#bcd4f0']:[['#e4574c','#ffd25e'],['#b06ae0','#ffffff'],['#ff8fb0','#ff9a3c']][n%3];for(let i=0;i<110;i++){const a=(i*53.7)%(W+200)-100,c=660+(i*29.3)%92;cizgi(x,[a,c+7,a,c],'#3f6a26',1.4);elips(x,a,c,4.2,3.6,r[(i>>2)%2])}}
 else if(tur==='tas'){for(let j=0;j<5;j++){const g=26+j*7,c=664+j*22;for(let i=-3;i<=3;i++){const a=180+i*(g+5)*.9+(j%2)*g*.45+yon*(j-2)*14;if(Math.abs(i)<3-(j<2))elips(x,a,c,g*.45,g*.24,kis?'#b4c4de':(i+j)%2?'#c8c2b4':'#aaa498')}}}
 else if(tur==='cit'){const c=700;for(let a=-EN;a<W+EN;a+=34){kutu(x,a,c-30,7,38,2,'#8a5c30');sekil(x,[a,c-30,a+3.5,c-37,a+7,c-30],'#8a5c30')}cizgi(x,[-EN,c-20,W+EN,c-20],'#a9774e',5);cizgi(x,[-EN,c-6,W+EN,c-6],'#a9774e',5)}
 else{const a=yon>0?300:60;elips(x,a,712,142,46,kis?'#a8c4e4':'#c9b277');elips(x,a,714,128,38,kis?'#d4ecff':'#4fa8d8');elips(x,a-36,700,40,6,'#ffffff99');for(let i=0;i<4;i++)elips(x,a-70+i*44+Math.sin(t+i)*6,718+(i%2)*14,13,6,kis?'#ffffff':'#4f9a4a')}}
// n: bölüm no, k: kamera kayması, t: saniye, ust: tasarımın 0 çizgisinin üstünde kalan boşluk
function sahne(x,n,k,t,ust=0,yan=0){const b=BOLUM[n-1],s=P[b.p],kis=b.kar;
 x.fillStyle=grad(x,0,600,s.gok);x.fillRect(-yan,-ust,W+yan*2,H+ust+300);
 const gx=[290,72,188,318,120,248,44][n%7];
 isik(x,gx,s.gy,150,s.gunes[1]+'cc');top_(x,gx,s.gy,28,...s.gunes);
 if(b.gece){[[-9,-6,6],[8,4,8],[-4,12,4],[11,-12,4]].forEach(([c,d,r])=>elips(x,gx+c,s.gy+d,r,r,'#c4cce4aa'));for(let i=0;i<90;i++){const a=(i*97.3)%(W+yan*2)-yan,y=(i*53.7)%430-ust+k*.1;elips(x,a,y,1+(i%3)*.4,1+(i%3)*.4,(i+Math.floor(t*2))%11?'#ffffffcc':'#ffffff55')}}
 if(b.kusak)gokkusagi(x,470+k*.4);
 if(!b.gece)[[40,150,.9,7],[230,265,.55,9]].forEach(([a,c,o,h])=>b.yagmur?bulut(x,(a+t*h)%480-60,c*.7+k*.15,o*1.4,'#aab6c6','#6a7890'):/aksam|turuncu|safak/.test(b.p)?bulut(x,(a+t*h)%480-60,c+k*.15,o,'#ffd0b0','#d9789a'):bulut(x,(a+t*h)%480-60,c+k*.15,o));
 // yükseldikçe: güneş huzmeleri, uzak sıradağ, kat kat bulut, kuş sürüsü, sıcak hava balonu, yıldızlar
 nokta.slice(0,45).forEach(([a,c,d])=>{const y=c*520-ust-760+k*.35;if(y>-ust-10&&y<380)elips(x,a*(W+yan*2)-yan,y,1+d*1.6*(1+Math.sin(t*3+d*20))/2,1+d,'#ffffffcc')});
 for(let i=1;i<7;i+=2){const y=260-i*230+k*.55,a=((i*137+t*(5+i%3*3))%(W+260))-130;if(y>-ust-80&&y<470){x.globalAlpha=.85;bulut(x,a,y,.7+(i%3)*.35);x.globalAlpha=1}}
 if(!b.gece&&!b.yagmur){const y=150-520+k*.6,bx=62+Math.sin(t*.4)*16;if(y>-ust-90&&y<520){elips(x,bx,y,30,36,'#e4574c');elips(x,bx,y,17,36,'#ffd25e');elips(x,bx,y,6,36,'#e4574c');cizgi(x,[bx-18,y+28,bx-8,y+52],'#6b4a2c',1.4);cizgi(x,[bx+18,y+28,bx+8,y+52],'#6b4a2c',1.4);kutu(x,bx-10,y+50,20,15,4,'#8c5a32')}}
 [[0,190],[-48,178]].forEach(([g,y])=>{const a=(t*24+g+n*60)%(W+160)-60,c=y+k*.45+Math.sin(t*2+g)*5,f=Math.sin(t*9+g)*5;if(c<500)cizgi(x,[a-10,c-f,a-3,c-4,a,c,a+3,c-4,a+10,c-f],'#3f3a55aa',2)});
 x.save();x.translate(180,510+k*.25);x.scale(1.12,1.12);x.translate(-180,-500);window.Ufuk.ciz(x,n,[s.dag[0],s.dag[1]],t,{kar:kis,gece:b.gece});x.restore();
 x.fillStyle=grad(x,430+k*.4,540+k*.4,['#ffffff00','#ffffff1c','#ffffff00']);x.fillRect(-yan,430+k*.4,W+yan*2,110);
 x.save();x.translate(0,k*.5);tepe(x,518,18,1,s.t1);x.restore();
 x.save();x.translate(0,k*.75);tepe(x,568,13,4+n*1.9,s.t2);x.restore();
 x.save();x.translate(0,k);
 if(b.basakli){tepe(x,610,7,2,['#e6c25c','#a98a32']);basaklar.forEach(([a,c,u])=>basak(x,a,c,u,t))}else tepe(x,612,7,2,s.t2);
 x.restore();x.save();x.translate(0,k*.75);b.yakin(x,t);x.restore();x.save();x.translate(0,k);
 tepe(x,650,6,5,s.on,H+400);
 if(!kis)otlar.forEach(([a,c,u])=>{const d=Math.sin(t*2+a*.1)*2;cizgi(x,[a-3,c,a-4+d,c-u*.7],s.on[1],1.6);cizgi(x,[a,c,a+d,c-u],s.on[0],1.6)});
 else otlar.forEach(([a,c,u])=>elips(x,a,c,u,u*.3,'#ffffffaa'));
 zeminSusu(x,n,b,t);
 if(!kis&&!b.gece)cicekler.forEach(([a,c,r])=>cicek(x,a,c,r,t));
 if(b.gece)for(let i=0;i<16;i++){const a=(i*83)%W+Math.sin(t*.8+i)*22,c=420+(i*47)%260+Math.cos(t+i*2)*16,v=(Math.sin(t*3+i*1.7)+1)/2;isik(x,a,c,4+v*7,'#e8ff8acc');elips(x,a,c,1.6,1.6,'#f8ffc0')}
 if(!kis&&!b.gece&&!b.yagmur&&b.p!=='cam')[[40,610,'#ff8fb0'],[300,628,'#ffd23f'],[180,668,'#8fc8ff']].forEach(([a,c,r],i)=>{const px=a+Math.sin(t*.9+i*2)*34,py=c+Math.cos(t*1.3+i)*20,f=Math.abs(Math.sin(t*12+i))*5+1;elips(x,px-f*.7,py,f,4.5,r,.5);elips(x,px+f*.7,py,f,4.5,r,-.5);cizgi(x,[px,py-4,px,py+4],'#3a2408',1.4)});
 x.restore();
 x.fillStyle=grad(x,H-60+k,H+140+k,['#00000000','#0000003a']);x.fillRect(-yan,H-60+k,W+yan*2,400)}
// kulenin önünde uçuşanlar
function hava(x,n,t,ruzgar=0){const b=BOLUM[n-1];
 if(b.yagmur)return yagmur(x,t);
 if(b.gece&&!ruzgar)return;
 if(b.kar){nokta.forEach(([a,c,d])=>elips(x,(a*W+Math.sin(t+d*9)*14+W)%W,(c*H+t*(20+d*30))%H,1+d*2,1+d*2,'#ffffffdd'));return}
 const yon=ruzgar<0?-1:1,hiz=ruzgar?150:30;
 nokta.slice(0,ruzgar?22:14).forEach(([a,c,d])=>{const px=((a*W+yon*t*(hiz+d*20))%(W+20)+W+20)%(W+20)-10,py=80+c*430+Math.sin(t*1.5+d*9)*22;elips(x,px,py,5,2.4,/aksam|turuncu/.test(b.p)?(d>.5?'#ff9a3c':'#d8572a'):'#8bbf3f',t*2+d*9)})}

// ---- harita ----
// 60 durak; en altta 1. bölüm. yan: ekran genişse haritanın iki yana taşan payı.
const ARA=112,MH=60*ARA+330;
const DURAK=serp(60,(_,i)=>[180+Math.round(Math.sin(i*1.05)*92+Math.sin(i*.37)*18),MH-190-i*ARA-Math.floor(i/10)*14]);
function yol(i,u){const [a,b]=DURAK[i],[c,d]=DURAK[i+1],v=1-u;return[v*v*v*a+3*v*v*u*a+3*v*u*u*c+u*u*u*c,v*v*v*b+3*v*v*u*(b+d)/2+3*v*u*u*(b+d)/2+u*u*u*d]}
// bölge: zemin, çalı/ağaç, adı
const BOLGE=[
 {ad:'AĞIL VE ÇİFTLİK',zemin:['#9ccc5c','#86bc52'],nokta:'#2f6a20',yapi:['agil','ambar','kumes','kuyu','rulo','traktor','elma','kapi','tarla','yalak'],bitki:(x,a,b,r)=>r<.6?agac(x,a,b,.45+r*.5,0):r<.75?agac(x,a,b,.6,0,['#9fd45c','#3c7a30'],'#c0281e'):cicekobek(x,a,b,r)},
 {ad:'RÜZGÂRLI TEPE',zemin:['#c8cc5c','#a8bc4c'],nokta:'#6a6a20',yapi:['degirmen','lavanta','kaya','kovan','cadir','kuyu','kule','golet','odun','agil'],bitki:(x,a,b,r)=>r<.4?agac(x,a,b,.45+r*.6,0,['#d9c25a','#8a7a22']):r<.65?tas(x,a,b):r<.82?cam(x,a,b,.5):cicekobek(x,a,b,r)},
 {ad:'YAĞMURLU VADİ',zemin:['#6a9a6a','#547e58'],nokta:'#173a2a',yapi:['golet','kopru','sogut','mantar','sagim','golet','tarla','kopru','odun','golet'],bitki:(x,a,b,r)=>r<.45?agac(x,a,b,.45+r*.6,0,['#7ab86a','#2c5c3a']):r<.65?mantar(x,a,b,.5+r*.4):r<.97?saz(x,a,b,0):golet(x,a,b)},
 {ad:'SONBAHAR ORMANI',zemin:['#d09a4a','#b4783a'],nokta:'#6a3a10',yapi:['ceviz','balkabagi','agil','kazan','mantar','odun','kumes','kapi','ambar','elma'],bitki:(x,a,b,r)=>r<.4?agac(x,a,b,.45+r*.7,0,['#e8823c','#8a3a14']):r<.7?agac(x,a,b,.45+r*.4,0,['#e8c04a','#8a6a14']):r<.8?balkabagi(x,a,b,.45):mantar(x,a,b,.5)},
 {ad:'KARLI YAYLA',zemin:['#eef4fc','#d6e4f6'],nokta:'#98b4dc',yapi:['buzgolet','karcam','karev','kardanadam','kopru','karcam','karev','fener','karev','kule'],bitki:(x,a,b,r)=>r<.8?cam(x,a,b,.4+r*.35,true):top_(x,a,b,8,'#fff','#b9cde8')},
 {ad:'YILDIZLI GECE',zemin:['#2c3c6a','#1c2a4c'],nokta:'#8a9ad8',yapi:['fener','mantar','kamp','golet','rulo','kule','cadir','cadir','tarla','kapi'],bitki:(x,a,b,r)=>r<.5?agac(x,a,b,.45+r*.5,0,['#4a7a68','#1c3a34']):r<.8?cam(x,a,b,.5):isik(x,a,b,10,'#ffe98acc')},
];
function tas(x,a,b){top_(x,a,b,9,'#c9c5ba','#77736a');top_(x,a+9,b+3,6,'#c9c5ba','#77736a')}
function cicekobek(x,a,b,r){for(let i=0;i<6;i++)cicek(x,a+(i-3)*5,b+(i%2)*6,['#fff','#f28ab8','#ffb04a'][Math.floor(r*30)%3],i)}
const sinir=r=>r<=0?MH:r>=6?0:(DURAK[r*10][1]+DURAK[r*10-1][1])/2; // bölge r'nin alt kenarı
// henüz ulaşılmayan bölgeleri örten sis: ust'ten kenar'a kadar kapalı, altında dağılır
function sis(x,ust,kenar,yan=0){const G=W+yan*2,boy=kenar-ust;
 x.fillStyle=grad(x,ust,kenar+55,['#9fb2c8','#c9d6e4','#e4ecf3']);x.fillRect(-yan,ust,G,boy+4);
 x.fillStyle=grad(x,kenar,kenar+55,['#e4ecf3','#e4ecf300']);x.fillRect(-yan,kenar,G,55);
 for(let i=0;i<46;i++){const a=((i*137)%(G+80))-yan-40,b=ust+((i*71)%Math.max(1,boy)),o=1+(i%4)*.4;x.globalAlpha=.55;bulut(x,a,b,o,'#ffffff','#d4deea');x.globalAlpha=1}
 for(let a=-yan;a<=W+yan;a+=52){x.globalAlpha=.92;bulut(x,a,kenar+8+Math.sin(a)*9,1.25,'#ffffff','#dbe5ef');x.globalAlpha=1}
 x.textAlign='center';x.fillStyle='#4a5a72';x.font='900 46px system-ui,sans-serif';x.fillText('?',180,ust+boy*.45);x.font='900 16px system-ui,sans-serif';x.fillText('Sisin ardında yeni bir diyar var',180,ust+boy*.45+30)}
function harita(x,yan=0){tohum=11;
 const G=W+yan*2,yolNokta=[];for(let i=0;i<59;i++)for(let u=0;u<1;u+=.1)yolNokta.push(yol(i,u));
 const bolge=y=>{let r=0;while(r<5&&y<sinir(r+1))r++;return r};
 const uzak=(a,b,p)=>yolNokta.every(n=>Math.abs(n[1]-b)>p||Math.hypot(n[0]-a,n[1]-b)>p)&&DURAK.every(d=>Math.abs(d[1]-b)>p+60||Math.hypot(d[0]-a,d[1]+24-b)>p+26);
 BOLGE.forEach((g,r)=>{const alt=sinir(r),ust=sinir(r+1);x.fillStyle=grad(x,ust,alt,g.zemin);x.fillRect(-yan,ust,G,alt-ust+2)});
 // bölgeler yumuşakça karışır
 for(let r=1;r<6;r++){const y=sinir(r);x.fillStyle=grad(x,y-60,y+60,[BOLGE[r].zemin[1],BOLGE[r-1].zemin[0]]);x.fillRect(-yan,y-60,G,120)}
 for(let i=0;i<900;i++){const a=-yan+rnd()*G,b=rnd()*MH;elips(x,a,b,20+rnd()*50,12+rnd()*24,i%2?'#ffffff16':'#0a2a1a12',rnd())}
 for(let i=0;i<14000;i++){const a=-yan+rnd()*G,b=rnd()*MH,g=BOLGE[bolge(b)];cizgi(x,[a,b,a+(rnd()-.5)*4,b-3-rnd()*4],rnd()>.5?'#ffffff33':g.nokta+'55',1.3)}
 // dereler ve tarlalar
 const dereler=[8,26,28,45].map(i=>(DURAK[i][1]+DURAK[i+1][1])/2);
 for(const y of dereler){const buz=bolge(y)===4;const dere=()=>{x.beginPath();x.moveTo(-yan-20,y-14);x.bezierCurveTo(100,y+34,240,y-32,W+yan+20,y+10)};
  [[buz?'#e8f2fc':'#d9c58c',48],[buz?'#8fc0e8':'#3f93c9',34],[buz?'#b8dcf4':'#5fb0dd',16]].forEach(([c,w])=>{dere();x.strokeStyle=c;x.lineWidth=w;x.stroke()})}
 for(let i=0,n=0;i<400&&n<26;i++){const w=60+rnd()*50,h=54+rnd()*46,a=-yan+rnd()*(G-w),b=rnd()*(MH-h),r=bolge(b);if(r>3||!uzak(a+w/2,b+h/2,70)||dereler.some(y=>Math.abs(y-b-h/2)<70))continue;n++;
  const [c1,c2]=[['#e8c65c','#c99f34'],['#a9754a','#8a5a32'],['#7fbf46','#5c9a30'],['#b890e0','#8a62b8']][Math.floor(rnd()*4)];kutu(x,a+3,b+5,w,h,10,'#0000002a');kutu(x,a,b,w,h,10,c1);for(let j=b+8;j<b+h-4;j+=9)cizgi(x,[a+5,j,a+w-5,j],c2,4)}
 // yol
 const hat=()=>{x.beginPath();x.moveTo(DURAK[0][0],MH);x.lineTo(...DURAK[0]);for(let i=0;i<59;i++)for(let u=.1;u<=1.001;u+=.1)x.lineTo(...yol(i,u))};
 x.lineJoin=x.lineCap='round';[['#00000033',40,6],['#8a5f30',34,0],['#e9ca8c',27,0],['#f5dfab',14,0]].forEach(([c,w,d])=>{x.save();x.translate(0,d);hat();x.strokeStyle=c;x.lineWidth=w;x.stroke();x.restore()});
 yolNokta.forEach(([a,b])=>[-1,1].forEach(s=>{if(rnd()>.7)elips(x,a+s*(16+rnd()*3),b+rnd()*4,2+rnd()*2,1.5+rnd(),'#b9a27c')}));
 // derenin üstündeki köprü tahtaları
 for(let i=0;i<59;i++)for(let u=0;u<=1;u+=.04){const q=yol(i,u),s=yol(i,u+.01);if(!dereler.some(y=>Math.abs(q[1]-y)<24))continue;const l=Math.hypot(s[0]-q[0],s[1]-q[1])||1,nx=-(s[1]-q[1])/l,ny=(s[0]-q[0])/l;
  cizgi(x,[q[0]-nx*20,q[1]-ny*20,q[0]+nx*20,q[1]+ny*20],'#7a4d26',7);cizgi(x,[q[0]-nx*18,q[1]-ny*18,q[0]+nx*18,q[1]+ny*18],'#c4915a',4)}
 // ağaçlar, duraklardaki yapılar, sürüler: yukarıdan aşağı çizilir
 const esya=[],dolu=(a,b,p)=>esya.some(e=>Math.abs(e[1]-b)<p&&Math.hypot(e[0]-a,e[1]-b)<p);
 DURAK.forEach(([a,b],i)=>{const r=Math.floor(i/10),ad=BOLGE[r].yapi[i%10];let px=a<180?a+128:a-128;px=Math.max(48,Math.min(W-48,px));
  if(Math.abs(px-a)>84&&!dereler.some(y=>Math.abs(y-b-18)<44))esya.push([px,b+22,()=>{x.save();x.translate(px,b+22);x.scale(.82,.82);yap[ad](x,0,0,0,1);x.restore()}])});
 for(let i=0,n=0;i<5000&&n<520+yan*6;i++){const a=-yan+rnd()*G,b=40+rnd()*(MH-60),m=rnd();if(!uzak(a,b,42)||dereler.some(y=>Math.abs(y-b)<42)||dolu(a,b,34))continue;n++;const r=bolge(b);
  esya.push([a,b,m>.94&&r<4?()=>{elips(x,a+2,b+7,10,3,'#00000030');[-4,4].forEach(d=>cizgi(x,[a+d,b,a+d,b+7],'#3a2a1a',2));[[-5,-2],[0,-5],[5,-2],[0,0]].forEach(([c,d])=>elips(x,a+c,b+d,6,5,'#fffaf0'));elips(x,a+10,b-4,4.5,4,'#3a2a2a')}:()=>BOLGE[r].bitki(x,a,b,rnd())])}
 esya.sort((a,b)=>a[1]-b[1]).forEach(e=>e[2]());
 // yıldızlar ve bulut gölgeleri
 for(let i=0;i<170;i++){const a=-yan+rnd()*G,b=rnd()*sinir(5);elips(x,a,b,1+rnd(),1+rnd(),'#ffffffcc')}
 for(let i=0;i<70;i++){const a=-yan+rnd()*G,b=sinir(5)+rnd()*(MH-sinir(5));elips(x,a,b,44,18,'#1c2a4a10');elips(x,a+26,b+8,30,13,'#1c2a4a0c')}
 // bölge tabelaları
 BOLGE.forEach((g,r)=>{const y=r?sinir(r):MH-70;x.font='900 14px system-ui,sans-serif';x.textAlign='center';const w=Math.max(150,g.ad.length*10+40),a=180;
  cizgi(x,[a-w/2+16,y,a-w/2+16,y+30],'#6d4423',5);cizgi(x,[a+w/2-16,y,a+w/2-16,y+30],'#6d4423',5);kutu(x,a-w/2,y-20,w,30,8,'#8d5c30');kutu(x,a-w/2+4,y-16,w-8,22,5,'#f5dfab');x.fillStyle='#4a2a10';x.fillText(g.ad,a,y)});
}

window.Manzara={zeminAdi,sahne,hava,harita,sis,sinir,DURAK,MH};
})();
