// ================= SERVİS SAATİ + LOKANTA YENİLEME =================
// Çekirdek döngü (tahtada birleştir) -> tezgâh (hazır yemek stoğu) -> mini oyun (servis saati) -> lira -> lokanta yenileme (meta döngü).
// Kayıt: her şey S.mg altında; eski kayıtlarda alan yoksa boş başlar. Bulut tablosu değişmez (data jsonb).
// Yeni mini oyunlar REWARDS.register({...}) ile aynı ödül motoruna bağlanır.
function MG(){
  if(!S.mg||typeof S.mg!=="object")S.mg={};const m=S.mg;m.v=1;
  if(!Number.isFinite(m.lira))m.lira=0;if(!Number.isFinite(m.liraTot))m.liraTot=0;
  if(!Array.isArray(m.tz))m.tz=[];m.tz=m.tz.filter(x=>x&&CH[x.c]&&x.l>=2&&x.l<=CH[x.c].items.length&&x.n>0).map(x=>({c:x.c,l:x.l,n:Math.floor(x.n)}));
  if(!m.reno||typeof m.reno!=="object")m.reno={};if(!m.best||typeof m.best!=="object")m.best={};
  if(!Number.isFinite(m.plays))m.plays=0;if(!Array.isArray(m.pg))m.pg=[];if(!m.diff)m.diff="kolay";if(!m.rek||typeof m.rek!=="object"||Array.isArray(m.rek))m.rek={};for(const k in m.rek)if(!Number.isFinite(m.rek[k]))delete m.rek[k];return m;}

// ---------- ödül motoru: oyunlar kaydolur, sonuç verir, motor ödülü hesaplar ve uygular
const REWARDS={games:{},
  register(def){this.games[def.id]=def;},
  perks(){const m=MG(),p={tip:0,pat:0,seats:0,burners:0,tz:0,lira:0};RENO.forEach(r=>{if(m.reno[r.id])for(const k in r.perk)p[k]+=r.perk[k];});return p;},
  grant(id,res){const d=this.games[id],m=MG();if(!d)return null;const R=d.reward(res,this.perks());
    m.lira+=R.lira||0;m.liraTot+=R.lira||0;giveRew({e:R.e||0,g:R.g||0,s:R.s||0,box:R.box||0,pack:R.pack||0});
    if(R.xp)addXP(R.xp);if(R.ev)evAdd(R.ev,null);
    const b=m.best[id]||{};b.n=(b.n||0)+1;if((res.score||0)>(b.score||0))b.score=res.score;if((res.stars||0)>(b.stars||0))b.stars=res.stars;m.best[id]=b;
    save();renderTop();renderSvc();return R;}
};
// Gemini resimleri (Semih onayladı, 16 Aralık 2026): SVIMG arayüz parçaları, RENOIMG yenileme çizimleri + maskeleri (inject.py ekler)
const SVI=k=>(typeof SVIMG!=="undefined"&&SVIMG["mk:ui_"+k])||"";
const SVICO=k=>SVI(k)?`<img class="svico" src="${SVI(k)}" alt="">`:"";
const LIRA=SVI("sikke")?`<span class="lira img" role="img" aria-label="lira"><img src="${SVI("sikke")}" alt=""></span>`:'<span class="lira">₺</span>';
(function(){try{const r=document.documentElement;["ocak","tabak"].forEach(k=>{if(SVI(k))r.style.setProperty("--svi-"+k,`url("${SVI(k)}")`);});if(SVI("ocak"))r.classList.add("svimg");}catch(e){}})();
const SV_BELL0=`<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 12a4 4 0 0 1 4 4v2c9 2 15 10 15 20v6H13v-6c0-10 6-18 15-20v-2a4 4 0 0 1 4-4z" fill="#f2c14e" stroke="#3b2414" stroke-width="3" stroke-linejoin="round"/><rect x="8" y="44" width="48" height="7" rx="3.5" fill="#c98a2e" stroke="#3b2414" stroke-width="3"/><path d="M22 30q3-6 9-8" stroke="#fff3c4" stroke-width="3.5" fill="none" stroke-linecap="round"/></svg>`;
const SV_BELL=SVI("zil")?`<img src="${SVI("zil")}" alt="">`:SV_BELL0;
const SV_TRAY=`<svg viewBox="0 0 64 64" aria-hidden="true"><ellipse cx="32" cy="42" rx="27" ry="11" fill="#d8a352" stroke="#3b2414" stroke-width="2.6"/><ellipse cx="32" cy="39" rx="21" ry="7" fill="#f2cf86"/><path d="M14 38q-1-16 18-18t18 18" fill="#e9e2d2" stroke="#3b2414" stroke-width="2.6"/><path d="M22 28q5-5 12-5" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="32" cy="18" r="3.2" fill="#c98a2e" stroke="#3b2414" stroke-width="2"/></svg>`;

// ---------- lokanta yenileme (meta döngü): her parça hem lokantayı görsel olarak canlandırır hem servise kalıcı katkı verir
const RENO=[
 {id:"isik",n:"Işık zinciri",cost:120,perk:{tip:.10},d:"Bahşişler %10 artar"},
 {id:"fener",n:"Masa fenerleri",cost:220,perk:{pat:.10},d:"Misafirler %10 daha sabırlı"},
 {id:"semaver",n:"Semaveri parlat",cost:340,perk:{burners:1},d:"Ocakta 3. göz açılır"},
 {id:"pencere",n:"Pencereleri aç",cost:480,perk:{seats:1},d:"Bir masa daha açılır"},
 {id:"kilim",n:"Kilim ser",cost:650,perk:{pat:.10},d:"Misafirler %10 daha sabırlı"},
 {id:"tezgah",n:"Tezgâhı büyüt",cost:850,perk:{tz:2},d:"Tezgâha 2 tabak daha sığar"},
 {id:"cicek",n:"Masalara çiçek",cost:1100,perk:{tip:.10},d:"Bahşişler %10 artar"},
 {id:"tabela",n:"Tabelayı yaldızla",cost:1500,perk:{seats:1,lira:.10},d:"Bir masa daha, servis kazancı +%10"}];
const renoN=()=>RENO.filter(r=>MG().reno[r.id]).length;

// ---------- kasa defteri: kısa, merak uyandıran sayfalar (mektup/sayfa ağırlıklı, diyalog yok)
const KASA=[
 {k:"acilis",t:"Kasa defteri · ilk sayfa",d:"Bursa, 1958",h:"Bugün ilk öğle servisini verdim.\nAltı masa, tek ocak, bir semaver. Kimse aç kalkmadı.\nİlk kazandığım lirayı kasaya koymadım.\nKüçük çekmeceye kilitledim.\nAnahtarı da öyle bir yere sakladım ki..."},
 {k:"ilk",t:"Kasa defteri · ikinci sayfa",d:"Bursa, 1958",h:"Ustalık tarifte değil, sıradadır.\nÖnce ısıt, sonra taşı, sonra gülümse.\nBir tabak bile soğuk gitmesin.\n\n(Sayfanın kenarında küçük bir çizim var: bir semaver ve dibinde bir anahtar.)"},
 {k:"reno1",t:"Kasa defteri · üçüncü sayfa",d:"Bursa, 1959",h:"Müşteri önce ışığa bakar, sonra yemeğe.\nAkşamları fenerleri yakınca\nçarşıdan geçen herkes bir an durur.\nDurmayan da ertesi gün gelir."},
 {k:"semaver",t:"Kasa defteri · dördüncü sayfa",d:"Bursa, 1960",h:"Semaveri parlatırken dibinde bir şey tıkırdadı.\nKüçük, pirinç bir anahtar.\nÇekmecenin üstünde dedenin yazısı var:\n“Lokanta eski hâline dönünce aç.”"},
 {k:"reno4",t:"Kasa defteri · beşinci sayfa",d:"Bursa, 1961",h:"Lokanta dolu olunca ses başka olur.\nÇatal tıkırtısı, semaverin fokurtusu, bir kahkaha.\nO sesi duyunca anlarsın:\nburası artık senin de evin."},
 {k:"son",t:"Kasa defteri · son sayfa",d:"Küçük çekmece",h:"Çekmecede sararmış tek bir lira var.\nAltında dedenin son notu:\n“İlk müşterim İsmail'di.\nBu lira onun parasıdır.\nHâlâ gelirse çorbası benden.”"}];
