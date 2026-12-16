// jsdom testi: eski kayıtlar açılıyor mu, tezgâh + servis saati + yenileme çalışıyor mu
const {JSDOM}=require(process.env.JSDOM_PATH||"jsdom");const fs=require("fs");
const file=process.argv[2]||"index.html";const fixture=process.argv[3];
const html=fs.readFileSync(file,"utf8");
function boot(save,url){
  const dom=new JSDOM(html,{runScripts:"dangerously",pretendToBeVisual:true,url:url||"https://semihgecim.me/dedemin-lokantasi/",
    beforeParse(w){w.__FAST=1;w.fetch=()=>Promise.resolve({ok:true,text:()=>Promise.resolve(""),json:()=>Promise.resolve([])});w.matchMedia=()=>({matches:false,addListener(){},removeListener(){}});
      w.HTMLCanvasElement.prototype.getContext=()=>null;w.__errs=[];w.addEventListener("error",e=>w.__errs.push(e.message));
      if(save)w.localStorage.setItem("dedemin-lokantasi.v3",typeof save==="string"?save:JSON.stringify(save));}});
  return dom.window;}
const ok=(c,m)=>{if(!c){console.log("FAIL:",m);process.exitCode=1;}else console.log("ok:",m);};
(async()=>{
  // 1) eski stil kayıt (mig.js'teki gibi)
  const b=Array(49).fill(null);b[44]={g:"k"};b[45]={g:"p"};b[46]={g:"m"};b[20]={c:"k",l:3};b[21]={c:"p",l:2};
  const old={chapter:2,board:b,coins:120,stars:14,tdone:2,energy:40,eAt:Date.now(),restored:4,found:{k2:1,k3:1},served:80,seenIntro:true,intro2:true,orders:[{p:"torun",items:[{c:"k",l:2}]},{p:"nine",items:[{c:"p",l:2}]},{p:"kopek",items:[{c:"m",l:1}]}]};
  let w=boot(old);await new Promise(r=>setTimeout(r,300));
  ok(!w.__errs.length,"eski kayıt hatasız açıldı "+w.__errs.join("|"));
  const S=w.__SV.S;ok(S.chapter===2&&S.restored===4,"ilerleme korundu (bölüm 2, seviye 4)");
  ok(w.document.getElementById("svPill")&&!w.document.getElementById("svPill").hidden,"Servis saati düğmesi görünüyor");
  ok(/Servis saati/.test(w.document.getElementById("svPill").textContent),"düğmenin adı Servis saati");
  ok(w.document.getElementById("tzBtn")&&!w.document.getElementById("tzBtn").hidden,"Tezgâh düğmesi görünüyor");
  // 2) tezgâha koy
  const i=S.board.findIndex(x=>x&&x.c==="k"&&x.l===3);ok(i>-1,"tahtada 3. seviye yemek var");
  ok(w.__SV.tzPut(i)===true,"tezgâha kondu");ok(w.__SV.MG().tz[0].n===3,"3 porsiyon");ok(S.board[i]===null,"tahtadan kalktı");
  const g1=S.board.findIndex(x=>x&&x.g);ok(w.__SV.tzPut(g1)===false&&S.board[g1],"üreteç tezgâha girmez");
  // 3) servis oyunu (kolay) — elle oyna
  const lira0=w.__SV.MG().lira;w.__SV.svStart("kolay");let G=w.__SV.G;ok(G&&G.stock.length,"oyun başladı");
  ok(G.guide&&w.document.getElementById("svSteps"),"ilk serviste 3 adım gösteriliyor");
  w.__SV.svSpawn();ok(G.cust.length>=1,"misafir geldi");
  w.__SV.svTapStock(0);ok(G.burn[0]&&G.burn[0].c==="k","tabak ocakta");
  G.burn[0].t=99999;G.D=Object.assign({},G.D,{burn:0});const u=G.cust.find(x=>!x.gone);
  w.__SV.svTapCust(u);ok(G.served===1&&G.lira>0,"servis yapıldı, lira: "+G.lira.toFixed(1));
  ok(!G.guide&&w.__SV.MG().rehber===1,"ilk servisten sonra 3 adım bitti, bir daha çıkmaz");
  w.__SV.svEnd(false);const m=w.__SV.MG();ok(m.lira>lira0&&m.plays===1,"lira kasaya girdi: "+m.lira);
  ok(m.tz.reduce((a,x)=>a+x.n,0)===2,"kalan 2 porsiyon tezgâha döndü");
  // 3b) kasa defteri: açılan sayfanın altında kendi ipucu tekrar yazılmaz
  {const mm=w.__SV.MG();const pg0=mm.pg.slice();mm.pg=["acilis"];w.__SV.openKasa(w.__SV.KASA.find(p=>p.k==="ilk"));
   const tx=w.document.getElementById("paper").textContent;ok(!/İlk servisten sonra/.test(tx)&&/ilk yenilemeyi/.test(tx),"kasa defteri 2. sayfada doğru ipucu");
   w.document.getElementById("sheet").hidden=true;mm.pg=pg0;}
  // 4) yenileme + kayıt
  m.lira=1000;m.pg=["acilis","ilk"];w.__SV.openLokHub();const rn=w.document.querySelector('.rn[data-r="isik"]');rn.click();ok(m.reno.isik===1&&m.lira===880,"ilk yenileme alındı");
  const rn2=w.document.querySelector('.rn[data-r="kilim"]');rn2.click();ok(!m.reno.kilim,"sırası gelmeyen yenileme alınmadı");
  w.dispatchEvent(new w.Event("pagehide"));const saved=JSON.parse(w.localStorage.getItem("dedemin-lokantasi.v3"));
  ok(saved.mg&&saved.mg.reno.isik===1&&saved.chapter===2,"yeni alanlar kayıtta, eski alanlar yerinde");
  ok(!w.__errs.length,"hata yok "+w.__errs.join("|"));
  // 5) yeni kayıt yeniden açılıyor mu
  const w2=boot(JSON.stringify(saved));await new Promise(r=>setTimeout(r,200));ok(!w2.__errs.length&&w2.__SV.MG().lira===880,"kayıt geri yüklendi");
  // 6) S.mg bozuksa
  const bad=Object.assign({},saved,{mg:{tz:[{c:"zz",l:9,n:3},null],reno:5,lira:"x"}});const w3=boot(JSON.stringify(bad));await new Promise(r=>setTimeout(r,200));
  ok(!w3.__errs.length&&w3.__SV.MG().tz.length===0&&w3.__SV.MG().lira===0,"bozuk mg alanı temizlendi, oyun açıldı");
  // 7) önizleme: bulut yazma kapalı
  const w4=boot(JSON.stringify(saved),"https://raw.githack.com/semihgecim/dedemin-lokantasi/servis-saati/index.html");await new Promise(r=>setTimeout(r,200));
  ok(w4.document.querySelector(".svprev"),"önizleme şeridi var");
  // 8) gerçek kayıt dosyası (varsa)
  if(fixture){const arr=JSON.parse(fs.readFileSync(fixture,"utf8"));let bad=0;for(const r of arr){const ww=boot(JSON.stringify(r.data));await new Promise(r=>setTimeout(r,120));
      const SS=ww.__SV.S;if(ww.__errs.length||SS.chapter!==r.data.chapter||SS.restored!==r.data.restored){bad++;console.log("  kayıt sorunlu:",r.chapter,ww.__errs.slice(0,2));}ww.close();}
    ok(!bad,`gerçek kayıtlar (${arr.length}) açıldı, ilerleme aynı`);}
  process.exit();
})();
