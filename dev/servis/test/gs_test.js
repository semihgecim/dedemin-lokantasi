// jsdom testi: günün servisi, haftalık yarış (sahte sunucu), kişisel rekor, eski kayıtlar
const {JSDOM}=require(process.env.JSDOM_PATH||"jsdom");const fs=require("fs");
const file=process.argv[2]||"index.html";const html=fs.readFileSync(file,"utf8");
function boot(save,opt){opt=opt||{};let now=0;const q=[];
  const dom=new JSDOM(html,{runScripts:"dangerously",pretendToBeVisual:true,url:opt.url||"https://semihgecim.me/dedemin-lokantasi/",
    beforeParse(w){w.__FAST=1;if(!opt.url)w.__YARMOCK=1;w.fetch=()=>Promise.resolve({ok:true,text:()=>Promise.resolve(""),json:()=>Promise.resolve([])});
      w.matchMedia=()=>({matches:false,addListener(){},removeListener(){}});w.HTMLCanvasElement.prototype.getContext=()=>null;
      Object.defineProperty(w.performance,"now",{value:()=>now});w.requestAnimationFrame=f=>{q.push(f);return q.length;};
      w.__errs=[];w.addEventListener("error",e=>w.__errs.push(e.message));
      if(opt.fetch)w.fetch=opt.fetch;
      if(opt.mock)w.localStorage.setItem("dedemin-yaris-onizleme",opt.mock);
      if(save)w.localStorage.setItem("dedemin-lokantasi.v3",typeof save==="string"?save:JSON.stringify(save));}});
  const w=dom.window;w.__step=ms=>{now+=ms;q.splice(0).forEach(f=>{try{f(now);}catch(e){w.__errs.push(String(e));}});};w.__now=()=>now;return w;}
const ok=(c,m)=>{if(!c){console.log("FAIL:",m);process.exitCode=1;}else console.log("ok:",m);};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
// açık oyunu sanal saatle sonuna kadar oynayan bot (her 150 ms doğru hamle)
function play(w){const V=w.__SV,g=V.G;let next=0,guard=0;
  const act=()=>{const live=g.cust.filter(u=>!u.gone);
    const u=live.find(u=>g.burn.some(b=>b&&!b.burnt&&b.t>=g.D.heat&&b.c===u.c&&b.l===u.l));if(u){V.svTapCust(u);return;}
    if(!g.burn.some(b=>!b))return;
    for(const x of live){const on=g.burn.filter(b=>b&&!b.burnt&&b.c===x.c&&b.l===x.l).length,need=live.filter(v=>v.c===x.c&&v.l===x.l).length;if(on>=need)continue;
      const k=g.stock.findIndex(s=>s.c===x.c&&s.l===x.l&&s.n>0);if(k>-1){V.svTapStock(k);return;}}};
  while(!g.over&&guard++<6000){w.__step(50);if(g.over)break;if(w.__now()>=next){act();next=w.__now()+150;}}
  return g;}