const KASA_REQ={acilis:()=>svUnlocked(),ilk:()=>MG().plays>=1,reno1:()=>renoN()>=1,semaver:()=>!!MG().reno.semaver,reno4:()=>renoN()>=4,son:()=>renoN()>=RENO.length};
const kasaNext=()=>{const m=MG();return KASA.find(p=>!m.pg.includes(p.k)&&KASA_REQ[p.k]());};
const kasaHint=(skip)=>{const m=MG();const p=KASA.find(q=>!m.pg.includes(q.k)&&q.k!==skip);if(!p)return "";
  return {acilis:"",ilk:"İlk servisten sonra defterde yeni bir sayfa açılacak.",reno1:"Lokantada ilk yenilemeyi yapınca bir sayfa daha çıkacak.",semaver:"Semaveri parlatınca dibinde bir şey bulabilirsin.",reno4:"Dört yenilemeden sonra yeni sayfa.",son:"Bütün yenilemeler bitince küçük çekmece açılacak."}[p.k]||"";};
function openKasa(p,after){const m=MG();
  $("paper").innerHTML=`<div class="phead"><img src="${FACES.dede}" alt=""><div><div class="date">${p.d}</div><div class="pwho">${p.t}</div></div></div><div class="hand">${dedeFix(p.h)}</div>
   ${p.k==="son"?`${SVI("cekmece")?`<img class="svdrw" src="${SVI("cekmece")}" alt="">`:""}<div class="note">Çekmecedeki lira kesene girdi: <b>+5 🪙</b></div>`:""}${p.k==="son"?"":`<div class="note small">${kasaHint(p.k)}</div>`}<button class="btn" type="button" id="kasaOk">Defteri kapat</button>`;
  $("sheet").hidden=false;SFX("page");$("kasaOk").onclick=()=>{const m=MG();if(!m.pg.includes(p.k))m.pg.push(p.k);
    if(p.k==="son"&&!m.sonOdul){m.sonOdul=1;S.gold=(S.gold||0)+5;}
    save();$("sheet").hidden=true;renderTop();renderSvc();if(after)after();};}
function openKasaList(){const m=MG();
  $("paper").innerHTML=`<h3>${SVICO("defter")}Kasa defteri</h3><div class="note">Lokantanın eski kasasından çıkan defter. ${m.pg.length}/${KASA.length} sayfa okundu.</div>
   <div class="pages">${KASA.map(p=>m.pg.includes(p.k)?`<button type="button" data-k="${p.k}">${p.t}<span>${p.d}</span></button>`:`<button type="button" class="locked" disabled>${SVICO("anahtar")}Açılmamış sayfa<span>Sırası gelince</span></button>`).join("")}</div>
   <div class="note small">${kasaHint()}</div><button class="btn" type="button" id="kasaBack">Kapat</button>`;
  $("sheet").hidden=false;$("kasaBack").onclick=()=>{$("sheet").hidden=true;};
  $("paper").querySelectorAll("[data-k]").forEach(b=>b.onclick=()=>openKasa(KASA.find(p=>p.k===b.dataset.k),openKasaList));}

// ---------- açılma ve tezgâh
const svUnlocked=()=>!!S.seenIntro&&(S.chapter>=2||S.restored>=2);
const tzMax=()=>6+REWARDS.perks().tz;
const tzPortions=()=>MG().tz.reduce((a,x)=>a+x.n,0);
function tzPut(i){const m=MG();if(i==null||i<0||!S.board[i]){toast("Önce tezgâha koymak istediğin yemeğe dokun, sonra Tezgâh'a bas.");return false;}
  const x=S.board[i];if(x.g||x.x||x.lk||!x.c){toast(x.lk?"Tozlu eşya tezgâha konmaz.":"Tezgâha sadece yemek konur.");SFX("no");return false;}
  if(x.l<2){toast(`Çiğ ${nm(x.c,x.l)} servis edilmez. En az 2. seviye yemek koy.`);SFX("no");return false;}
  let st=m.tz.find(y=>y.c===x.c&&y.l===x.l);
  if(!st){if(m.tz.length>=tzMax()){toast(`Tezgâh dolu (${tzMax()} çeşit). Servis saatinde boşalt!`);SFX("no");return false;}st={c:x.c,l:x.l,n:0};m.tz.push(st);}
  st.n+=x.l;S.board[i]=null;if(i===sel)sel=-1;$("info").textContent="";SFX("serve");
  const b=$("tzBtn");if(b){b.classList.remove("bump");void b.offsetWidth;b.classList.add("bump");}
  toast(`${nm(x.c,x.l)} tezgâhta: ${x.l} porsiyon`);save();renderBoard();renderSvc();return true;}
function giftTz(){const m=MG();if(m.gift||m.tz.length)return;m.gift=1;
  (CHAINS[S.chapter]||[]).slice(0,3).forEach(c=>{if(CH[c]){const l=Math.min(3,CH[c].items.length);m.tz.push({c,l,n:l});}});save();}
function renderSvc(){
  const on=svUnlocked(),m=MG();
  const p=$("svPill");if(p){p.hidden=!on;if(on){p.querySelector("small").innerHTML=`${LIRA} ${m.lira}`;p.classList.toggle("hot",!!kasaNext()||(tzPortions()>0&&!m.plays));}}
  const b=$("tzBtn");if(b){b.hidden=!on;if(on){if(!$("tzImg").firstChild)$("tzImg").innerHTML=SV_TRAY;$("tzN").textContent=`${tzPortions()}`;}}
  if(on)svCoach();
}
// özellik açıldıktan sonra ana ekranda bir kez: düğmeyi parmakla gösteren kısa ipucu (m.tipPill)
function svCoach(){const m=MG(),p=$("svPill");if(!p||p.hidden||m.tipPill||m.plays||!m.pg.includes("acilis"))return;
  if(VIEW!=="home"||SVG_||(svEl()&&!svEl().hidden)||!$("sheet").hidden||!$("dlg").hidden||($("tutTip")&&!$("tutTip").hidden)||document.querySelector(".celeb:not([hidden])"))return;
  m.tipPill=1;save();
  const c=document.createElement("div");c.className="svcoach";c.setAttribute("role","note");
  c.innerHTML=`<span class="fing" aria-hidden="true">👆</span><div class="cb"><b>Yeni: Servis saati!</b> Buraya dokun, dedenin lokantasında misafir ağırla.</div>`;
  p.parentElement.appendChild(c);p.classList.add("coach");
  const off=()=>{c.remove();p.classList.remove("coach");document.removeEventListener("pointerdown",off,true);};
  setTimeout(()=>document.addEventListener("pointerdown",off,true),400);setTimeout(off,10000);}

// ---------- sahne: dedenin lokantası (hatıralar + yenilemeler)
function svBaseSVG(id){const n=lokCount();
  const ms=LOKIMG.m.slice(0,n).map(u=>`<image href="${u}" x="0" y="0" width="1200" height="900" preserveAspectRatio="none"/>`).join("");
  // yenileme: k. çizim (1..k hepsini içerir), yalnız yenilenen yerler maskeyle açılır; raflardaki hatıralar korunur
  const k=renoN(),ri=RENOIMG["mk:ri"+k],rm=RENOIMG["mk:rm"+k],rn=!!(k&&ri&&rm);
  return `<svg class="base" viewBox="0 0 1200 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="1200" height="900">${n>=20?'<rect width="1200" height="900" fill="#fff"/>':ms}</mask>${rn?`<mask id="${id}r" maskUnits="userSpaceOnUse" x="0" y="0" width="1200" height="900"><image href="${rm}" x="0" y="0" width="1200" height="900" preserveAspectRatio="none"/></mask>`:""}</defs>
   <image href="${LOKIMG.b}" x="0" y="0" width="1200" height="900"/>${n?`<image href="${LOKIMG.a}" x="0" y="0" width="1200" height="900" mask="url(#${id})"/>`:""}${rn?`<image href="${ri}" x="0" y="0" width="1200" height="900" mask="url(#${id}r)"/>`:""}</svg>`;}
