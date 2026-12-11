// NEON//GLOW push sunucusu: statik dosyalar + Web Push abonelikleri + zamanlayıcı
const http=require('http'),fs=require('fs'),path=require('path'),cr=require('crypto'),wp=require('web-push');
const P=process.env.PORT||3000,DB=path.join(process.env.DATA_DIR||__dirname,'data.json'),VF=path.join(process.env.DATA_DIR||__dirname,'vapid.json');
let db={};try{db=JSON.parse(fs.readFileSync(DB))}catch(e){}
const save=()=>fs.writeFileSync(DB,JSON.stringify(db));
let V=process.env.VAPID_PUBLIC?{publicKey:process.env.VAPID_PUBLIC,privateKey:process.env.VAPID_PRIVATE}:null;
if(!V){try{V=JSON.parse(fs.readFileSync(VF))}catch(e){V=wp.generateVAPIDKeys();fs.writeFileSync(VF,JSON.stringify(V))}}
wp.setVapidDetails(process.env.VAPID_SUBJECT||'mailto:you@example.com',V.publicKey,V.privateKey);
const M={sabah:['⚡ GÜNE BAŞLA','Yeni gün, yeni seviye. Sabah bakım rutinini tamamlamayı unutma.','rut'],gunes:['☀️ GÜNEŞ KORUMASI','Güneş kremini sürmeyi unutma.','rut'],su:['💧 SU MOLASI','Biraz su içme zamanı. Günlük hedefini takip et.','home'],ogle:['🔥 HAREKETE GEÇ','Kısa bir yürüyüş ve duruş molası zamanı.','rut'],aksam:['🌙 GECE PROTOKOLÜ','Yüz bakımını tamamla ve yarın için hazırlan.','rut'],dis:['🦷 DİŞ BAKIMI','Dişlerini fırçala ve diş ipini kullan.','rut'],uyku:['😴 SİSTEMİ KAPAT','Dinlenme zamanı. Düzenli uyku gelişiminin önemli bir parçası.','gel&sub=su'],gorev:['✅ GÖREV KONTROLÜ','Bugünkü görevlerini gözden geçir.','rut'],para:['💰 BİRİKİM HEDEFİ','Bugün küçük bir miktar ayırmayı unutma.','gel&sub=para']};
const F={'/':'index.html','/index.html':'index.html','/sw.js':'sw.js','/manifest.webmanifest':'manifest.webmanifest','/icon.svg':'icon.svg'},CT={html:'text/html; charset=utf-8',js:'text/javascript',webmanifest:'application/manifest+json',svg:'image/svg+xml'};
const mins=t=>+t.slice(0,2)*60+ +t.slice(3);
const lt=tz=>{const p=new Intl.DateTimeFormat('en-CA',{timeZone:tz,hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}).formatToParts(new Date()),g=t=>p.find(x=>x.type===t).value;return[g('year')+'-'+g('month')+'-'+g('day'),g('hour')+':'+g('minute')]};
const isDue=(t,now)=>{const df=now-mins(t);return df>=0&&df<=10}; // 10 dk tolerans: kaçan tick'i telafi eder
const J=(r,c,o)=>{r.writeHead(c,{'Content-Type':'application/json'});r.end(JSON.stringify(o))};
http.createServer((q,r)=>{const u=q.url.split('?')[0];
if(q.method==='GET'&&u==='/api/key')return J(r,200,{key:V.publicKey});
if(q.method==='POST'&&(u==='/api/sub'||u==='/api/unsub')){let b='';q.on('data',c=>{b+=c;if(b.length>2e4)q.destroy()});q.on('end',()=>{try{const o=JSON.parse(b);
if(u==='/api/unsub'){delete db[cr.createHash('sha256').update(String(o.endpoint)).digest('hex')];save();return J(r,200,{ok:1})}
const s=o.sub;if(!s||!/^https:\/\//.test(s.endpoint||'')||!s.keys)throw 0;lt(o.tz);
const id=cr.createHash('sha256').update(s.endpoint).digest('hex'),old=db[id],n={sub:s,tz:o.tz,nt:{},sent:old?old.sent:{}},[d,t]=lt(o.tz),now=mins(t);
for(const k in M){const v=(o.nt||{})[k]||{};if(!v.on||!/^\d\d:\d\d$/.test(v.t||''))continue;n.nt[k]={on:1,t:v.t};
if(!old||!old.nt[k]||old.nt[k].t!==v.t){for(const x in n.sent)if(x.slice(10)===k)delete n.sent[x];if(isDue(v.t,now))n.sent[d+k]=1}} // saat değişince eski planı sıfırla, anında bildirim gönderme
db[id]=n;save();J(r,200,{ok:1})}catch(e){J(r,400,{error:'gecersiz istek'})}});return}
if(q.method==='GET'&&F[u]){const f=F[u];fs.readFile(path.join(__dirname,f),(e,d)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':CT[f.split('.').pop()],'Cache-Control':'no-cache'});r.end(d)});return}
r.writeHead(404);r.end('Not found')}).listen(P,()=>console.log('NEON//GLOW http://localhost:'+P));
setInterval(()=>{for(const[id,s]of Object.entries(db)){let d,t;try{[d,t]=lt(s.tz)}catch(e){continue}const now=mins(t);for(const x in s.sent)if(!x.startsWith(d))delete s.sent[x];
for(const[k,v]of Object.entries(s.nt)){if(!M[k]||s.sent[d+k]||!isDue(v.t,now))continue;s.sent[d+k]=1;save(); // önce işaretle: tekrar gönderimi önler
wp.sendNotification(s.sub,JSON.stringify({title:M[k][0],body:M[k][1],u:'./?tab='+M[k][2],tag:d+k})).catch(e=>{if(e.statusCode===404||e.statusCode===410){delete db[id];save()}})}}},30000);