(async()=>{
  // eski kayıt (gs/yar/rek alanı yok)
  const b=Array(49).fill(null);b[44]={g:"k"};b[45]={g:"p"};b[46]={g:"m"};b[20]={c:"k",l:3};b[21]={c:"p",l:2};
  const old={chapter:2,board:b,coins:120,stars:14,tdone:2,energy:40,eAt:Date.now(),restored:4,found:{k2:1,k3:1},served:80,seenIntro:true,intro2:true,orders:[]};
  let w=boot(old);await wait(300);const V=w.__SV;
  ok(!w.__errs.length,"eski kayıt (yeni alanlar yokken) hatasız açıldı "+w.__errs.join("|"));
  ok(V.GSM().rek===0&&V.GSM().d===""&&/^[A-Za-z0-9]{24}$/.test(V.YARM().tk)&&!V.YARM().g,"günlük ve yarış alanları boş başladı");

  // 1) kural sırası ve plan: aynı gün herkes için aynı
  ok(V.GS_RULES.length>=10,"en az 10 kural var: "+V.GS_RULES.length);
  const ids=new Set(V.GS_RULES.map(r=>r.id));ok(ids.size===V.GS_RULES.length,"kural adları tekrarsız");
  const n0=V.gsDayNum(Date.UTC(2026,11,14,12));ok(V.gsDayStr(n0)==="2026-12-14"&&V.gsMonday(n0)===n0,"14 Aralık Pazartesi, hafta başı doğru");
  ok(V.gsMonday(n0+6)===n0&&V.gsMonday(n0+7)===n0+7,"Pazar aynı hafta, ertesi Pazartesi yeni hafta");
  ok(V.gsDayNum(Date.UTC(2026,11,15,21,30))===n0+2,"İstanbul gece yarısı (UTC 21:00) gün değişiyor");
  const seen=new Set();for(let d=0;d<V.GS_RULES.length;d++)seen.add(V.gsRuleOf(n0+d).id);ok(seen.size===V.GS_RULES.length,"12 gün içinde her kural bir kez geliyor");
  const p1=JSON.stringify(V.gsPlan(n0+2)),p2=JSON.stringify(V.gsPlan(n0+2));ok(p1===p2,"aynı günün planı her seferinde aynı");
  const w2=boot(null);await wait(200);ok(JSON.stringify(w2.__SV.gsPlan(n0+2))===p1,"başka bir oyuncuda (boş kayıt) plan birebir aynı");w2.close();
  ok(JSON.stringify(V.gsPlan(n0+3))!==p1,"ertesi gün farklı plan");
  let artOk=true,stockOk=true;for(let d=0;d<V.GS_RULES.length;d++){const P=V.gsPlan(n0+d);if(P.menu.length<2)artOk=false;
    for(const [c,l] of P.menu){if(!w.document||!P.stock.find(s=>s.c===c&&s.l===l))stockOk=false;}
    if(P.sched.length!==140||P.sched.some(q=>!P.menu.find(([c,l])=>c===q.c&&l===q.l)))stockOk=false;}
  ok(artOk,"her kuralın menüsünde en az 2 yemek var");ok(stockOk,"misafirler sadece menüden ister, her yemeğin stoğu var");

  // 2) yenilemeler ve tezgâh yarışı etkilemiyor
  const m=V.MG();m.reno={isik:1,kilim:1,ocak:1,masa:1,tabela:1};m.tz=[{c:"k",l:3,n:5}];const tz0=JSON.stringify(m.tz);
  const today=V.gsDayNum(),P=V.gsPlan(today);V.gsStart(true);let g=V.G;
  ok(g&&g.daily&&g.daily.ranked,"günün servisi başladı (yarış)");
  ok(g.seatN===P.D.seats&&g.burn.length===P.D.burners&&g.D.t===P.D.t&&g.D.pat===P.D.pat,"masa, ocak, süre, sabır kurala göre; yenilemeler sayılmadı");
  ok(Object.values(g.P).every(x=>x===0),"yenileme avantajları sıfır");
  ok(!g.guide,"günün servisinde rehber çıkmıyor");
  ok(V.GSM().d===P.day&&V.GSM().score==null,"yarış hakkı oyun başında kullanıldı");
  g=play(w);await wait(50);
  ok(g.over&&g.served>0&&g.pts>0,"bot oynadı: "+g.served+" servis, "+Math.round(g.pts)+" puan");
  ok(JSON.stringify(V.MG().tz)===tz0,"tezgâh değişmedi");
  const Y=V.GSM();ok(Y.score===Math.round(g.pts)&&Y.rule===P.rule.id,"günün skoru kaydedildi: "+Y.score);
  ok(Y.rek===Y.score,"ilk rekor kaydedildi");
  ok(/Günün servisi bitti/.test(w.document.getElementById("svc").textContent)&&/İlk rekorun kaydedildi/.test(w.document.getElementById("svc").textContent),"bitiş ekranında ilk rekor yazıyor");
  ok(g.pts/Math.max(1,g.served)<=V.gsMaxPS(P.rule),"servis başı puan sunucu sınırının altında");
  await wait(100);ok(V.GSM().sent===1,"skor (sahte sunucuya) gönderildi");
  const mock1=JSON.parse(w.localStorage.getItem("dedemin-yaris-onizleme"));ok(mock1.s[V.YARM().tk][P.day].sc===Y.score,"sunucuya giden skor doğru");
  // 3) ikinci yarış hakkı yok, alıştırma skoru değiştirmez
  V.svClose&&V.svClose();V.gsStart(true);ok(!V.G||V.G===g,"ikinci yarış başlamadı");
  V.gsStart(false);const gp=V.G;ok(gp&&gp.daily&&!gp.daily.ranked,"alıştırma başladı");play(w);await wait(50);
  ok(V.GSM().score===Y.score&&V.GSM().rek===Y.rek,"alıştırma skoru ve rekoru değiştirmedi");
  ok(/Alıştırma tabloya sayılmaz/.test(w.document.getElementById("svc").textContent),"alıştırma bitiş ekranı doğru");
  ok(JSON.stringify(V.MG().tz)===tz0,"alıştırmadan sonra da tezgâh aynı");
  // 4) yeni rekor: ertesi güne geçmiş gibi yap
  V.GSM().d="2000-01-01";V.GSM().rek=10;V.gsStart(true);play(w);await wait(50);
  ok(V.GSM().rek>10&&w.document.querySelector("#svc .svrec.new")&&/Yeni rekor/.test(w.document.querySelector("#svc .svrec.new").textContent),"rekor kırılınca 'Yeni rekor' görünüyor");
  ok(/Önceki rekor: 10/.test(w.document.getElementById("svc").textContent),"önceki rekor da yazıyor");
  // 5) normal servis: zorluk başına kişisel rekor
  m.tz=[{c:"k",l:3,n:6}];V.svStart("kolay");let gn=V.G;ok(gn&&!gn.daily,"normal servis başladı");
  V.svSpawn();V.svTapStock(0);gn.burn[0].t=99999;gn.D=Object.assign({},gn.D,{burn:0});V.svTapCust(gn.cust.find(x=>!x.gone));V.svEnd(false);
  const r1=V.MG().rek.kolay;{const bg=w.document.querySelector("#svc .big");ok(bg&&bg.textContent.replace(/\D/g,"")===String(r1),"rekor, ekrandaki kazançla aynı sayı");}ok(r1>0&&/İlk rekorun kaydedildi/.test(w.document.getElementById("svc").textContent),"normal serviste ilk rekor: "+r1+" ₺");
  V.svStart("kolay");gn=V.G;V.svEnd(false);ok(V.MG().rek.kolay===r1&&new RegExp("Rekora "+r1+" ₺ kaldı").test(w.document.getElementById("svc").textContent),"rekor kırılmayınca kalan fark yazıyor");
  V.MG().rek.kolay=1;m.tz=[{c:"k",l:3,n:6}];V.svStart("kolay");gn=V.G;V.svSpawn();V.svTapStock(0);gn.burn[0].t=99999;gn.D=Object.assign({},gn.D,{burn:0});V.svTapCust(gn.cust.find(x=>!x.gone));V.svEnd(false);
  ok(V.MG().rek.kolay>1&&w.document.querySelector("#svc .svrec.new"),"normal serviste yeni rekor kutlanıyor");

  // 6) haftalık yarış: grup kur, katıl, tablo
  V.MG().pg=V.KASA.map(p=>p.k);V.openLokHub();ok(w.document.getElementById("gsNew")&&w.document.getElementById("gsJoin"),"lokanta ekranında 'Grup kur' ve 'Koda katıl' var");
  ok(/Günün servisi/.test(w.document.querySelector(".svcard.gs").textContent),"günün servisi kartı lokanta ekranında");
  w.document.getElementById("gsNew").click();w.document.getElementById("gsNk").value="x";w.document.getElementById("gsOk").click();await wait(30);
  ok(/2-16 karakter/.test(w.document.getElementById("gsErr").textContent),"kısa takma ad reddedildi");
  w.document.getElementById("gsNk").value="Lokantacı Semih";w.document.getElementById("gsOk").click();await wait(80);
  const code=V.YARM().g&&V.YARM().g.code;ok(code&&/^[A-Z2-9]{6}$/.test(code)&&V.YARM().g.nick==="Lokantacı Semih","grup kuruldu: "+code);
  await wait(80);const rows=[...w.document.querySelectorAll("#gsBoard li")];ok(rows.length===4&&rows.some(li=>li.classList.contains("me")&&/Lokantacı Semih \(sen\)/.test(li.textContent)),"haftalık tabloda ben ve 3 örnek arkadaş var");
  ok(rows.find(li=>li.classList.contains("me")).textContent.includes(String(V.GSM().score)),"tabloda bugünkü skorum görünüyor");
  ok(!V.gsNickOk("<b>")&&!V.gsNickOk("a")&&V.gsNickOk("Ali.K_7")&&V.gsNickOk("Çiğdem Ö"),"takma ad kuralı doğru");
  // ikinci oyuncu aynı koda katılsın (aynı cihazdaki sahte sunucu)
  const w3=boot(old,{mock:w.localStorage.getItem("dedemin-yaris-onizleme")});await wait(200);const V3=w3.__SV;
  V3.MG().pg=V3.KASA.map(p=>p.k);V3.openLokHub();w3.document.getElementById("gsJoin").click();w3.document.getElementById("gsCode").value="zzz-999";w3.document.getElementById("gsNk").value="Ayşe";w3.document.getElementById("gsOk").click();await wait(60);
  ok(/Bu kodla bir grup yok/.test(w3.document.getElementById("gsErr").textContent),"yanlış kod reddedildi");
  w3.document.getElementById("gsCode").value=code.slice(0,3).toLowerCase()+"-"+code.slice(3);w3.document.getElementById("gsOk").click();await wait(120);
  ok(V3.YARM().g&&V3.YARM().g.code===code,"ikinci oyuncu küçük harf ve tireyle yazılan koda katıldı");
  ok(!w3.__errs.length&&!w.__errs.length,"hata yok "+w.__errs.concat(w3.__errs).join("|"));w3.close();

  // 7) kaydet, yeniden aç; bozuk alanlar temizlensin
  w.dispatchEvent(new w.Event("pagehide"));const saved=JSON.parse(w.localStorage.getItem("dedemin-lokantasi.v3"));
  ok(saved.mg.gs&&saved.mg.gs.rek>0&&saved.mg.yar&&saved.mg.yar.g.code===code&&saved.mg.rek.kolay>0&&saved.chapter===2,"yeni alanlar kayıtta, eski ilerleme yerinde");
  const w4=boot(JSON.stringify(saved));await wait(200);ok(!w4.__errs.length&&w4.__SV.GSM().rek===saved.mg.gs.rek&&w4.__SV.YARM().g.code===code,"kayıt geri yüklendi");w4.close();
  const bad=Object.assign({},saved,{mg:Object.assign({},saved.mg,{gs:[1,2],yar:{tk:"kısa",g:{code:"<x>",nick:5}},rek:{kolay:"çok",zor:7}})});
  const w5=boot(JSON.stringify(bad));await wait(200);const V5=w5.__SV;
  ok(!w5.__errs.length&&V5.GSM().rek===0&&/^[A-Za-z0-9]{24}$/.test(V5.YARM().tk)&&!V5.YARM().g&&V5.MG().rek.kolay===undefined&&V5.MG().rek.zor===7,"bozuk alanlar temizlendi, oyun açıldı");
  V5.MG().pg=V5.KASA.map(p=>p.k);V5.openLokHub();ok(!w5.__errs.length&&w5.document.querySelector(".svcard.gs"),"bozuk kayıtla da lokanta ekranı açılıyor");w5.close();
  // 8) önizleme adresinde gerçek sunucuya gitmiyor
  let calls=0;const w6=boot(JSON.stringify(saved),{url:"https://raw.githack.com/semihgecim/dedemin-lokantasi/gunun-servisi/index.html",fetch:u=>{if(/rpc\/yaris/.test(String(u)))calls++;return Promise.resolve({ok:true,text:()=>Promise.resolve(""),json:()=>Promise.resolve({ok:true,rows:[]})});}});
  await wait(150);w6.__SV.MG().pg=w6.__SV.KASA.map(p=>p.k);w6.__SV.openLokHub();await wait(150);ok(calls===0&&w6.document.getElementById("gsBoard")&&!/yükleniyor/.test(w6.document.getElementById("gsBoard").textContent),"önizlemede yarış gerçek sunucuya hiç istek atmıyor");w6.close();
  process.exit();
})();