function svFxSVG(){const R=MG().reno,o=[],IMG=!!RENOIMG["mk:ri1"];const g=(x,y,r,c,op)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="url(#svg${c||"w"})" opacity="${op||1}"/>`;
  const defs=`<defs><radialGradient id="svgw"><stop offset="0" stop-color="#fff1b8" stop-opacity=".95"/><stop offset=".35" stop-color="#ffc35c" stop-opacity=".55"/><stop offset="1" stop-color="#ff9a2a" stop-opacity="0"/></radialGradient>
   <linearGradient id="svlg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6c8"/><stop offset=".55" stop-color="#ffc857"/><stop offset="1" stop-color="#f39a2e"/></linearGradient>
   <radialGradient id="svgs"><stop offset="0" stop-color="#fff" stop-opacity=".7"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
   <linearGradient id="svbm" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe7b0" stop-opacity=".55"/><stop offset="1" stop-color="#ffe7b0" stop-opacity="0"/></linearGradient>
   <pattern id="svkil" width="60" height="60" patternUnits="userSpaceOnUse"><rect width="60" height="60" fill="#a8321f"/><path d="M30 6l18 24-18 24-18-24z" fill="#e6a23a"/><path d="M30 16l10 14-10 14-10-14z" fill="#2f4f7a"/><path d="M0 0l8 8M60 0l-8 8M0 60l8-8M60 60l-8-8" stroke="#f3e2c0" stroke-width="3"/></pattern></defs>`;
  if(R.kilim&&!IMG)o.push(`<g opacity=".92" style="mix-blend-mode:multiply"><path d="M330 890L520 700H1040L1200 860V900H330Z" fill="url(#svkil)"/><path d="M330 890L520 700H1040L1200 860" fill="none" stroke="#f3e2c0" stroke-width="10" stroke-dasharray="4 9"/></g>`);
  if(R.pencere){if(!IMG)o.push(`<g class="beam"><path d="M1000 90L1200 60L1200 520L640 900L420 900Z" fill="url(#svbm)" opacity=".5"/><path d="M1060 120L1200 110L1200 430L820 900L700 900Z" fill="url(#svbm)" opacity=".45"/></g>`);
    for(let k=0;k<12;k++)o.push(`<circle class="mote" cx="${880+(k*53)%300}" cy="${260+(k*97)%420}" r="${2+k%3}" fill="#fff4cf" style="animation-delay:${-k*0.8}s"/>`);}
  if(R.isik&&IMG)[[45,70],[205,135],[430,165],[685,160],[860,155],[1045,45]].forEach(([x,y],k)=>o.push(`<g class="twk" style="animation-delay:${-k*0.53}s">${g(x,y,30,"w",.7)}</g>`));
  if(R.isik&&!IMG){const pts=[];for(const [x0,y0,x1,y1,sag] of [[0,20,250,110,50],[330,120,900,120,40],[900,120,1200,20,40]]){for(let k=0;k<=12;k++){const t=k/12,x=x0+(x1-x0)*t,y=y0+(y1-y0)*t+Math.sin(Math.PI*t)*sag;pts.push([x,y]);}}
    o.push(`<path d="${pts.map((p,i)=>(i%13?"L":"M")+p[0].toFixed(0)+" "+p[1].toFixed(0)).join("")}" stroke="#3b2414" stroke-width="2" fill="none" opacity=".6"/>`);
    pts.forEach((p,i)=>o.push(`<g class="twk" style="animation-delay:${-(i%7)*0.37}s">${g(p[0],p[1]+6,22,"w",.9)}<circle cx="${p[0]}" cy="${p[1]+6}" r="5" fill="#fff4c4"/></g>`));}
  // masa fenerleri: pirinç çerçeve, içi yanan amber cam (eskiden koyu kutu gibi görünüyordu)
  if(R.fener&&IMG)[[608,478],[940,512],[712,612],[1135,742]].forEach(([x,y],k)=>o.push(`<g class="twk" style="animation-delay:${-k*0.4}s">${g(x,y,85,"w",.75)}</g>`));
  if(R.fener&&!IMG)[[600,488],[945,520],[720,640]].forEach(([x,y],k)=>o.push(`${g(x,y-34,105,"w",.95)}<g class="fnr"><path d="M${x-9} ${y-66}q9-16 18 0" stroke="#b07a26" stroke-width="3.5" fill="none"/>
   <path d="M${x-17} ${y-52}L${x} ${y-68}L${x+17} ${y-52}Z" fill="#e0a83c" stroke="#8a5a16" stroke-width="2.5" stroke-linejoin="round"/>
   <rect x="${x-13}" y="${y-52}" width="26" height="40" rx="5" fill="url(#svlg)" stroke="#b07a26" stroke-width="3"/><path d="M${x} ${y-52}v40" stroke="#c8902e" stroke-width="1.6" opacity=".55"/>
   <path class="flame" style="animation-delay:${-k*.3}s" d="M${x} ${y-44}q9 11 0 22q-9-11 0-22z" fill="#fffbe6"/>
   <rect x="${x-18}" y="${y-14}" width="36" height="8" rx="3.5" fill="#e0a83c" stroke="#8a5a16" stroke-width="2.5"/></g>`));
  if(R.semaver&&IMG){o.push(g(315,455,85,"w",.45)+`<path class="glint" d="M296 430l7 -16 7 16 16 7 -16 7 -7 16 -7 -16 -16 -7z" fill="#fff8dc"/>`);
    for(let k=0;k<4;k++)o.push(`<circle class="steam" cx="${308+k*6}" cy="375" r="${14+k*4}" fill="url(#svgs)" style="animation-delay:${-k*0.8}s"/>`);}
  if(R.semaver&&!IMG){o.push(g(318,450,90,"w",.55)+`<path class="glint" d="M300 420l8 -18 8 18 18 8 -18 8 -8 18 -8 -18 -18 -8z" fill="#fff8dc"/>`);
    for(let k=0;k<4;k++)o.push(`<circle class="steam" cx="${305+k*7}" cy="360" r="${16+k*4}" fill="url(#svgs)" style="animation-delay:${-k*0.8}s"/>`);}
  if(R.tezgah)o.push(`<g class="glint" style="animation-delay:-1.5s"><path d="M150 575l6-14 6 14 14 6-14 6-6 14-6-14-14-6z" fill="#fff8dc"/></g><g class="glint" style="animation-delay:-3s"><path d="M380 495l5-12 5 12 12 5-12 5-5 12-5-12-12-5z" fill="#fff8dc"/></g>${g(250,560,140,"w",.35)}`);
  if(R.cicek&&!IMG){const u=GIMG["name:Çiçek"];[[600,470],[975,505],[730,600]].forEach(([x,y])=>o.push(u?`<image href="${u}" x="${x-38}" y="${y-62}" width="76" height="76"/>`:`<circle cx="${x}" cy="${y-24}" r="16" fill="#e2492f"/>`));}
  if(R.tabela&&IMG){const nm=DN().toLocaleUpperCase("tr-TR").replace(/[<&]/g,""),fs=nm.length>9?10:nm.length>6?12:14;
    o.push(`<g font-family="Georgia,serif" text-anchor="middle" fill="#ffd77a" stroke="#2a1608" stroke-width="2.4" paint-order="stroke" font-weight="700"><text x="190" y="${327}" font-size="${fs}">${nm}</text><text x="190" y="345" font-size="9.5">USTA LOKANTASI</text><text x="190" y="361" font-size="9.5">1958</text></g>`);}
  if(R.tabela&&!IMG){const nmS=`${DN().toLocaleUpperCase("tr-TR")} USTA`;o.push(`<g transform="translate(18 150) rotate(-2)"><path d="M10 0h200v14h-200z" fill="#3b2414"/><rect x="0" y="10" width="220" height="74" rx="10" fill="#5a3418" stroke="#2a1608" stroke-width="5"/><rect x="10" y="20" width="200" height="54" rx="6" fill="none" stroke="#e8b84a" stroke-width="3"/>
   <text x="110" y="45" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="${nmS.length>12?17:20}" fill="#ffd77a">${nmS.replace(/[<&]/g,"")}</text><text x="110" y="66" text-anchor="middle" font-family="Georgia,serif" font-size="15" fill="#ffd77a">LOKANTASI · 1958</text></g>`);}
  return `<svg viewBox="0 0 1200 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${defs}${o.join("")}</svg>`;}
function svScene(id){const k=renoN();const f=`brightness(${(.97+k*.012).toFixed(3)}) saturate(${(1.02+k*.02).toFixed(2)}) sepia(${(.06-k*.006).toFixed(3)})`;
  return `<div class="svscene" id="${id}">${svBaseSVG(id+"m")}<div class="fx">${svFxSVG()}</div><div class="svvig"></div></div>`.replace('class="base"',`class="base" style="filter:${f}"`);}

// ---------- servis saati oyunu
// Zorluk: süre kısalır, misafir sık gelir, sabır azalır, tabak çabuk yanar; karşılığında tabak başına kazanç artar.
// Denge ölçümü: dev/servis/test/denge.js (dolu tezgâhta ortalama oyuncu: Kolay ~400, Orta ~500, Usta ~620 lira; 16 Ara 2026, Semih)
const SV_DIFF={kolay:{n:"Kolay",t:90,pat:24000,heat:1500,burn:0,spawn:4300,seats:3,mult:1.2,d:"90 sn · sakin tempo"},
  orta:{n:"Orta",t:75,pat:17000,heat:1500,burn:5000,spawn:3000,seats:4,mult:2.0,d:"75 sn · tabak yanabilir · kazanç daha yüksek"},
  usta:{n:"Usta",t:60,pat:13000,heat:1500,burn:3500,spawn:2200,seats:5,mult:3.3,d:"60 sn · hızlı ve yakıcı · en yüksek kazanç"}};
const SV_ECO={base:2,lv:1.6,quick:.5,combo:4}; // tabak başı: (base + lv×seviye) × zorluk çarpanı
const SV_SEATS=[[350,560],[600,470],[900,560],[500,770],[720,810]];
let SVG_=null; // çalışan oyun
const svEl=()=>$("svc");
function svOpen(html){let el=svEl();if(!el){el=document.createElement("div");el.id="svc";document.body.appendChild(el);}el.innerHTML=`<div class="svin">${html}</div>`;el.hidden=false;document.body.style.overflow="hidden";return el;}
function svClose(){const el=svEl();if(el){el.hidden=true;el.innerHTML="";}document.body.style.overflow="";SVG_=null;renderSvc();renderTop();}
function svPeople(){const out=[];for(let c=1;c<=Math.min(S.chapter,MAXCH);c++)(CHAPTERS[c]&&CHAPTERS[c].people||[]).forEach(k=>{const P=PEOPLE[k];if(P&&!P.pet&&P.img&&!out.includes(k))out.push(k);});
  return out.length?out:Object.keys(PEOPLE).filter(k=>!PEOPLE[k].pet).slice(0,6);}
const dishArt=x=>ART[x.c+x.l]||"";

function openLokHub(){if(!svUnlocked()){toast("Servis saati, Bursa dükkânında biraz ilerleyince açılır.");return;}
  const m=MG();const nx=kasaNext();if(nx){openKasa(nx,openLokHub);return;}
  if(!m.tz.length&&!m.plays)giftTz();
  const P=REWARDS.perks(),D=m.diff,own=renoN(),next=RENO.find(r=>!m.reno[r.id]);
  const tzH=m.tz.length?m.tz.map(x=>`<span class="stk" style="cursor:default;width:58px"><span class="pi">${dishArt(x)}</span><b>${x.n}</b><small>${nm(x.c,x.l)}</small></span>`).join(""):`<p style="margin:0">Tezgâh boş. Tahtada 2. seviye ve üstü yemekleri <b>Tezgâh</b> düğmesine sürükle ya da yemeğe dokunup Tezgâh'a bas. Yemek ne kadar ilerideyse o kadar porsiyon eder.</p>`;
  svOpen(`<div class="svtop"><h2>${(()=>{const n=DN();return n+"'"+trSuf(n,"in");})()} Lokantası</h2><span class="svlira">${LIRA} <span id="svLira">${m.lira}</span></span><button class="svx" type="button" id="svX" aria-label="Kapat">✕</button></div>
   ${svScene("svHubScene")}
   ${gsCardHTML()}
   <div class="svcard"><h4>${SVICO("zil")||"🛎"} Servis saati</h4><p>Tezgâhtaki yemekleri ocakta ısıt, misafir soğumadan yetiştir. Kazandığın lira lokantayı yeniler.</p>
    <div class="diffs">${Object.entries(SV_DIFF).map(([k,v])=>`<button type="button" class="dif${k===D?" on":""}" data-d="${k}">${v.n}<small>${v.d}</small></button>`).join("")}</div>
    <div class="svlbl">Tezgâh · ${tzPortions()} porsiyon · ${m.tz.length}/${tzMax()} çeşit</div><div class="tray">${tzH}</div>
    <button class="svgo" type="button" id="svStart" ${tzPortions()?"":"disabled"}>Servisi başlat<small>${tzPortions()?`${Math.min(SV_DIFF[D].seats,3+P.seats)} masa · ${2+P.burners} ocak`:"Önce tezgâha yemek koy"}</small></button>
    ${tzPortions()?"":`<button class="svbtn2" type="button" id="svToBoard" style="width:100%;margin-top:8px">Tahtaya git, yemek hazırla</button>`}</div>
   <div class="svcard"><h4>🔨 Lokantayı yenile · ${own}/${RENO.length}</h4><div class="svbar"><i style="width:${own/RENO.length*100}%"></i></div>
    <div class="reno">${RENO.map(r=>{const o=m.reno[r.id],can=!o&&m.lira>=r.cost,lk=!o&&r!==next;return `<button type="button" class="rn${o?" own":can&&!lk?" can":""}${lk?" lock":""}" data-r="${r.id}"><b>${r.n}</b><small>${r.d}</small><span class="cost">${o?"✓ Yenilendi":LIRA+" "+r.cost}</span></button>`;}).join("")}</div>
    <p style="margin-top:8px">${next?`Sıradaki: <b>${next.n}</b>. Yenilemeler sırayla yapılır.`:"Lokanta eski hâline döndü!"}</p></div>
   <div class="svcard"><h4>${SVICO("defter")||"📒"} Kasa defteri · ${m.pg.length}/${KASA.length}</h4><p>${kasaHint()||"Bütün sayfalar okundu."}</p><button class="svbtn2" type="button" id="svKasa">Defteri aç</button>
    <h4 style="margin-top:12px">🪙 Kasadan harca</h4><p>Lirayı tahtada da kullanabilirsin.</p>
    <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="svbtn2" type="button" id="svEx1">${LIRA} 60 → 15 ⚡</button><button class="svbtn2" type="button" id="svEx2">${LIRA} 200 → 1 🪙</button></div></div>
   ${SV_PREVIEW?`<div class="svtest">Önizleme test düğmeleri (yalnızca önizlemede): <button class="svbtn2" type="button" id="svT1">+300 ₺</button><button class="svbtn2" type="button" id="svT2">Tezgâha tabak</button><button class="svbtn2" type="button" id="svT3">Yenilemeleri sıfırla</button></div>`:""}`);
  $("svX").onclick=svClose;
  svEl().querySelectorAll(".dif").forEach(b=>b.onclick=()=>{m.diff=b.dataset.d;save();SFX("page");openLokHub();});
  $("svStart").onclick=()=>svStart(m.diff);
  if($("svToBoard"))$("svToBoard").onclick=()=>{svClose();setView("board");};
  $("svKasa").onclick=openKasaList;gsBind();
  const ex=(cost,R,t)=>{if(m.lira<cost){toast(`${cost} lira gerekli. Servis saatinde kazanılır.`);SFX("no");return;}m.lira-=cost;giveRew(R);SFX("claim");save();renderTop();toast(t);openLokHub();};
  $("svEx1").onclick=()=>ex(60,{e:15},"+15 ⚡ enerji");$("svEx2").onclick=()=>ex(200,{g:1},"+1 altın");
  svEl().querySelectorAll(".rn").forEach(b=>b.onclick=()=>{const r=RENO.find(x=>x.id===b.dataset.r);if(m.reno[r.id]){toast(`${r.n}: ${r.d}.`);return;}
    if(r!==RENO.find(x=>!m.reno[x.id])){toast("Yenilemeler sırayla yapılır. Önce: "+RENO.find(x=>!m.reno[x.id]).n);return;}
    if(m.lira<r.cost){toast(`${r.n} için ${r.cost - m.lira} lira daha gerekli.`);SFX("no");return;}
    m.lira-=r.cost;m.reno[r.id]=1;save();SFX("level");celebrate(r.n+"!",r.d);openLokHub();});
  if(SV_PREVIEW){$("svT1").onclick=()=>{m.lira+=300;save();openLokHub();};$("svT2").onclick=()=>{(CHAINS[S.chapter]||[]).forEach(c=>{const l=Math.min(4,CH[c].items.length);let st=m.tz.find(y=>y.c===c&&y.l===l);if(!st){st={c,l,n:0};m.tz.push(st);}st.n+=l*2;});save();openLokHub();};$("svT3").onclick=()=>{m.reno={};m.pg=m.pg.filter(k=>k==="acilis"||k==="ilk");save();openLokHub();};}
}

function svStart(dk,daily){const m=MG(),D=daily?daily.D:(SV_DIFF[dk]||SV_DIFF.kolay),P=daily?{tip:0,pat:0,seats:0,burners:0,tz:0,lira:0}:REWARDS.perks();if(!daily&&!tzPortions())return;
  const g={dk,D,P,daily:daily||null,pts:0,el:0,cool:600,qi:0,stock:daily?daily.stock.map(x=>Object.assign({},x)):m.tz.map(x=>Object.assign({},x)),t0:0,left:D.t*1000,last:0,paused:false,over:false,
    cust:[],burn:Array.from({length:daily?D.burners:2+P.burners},()=>null),hand:null,served:0,missed:0,tips:0,combo:0,bestCombo:0,lira:0,burnt:0,nextSpawn:600,ppl:svPeople(),seatN:daily?D.seats:Math.min(D.seats,3+P.seats),uid:0,guide:!daily&&!m.rehber&&!m.liraTot};
  SVG_=g;
  svOpen(`<div class="svtop"><h2>${daily?(daily.ranked?"Günün servisi":"Alıştırma")+" · "+daily.rule.n:"Servis saati · "+D.n}</h2><span class="svlira">${daily?"":LIRA+" "}<span id="svRun">0</span>${daily?" puan":""}</span><button class="svx" type="button" id="svP" aria-label="Mola">❚❚</button></div>
   <div class="svhud">${SVI("kum")?`<img class="svhg" src="${SVI("kum")}" alt="">`:""}<div class="svtime" id="svT"><i></i></div><span class="svsec" id="svS">${D.t}</span><span class="svcombo" id="svC"></span></div>
   ${svScene("svPlay")}
   ${g.guide?`<div class="svsteps" id="svSteps"><span data-s="1"><i>1</i>Tezgâhtan seç</span><span data-s="2"><i>2</i>Ocakta ısıt</span><span data-s="3"><i>3</i>Misafire ver</span></div>`:""}
   <div class="svtip" id="svTip">${daily?daily.rule.d:"Tezgâhtan bir tabağa dokun, ocakta ısınsın. Isınınca misafire dokun."}</div>
   <div class="mutfak"><div class="svlbl">Ocak</div><div class="ocak" id="svO"></div>
   <div class="svhand" id="svH"></div>
   <div class="svlbl">Tezgâh</div><div class="tray" id="svTr"></div></div>
   ${g.guide?`<div class="svfing" id="svF" hidden aria-hidden="true">👆</div>`:""}`).firstElementChild.classList.add("play");
  $("svP").onclick=()=>svPause(true);
  svRenderBurners();svRenderTray();svRenderHand();
  SFX("level");g.last=performance.now();requestAnimationFrame(svLoop);}
function svAvail(){const g=SVG_,c={};g.stock.forEach(x=>{if(x.n>0)c[x.c+x.l]=(c[x.c+x.l]||0)+x.n;});
  g.burn.forEach(b=>{if(b&&!b.burnt){const k=b.c+b.l;c[k]=(c[k]||0)+1;}});if(g.hand){const k=g.hand.c+g.hand.l;c[k]=(c[k]||0)+1;}
  g.cust.forEach(u=>{if(!u.gone){const k=u.c+u.l;c[k]=(c[k]||0)-1;}});return c;}
function svSpawn(){const g=SVG_;if(g.daily)return gsSpawn();const used=g.cust.filter(u=>!u.gone).map(u=>u.seat);const free=[];for(let s=0;s<g.seatN;s++)if(!used.includes(s))free.push(s);if(!free.length)return;
  const av=svAvail(),keys=Object.keys(av).filter(k=>av[k]>0);if(!keys.length)return;
  const k=pick(keys),src=g.stock.find(x=>x.c+x.l===k)||g.burn.find(b=>b&&b.c+b.l===k)||g.hand;
  const busyP=g.cust.filter(u=>!u.gone).map(u=>u.p),pp=g.ppl.filter(p=>!busyP.includes(p));
  const pat=g.D.pat*(1+g.P.pat)*(0.9+Math.random()*0.25);
  g.cust.push({id:++g.uid,seat:pick(free),p:pick(pp.length?pp:g.ppl),c:src.c,l:src.l,pat,age:0,gone:false,el:null});svRenderCust();SFX("spawn");}
function svLoop(){const g=SVG_;if(!g||g.over)return;const now=performance.now();const dt=Math.max(0,Math.min(250,now-g.last));g.last=now;
  if(!g.paused){g.left-=dt;
    if(g.daily){g.el+=dt;g.cool-=dt;gsTick();}else{g.nextSpawn-=dt;const live=g.cust.filter(u=>!u.gone).length;if(g.nextSpawn<=0||live===0&&g.nextSpawn>500){svSpawn();g.nextSpawn=g.D.spawn*(0.75+Math.random()*0.5);}}
    g.cust.forEach(u=>{if(u.gone)return;u.age+=dt;if(u.age>=u.pat)svLeave(u,false);});
    g.burn.forEach((b,i)=>{if(!b)return;b.t+=dt;if(b.burnt){if(b.t>900){g.burn[i]=null;svRenderBurners();}return;}if(g.D.burn&&b.t>=g.D.heat+g.D.burn){b.burnt=1;b.t=0;g.burnt++;g.combo=0;SFX("no");svPopAt($("svO").children[i],"Yandı!");svRenderBurners();}});
    const empty=!g.stock.some(x=>x.n>0)&&!g.burn.some(b=>b&&!b.burnt)&&!g.hand&&!g.cust.some(u=>!u.gone);
    if(g.left<=0||empty){svEnd(empty&&g.left>0);return;}}
  svTick();requestAnimationFrame(svLoop);}
// ilk servis: 3 adımı göster (tezgâhtan seç → ocakta ısıt → misafire ver), parmak sıradaki yeri gösterir
function svGuide(){const g=SVG_,box=svEl()&&svEl().querySelector(".svin"),F=$("svF"),St=$("svSteps");if(!g||!g.guide||!box||!F||!St)return;
  const live=g.cust.filter(u=>!u.gone&&u.el),ok=b=>b&&!b.burnt;let st=1,tg=null;
  const rb=g.burn.find(b=>ok(b)&&b.t>=g.D.heat&&live.some(u=>u.c===b.c&&u.l===b.l)),want=g.hand||rb;
  if(want){st=3;const u=live.find(u=>u.c===want.c&&u.l===want.l);tg=u&&u.el;}
  else if(g.burn.some(ok)){st=2;tg=$("svO").children[g.burn.findIndex(ok)];}
  else{const u=live[0],T=$("svTr");tg=T&&((u&&T.querySelector(`[data-k="${u.c+u.l}"]:not(:disabled)`))||T.querySelector(".stk:not(:disabled)"));}
  St.querySelectorAll("span").forEach(sp=>{const n=+sp.dataset.s;sp.classList.toggle("on",n===st);sp.classList.toggle("ok",n<st);});
  const tip=$("svTip");if(tip)tip.textContent=st===1?(live.length?"Misafir ne istiyor? Tezgâhta o tabağa dokun.":"Misafir geliyor. Tezgâhtan bir tabağa dokun."):st===2?"Tabak ocakta ısınıyor. Yeşil yanınca hazır.":"Hazır! Şimdi o yemeği isteyen misafire dokun.";
  if(!tg){F.hidden=true;return;}const r=tg.getBoundingClientRect(),b=box.getBoundingClientRect();
  F.hidden=false;F.style.left=(r.left-b.left+r.width/2+box.scrollLeft)+"px";F.style.top=(r.top-b.top+r.height*.62+box.scrollTop)+"px";}
function svTick(){const g=SVG_;const T=$("svT");if(!T)return;if(g.guide)svGuide();const f=Math.max(0,g.left/(g.D.t*1000));T.firstElementChild.style.width=(f*100)+"%";T.classList.toggle("low",g.left<10000);
  $("svS").textContent=Math.ceil(Math.max(0,g.left)/1000);$("svC").textContent=g.combo>=2?`Seri x${g.combo}`:"";$("svRun").textContent=Math.round(g.daily?g.pts:g.lira);
  g.cust.forEach(u=>{if(u.gone||!u.el)return;const r=1-u.age/u.pat;u.el.style.setProperty("--p",(r*100).toFixed(1)+"%");u.el.style.setProperty("--pc",r>.5?"#6fd08a":r>.25?"#ffd166":"#e2492f");u.el.classList.toggle("late",r<.22);
    const want=(g.hand&&g.hand.c===u.c&&g.hand.l===u.l)||g.burn.some(b=>b&&!b.burnt&&b.t>=g.D.heat&&b.c===u.c&&b.l===u.l);u.el.classList.toggle("want",want);});
  const O=$("svO");g.burn.forEach((b,i)=>{const el=O.children[i];if(!el||!b||b.burnt)return;const rd=b.t>=g.D.heat;
    if(!rd){el.style.setProperty("--p",(b.t/g.D.heat*100).toFixed(0)+"%");}
    else if(g.D.burn){const h=(b.t-g.D.heat)/g.D.burn;el.classList.toggle("hot",h>.6);el.style.setProperty("--p",(h*100).toFixed(0)+"%");}
    if(rd&&!el.classList.contains("ready")){el.classList.add("ready");el.querySelector(".tag")||el.insertAdjacentHTML("beforeend",`<span class="tag">Hazır!</span>`);SFX("spawn");}});}
/* Sahne "slice" ile kırpılınca müşteriyi resimdeki aynı noktaya koy; yüz ve istek balonu sahnenin içinde kalsın, birbirine binmesin.
   Balon CSS'te yüzün sağında (ya da .sol ile solunda): yüz genişliği s ise merkezden 0,12s..0,98s uzakta, yukarıda. */
function svLayout(all){const sc=$("svPlay");if(!sc)return;const W=sc.clientWidth,H=sc.clientHeight;
  const els=[...sc.querySelectorAll(".cu")].filter(el=>!el.classList.contains("ok")&&!el.classList.contains("bad")).sort((a,b)=>a.dataset.u-b.dataset.u);
  if(!W||!H){els.forEach(el=>{el.style.left=(el.dataset.x/12)+"%";el.style.top=(el.dataset.y/9)+"%";});return;}
  const k=Math.max(W/1200,H/900),ox=(W-1200*k)/2,oy=(H-900*k)/2,s=Math.min(150*k,W*.19,110),pad=4,rg=6;
  const cl=(v,a,b)=>Math.max(a,Math.min(b,v)),boxes=[];
  const ov=(a,b)=>Math.max(0,Math.min(a[2],b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[3],b[3])-Math.max(a[1],b[1]));
  const rects=(cx,cy,sol)=>[[cx-s/2-rg,cy-s/2-rg,cx+s/2+rg,cy+s/2+rg],sol?[cx-.98*s,cy-.98*s,cx-.12*s,cy-.12*s]:[cx+.12*s,cy-.98*s,cx+.98*s,cy-.12*s]];
  const fresh=all||els.some(el=>!el._lay||el._lay.W!==W||el._lay.H!==H);
  els.forEach(el=>{let L=el._lay;
    if(fresh&&(!L||L.W!==W||L.H!==H||all)){const bx=ox+el.dataset.x*k,by=oy+el.dataset.y*k,pref=+el.dataset.x>800;let best=null;
      for(const dy of [0,-.3,.3,-.6])for(const dx of [0,-.3,.3,-.6,.6])for(const sol of [pref,!pref]){
        const cx=cl(bx+dx*s,s/2+rg+pad,W-s/2-rg-pad),cy=cl(by+dy*s,.98*s+pad,H-s/2-rg-pad),[f,b]=rects(cx,cy,sol);
        const out=(b[0]<pad||b[2]>W-pad||b[1]<pad)?1e6:0;let o=0;boxes.forEach(r=>{o+=ov(f,r)+ov(b,r);});
        const sc2=out+o*10+(Math.abs(cx-bx)+Math.abs(cy-by))+(sol!==pref?4:0);if(!best||sc2<best.v)best={v:sc2,cx,cy,sol};}
      L=el._lay={W,H,cx:best.cx,cy:best.cy,sol:best.sol,s};}
    if(!L)return;el.style.left=L.cx+"px";el.style.top=L.cy+"px";el.style.width=L.s+"px";el.classList.toggle("sol",L.sol);
    rects(L.cx,L.cy,L.sol).forEach(r=>boxes.push(r));});}
function svReplace(){svLayout(true);}
addEventListener("resize",svReplace);
function svRenderCust(){const g=SVG_,sc=$("svPlay");if(!sc)return;
  g.cust.forEach(u=>{if(u.el||u.gone)return;const [x,y]=SV_SEATS[u.seat],P=PEOPLE[u.p];const el=document.createElement("div");el.className="cu in";el.dataset.x=x;el.dataset.y=y;el.dataset.u=u.id;
    el.innerHTML=`<div class="ring"></div><div class="face">${P.img?`<img src="${P.img}" alt="">`:`<b>${P.init||"?"}</b>`}</div><div class="bub">${dishArt(u)}</div>${u.critic?`<span class="critic" aria-label="Yemek yazarı">✒️</span>`:""}`;el.classList.toggle("crit",!!u.critic);
    el.onclick=()=>svTapCust(u);sc.appendChild(el);u.el=el;});
  svLayout(false);}
function svLeave(u,ok){u.gone=true;const g=SVG_;if(!ok){g.missed++;g.combo=0;if(u.el){u.el.insertAdjacentHTML("beforeend",`<span class="mood">😠</span>`);svPopAt(u.el,"Gitti!");}SFX("no");}
  const el=u.el;if(el){el.classList.add(ok?"ok":"bad");setTimeout(()=>el.remove(),450);}
  g.nextSpawn=Math.min(g.nextSpawn,ok?700:1400);if(g.daily)g.cool=Math.max(g.cool,ok?500:1000);svRenderTray();}
function svPopAt(el,txt){if(!el)return;const sc=el.closest(".svscene")||el.parentElement;const r=el.getBoundingClientRect(),b=(sc||document.body).getBoundingClientRect();
  const p=document.createElement("div");p.className="svpop";p.textContent=txt;if(sc&&sc.classList.contains("svscene")){p.style.left=(r.left-b.left+r.width/2)+"px";p.style.top=(r.top-b.top)+"px";sc.appendChild(p);}
  else{p.style.position="fixed";p.style.left=(r.left+r.width/2)+"px";p.style.top=(r.top)+"px";document.body.appendChild(p);}setTimeout(()=>p.remove(),1100);}
function svTapCust(u){const g=SVG_;if(!g||g.paused||u.gone)return;
  let src=null;if(g.hand&&g.hand.c===u.c&&g.hand.l===u.l){src="hand";}
  else{const i=g.burn.findIndex(b=>b&&!b.burnt&&b.t>=g.D.heat&&b.c===u.c&&b.l===u.l);if(i>-1){g.burn[i]=null;src="burn";svRenderBurners();}}
  if(!src){if(g.hand){svPopAt(u.el,"Bu değil!");SFX("no");}else{svPopAt(u.el,nm(u.c,u.l)+" ısıt");const ti=$("svTr");const st=ti&&ti.querySelector(`[data-k="${u.c+u.l}"]`);if(st){st.classList.add("need");setTimeout(()=>st.classList.remove("need"),900);}}return;}
  if(src==="hand"){g.hand=null;svRenderHand();}
  const quick=u.age<u.pat*.4;g.combo++;g.bestCombo=Math.max(g.bestCombo,g.combo);g.served++;
  if(g.daily){const pts=gsPoints(g.daily.rule,u.l,quick,g.combo,u.critic);g.pts+=pts;if(quick)g.tips++;svPopAt(u.el,`+${pts} puan${u.critic?" · Yazar!":quick?" · Hızlı!":""}`);SFX("serve");svLeave(u,true);return;}
  const base=(SV_ECO.base+SV_ECO.lv*u.l)*g.D.mult;const tip=quick?base*(SV_ECO.quick+g.P.tip):base*g.P.tip;const cb=Math.min(SV_ECO.combo,Math.max(0,g.combo-1))*g.D.mult;
  const earn=(base+tip+cb)*(1+g.P.lira);g.lira+=earn;if(quick)g.tips++;
  svPopAt(u.el,`+${Math.round(earn)} ₺${quick?" · Bahşiş!":""}`);SFX("serve");
  if(g.guide){g.guide=false;MG().rehber=1;save();const F=$("svF");if(F)F.remove();const St=$("svSteps");if(St)St.querySelectorAll("span").forEach(sp=>{sp.classList.remove("on");sp.classList.add("ok");});
    const tip=$("svTip");if(tip)tip.textContent="Harika! Üç adım bu kadar. Böyle devam et.";}
  const fl=document.querySelector("#svc .svlira");if(fl&&u.el)flyTo(u.el,fl,`<span class="tok" style="background:#e8b84a;color:#5a3a08;font-weight:900">₺</span>`,quick?3:1);
  svLeave(u,true);}
function svRenderBurners(){const g=SVG_,O=$("svO");if(!O)return;
  O.innerHTML=g.burn.map((b,i)=>`<button type="button" class="brn${b?" on":""}${b&&b.burnt?" burnt":""}${b&&!b.burnt&&b.t>=g.D.heat?" ready":""}" data-i="${i}"><span class="fire"></span>${b?`<span class="pr"></span><span class="plate">${dishArt(b)}</span>${b.burnt?`<span class="smk">💨</span><span class="tag r">Yandı</span>`:b.t>=g.D.heat?`<span class="tag">Hazır!</span>`:""}`:`<span class="empty">boş</span>`}</button>`).join("");
  O.querySelectorAll(".brn").forEach(el=>el.onclick=()=>svTapBurner(+el.dataset.i));}
function svTapBurner(i){const g=SVG_;if(!g||g.paused)return;const b=g.burn[i];if(!b||b.burnt)return;
  if(b.t<g.D.heat){svPopAt($("svO").children[i],"Isınıyor…");return;}
  if(g.hand){const h=g.hand;g.hand={c:b.c,l:b.l};g.burn[i]={c:h.c,l:h.l,t:g.D.heat};}else{g.hand={c:b.c,l:b.l};g.burn[i]=null;}
  SFX("page");svRenderBurners();svRenderHand();}
function svRenderTray(){const g=SVG_,T=$("svTr");if(!T)return;const av=svAvail();
  T.innerHTML=g.stock.map((x,k)=>`<button type="button" class="stk" data-s="${k}" data-k="${x.c+x.l}" ${x.n>0?"":"disabled"}><span class="pi">${dishArt(x)}</span><b>${x.n}</b><small>${nm(x.c,x.l)}</small></button>`).join("")||`<span class="svtip">Tezgâh boşaldı.</span>`;
  T.querySelectorAll(".stk").forEach(el=>el.onclick=()=>svTapStock(+el.dataset.s));
  const wants=new Set(g.cust.filter(u=>!u.gone).map(u=>u.c+u.l));T.querySelectorAll(".stk").forEach(el=>el.classList.toggle("need",wants.has(el.dataset.k)&&!g.burn.some(b=>b&&!b.burnt&&b.c+b.l===el.dataset.k)));}
function svTapStock(k){const g=SVG_;if(!g||g.paused)return;const x=g.stock[k];if(!x||x.n<=0)return;
  const i=g.burn.findIndex(b=>!b);if(i<0){toast("Ocak dolu. Hazır tabakları misafire götür.");SFX("no");return;}
  x.n--;g.burn[i]={c:x.c,l:x.l,t:0};SFX("merge",2);svRenderBurners();svRenderTray();const tip=$("svTip");if(tip)tip.textContent="Isınan tabak yeşil yanınca o yemeği isteyen misafire dokun.";}
function svRenderHand(){const g=SVG_,H=$("svH");if(!H)return;H.innerHTML=g.hand?`<span class="pi">${dishArt(g.hand)}</span> Elinde: ${nm(g.hand.c,g.hand.l)} · isteyen misafire dokun`:"";}
function svPause(on){const g=SVG_;if(!g||g.over)return;g.paused=on;const old=svEl().querySelector(".svpause");if(old)old.remove();
  if(on){svEl().querySelector(".svin").insertAdjacentHTML("beforeend",`<div class="svpause"><div><h2 style="margin:0;font:700 1.4rem var(--display);color:#ffe2a6">Mola</h2><button class="svgo" type="button" id="svGo">Devam et</button><button class="svbtn2" type="button" id="svQ">Servisi bitir</button></div></div>`);
    $("svGo").onclick=()=>{svPause(false);g.last=performance.now();};$("svQ").onclick=()=>{svPause(false);svEnd(false);};}}
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden"&&SVG_&&!SVG_.over&&!SVG_.paused)svPause(true);});

// servis oyununun ödül tarifi (motor bunu çağırır)
REWARDS.register({id:"servis",n:"Servis saati",
  reward(res,P){const R={lira:Math.round(res.lira),xp:Math.min(40,res.served*2),ev:res.served};if(res.allServed)R.lira=Math.round(R.lira*1.1);
    if(res.stars>=3){R.g=1;R.e=10;}else if(res.stars>=2)R.e=5;return R;}});
function svEnd(allServed){const g=SVG_;if(!g||g.over)return;if(g.daily){g.over=true;return gsEnd(g);}g.over=true;const m=MG();
  // ocaktaki ve eldeki sağlam tabaklar tezgâha döner
  const back=x=>{let st=g.stock.find(y=>y.c===x.c&&y.l===x.l);if(!st){st={c:x.c,l:x.l,n:0};g.stock.push(st);}st.n++;};
  g.burn.forEach(b=>{if(b&&!b.burnt)back(b);});if(g.hand)back(g.hand);
  m.tz=g.stock.filter(x=>x.n>0);m.plays++;
  const tot=g.served+g.missed,ratio=tot?g.served/tot:0;const stars=g.served<3?(g.served?1:0):ratio>=.95&&!g.burnt?3:ratio>=.75?2:1;
  const res={served:g.served,missed:g.missed,tips:g.tips,combo:g.bestCombo,burnt:g.burnt,lira:g.lira,stars,score:Math.round(g.lira),diff:g.dk,allServed:!!allServed};
  const R=REWARDS.grant("servis",res);
  // rekor, ekranda gösterilen kazançla (tezgâh ödülü dahil) aynı sayı olsun
  if(!m.rek||typeof m.rek!=="object")m.rek={};const rp=m.rek[g.dk],rk=Math.round(R.lira)||0;const rNew=Number.isFinite(rp)&&rk>rp,rFirst=!Number.isFinite(rp)&&rk>0;if(rNew||rFirst){m.rek[g.dk]=rk;save();}
  const nxR=RENO.find(r=>!m.reno[r.id]);const teaser=kasaNext()?"Kasa defterinde yeni bir sayfa seni bekliyor.":kasaHint();
  svOpen(`<div class="svtop"><h2>Servis bitti!</h2><span class="svlira">${LIRA} ${m.lira}</span><button class="svx" type="button" id="svX" aria-label="Kapat">✕</button></div>
   <div class="svres"><div class="stars3">${[1,2,3].map(k=>`<span data-k="${k}">⭐</span>`).join("")}</div>
   <div class="big">+${R.lira} ₺</div>${recHTML(rNew,rFirst,Number.isFinite(rp)?rp:null,m.rek[g.dk]||0,rk,"₺","Kişisel rekor ("+g.D.n+")")}
   <div style="font:600 .9rem var(--body);color:#ead6b4">${stars>=3?"Usta işi! Tek tabak bile soğumadı.":stars===2?"Lokanta tıkır tıkır işledi.":g.served?"Fena değil, bir dahakine daha hızlı!":"Misafirler bekledi… Tezgâhtan tabağı ocağa koymayı unutma."}${allServed?" Tezgâh tamamen boşaldı: +%10":""}</div>
   <table><tr><td>Servis</td><td>${g.served}</td></tr><tr><td>Kaçan misafir</td><td>${g.missed}</td></tr><tr><td>Bahşiş</td><td>${g.tips}</td></tr><tr><td>En uzun seri</td><td>${g.bestCombo}</td></tr>${g.burnt?`<tr><td>Yanan tabak</td><td>${g.burnt}</td></tr>`:""}
   ${R.g||R.e?`<tr><td>Ek ödül</td><td>${[R.g?R.g+" 🪙":"",R.e?R.e+" ⚡":""].filter(Boolean).join(" + ")}</td></tr>`:""}<tr><td>Aşçı XP</td><td>+${R.xp}</td></tr></table>
   ${nxR?`<div class="svcard" style="text-align:left"><h4>Sıradaki yenileme: ${nxR.n}</h4><div class="svbar"><i style="width:${Math.min(100,m.lira/nxR.cost*100)}%"></i></div><p style="margin:0">${m.lira>=nxR.cost?"Yeterli liran var! Lokantaya dön ve yenile.":`${nxR.cost-m.lira} lira kaldı · ${nxR.d}`}</p></div>`:""}
   ${teaser?`<div class="svteaser">${teaser}</div>`:""}
   <button class="svgo" type="button" id="svHub">Lokantaya dön</button><button class="svbtn2" type="button" id="svBoard" style="width:100%;margin-top:8px">Tahtaya git</button></div>`);
  setTimeout(()=>svEl()&&svEl().querySelectorAll(".stars3 span").forEach(s=>{if(+s.dataset.k<=stars)setTimeout(()=>{s.classList.add("on");SFX("merge",+s.dataset.k+2);},+s.dataset.k*380);}),150);
  if(rNew)setTimeout(()=>{recBurst();celebrate("Yeni rekor!",`${g.D.n}: ${rk} ₺`);},1400);else if(stars>=3)setTimeout(()=>celebrate("Usta işi servis!",`+${R.lira} ₺`),1400);
  $("svX").onclick=svClose;$("svHub").onclick=openLokHub;$("svBoard").onclick=()=>{svClose();setView("board");};}

// ---------- bağlantılar: ana ekran düğmesi, tahtada Tezgâh, sürükle-bırak, ilk açılış sayfası
(function(){
  const css=document.createElement("style");css.textContent=SV_CSS;document.head.appendChild(css);
  const sw=$("scenewrap");if(sw&&!$("svPill")){const b=document.createElement("button");b.type="button";b.className="svpill";b.id="svPill";b.hidden=true;b.setAttribute("aria-label","Servis saati ve lokanta");
    b.innerHTML=`<span class="bell">${SV_BELL}</span>Servis saati <small></small>`;b.onclick=openLokHub;sw.appendChild(b);}
  const db=$("depoBtn");if(db&&!$("tzBtn")){const b=document.createElement("button");b.type="button";b.className="tzb";b.id="tzBtn";b.hidden=true;b.setAttribute("aria-label","Servis tezgâhı");
    b.innerHTML=`<span class="rimg" id="tzImg"></span><b id="tzN">0</b>`;db.insertAdjacentElement("beforebegin",b);
    b.onclick=()=>{if(sel>-1&&S.board[sel]){tzPut(sel);return;}openLokHub();};}
  if(SV_PREVIEW&&!document.querySelector(".svprev")){const r=document.createElement("div");r.className="svprev";r.textContent="ÖNİZLEME";document.body.appendChild(r);}
  renderSvc();
  if(SV_PREVIEW&&/[?&]oto\b/.test(location.search))setInterval(()=>{const g=SVG_;if(!g||g.over||g.paused)return; // önizleme: kendi kendine oynayan gösterim
    const live=g.cust.filter(u=>!u.gone);const u=live.find(u=>g.burn.some(b=>b&&!b.burnt&&b.t>=g.D.heat&&b.c===u.c&&b.l===u.l));if(u){svTapCust(u);return;}
    if(g.burn.some(b=>!b))for(const w of live){const on=g.burn.filter(b=>b&&!b.burnt&&b.c===w.c&&b.l===w.l).length;const need=live.filter(v=>v.c===w.c&&v.l===w.l).length;if(on>=need)continue;
      const k=g.stock.findIndex(x=>x.c===w.c&&x.l===w.l&&x.n>0);if(k>-1){svTapStock(k);return;}}},700);
  let quiet=0;
  setInterval(()=>{try{renderSvc();const calm=VIEW==="home"&&$("sheet").hidden&&$("dlg").hidden&&!SVG_&&$("tutTip").hidden&&!document.querySelector(".celeb:not([hidden])");quiet=calm?quiet+1:0;
    if(quiet>=2&&svUnlocked()&&!MG().pg.includes("acilis")&&seen(S.chapter)){quiet=0;openKasa(KASA[0],()=>{giftTz();toast("Dede tezgâhta sana birkaç tabak bırakmış. Servis saati düğmesine bas!");renderSvc();});}}catch(e){}},2500);
})();
if(window.__FAST)window.__SV={SV_DIFF,SV_ECO,MG,tzPut,svStart,svEnd,openLokHub,openKasa,svTapStock,svTapBurner,svTapCust,svSpawn,REWARDS,RENO,KASA,get G(){return SVG_;},get S(){return S;},renderSvc,svClose,openKasa,get GS(){return GS;}};
