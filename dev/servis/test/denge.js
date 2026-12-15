// Para dengesi ölçümü: servis saatini sanal saatle (hızlı) oynatır, ortalamaları tablo olarak yazar.
// Kullanım: NODE_PATH=dev/tools/node_modules node dev/servis/test/denge.js [index.html] [tekrar=10]
// Oyuncu tipleri: "usta" (her 0,7 sn doğru hamle, önizlemedeki ?oto botu gibi), "ortalama" (1-1,8 sn tepki, ara ara dalgın, bazen yanlış tabak).
const {JSDOM}=require(process.env.JSDOM_PATH||"jsdom");const fs=require("fs");
const file=process.argv[2]||"index.html";const N=+process.argv[3]||10;
const html=fs.readFileSync(file,"utf8");
function rng(seed){let s=seed>>>0||1;return()=>{s^=s<<13;s>>>=0;s^=s>>17;s^=s<<5;s>>>=0;return s/4294967296;};}
function boot(save,seed){let now=0;const q=[];
  const dom=new JSDOM(html,{runScripts:"dangerously",pretendToBeVisual:true,url:"https://semihgecim.me/dedemin-lokantasi/",
    beforeParse(w){w.__FAST=1;w.fetch=()=>Promise.resolve({ok:true,text:()=>Promise.resolve(""),json:()=>Promise.resolve([])});w.matchMedia=()=>({matches:false,addListener(){},removeListener(){}});
      w.HTMLCanvasElement.prototype.getContext=()=>null;w.__errs=[];w.addEventListener("error",e=>w.__errs.push(e.message));
      w.Math.random=rng(seed);Object.defineProperty(w.performance,"now",{value:()=>now});w.requestAnimationFrame=f=>{q.push(f);return q.length;};
      w.localStorage.setItem("dedemin-lokantasi.v3",JSON.stringify(save));}});
  const w=dom.window;w.__step=ms=>{now+=ms;const fs_=q.splice(0);fs_.forEach(f=>{try{f(now);}catch(e){w.__errs.push(String(e));}});};w.__now=()=>now;return w;}
function baseSave(){const b=Array(49).fill(null);b[44]={g:"k"};b[45]={g:"p"};b[46]={g:"m"};
  return {chapter:2,board:b,coins:0,stars:14,tdone:2,energy:40,eAt:Date.now(),restored:4,found:{k2:1},served:80,seenIntro:true,intro2:true,v5seen:1,
    orders:[{p:"torun",items:[{c:"k",l:2}]},{p:"nine",items:[{c:"p",l:2}]},{p:"kopek",items:[{c:"m",l:1}]}],mg:{v:1,lira:0,liraTot:0,tz:[],reno:{},best:{},plays:3,pg:["acilis","ilk"],gift:1}};}
// tezgâh: "dolu" = 6 çeşit (3 yemek x 3. ve 4. seviye), her yığın 2 tabak; "olagan" = tahtadan bir oturumda gelen kadar (4 çeşit, ~18 porsiyon)
const TZ={dolu:[["k",3,6],["k",4,8],["p",3,6],["p",4,8],["m",3,6],["m",4,8]],olagan:[["k",3,6],["p",3,3],["m",2,4],["k",2,4]]};
function play(w,dk,kind,R){const SV=w.__SV,m=SV.MG(),l0=m.lira;SV.svStart(dk);const g=SV.G;let nextAct=0;
  const act=()=>{const live=g.cust.filter(u=>!u.gone);
    const u=live.find(u=>g.burn.some(b=>b&&!b.burnt&&b.t>=g.D.heat&&b.c===u.c&&b.l===u.l));if(u){SV.svTapCust(u);return;}
    if(!g.burn.some(b=>!b))return;
    if(kind==="ortalama"&&R()<.08){const ks=g.stock.map((x,i)=>x.n>0?i:-1).filter(i=>i>-1);if(ks.length){SV.svTapStock(ks[Math.floor(R()*ks.length)]);return;}}
    for(const w_ of live){const on=g.burn.filter(b=>b&&!b.burnt&&b.c===w_.c&&b.l===w_.l).length;const need=live.filter(v=>v.c===w_.c&&v.l===w_.l).length;if(on>=need)continue;
      const k=g.stock.findIndex(x=>x.c===w_.c&&x.l===w_.l&&x.n>0);if(k>-1){SV.svTapStock(k);return;}}};
  let guard=0;while(!g.over&&guard++<4000){w.__step(50);if(g.over)break;
    if(w.__now()>=nextAct){if(!(kind==="ortalama"&&R()<.15))act();nextAct=w.__now()+(kind==="usta"?700:1000+R()*800);}}
  return {lira:m.lira-l0,served:g.served,missed:g.missed,burnt:g.burnt,sec:Math.round((g.D.t*1000-Math.max(0,g.left))/1000)};}
