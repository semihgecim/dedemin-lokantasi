// ================= GÜNÜN SERVİSİ + HAFTALIK SKOR YARIŞI (dal: gunun-servisi) =================
// Her gün tarihe göre bir kural seçilir; menü, misafir sırası, süre ve masa/ocak sayısı herkeste aynıdır.
// Lokanta yenilemeleri sayılmaz, tezgâh harcanmaz. Günde 1 yarış hakkı, sonrası alıştırma (tabloya gitmez).
// Haftalık yarış: Pazartesi (Türkiye saati) başlar; grup kodu + takma ad. Sunucu: yaris_* RPC'leri (Supabase).
// Kayıt: S.mg.gs (günlük durum) ve S.mg.yar (gizli anahtar, grup, takma ad). Eski kayıtlarda yoksa boş başlar.
const GS_DAY_MS=864e5,GS_TZ_MS=3*3600e3; // Türkiye UTC+3 (yaz saati yok); sunucu da Europe/Istanbul kullanır
const gsDayNum=t=>Math.floor(((t==null?Date.now():t)+GS_TZ_MS)/GS_DAY_MS);
const gsDayStr=n=>new Date(n*GS_DAY_MS).toISOString().slice(0,10);
const GS_DAY0=gsDayNum(Date.UTC(2026,11,14,12)); // 14 Aralık 2026 Pazartesi = sıradaki 0. kural
const gsMonday=n=>n-((n+3)%7); // 1 Ocak 1970 Perşembe
const GS_AY=["Ocak","Şubat","Mart","Nisan","Mayıs","Haziran","Temmuz","Ağustos","Eylül","Ekim","Kasım","Aralık"];
function gsWeekLabel(n){const a=new Date(gsMonday(n)*GS_DAY_MS),b=new Date((gsMonday(n)+6)*GS_DAY_MS);
  return a.getUTCMonth()===b.getUTCMonth()?`${a.getUTCDate()}-${b.getUTCDate()} ${GS_AY[b.getUTCMonth()]}`:`${a.getUTCDate()} ${GS_AY[a.getUTCMonth()]} - ${b.getUTCDate()} ${GS_AY[b.getUTCMonth()]}`;}

// Temel ayar (Orta gibi). Kurallar bunun üstüne yazar. Sıra sabit: sunucu da aynı sırayı bilir (yaris_kural).
const GS_BASE={t:75,pat:17000,heat:1500,burn:5000,spawn:3000,seats:4,burners:2,lv:[2,4]};
const GS_RULES=[
 {id:"yagmur",n:"Yağmurlu gün",d:"Herkes sıcak çorba ister. Misafirler yağmurdan kaçmış, biraz daha sabırlı.",menu:[["b",3],["AL",3],["AL",4],["b",4]],pat:20000},
 {id:"elektrik",n:"Elektrik kesildi",d:"Tek ocak var. Tabaklar biraz daha çabuk ısınır ama sırayı iyi kur.",burners:1,heat:1100,spawn:3600,seats:3},
 {id:"bayram",n:"Bayram sabahı",d:"Herkes tatlı ister, kapı hiç durmaz.",menu:[["k",5],["s",5],["C",4],["G",4]],spawn:2400},
 {id:"aksam",n:"Sakin akşam",d:"Tabaklar yanmaz, misafirler yavaş gelir. Hızlı servise iki kat bahşiş puanı.",t:90,seats:3,spawn:4000,burn:0,quick:2},
 {id:"pazar",n:"Pazar kalabalığı",d:"Beş masa birden dolu. Misafirler sık gelir, sabırları kısa.",seats:5,spawn:2200,pat:14000},
 {id:"cay",n:"Çay saati",d:"Çay, kahve ve lokum. Çabuk ısınır, misafir sık gelir.",menu:[["F",4],["F",5],["X",3],["X",4]],heat:800,spawn:2000,pat:13000},
 {id:"elestirmen",n:"Yemek yazarı geldi",d:"Her beşinci misafir yemek yazarı (✒️): sabrı kısa, puanı üç kat.",critic:5},
 {id:"dugun",n:"Düğün sofrası",d:"Büyük tabaklar: ısınması uzun sürer, puanı yüksek.",lv:[5,6],heat:2200,pat:20000,spawn:3400},
 {id:"ogle",n:"Öğle telaşı",d:"Çarşı esnafı yemeğe koşuyor: 60 saniye, hızlı ocak.",t:60,heat:1100,spawn:2400},
 {id:"kar",n:"Kar yağdı",d:"Az misafir, uzun sabır. Seri yapana iki kat seri puanı.",spawn:4200,pat:24000,combo:2},
 {id:"soba",n:"Soba harlı yanıyor",d:"Ocak çok sıcak: tabak çabuk ısınır, çabuk da yanar.",heat:900,burn:2200},
 {id:"balik",n:"Balıkçılar döndü",d:"Bugün tezgâhta sadece balık var.",menu:[["D",2],["V",2],["V",3],["V",4]]}];
