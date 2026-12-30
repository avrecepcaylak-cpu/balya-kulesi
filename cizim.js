// Koyunlar, süsler ve çizim araçları. Bütün görseller kodla üretilir.
(function () {
const TAU=Math.PI*2;
const grad=(x,y0,y1,renk)=>{const g=x.createLinearGradient(0,y0,0,y1);renk.forEach((r,i)=>g.addColorStop(i/(renk.length-1),r));return g};
const top_=(x,cx,cy,r,ic,dis)=>{const g=x.createRadialGradient(cx-r*.35,cy-r*.4,r*.1,cx,cy,r);g.addColorStop(0,ic);g.addColorStop(1,dis);x.fillStyle=g;x.beginPath();x.arc(cx,cy,r,0,TAU);x.fill()};
const isik=(x,a,b,r,renk)=>{const g=x.createRadialGradient(a,b,0,a,b,r);g.addColorStop(0,renk);g.addColorStop(1,renk.slice(0,7)+'00');x.fillStyle=g;x.fillRect(a-r,b-r,r*2,r*2)};
const elips=(x,cx,cy,a,b,f,d=0)=>{x.fillStyle=f;x.beginPath();x.ellipse(cx,cy,a,b,d,0,TAU);x.fill()};
const kutu=(x,a,b,w,h,r,f)=>{x.fillStyle=f;x.beginPath();x.roundRect(a,b,w,h,r);x.fill()};
const cizgi=(x,n,f,w)=>{x.strokeStyle=f;x.lineWidth=w;x.lineCap='round';x.lineJoin='round';x.beginPath();x.moveTo(n[0],n[1]);for(let i=2;i<n.length;i+=2)x.lineTo(n[i],n[i+1]);x.stroke()};
const sekil=(x,n,f)=>{x.fillStyle=f;x.beginPath();x.moveTo(n[0],n[1]);for(let i=2;i<n.length;i+=2)x.lineTo(n[i],n[i+1]);x.fill()};
const yazi=(x,t,a,b,s,f,kon)=>{x.font=`800 ${s}px system-ui,sans-serif`;x.textAlign='center';x.textBaseline='middle';if(kon){x.strokeStyle=kon;x.lineWidth=5;x.lineJoin='round';x.strokeText(t,a,b)}x.fillStyle=f;x.fillText(t,a,b)};

const KOYUNLAR=[
 {id:'pamuk',ad:'Pamuk',oz:'Başlangıç koyunu, özelliği yok',fiyat:0,yun:['#ffffff','#d9d2c3'],kenar:'#8d8576',yuz:['#80604f','#3b2a22'],burun:'#9a7763'},
 {id:'kuzu',ad:'Kuzu',oz:'İlk 5 balya yavaş gelir',fiyat:15,yun:['#fffdf6','#f0e2c4'],kenar:'#b59f78',yuz:['#ffe3d3','#e8b49c'],burun:'#ffd2c2',boy:.82,goz:1.25},
 {id:'kara',ad:'Kara koyun',oz:'Karga balyayı itemez',fiyat:25,yun:['#6a6470','#25222b'],kenar:'#121015',yuz:['#4a424c','#17141a'],burun:'#5c525e',iris:'#ffc933'},
 {id:'suffolk',ad:'Kara yüzlü',oz:'Tam isabet payı daha geniş',fiyat:35,yun:['#fbf3dc','#cdbf9a'],kenar:'#86774f',yuz:['#37302e','#0f0c0b'],burun:'#4a413e',uzunKulak:true},
 {id:'merinos',ad:'Merinos',oz:'Buzda balya kaymaz',fiyat:50,yun:['#fff4dc','#d9b77c'],kenar:'#8a6a38',yuz:['#f3dcc0','#c59a72'],burun:'#ffe3c8',kabarik:1.22,boynuz:'#cfae74'},
 {id:'koc',ad:'Dağ koçu',oz:'Rüzgâr etkisi yarıya iner',fiyat:70,yun:['#c99a6a','#7a4f2c'],kenar:'#4a2e16',yuz:['#e8cfae','#a57c55'],burun:'#f4e2c8',boynuz:'#8d8274',buyukBoynuz:true,boy:1.08},
 {id:'gul',ad:'Gül koyunu',oz:'Her bölüm sonunda +1 yonca',fiyat:90,yun:['#ffe1ee','#ee94bb'],kenar:'#a84f78',yuz:['#fff0e8','#e9b7a8'],burun:'#ffd0d8',cicek:true,iris:'#7a3fb0'},
 {id:'altin',ad:'Altın koyun',oz:'Bölüm başına 1 ıska affedilir',fiyat:150,yun:['#fff6b0','#e0a012'],kenar:'#8a5a00',yuz:['#a87a3a','#5a3c10'],burun:'#c99a55',boynuz:'#ffd83f',isilti:true,iris:'#1f7a4a'}];
function koyun(x,cx,cy,o,t,{ziplama=0,ezilme=0,bakis=1,yuruyor=false,tur=KOYUNLAR[0],tak={},korku=false}={}){
 const nefes=Math.sin(t*3)*.025,sx=1+ezilme*.3-nefes,sy=1-ezilme*.27+nefes,k=tur.kabarik||1;
 x.save();x.translate(cx,cy);x.scale(o*(tur.boy||1),o*(tur.boy||1));
 elips(x,0,2,32*(1-ziplama/90),6,'#00000038');
 x.translate(0,-ziplama);x.scale(sx*bakis,sy);
 const bacak=(bx,i,on)=>{const a=yuruyor?Math.sin(t*11+i*1.7)*5:ziplama>2?(i<2?-7:7):0;cizgi(x,[bx,-18,bx+a,-5],on?tur.yuz[0]:tur.yuz[1],7);kutu(x,bx+a-5,-6,10,7,3,'#241712')};
 x.save();x.translate(-3,-30);x.scale(k,k);x.translate(3,30);susSirtArka(x,tak.sirt,t);x.restore();
 bacak(-14,0);bacak(9,2);
 const kuy=Math.sin(t*7)*3;top_(x,-32,-33+kuy,9*k,tur.yun[0],tur.yun[1]);
 const yun=[[-21,-31,13],[-13,-43,13],[1,-48,13],[15,-44,12],[21,-32,12],[-24,-20,10],[-12,-17,12],[3,-16,13],[17,-20,11],[-7,-32,19],[8,-32,17]];
 yun.forEach(([a,b,r])=>elips(x,a,b,r*k+2,r*k+2,tur.kenar));
 yun.forEach(([a,b,r])=>elips(x,a,b,r*k,r*k,tur.yun[1]));
 yun.forEach(([a,b,r])=>top_(x,a-1,b-2,r*k*.93,tur.yun[0],tur.yun[0]+'00'));
 x.strokeStyle=tur.kenar+'66';x.lineWidth=1.3;[[-15,-33],[0,-40],[-6,-22],[10,-24],[-19,-22],[-9,-44]].forEach(([a,b])=>{x.beginPath();x.arc(a,b,4.5,.2,2.9);x.stroke()});
 bacak(-4,1,1);bacak(19,3,1);
 x.save();x.translate(-3,-30);x.scale(k,k);x.translate(3,30);susSirtOn(x,tak.sirt,t);x.restore();
 x.save();x.translate(22,-44);x.rotate(korku?Math.sin(t*30)*.08:Math.sin(t*1.7)*.07);
 const kulak=Math.max(0,Math.sin(t*2.3))**12*.6,uz=tur.uzunKulak?1.35:1;
 if(tur.boynuz){const boynuz=s=>{x.save();x.scale(s,1);x.strokeStyle='#5c4a30';const yol=()=>{x.beginPath();x.moveTo(6,-12);x.bezierCurveTo(18,-30,tur.buyukBoynuz?36:28,-8,18,2);if(tur.buyukBoynuz)x.quadraticCurveTo(12,6,13,-4)};x.lineCap='round';yol();x.lineWidth=9;x.stroke();yol();x.strokeStyle=tur.boynuz;x.lineWidth=6;x.stroke();x.restore()};boynuz(-1);boynuz(1)}
 elips(x,-13*uz,0,11*uz,5.5,tur.yuz[1],-.45-kulak);elips(x,-13*uz,0,7*uz,2.8,'#e59a94',-.45-kulak);
 elips(x,16*uz,-3,10*uz,5,tur.yuz[1],.45+kulak);
 susBoyun(x,tak.boyun,t);
 elips(x,2,3,17,17.5,tur.kenar);top_(x,2,2,16.5,tur.yuz[0],tur.yuz[1]);
 elips(x,5,10,11.5,8.5,tur.burun);
 [[-10,-12,7],[-1,-17,8],[9,-13,7]].forEach(([a,b,r])=>{elips(x,a,b,r+1.5,r+1.5,tur.kenar);top_(x,a,b,r,tur.yun[0],tur.yun[1])});
 const kirp=(t%3.4)<.13&&!korku,g=tur.goz||1,bx=bakis>0?1.3:1;
 [[-4,-1,5.2],[9,-1,4.8]].forEach(([a,b,r])=>{r*=g;if(kirp){cizgi(x,[a-r,b,a,b+2.5,a+r,b],'#1c100b',2);return}
  elips(x,a,b,r+1,r+2,'#1c100b55');elips(x,a,b,r,r+1,'#fff');elips(x,a+bx,b+.8,r*.68,r*.78,tur.iris||'#4a2a16');elips(x,a+bx,b+1,r*.42,r*(korku?.3:.52),'#0d0604');elips(x,a+bx+1.3,b-1.6,1.7,1.7,'#fff');elips(x,a+bx-1.4,b+2.2,.8,.8,'#fff')});
 elips(x,2,9,1.3,1.8,'#2a1a14');elips(x,9,9,1.3,1.8,'#2a1a14');
 if(ziplama>4||korku)elips(x,5.5,14,3,3.2,'#6e2430');else cizgi(x,[2,13,5.5,15,9,13],'#2a1a14',1.5);
 elips(x,-8,8,3.6,2.3,'#ff7f8f77');elips(x,16,7,2.8,2.2,'#ff7f8f77');
 susGoz(x,tak.goz);
 if(tur.cicek&&!tak.bas)[[-12,-14],[13,-14]].forEach(([a,b])=>{for(let i=0;i<5;i++)elips(x,a+Math.cos(i*1.256)*3.5,b+Math.sin(i*1.256)*3.5,3,3,'#fff');elips(x,a,b,2.5,2.5,'#ffc933')});
 susBas(x,tak.bas,t);
 x.restore();
  if(tur.isilti)for(let i=0;i<4;i++){const p=(t*.7+i*.27)%1,a=[-28,-6,18,34][i],b=[-44,-62,-58,-30][i],s=Math.sin(p*Math.PI)*5;cizgi(x,[a-s,b,a+s,b],'#fff9c4',1.6);cizgi(x,[a,b-s,a,b+s],'#fff9c4',1.6)}
 x.restore();
}
/* ================= süsler ================= */
const yildizCiz=(x,a,b,r,f)=>{const n=[];for(let i=0;i<10;i++){const c=i*Math.PI/5-Math.PI/2,u=i%2?r*.45:r;n.push(a+Math.cos(c)*u,b+Math.sin(c)*u)}sekil(x,n,f)};
const papatya=(x,a,b,r,f)=>{for(let i=0;i<5;i++)elips(x,a+Math.cos(i*1.256)*r,b+Math.sin(i*1.256)*r,r*.85,r*.85,f);elips(x,a,b,r*.7,r*.7,'#ffc933')};
const yurek=(x,a,b,r,f)=>{x.fillStyle=f;x.beginPath();x.moveTo(a,b+r);x.bezierCurveTo(a-r*1.6,b-r*.2,a-r*.8,b-r*1.5,a,b-r*.4);x.bezierCurveTo(a+r*.8,b-r*1.5,a+r*1.6,b-r*.2,a,b+r);x.fill()};
function susBas(x,id,t){
 if(id==='hasir'){elips(x,0,-19,23,6.5,'#c99a3a');elips(x,0,-21,22,5.5,'#f0cd6a');kutu(x,-12,-33,24,13,7,'#f0cd6a');kutu(x,-12,-25,24,5,1,'#c8372d')}
 if(id==='kovboy'){elips(x,0,-18,24,6,'#8a5a22');sekil(x,[-13,-19,-10,-35,0,-31,10,-35,13,-19],'#b97f35');kutu(x,-12,-25,24,4,1,'#5a3618');yildizCiz(x,0,-23,3.5,'#ffd83f')}
 if(id==='tac'){sekil(x,[-14,-18,-16,-36,-7,-27,0,-40,7,-27,16,-36,14,-18],'#ffcf2e');kutu(x,-14,-22,28,6,2,'#e8a50c');[[-16,-36],[0,-40],[16,-36]].forEach(([a,b])=>elips(x,a,b,2.6,2.6,'#fff2a8'));elips(x,0,-27,3,3.5,'#d8362f');elips(x,-8,-19,2,2,'#3f8fe0');elips(x,8,-19,2,2,'#3fae62')}
 if(id==='cicek'){cizgi(x,[-19,-9,-11,-19,0,-22,11,-19,19,-9],'#3f7a2c',6);[[-15,-20],[-5,-25],[6,-25],[16,-19]].forEach(([a,b],i)=>elips(x,a,b,6,3,'#5fae3a',i%2?.7:-.7));[[-18,-10,'#ff4f8f'],[-11,-20,'#ffffff'],[0,-24,'#ff5a3c'],[11,-20,'#9a6cf0'],[18,-10,'#ffffff']].forEach(([a,b,r])=>{papatya(x,a,b,5.4,'#3a2408');papatya(x,a,b,4.6,r)})}
 if(id==='korsanS'){x.fillStyle='#17141c';x.strokeStyle='#ffd23f';x.lineWidth=2.5;x.beginPath();x.moveTo(-28,-17);x.quadraticCurveTo(-26,-34,-12,-33);x.quadraticCurveTo(0,-52,12,-33);x.quadraticCurveTo(26,-34,28,-17);x.quadraticCurveTo(0,-27,-28,-17);x.fill();x.stroke();cizgi(x,[-8,-27,8,-37],'#fff',2.4);cizgi(x,[-8,-37,8,-27],'#fff',2.4);elips(x,0,-33,6,5.5,'#fff');kutu(x,-3,-30,6,4,1,'#fff');elips(x,-2.4,-33.5,1.7,1.9,'#17141c');elips(x,2.4,-33.5,1.7,1.9,'#17141c')}
 if(id==='silindir'){elips(x,0,-19,19,5,'#14121a');kutu(x,-12,-43,24,24,3,'#2b2833');kutu(x,-12,-27,24,6,0,'#8a2a8a');cizgi(x,[-8,-39,-8,-30],'#ffffff44',3)}
 if(id==='bere'){x.fillStyle='#d8362f';x.beginPath();x.arc(0,-17,16,Math.PI,0);x.fill();kutu(x,-17,-20,34,7,3,'#fff');for(let i=-12;i<=12;i+=6)cizgi(x,[i,-19,i,-15],'#d8362f88',1.5);top_(x,Math.sin(t*4)*1.5,-35,6,'#fff','#c9c9d6')}
 if(id==='parti'){sekil(x,[-11,-18,0,-46,11,-18],'#3f8fe0');sekil(x,[-7,-28,7,-28,9,-23,-9,-23],'#ffd23f');sekil(x,[-3,-38,3,-38,5,-34,-5,-34],'#f28ab8');top_(x,0,-47,4.5,'#fff3a0','#ff8a3c')}
 if(id==='toka'){sekil(x,[-12,-17,-27,-27,-25,-9],'#ff5fa0');sekil(x,[-12,-17,3,-27,1,-9],'#ff5fa0');elips(x,-12,-17,4.5,4.5,'#d63c7e')}
 if(id==='ciftci'){x.fillStyle='#3f7a2c';x.beginPath();x.arc(0,-16,15,Math.PI,0);x.fill();kutu(x,-2,-20,27,6,3,'#2f5d20');elips(x,0,-25,4,4,'#fff')}}
function susGoz(x,id){
 const iki=f=>[[-4,-1],[9,-1]].forEach(f);
 if(id==='yuvarlak'){iki(([a,b])=>{elips(x,a,b,7.4,7.4,'#7fd4ff55');[['#2a1a0c',4.2],['#ffc21c',2.4]].forEach(([r,w])=>{x.strokeStyle=r;x.lineWidth=w;x.beginPath();x.arc(a,b,7.6,0,TAU);x.stroke()});cizgi(x,[a-4,b-2,a-1,b-5],'#fff',2)});cizgi(x,[1.5,-3,3.5,-3],'#2a1a0c',3);cizgi(x,[-12,-2,-19,-4],'#2a1a0c',2.4)}
 if(id==='gunes'){iki(([a,b])=>{kutu(x,a-6.5,b-5,13,11,5,'#15131c');cizgi(x,[a-3,b-2,a,b-3],'#ffffffaa',1.8)});cizgi(x,[-10,-4,16,-4],'#15131c',2)}
 if(id==='kalp')iki(([a,b])=>{yurek(x,a,b,7,'#ff3f7f');elips(x,a-2.5,b-2.5,1.8,1.4,'#ffffffbb')});
 if(id==='yildizg')iki(([a,b])=>{yildizCiz(x,a,b,8.5,'#ffb81c');elips(x,a,b,3,3,'#3a2408')});
 if(id==='korsan'){cizgi(x,[-14,-10,18,4],'#15131c',2.2);elips(x,9,-1,6.8,7,'#15131c');elips(x,9,-1,2,2,'#e8e2cf')}}
const nokta_=(a,r=20.5)=>[2+Math.cos(a*Math.PI)*r,3+Math.sin(a*Math.PI)*r];
function yaka(x,renk,koyu,w=5,r=20){x.lineCap='round';[[koyu,w+2.6],[renk,w]].forEach(([f,g])=>{x.strokeStyle=f;x.lineWidth=g;x.beginPath();x.arc(2,3,r,.06*Math.PI,.94*Math.PI);x.stroke()})}
function susBoyun(x,id,t){
 const c=Math.sin(t*4)*.8;
 if(id==='can'){yaka(x,'#d8372d','#5c140e',5);top_(x,2,30+c,7,'#ffe58a','#b8801a');cizgi(x,[-4,32+c,8,32+c],'#7a5208',1.4);elips(x,2,35+c,2,2,'#5c3d0a')}
 if(id==='atki'){yaka(x,'#d8372d','#7a150f',8,20);cizgi(x,[-10,20,-11,38+c],'#7a150f',11);cizgi(x,[-10,20,-11,38+c],'#b02a22',8.5);cizgi(x,[-14,30,-7,30],'#fff',2);cizgi(x,[-14,35,-7,35],'#fff',2);[-14,-11,-8].forEach(a=>cizgi(x,[a,40+c,a,44+c],'#b02a22',1.8))}
 if(id==='papyon'){yaka(x,'#ffffff','#9aa0b8',3.5);const kanat=y=>{sekil(x,[2,24,-16,14,-17,35],'#17236b');sekil(x,[2,24,20,14,21,35],'#17236b');sekil(x,[1,24,-14,17,-14.5,32],y);sekil(x,[3,24,18,17,18.5,32],y)};kanat('#2f62e8');[[-10,21],[-9,28],[14,21],[13,28]].forEach(([a,b])=>elips(x,a,b,1.7,1.7,'#fff'));elips(x,2,24,5,5.8,'#17236b');elips(x,2,24,3.4,4.2,'#4f86ff')}
 if(id==='kolye'){yaka(x,'#3f8a2a','#1f4a14',3.5,21);[[.07,'#ffffff'],[.29,'#ff4f8f'],[.5,'#ffd23f'],[.71,'#9a6cf0'],[.93,'#ff5a3c']].forEach(([a,r])=>{const [p,q]=nokta_(a,22);papatya(x,p,q,4.6,'#3a2408');papatya(x,p,q,3.9,r);elips(x,p,q,2,2,r==='#ffd23f'?'#e8641c':'#ffc933')})}
 if(id==='madalya'){const [a,b]=nokta_(.22,20),[d,e]=nokta_(.78,20);cizgi(x,[a,b,3,29],'#d8362f',5);cizgi(x,[d,e,1,29],'#2f6fd8',5);top_(x,2,33+c,8.5,'#fff0a0','#d89a10');x.strokeStyle='#8a5a00';x.lineWidth=1.5;x.beginPath();x.arc(2,33+c,8.5,0,TAU);x.stroke();yildizCiz(x,2,33+c,5.5,'#fff8d0')}
 if(id==='bandana'){x.beginPath();x.arc(2,3,18,.04*Math.PI,.96*Math.PI);x.quadraticCurveTo(-9,30,2,42+c);x.quadraticCurveTo(13,30,2+Math.cos(.04*Math.PI)*18,3+Math.sin(.04*Math.PI)*18);x.closePath();x.fillStyle='#ff6a24';x.fill();x.strokeStyle='#8a2408';x.lineWidth=2.2;x.lineJoin='round';x.stroke();[[-9,23],[2,27],[13,23],[-3,33],[7,33],[2,38]].forEach(([p,q])=>elips(x,p,q,1.8,1.8,'#fff'));yaka(x,'#d8501a','#8a2408',4)}}
function susSirtArka(x,id,t){
 if(id==='balonsus'){[[-34,-92,'#e0342c'],[-14,-102,'#3f8fe0'],[-46,-108,'#ffd23f']].forEach(([a,b,f],i)=>{const d=Math.sin(t*2+i)*3;cizgi(x,[-10,-52,a+d,b+15],'#5a4a3a',1.3);elips(x,a+d,b,11,14,f);sekil(x,[a+d,b+13,a+d-3,b+18,a+d+3,b+18],f);elips(x,a+d-4,b-5,2.8,4.5,'#ffffff99',.5)})}}
/* gövdenin üst hattını izleyen kumaş */
const ortu=(x,f,kenar)=>{x.beginPath();x.moveTo(-32,-41);x.bezierCurveTo(-28,-55,-10,-63,10,-57);x.lineTo(9,-24);x.quadraticCurveTo(-11,-17,-31,-24);x.closePath();x.fillStyle=f;x.fill();x.strokeStyle=kenar;x.lineWidth=2.4;x.lineJoin='round';x.stroke()};
const kayis=(x,a)=>{cizgi(x,[a,-61,a+3,-38,a,-13],'#4a2a10',6);cizgi(x,[a,-61,a+3,-38,a,-13],'#9a6428',3.4)};
function susSirtOn(x,id,t){
 const c=Math.sin(t*5);
 if(id==='battaniye'){kayis(x,-9);ortu(x,'#d8372d','#6e140e');x.save();x.clip();for(let i=-27;i<10;i+=10)cizgi(x,[i,-66,i,-18],'#ffffff66',4);[-50,-37].forEach(b=>cizgi(x,[-33,b,11,b],'#1f5fae99',4.5));x.restore();for(let i=-28;i<8;i+=5)cizgi(x,[i,-23,i,-16],'#ffd23f',2)}
 if(id==='heybe'){ortu(x,'#8a5a30','#4a2a10');kayis(x,4);[-24,-17,-10,-3].forEach((a,i)=>{cizgi(x,[a,-45,a-7+i*3,-69],'#c9992e',3);elips(x,a-7+i*3,-70,2.8,5,'#ffd95e',-.4+i*.25)});kutu(x,-30,-48,32,28,8,'#4a2a10');kutu(x,-28,-46,28,24,7,'#c08a4a');kutu(x,-28,-46,28,11,6,'#9a6a34');elips(x,-14,-36,3.5,3.5,'#ffd83f')}
 if(id==='sutgugu'){ortu(x,'#3f7fbf','#1c4a78');kayis(x,-12);kutu(x,-27,-78,26,34,7,'#4a545c');kutu(x,-25,-76,22,30,6,'#dbe4ea');kutu(x,-22,-85,16,12,3,'#aab8c2');kutu(x,-25,-89,22,6,3,'#76858f');cizgi(x,[-25,-66,-3,-66],'#76858f',3);cizgi(x,[-25,-54,-3,-54],'#76858f',3);cizgi(x,[-20,-73,-20,-50],'#ffffff',3);kutu(x,-30,-48,32,6,3,'#4a2a10')}
 if(id==='pelerin'){x.beginPath();x.moveTo(10,-57);x.bezierCurveTo(-18,-70,-44,-62,-64,-44+c*5);x.quadraticCurveTo(-52,-34,-60,-22+c*6);x.quadraticCurveTo(-46,-24,-44,-10+c*4);x.quadraticCurveTo(-22,-30,9,-30);x.closePath();x.fillStyle=grad(x,-66,-10,['#f0485c','#b01c30']);x.fill();x.strokeStyle='#5c0a16';x.lineWidth=2.4;x.lineJoin='round';x.stroke();cizgi(x,[2,-52,-24,-48,-48,-30+c*4],'#7a1020',2);yildizCiz(x,-27,-45,9,'#ffd83f');cizgi(x,[9,-57,10,-30],'#ffd83f',4)}
 if(id==='balonsus'){kayis(x,-10);elips(x,-10,-52,4,4,'#ffd83f')}
 if(id==='kanat'){const a=.78+.22*Math.abs(c);x.save();x.translate(-9,-52);x.scale(1,a);
  [[-27,-20,23,17,.55,'#8f5ee8'],[-27,8,16,12,-.35,'#e85aa8']].forEach(([px,py,r,u,d,f])=>{elips(x,px,py,r+2.5,u+2.5,'#33145c',d);elips(x,px,py,r,u,f,d);elips(x,px-2,py-1,r*.55,u*.55,'#ffc4ec',d);elips(x,px-r*.45,py-u*.25,3,3,'#fff');cizgi(x,[0,0,px,py],'#33145c',2)});
  cizgi(x,[-2,-4,-4,-28],'#33145c',2);elips(x,-4,-30,3,3,'#33145c');x.restore();elips(x,-9,-52,5,8,'#33145c',-.6)}}


/* ================= ürün resimleri (130×110) ================= */
function yonca(x,a,b,r){for(let i=0;i<4;i++){const d=i*Math.PI/2+Math.PI/4;elips(x,a+Math.cos(d)*r*.62,b+Math.sin(d)*r*.62,r*.6,r*.6,'#3f9a2a');elips(x,a+Math.cos(d)*r*.58,b+Math.sin(d)*r*.58,r*.4,r*.4,'#7fd04a')}elips(x,a,b,r*.18,r*.18,'#2f6a1c')}
const saman=(x,a,b,w,h)=>{kutu(x,a,b,w,h,6,'#e0a92e');kutu(x,a+2,b+2,w-4,h*.35,4,'#f8d668');for(let i=a+6;i<a+w-4;i+=7)cizgi(x,[i,b+h-5,i+5,b+h-9],'#a96f14',1.4);[.24,.72].forEach(p=>kutu(x,a+w*p,b,4,h,0,'#9a6226'))};
const ok=(x,a,b,c,d,f)=>{cizgi(x,[a,b,c,d],f,5);const u=Math.atan2(d-b,c-a);sekil(x,[c+Math.cos(u)*9,d+Math.sin(u)*9,c+Math.cos(u+2.3)*9,d+Math.sin(u+2.3)*9,c+Math.cos(u-2.3)*9,d+Math.sin(u-2.3)*9],f)};
const ZEMIN={keci:['#fdf0d2','#e8c98a'],genis:['#fff3c4','#f2c14e'],yavas:['#dff3d0','#9ccf6a'],devam:['#dcecff','#8ab8ee'],merdiven:['#f6e3cc','#d0a06a'],kalkan:['#e2e8ff','#94a4e8'],korkuluk:['#ffe4c8','#f29a4a'],tuz:['#e4f8ff','#8fd4ee'],bayrak:['#e8f6d8','#9ed070'],bal:['#fff0c0','#f5b02a'],sandik:['#f3e0ff','#b98ae0'],can:['#ffe0e0','#f28a8a'],yonca:['#e4f8d8','#8ed070'],hediye:['#ffe8f0','#f29ac0']};
function urun(x,id,adet=1){
 const z=ZEMIN[id]||ZEMIN.yonca;kutu(x,5,5,120,100,22,grad(x,5,105,z));isik(x,65,52,56,'#ffffffcc');elips(x,65,92,40,7,'#00000022');
 if(id==='keci'){[46,56,76,86].forEach(a=>kutu(x,a-3,70,6,22,2,'#b9a78c'));elips(x,64,66,30,18,'#cbbca3');elips(x,64,63,30,17,'#efe6d6');sekil(x,[74,62,84,34,100,40,90,68],'#efe6d6');top_(x,95,37,15,'#f7efe0','#d8ccb4');cizgi(x,[90,26,80,12,70,18],'#8a7a66',5);cizgi(x,[100,26,98,10,86,12],'#8a7a66',5);elips(x,80,36,10,4,'#cbbca3',-.5);elips(x,112,36,10,4,'#cbbca3',.5);elips(x,97,46,9,7,'#f0d3bd');sekil(x,[91,52,103,52,96,66],'#cbbca3');[91,102].forEach(a=>{elips(x,a,35,3,3.4,'#2b1d17');elips(x,a+1,34,1,1,'#fff')});sekil(x,[36,62,24,46,42,54],'#efe6d6')}
 else if(id==='genis'){saman(x,16,58,98,30);saman(x,34,34,62,22);ok(x,40,24,20,24,'#3f8a2a');ok(x,90,24,110,24,'#3f8a2a')}
 else if(id==='yavas'){elips(x,62,62,34,26,'#4f8a2e');elips(x,62,58,30,22,'#7fc04a');[[50,52],[68,48],[76,66],[54,70]].forEach(([a,b])=>elips(x,a,b,8,7,'#4f8a2e'));top_(x,100,54,13,'#b8e084','#7fb04a');elips(x,104,50,3,3.4,'#1c2a10');cizgi(x,[98,61,106,61],'#3a5a1c',2);[36,52,76,90].forEach(a=>kutu(x,a-5,78,11,12,4,'#8ac050'))}
 else if(id==='devam'){x.strokeStyle='#2f6fd8';x.lineWidth=13;x.lineCap='round';x.beginPath();x.arc(65,54,28,-.2,Math.PI*1.55);x.stroke();sekil(x,[68,12,92,27,68,42],'#2f6fd8');saman(x,45,48,40,16)}
 else if(id==='bayrak'){saman(x,26,68,78,22);cizgi(x,[52,72,52,16],'#8a5a22',6);sekil(x,[55,16,100,28,55,46],'#e8483f');yildizCiz(x,70,30,8,'#fff3a0');elips(x,52,15,5,5,'#ffcf2e')}
 else if(id==='merdiven'){[44,82].forEach(a=>cizgi(x,[a,92,a+4,16],'#8a5a22',7));for(let b=28;b<=84;b+=14)cizgi(x,[45,b,85,b],'#c4915a',6)}
 else if(id==='kalkan'){x.beginPath();x.moveTo(65,14);x.lineTo(98,26);x.quadraticCurveTo(96,74,65,94);x.quadraticCurveTo(34,74,32,26);x.closePath();x.fillStyle=grad(x,14,94,['#8aa0ff','#3a4ab0']);x.fill();x.strokeStyle='#fff';x.lineWidth=4;x.stroke();[40,54,68].forEach((b,i)=>{x.strokeStyle='#fff';x.lineWidth=4;x.beginPath();x.moveTo(46,b);x.lineTo(72,b);x.quadraticCurveTo(86,b,82,b-9);x.stroke()})}
 else if(id==='korkuluk'){cizgi(x,[65,94,65,50],'#8a5a22',7);cizgi(x,[30,56,100,56],'#8a5a22',6);sekil(x,[46,52,84,52,90,80,40,80],'#c8372d');[50,62,74].forEach(a=>cizgi(x,[a,54,a,78],'#ffffff66',3));top_(x,65,36,18,'#ffd28a','#e8912a');[58,72].forEach(a=>sekil(x,[a-4,33,a+4,33,a,40],'#3a2408'));cizgi(x,[57,45,61,48,65,45,69,48,73,45],'#3a2408',2);elips(x,65,22,28,6,'#8a5a22');kutu(x,51,6,28,17,8,'#b97f35');[28,102].forEach(a=>[-6,0,6].forEach(d=>cizgi(x,[a,56,a+(a<65?-8:8),56+d],'#e8c154',2.5)))}
 else if(id==='tuz'){kutu(x,44,32,42,58,12,'#ffffff');kutu(x,44,32,42,58,12,'#bfe8f855');kutu(x,48,18,34,18,6,'#9aa8b4');[56,65,74].forEach(a=>elips(x,a,24,2,2,'#4a545c'));yazi(x,'TUZ',65,68,17,'#2a7aa8');[[24,40],[104,34],[100,74],[28,76]].forEach(([a,b])=>{[0,1,2].forEach(i=>{const d=i*Math.PI/3;cizgi(x,[a-Math.cos(d)*9,b-Math.sin(d)*9,a+Math.cos(d)*9,b+Math.sin(d)*9],'#3fa0d8',2.5)})})}
 else if(id==='bal'){kutu(x,36,34,58,56,18,'#f5a81c');kutu(x,42,40,12,40,6,'#ffd86a');kutu(x,32,24,66,16,7,'#c8372d');for(let i=38;i<94;i+=11)elips(x,i,40,5,7,'#c8372d');kutu(x,46,54,38,22,8,'#fff3d0');yazi(x,'BAL',65,71,15,'#8a5a00');elips(x,104,62,5,9,'#ffc21c')}
 else if(id==='sandik'){kutu(x,30,46,70,44,8,'#a0622a');x.fillStyle='#c4813a';x.beginPath();x.moveTo(30,50);x.quadraticCurveTo(65,8,100,50);x.fill();[44,86].forEach(a=>kutu(x,a-4,28,8,62,3,'#ffcf2e'));kutu(x,55,48,20,20,5,'#ffcf2e');elips(x,65,57,3.5,3.5,'#5a3618');[[22,28],[108,30],[104,78]].forEach(([a,b])=>yildizCiz(x,a,b,8,'#fff3a0'))}
 else if(id==='hediye'){kutu(x,34,48,62,44,6,'#e85a8a');kutu(x,28,36,74,18,5,'#ff7aa8');kutu(x,59,36,12,56,0,'#ffd23f');elips(x,52,28,14,9,'#ffd23f',.5);elips(x,78,28,14,9,'#ffd23f',-.5);elips(x,65,32,6,6,'#e8a50c')}
 else if(id==='can'){const kalp=(a,b,r)=>{yurek(x,a,b,r+3,'#8a1c1c');yurek(x,a,b,r,'#f2463c');elips(x,a-r*.45,b-r*.45,r*.25,r*.18,'#ffffffcc',-.6)};if(adet>1){kalp(36,62,16);kalp(94,62,16);kalp(65,46,24)}else kalp(65,52,28)}
 else{const n=adet>=750?14:adet>=300?10:adet>=100?7:adet>=30?4:1;const yer=[[65,54],[42,66],[88,66],[65,34],[34,42],[96,42],[52,78],[78,78],[20,64],[110,64],[50,24],[80,24],[24,82],[106,82]];if(n===1)yonca(x,65,52,30);else yer.slice(0,n).reverse().forEach(([a,b])=>yonca(x,a,b,n>6?15:20))}}

window.Cizim={TAU,grad,top_,isik,elips,kutu,cizgi,sekil,yazi,koyun,KOYUNLAR,yildizCiz,urun,yonca};
})();