function fillTz(w,which){const m=w.__SV.MG();m.tz=TZ[which].map(([c,l,n])=>({c,l,n}));}
const avg=a=>a.reduce((s,x)=>s+x,0)/a.length;
(async()=>{const out={};let seed=1;
  console.log(`\nTek servis, yenilemesiz (her hücre ${N} oyun ortalaması)\n`);
  console.log("| Tezgâh | Oyuncu | Zorluk | Ort. lira | En az | En çok | Servis | Kaçan | Yanan |");console.log("|---|---|---|---|---|---|---|---|---|");
  for(const tz of ["dolu","olagan"])for(const kind of ["usta","ortalama"])for(const dk of ["kolay","orta","usta"]){const rs=[];
    for(let i=0;i<N;i++){const R=rng(seed*7919);const w=boot(baseSave(),seed++);await new Promise(r=>setTimeout(r,30));fillTz(w,tz);rs.push(play(w,dk,kind,R));if(w.__errs.length)console.log("HATA",w.__errs.slice(0,2));w.close();}
    const L=rs.map(r=>r.lira);out[tz+kind+dk]=avg(L);
    console.log(`| ${tz==="dolu"?"Dolu":"Olağan"} | ${kind==="usta"?"Usta oyuncu":"Ortalama"} | ${dk[0].toUpperCase()+dk.slice(1)} | ${avg(L).toFixed(0)} | ${Math.min(...L)} | ${Math.max(...L)} | ${avg(rs.map(r=>r.served)).toFixed(1)} | ${avg(rs.map(r=>r.missed)).toFixed(1)} | ${avg(rs.map(r=>r.burnt)).toFixed(1)} |`);}
  // ilerleme: ortalama oyuncu, olağan tezgâh, yenilemeleri sırayla alarak kaç serviste 8 yenileme biter
  console.log(`\n8 yenilemenin (toplam 5.260 lira) bittiği servis sayısı · ortalama oyuncu · olağan tezgâh (${N} deneme)\n`);
  console.log("| Zorluk | Ort. servis | En az | En çok |");console.log("|---|---|---|---|");
  for(const dk of ["kolay","orta","usta"]){const ns=[];
    for(let i=0;i<N;i++){const R=rng(seed*104729);const w=boot(baseSave(),seed++);await new Promise(r=>setTimeout(r,30));const SV=w.__SV,m=SV.MG();let n=0;
      while(n<60&&Object.keys(m.reno).length<SV.RENO.length){fillTz(w,"olagan");play(w,dk,"ortalama",R);n++;
        let nx;while((nx=SV.RENO.find(r=>!m.reno[r.id]))&&m.lira>=nx.cost){m.lira-=nx.cost;m.reno[nx.id]=1;}}
      ns.push(n);w.close();}
    out["ilerleme"+dk]=avg(ns);console.log(`| ${dk[0].toUpperCase()+dk.slice(1)} | ${avg(ns).toFixed(1)} | ${Math.min(...ns)} | ${Math.max(...ns)} |`);}
  if(process.env.DENGE_JSON)fs.writeFileSync(process.env.DENGE_JSON,JSON.stringify(out));
  process.exit();})();