const gsRuleOf=n=>GS_RULES[(((n-GS_DAY0)%GS_RULES.length)+GS_RULES.length)%GS_RULES.length];
// Puan: (10 + 4×seviye) + hızlı servis (%50, kurala göre ×2) + seri (en çok 10, kurala göre ×2); yemek yazarı ×3. Lira/yenileme etkisi yok.
function gsPoints(R,l,quick,combo,critic){const base=10+4*l,qb=quick?base*.5*(R.quick||1):0,cb=Math.min(10,2*Math.max(0,combo-1))*(R.combo||1);return Math.round((base+qb+cb)*(critic?3:1));}
const gsMaxLv=R=>R.menu?Math.max(...R.menu.map(x=>x[1])):(R.lv||GS_BASE.lv)[1];
const gsMaxPS=R=>gsPoints(R,gsMaxLv(R),true,99,!!R.critic); // sunucudaki servis başı üst sınırla aynı

function gsRng(seed){let a=(seed*2654435761)>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
// Günün tam planı: kural, ayarlar, menü, misafir sırası (geliş zamanı, yemek, kişi, sabır, masa tercihi). Herkeste aynı.
function gsPlan(n){n=n==null?gsDayNum():n;const R=gsRuleOf(n),r=gsRng(n*7+13),D=Object.assign({},GS_BASE);
  ["t","pat","heat","burn","spawn","seats","burners","lv"].forEach(k=>{if(R[k]!=null)D[k]=R[k];});D.n=R.n;D.mult=1;
  let menu=R.menu?R.menu.filter(([c,l])=>CH[c]&&CH[c].items.length>=l):[];
  if(menu.length<2){menu=[];const pool=[];for(let c=1;c<=10;c++)(CHAINS[c]||[]).forEach(k=>{if(CH[k])pool.push(k);});
    while(menu.length<4&&pool.length){const k=pool.splice(Math.floor(r()*pool.length),1)[0];const l=Math.min(CH[k].items.length,D.lv[0]+Math.floor(r()*(D.lv[1]-D.lv[0]+1)));menu.push([k,l]);}}
  const ppl=["nuri","elif","hasan","aynur","torun","kebapci","cirak","nine"].filter(k=>PEOPLE[k]&&!PEOPLE[k].pet);
  const sched=[];let at=600;const cnt={};
  for(let i=0;i<140;i++){const a=r(),b=r(),c=r(),d=r();const seats=[];for(let s=0;s<D.seats;s++)seats.push(s);for(let s=seats.length-1;s>0;s--){const j=Math.floor(r()*(s+1));[seats[s],seats[j]]=[seats[j],seats[s]];}
    if(i)at+=D.spawn*(0.75+d*0.5);const [cc,ll]=menu[Math.floor(a*menu.length)];cnt[cc+ll]=(cnt[cc+ll]||0)+1;
    sched.push({at:Math.round(at),c:cc,l:ll,p:ppl.length?ppl[Math.floor(b*ppl.length)]:null,patF:0.9+c*0.25,critic:!!R.critic&&i%R.critic===R.critic-1,seats});}
  const stock=menu.map(([c,l])=>({c,l,n:(cnt[c+l]||0)+3}));
  return {n,day:gsDayStr(n),rule:R,D,menu,sched,stock,ppl};}

// kayıt alanları
function GSM(){const m=MG();if(!m.gs||typeof m.gs!=="object"||Array.isArray(m.gs))m.gs={};const g=m.gs;
  if(typeof g.d!=="string")g.d="";if(!Number.isFinite(g.rek))g.rek=0;if(g.score!=null&&!Number.isFinite(g.score))g.score=null;return g;}
function YARM(){const m=MG();if(!m.yar||typeof m.yar!=="object"||Array.isArray(m.yar))m.yar={};const y=m.yar;
  if(typeof y.tk!=="string"||!/^[A-Za-z0-9]{24}$/.test(y.tk)){const A="ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789",r=new Uint8Array(24);
    try{crypto.getRandomValues(r);}catch(e){for(let i=0;i<24;i++)r[i]=Math.random()*256|0;}y.tk=[...r].map(x=>A[x%A.length]).join("");}
  if(y.g&&!(typeof y.g.code==="string"&&/^[A-Z2-9]{6}$/.test(y.g.code)&&typeof y.g.nick==="string"))delete y.g;return y;}
const gsRankedLeft=()=>GSM().d!==gsDayStr(gsDayNum());
const gsNickOk=s=>/^[0-9A-Za-zÇĞİÖŞÜçğıöşü][0-9A-Za-zÇĞİÖŞÜçğıöşü ._-]{0,14}[0-9A-Za-zÇĞİÖŞÜçğıöşü._-]$/.test(s||"");
const gsEsc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

// ---------- sunucu (Supabase RPC). Önizlemede sahte, cihaz içi tablo kullanılır (gerçek tabloya dokunmaz).
async function yarRpc(fn,args){if(SV_PREVIEW||window.__YARMOCK)return yarMock(fn,args);
  if(typeof navigator!=="undefined"&&navigator.onLine===false)throw new Error("offline");
  const r=await sbRpc(fn,args);if(!r.ok)throw new Error("http "+r.status);return r.json();}
function yarMock(fn,a){const K="dedemin-yaris-onizleme";let db;try{db=JSON.parse(localStorage.getItem(K))||{};}catch(e){db={};}db.g=db.g||{};db.m=db.m||{};db.s=db.s||{};
  const put=()=>localStorage.setItem(K,JSON.stringify(db)),today=gsDayNum(),A="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";let out;
  const fakes=code=>{[["Ayşe (örnek)",.9],["Kerem (örnek)",.7],["Nine (örnek)",.45]].forEach(([nk,f],i)=>{const t="ornek"+i+code;db.m[code][t]=nk;db.s[t]=db.s[t]||{};
    for(let d=gsMonday(today);d<today;d++)db.s[t][gsDayStr(d)]={sc:Math.round(f*(500+((d*37+i*91)%400)))};});};
  if(fn==="yaris_grup_kur"){let code="";for(let i=0;i<6;i++)code+=A[Math.random()*32|0];db.g[code]=1;db.m[code]={[a.p_token]:a.p_nick};fakes(code);out={ok:true,code};}
  else if(fn==="yaris_katil"){if(!db.g[a.p_code])out={ok:false,reason:"kod"};else{db.m[a.p_code][a.p_token]=a.p_nick;out={ok:true,code:a.p_code};}}
  else if(fn==="yaris_skor_gonder"){db.s[a.p_token]=db.s[a.p_token]||{};if(db.s[a.p_token][a.p_day])out={ok:false,reason:"tekrar"};else{db.s[a.p_token][a.p_day]={sc:a.p_score};out={ok:true};}}
  else if(fn==="yaris_tablo"){const mem=db.m[a.p_code];if(!mem)out={ok:false,reason:"kod"};else{const w0=gsDayNum(Date.UTC(+a.p_week.slice(0,4),+a.p_week.slice(5,7)-1,+a.p_week.slice(8,10),12));
    const rows=Object.entries(mem).map(([t,nk])=>{let tot=0,days=0,tod=null;for(let d=w0;d<w0+7;d++){const x=(db.s[t]||{})[gsDayStr(d)];if(x){tot+=x.sc;days++;if(d===today)tod=x.sc;}}return {nick:nk,total:tot,days,today:tod,me:t===a.p_token};});
    rows.sort((x,y)=>y.total-x.total||x.nick.localeCompare(y.nick,"tr"));out={ok:true,rows};}}
  put();return Promise.resolve(out);}

// ---------- günlük skor gönderme (internet yoksa sonra tekrar dener)
let GS_SENDING=false;
async function gsSubmit(){const Y=GSM();if(GS_SENDING||Y.score==null||Y.sent)return;const n=gsDayNum(),d=Y.d;
  if(d!==gsDayStr(n)&&d!==gsDayStr(n-1)){Y.sent=-1;save();return;}
  GS_SENDING=true;try{const r=await yarRpc("yaris_skor_gonder",{p_token:YARM().tk,p_day:d,p_rule:Y.rule||gsRuleOf(n).id,p_score:Y.score,p_served:Y.served||0,p_build:String(window.__BUILD||"")});
    if(r&&r.ok)Y.sent=1;else if(r&&r.reason==="tekrar")Y.sent=1;else if(r&&r.reason)Y.sent=-2,Y.why=r.reason;save();}
  catch(e){}finally{GS_SENDING=false;gsRefreshState();}}
const gsSentTxt=Y=>Y.sent===1?"Haftalık tabloya gönderildi ✓":Y.sent===-1?"Gönderilemedi: gün geçti.":Y.sent===-2?"Sunucu bu skoru kabul etmedi.":"Gönderilmeyi bekliyor (internet gelince gider).";
function gsRefreshState(){const el=document.getElementById("gsState");if(el)el.textContent=gsSentTxt(GSM());const e2=document.getElementById("gsEndState");if(e2)e2.textContent=gsSentTxt(GSM());if(document.getElementById("gsBoard"))gsLoadBoard();}

// ---------- lokanta ekranındaki kartlar
function gsCardHTML(){const P=gsPlan(),Y=GSM(),y=YARM(),left=gsRankedLeft(),R=P.rule,D=P.D;
  const menu=P.menu.map(([c,l])=>`<span class="gsdish" title="${gsEsc(nm(c,l))}"><span class="pi">${ART[c+l]||""}</span><small>${gsEsc(nm(c,l))}</small></span>`).join("");
  const done=Y.d===P.day;
  return `<div class="svcard gs"><h4>📅 Günün servisi · ${gsEsc(R.n)}</h4><p>${gsEsc(R.d)}</p>
   <div class="gsmenu">${menu}</div><div class="gsmeta">${D.t} sn · ${D.seats} masa · ${D.burners} ocak · herkes için aynı menü ve misafir sırası</div>
   ${left?`<button class="svgo" type="button" id="gsGo">Yarışa başla<small>Günde 1 hak · tezgâhın harcanmaz · yenilemeler sayılmaz</small></button>`
     :`<div class="gsdone">${Y.score!=null?`Bugünkü skorun: <b>${Y.score}</b> puan<br><small id="gsState">${gsSentTxt(Y)}</small>`:`Bugünkü yarış hakkını kullandın (servis yarıda kaldı).`}</div>
       <button class="svbtn2" type="button" id="gsPr" style="width:100%">Alıştırma yap<small style="display:block;font-weight:500;opacity:.8">Tabloya sayılmaz · yarın yeni kural</small></button>`}
   ${Y.rek?`<div class="gsmeta">Günün servisi rekorun: <b>${Y.rek}</b> puan</div>`:""}</div>
   <div class="svcard gs"><h4>🏆 Haftalık yarış${y.g?` · ${gsEsc(y.g.code.slice(0,3)+"-"+y.g.code.slice(3))}`:""}</h4>
   ${y.g?`<div class="gsmeta">Hafta: ${gsWeekLabel(P.n)} · Pazartesi sıfırlanır · Takma adın: <b>${gsEsc(y.g.nick)}</b></div><div class="gsboard" id="gsBoard"><small>Tablo yükleniyor…</small></div>
     <div class="gsbtns"><button class="svbtn2" type="button" id="gsCopy">Kodu kopyala</button><button class="svbtn2" type="button" id="gsRef">Yenile</button><button class="svbtn2" type="button" id="gsNick">Takma ad</button><button class="svbtn2" type="button" id="gsSw">Grup değiştir</button></div>`
    :`<p>Arkadaşlarınla her hafta yarış: günlük skorlar Pazartesi'den Pazar'a toplanır. Gerçek adın istenmez, takma ad yeter.</p>
     <div class="gsbtns"><button class="svbtn2" type="button" id="gsNew">Grup kur</button><button class="svbtn2" type="button" id="gsJoin">Koda katıl</button></div>`}</div>`;}
function gsBind(){const on=(id,f)=>{const b=document.getElementById(id);if(b)b.onclick=f;};
  on("gsGo",()=>gsStart(true));on("gsPr",()=>gsStart(false));on("gsNew",()=>gsForm("kur"));on("gsJoin",()=>gsForm("katil"));on("gsSw",()=>gsForm("katil"));on("gsNick",()=>gsForm("ad"));
  on("gsRef",gsLoadBoard);on("gsCopy",()=>{const c=YARM().g.code;const t=`Dedemin Lokantası haftalık yarış grup kodu: ${c.slice(0,3)}-${c.slice(3)}`;
    try{navigator.clipboard.writeText(t).then(()=>toast("Kod kopyalandı. Arkadaşına gönder!"),()=>toast("Kod: "+c));}catch(e){toast("Kod: "+c);}});
  if(document.getElementById("gsBoard"))gsLoadBoard();gsSubmit();}
async function gsLoadBoard(){const y=YARM(),el=document.getElementById("gsBoard");if(!el||!y.g)return;
  try{const r=await yarRpc("yaris_tablo",{p_token:y.tk,p_code:y.g.code,p_week:gsDayStr(gsMonday(gsDayNum()))});const el2=document.getElementById("gsBoard");if(!el2)return;
    if(!r||!r.ok){el2.innerHTML=`<small>${r&&r.reason==="kod"?"Bu grup bulunamadı. Kodu kontrol et.":"Tablo şu an alınamadı."}</small>`;return;}
    el2.innerHTML=r.rows.length?`<ol>${r.rows.map((x,i)=>`<li class="${x.me?"me":""}"><span class="rk">${i===0&&x.total>0?"🥇":i===1&&x.total>0?"🥈":i===2&&x.total>0?"🥉":i+1}</span><span class="nk">${gsEsc(x.nick)}${x.me?" (sen)":""}</span><span class="dy">${x.days}/7 gün${x.today!=null?" · bugün "+x.today:""}</span><b>${x.total}</b></li>`).join("")}</ol>`:"<small>Henüz kimse yok.</small>";}
  catch(e){const el2=document.getElementById("gsBoard");if(el2)el2.innerHTML="<small>İnternet yok gibi. Tablo bağlantı gelince görünür.</small>";}}
function gsForm(mode){const y=YARM();const nick=(y.g&&y.g.nick)||"";
  $("paper").innerHTML=`<h3>${mode==="kur"?"Yeni grup kur":mode==="katil"?"Gruba katıl":"Takma adını değiştir"}</h3>
   ${mode==="katil"?`<label class="gsl">Grup kodu<input id="gsCode" maxlength="7" autocomplete="off" autocapitalize="characters" placeholder="ABC-123"></label>`:""}
   <label class="gsl">Takma ad<input id="gsNk" maxlength="16" autocomplete="off" value="${gsEsc(nick)}" placeholder="Örnek: Lokantacı"></label>
   <div class="note small">Gerçek adını yazmana gerek yok. Tabloda sadece takma adın ve puanın görünür.</div><div class="note small" id="gsErr" style="color:#b3261e"></div>
   <button class="btn" type="button" id="gsOk">${mode==="kur"?"Grubu kur":mode==="katil"?"Katıl":"Kaydet"}</button><button class="btn ghost" type="button" id="gsCancel">Vazgeç</button>`;
  $("sheet").hidden=false;$("gsCancel").onclick=()=>{$("sheet").hidden=true;};
  $("gsOk").onclick=async()=>{const nk=($("gsNk").value||"").trim().replace(/\s+/g," ");const err=t=>{$("gsErr").textContent=t;SFX("no");};
    if(!gsNickOk(nk))return err("Takma ad 2-16 karakter olmalı: harf, rakam, boşluk, nokta, alt çizgi.");
    let code=mode==="katil"?($("gsCode").value||"").toUpperCase().replace(/[^A-Z2-9]/g,""):(y.g&&y.g.code);
    if(mode==="katil"&&code.length!==6)return err("Grup kodu 6 karakter olmalı (örnek ABC-123).");
    $("gsOk").disabled=true;
    try{const r=mode==="kur"?await yarRpc("yaris_grup_kur",{p_token:y.tk,p_nick:nk}):await yarRpc("yaris_katil",{p_token:y.tk,p_code:code,p_nick:nk});
      if(!r||!r.ok){$("gsOk").disabled=false;return err({kod:"Bu kodla bir grup yok.",dolu:"Bu grup dolu (en çok 30 kişi).",ad:"Bu takma ad grupta başkasında var, başka bir ad seç.",fazla:"En çok 5 gruba katılabilirsin."}[r&&r.reason]||"Olmadı, birazdan tekrar dene.");}
      y.g={code:r.code||code,nick:nk};save();$("sheet").hidden=true;SFX("claim");toast(mode==="kur"?"Grup kuruldu! Kodu arkadaşlarına gönder.":mode==="katil"?"Gruba katıldın!":"Takma ad güncellendi.");openLokHub();}
    catch(e){$("gsOk").disabled=false;err("İnternet bağlantısı yok gibi. Bağlanınca tekrar dene.");}};}

// ---------- oyun
let GS=null;
function gsStart(ranked){const P=gsPlan();if(ranked){if(!gsRankedLeft()){toast("Bugünkü yarış hakkını kullandın. Alıştırma yapabilirsin.");return;}
    const Y=GSM();Y.d=P.day;Y.rule=P.rule.id;Y.score=null;Y.served=0;Y.sent=0;delete Y.why;save();} // hak oyun başlarken kullanılır (yarıda bırakıp tekrar deneme olmasın)
  GS={ranked,plan:P};svStart("gunun",{ranked,rule:P.rule,D:P.D,stock:P.stock,sched:P.sched,day:P.day,ppl:P.ppl});}
function gsSpawn(){const g=SVG_,q=g.daily.sched[g.qi];if(!q)return false;const used=g.cust.filter(u=>!u.gone).map(u=>u.seat);
  const seat=q.seats.find(s=>s<g.seatN&&!used.includes(s));if(seat==null)return false;
  const busy=g.cust.filter(u=>!u.gone).map(u=>u.p),pl=g.daily.ppl.length?g.daily.ppl:g.ppl;let p=q.p||pl[0];
  if(busy.includes(p)){const i=pl.indexOf(p);for(let k=1;k<=pl.length;k++){const c=pl[(i+k)%pl.length];if(!busy.includes(c)){p=c;break;}}}
  g.cust.push({id:++g.uid,seat,p,c:q.c,l:q.l,pat:g.D.pat*q.patF*(q.critic?.7:1),critic:q.critic,age:0,gone:false,el:null});g.qi++;g.cool=600;svRenderCust();SFX("spawn");return true;}
function gsTick(){const g=SVG_,q=g.daily.sched[g.qi];if(!q||g.cool>0)return;const live=g.cust.filter(u=>!u.gone).length;if(q.at<=g.el||live===0)gsSpawn();}
REWARDS.register({id:"gunun",n:"Günün servisi",reward(res){return {lira:Math.round(res.score/4),xp:Math.min(40,res.served*2)};}});
function recHTML(isNew,isFirst,prev,rec,score,unit,label){
  if(isNew)return `<div class="svrec new"><b>🏆 Yeni rekor!</b> ${label}: ${rec} ${unit}${prev!=null?` <small>Önceki rekor: ${prev}</small>`:""}</div>`;
  if(isFirst)return `<div class="svrec">${label}: ${rec} ${unit} <small>İlk rekorun kaydedildi.</small></div>`;
  return rec?`<div class="svrec">${label}: ${rec} ${unit}${score<rec?` <small>Rekora ${rec-score} ${unit} kaldı.</small>`:score===rec?" <small>Rekoruna eşitledin!</small>":""}</div>`:"";}
function recBurst(){const r=document.querySelector("#svc .svrec.new");if(r){r.classList.remove("pop");void r.offsetWidth;r.classList.add("pop");}SFX("level");}
function gsEnd(g){const Y=GSM(),score=Math.round(g.pts),ranked=g.daily.ranked;let rNew=false,rFirst=false,prev=Y.rek||0,R=null;
  if(ranked){Y.score=score;Y.served=g.served;Y.sent=0;if(score>prev){if(prev>0)rNew=true;else rFirst=score>0;Y.rek=score;}R=REWARDS.grant("gunun",{score,served:g.served,stars:0});save();gsSubmit();}
  const best=g.bestCombo;
  svOpen(`<div class="svtop"><h2>${ranked?"Günün servisi bitti!":"Alıştırma bitti"}</h2><span class="svlira">${LIRA} ${MG().lira}</span><button class="svx" type="button" id="svX" aria-label="Kapat">✕</button></div>
   <div class="svres"><div class="gsrule">${gsEsc(g.daily.rule.n)} · ${g.daily.day.split("-").reverse().join(".")}</div>
   <div class="big">${score} puan</div>
   ${ranked?recHTML(rNew,rFirst,prev||null,Y.rek,score,"puan","Kişisel rekor (günün servisi)")
     :`<div class="svrec">Alıştırma tabloya sayılmaz.${Y.d===g.daily.day&&Y.score!=null?` Bugünkü yarış skorun: <b>${Y.score}</b>.`:""}${Y.rek&&score>Y.rek?` <small>Rekorunu geçtin ama alıştırmada sayılmıyor.</small>`:Y.rek?` <small>Rekorun: ${Y.rek}</small>`:""}</div>`}
   <table><tr><td>Servis</td><td>${g.served}</td></tr><tr><td>Kaçan misafir</td><td>${g.missed}</td></tr><tr><td>Hızlı servis</td><td>${g.tips}</td></tr><tr><td>En uzun seri</td><td>${best}</td></tr>${g.burnt?`<tr><td>Yanan tabak</td><td>${g.burnt}</td></tr>`:""}
   ${R?`<tr><td>Kasaya</td><td>+${R.lira} ₺</td></tr>`:""}</table>
   ${ranked?`<div class="svteaser" id="gsEndState">${gsSentTxt(Y)}</div>`:""}
   ${YARM().g?`<button class="svgo" type="button" id="gsBoardGo">Haftalık tabloya bak</button>`:`<button class="svgo" type="button" id="gsBoardGo">Arkadaşlarınla yarış<small>Grup kur ya da koda katıl</small></button>`}
   <button class="svbtn2" type="button" id="gsAgain" style="width:100%;margin-top:8px">Alıştırma yap</button>
   <button class="svbtn2" type="button" id="svHub" style="width:100%;margin-top:8px">Lokantaya dön</button></div>`);
  $("svX").onclick=svClose;$("svHub").onclick=openLokHub;$("gsAgain").onclick=()=>gsStart(false);
  $("gsBoardGo").onclick=()=>{openLokHub();setTimeout(()=>{const b=document.getElementById(YARM().g?"gsBoard":"gsNew");if(b&&b.scrollIntoView)b.scrollIntoView({block:"center",behavior:"smooth"});},60);};
  if(rNew)setTimeout(()=>{recBurst();celebrate("Yeni rekor!",`${score} puan`);},900);GS=null;}
// açılışta: bekleyen skor varsa gönder
setTimeout(()=>{try{if(MG().gs&&MG().gs.score!=null&&!MG().gs.sent)gsSubmit();}catch(e){}},5000);
if(window.__FAST&&window.__SV)Object.assign(window.__SV,{gsStart,gsPlan,gsPoints,gsMaxPS,gsRuleOf,gsDayNum,gsDayStr,gsMonday,GSM,YARM,GS_RULES,gsSubmit,gsLoadBoard,gsForm,gsNickOk,svPause});
