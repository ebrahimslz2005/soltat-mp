// سرور لابی «سلطهٔ خاورمیانه – چندنفره»: فقط پیام‌ها را بین میزبان و بازیکنان رد و بدل می‌کند.
const http=require('http'),fs=require('fs'),path=require('path'),os=require('os'),{WebSocketServer}=require('ws');
const F=path.join(__dirname,'soltat_khavarmiane_v12_2_multiplayer.html');
const srv=http.createServer((q,r)=>fs.readFile(F,(e,b)=>{if(e){r.writeHead(500);return r.end('HTML file missing')}r.writeHead(200,{'content-type':'text/html; charset=utf-8'});r.end(b)}));
const wss=new WebSocketServer({server:srv,perMessageDeflate:{threshold:1024}});
const rooms={};let nid=1;
const snd=(w,o)=>w.readyState===1&&w.send(JSON.stringify(o));
const lobby=R=>{const pl=[...R.m.values()].map(p=>({id:p.id,name:p.name,c:p.c,host:p.id===R.host}));for(const p of R.m.values())snd(p.w,{t:'lobby',players:pl})};
wss.on('connection',w=>{let P=null,R=null;
 w.on('message',raw=>{let d;try{d=JSON.parse(raw)}catch{return}
  if(d.t==='join'&&!P){
   let X;
   if(d.create){let c;do{c=Math.random().toString(36).slice(2,6).toUpperCase()}while(rooms[c]);X=rooms[c]={host:null,m:new Map(),code:c}}
   else X=rooms[String(d.room||'').toUpperCase().trim()];
   if(!X)return snd(w,{t:'err',m:'اتاقی با این کد پیدا نشد.'});
   R=X;P={id:nid++,name:String(d.name||'بازیکن').slice(0,20),c:null,w};R.m.set(P.id,P);if(!R.host)R.host=P.id;
   snd(w,{t:'hi',id:P.id,host:R.host===P.id,room:R.code});lobby(R);return}
  if(!P)return;
  if(d.t==='claim'){const c=String(d.c);if(P.c||[...R.m.values()].some(p=>p.c===c))return snd(w,{t:'deny'});P.c=c;snd(w,{t:'claimed',c});lobby(R)}
  else if(d.t==='p'&&P.id===R.host){const out=JSON.stringify(d);for(const p of R.m.values())if(p.id!==P.id&&(!d.to||d.to===p.id)&&p.w.readyState===1)p.w.send(out)}
  else if((d.t==='x'||d.t==='need')&&P.id!==R.host){const h=R.m.get(R.host);if(h){d.from=P.id;snd(h.w,d)}}
 });
 w.on('close',()=>{if(!R||!P)return;R.m.delete(P.id);
  if(P.id===R.host){for(const p of R.m.values()){snd(p.w,{t:'end'});p.w.close()}delete rooms[R.code]}else lobby(R)});
});
setInterval(()=>wss.clients.forEach(c=>c.ping()),25000);
const PORT=process.env.PORT||3000;
srv.listen(PORT,'0.0.0.0',()=>{console.log('\nسرور اجرا شد. آدرس‌ها:\n  http://localhost:'+PORT);
 for(const l of Object.values(os.networkInterfaces()))for(const i of l)if(i.family==='IPv4'&&!i.internal)console.log('  http://'+i.address+':'+PORT+'   ← این را به دوستانتان بدهید (همان شبکه/هات‌اسپات)')});
