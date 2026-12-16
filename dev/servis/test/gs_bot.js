// Günün servisi puan ölçümü: her kural için sanal saatle oynatır. "kusursuz" bot her 100 ms'de doğru hamle yapar (insanüstü üst sınır).
// Kullanım: NODE_PATH=dev/tools/node_modules node dev/servis/test/gs_bot.js [index.html] [tekrar=3]
const {JSDOM}=require(process.env.JSDOM_PATH||"jsdom");const fs=require("fs");
const file=process.argv[2]||"index.html";const N=+process.argv[3]||3;const html=fs.readFileSync(file,"utf8");
function rng(seed){let s=seed>>>0||1;return()=>{s^=s<<13;s>>>=0;s^=s>>17;s^=s<<5;s>>>=0;return s/4294967296;};}
function boot(save,seed,T){let now=0;const q=[];
  const dom=new JSDOM(html,{runScripts:"dangerously",pretendToBeVisual:true,url:"https://semihgecim.me/dedemin-lokantasi/",
    beforeParse(w){w.__FAST=1;w.__YARMOCK=1;w.fetch=()=>Promise.resolve({ok:true,text:()=>Promise.resolve(""),json:()=>Promise.resolve([])});w.matchMedia=()=>({matches:false,addListener(){},removeListener(){}});
      w.HTMLCanvasElement.prototype.getContext=()=>null;w.__errs=[];w.addEventListener("error",e=>w.__errs.push(e.message));
      w.Math.random=rng(seed);w.Date.now=()=>T;Object.defineProperty(w.performance,"now",{value:()=>now});w.requestAnimationFrame=f=>{q.push(f);return q.length;};
      w.localStorage.setItem("dedemin-lokantasi.v3",JSON.stringify(save));}});
  const w=dom.window;w.__step=ms=>{now+=ms;const fs_=q.splice(0);fs_.forEach(f=>{try{f(now);}catch(e){w.__errs.push(String(e));}});};w.__now=()=>now;return w;}
function baseSave(){const b=Array(49).fill(null);b[44]={g:"k"};b[45]={g:"p"};b[46]={g:"m"};
  return {chapter:2,board:b,coins:0,stars:14,tdone:2,energy:40,eAt:Date.now(),restored:4,found:{k2:1},served:80,seenIntro:true,intro2:true,v5seen:1,
    orders:[{p:"torun",items:[{c:"k",l:2}]},{p:"nine",items:[{c:"p",l:2}]},{p:"kopek",items:[{c:"m",l:1}]}],mg:{v:1,lira:0,liraTot:0,tz:[],reno:{},best:{},plays:3,pg:["acilis","ilk"],gift:1}};}
function play(w,kind,R){const SV=w.__SV;SV.gsStart(false);const g=SV.G;let nextAct=0;
  const act=()=>{const live=g.cust.filter(u=>!u.gone);
    const u=live.find(u=>g.burn.some(b=>b&&!b.burnt&&b.t>=g.D.heat&&b.c===u.c&&b.l===u.l));if(u){SV.svTapCust(u);return;}
    if(!g.burn.some(b=>!b))return;
    for(const w_ of live){const on=g.burn.filter(b=>b&&!b.burnt&&b.c===w_.c&&b.l===w_.l).length;const need=live.filter(v=>v.c===w_.c&&v.l===w_.l).length;if(on>=need)continue;
      const k=g.stock.findIndex(x=>x.c===w_.c&&x.l===w_.l&&x.n>0);if(k>-1){SV.svTapStock(k);return;}}};
  let guard=0;while(!g.over&&guard++<5000){w.__step(50);if(g.over)break;
    if(w.__now()>=nextAct){if(!(kind==="ortalama"&&R()<.15))act();nextAct=w.__now()+(kind==="kusursuz"?100:kind==="usta"?700:1000+R()*800);}}
  return {pts:g.pts,served:g.served,missed:g.missed};}
(async()=>{let seed=1;const out={};
  console.log("| Kural | Kusursuz bot | Usta oyuncu | Ortalama oyuncu | Servis (kusursuz) | Servis başı en çok |");console.log("|---|---|---|---|---|---|");
  for(let i=0;i<12;i++){const T=Date.UTC(2026,11,14+i,12);const row={};let rule,mps;
    for(const kind of ["kusursuz","usta","ortalama"]){const rs=[];for(let k=0;k<N;k++){const R=rng(seed*7919);const w=boot(baseSave(),seed++,T);await new Promise(r=>setTimeout(r,30));
        rule=w.__SV.gsRuleOf(w.__SV.gsDayNum()).id;mps=w.__SV.gsMaxPS(w.__SV.gsRuleOf(w.__SV.gsDayNum()));rs.push(play(w,kind,R));if(w.__errs.length)console.log("HATA",w.__errs.slice(0,2));w.close();}
      row[kind]={pts:Math.max(...rs.map(r=>r.pts)),avg:Math.round(rs.reduce((a,r)=>a+r.pts,0)/rs.length),served:Math.max(...rs.map(r=>r.served))};}
    out[rule]={max:row.kusursuz.pts,served:row.kusursuz.served,mps};
    console.log(`| ${rule} | ${row.kusursuz.pts} | ${row.usta.avg} | ${row.ortalama.avg} | ${row.kusursuz.served} | ${mps} |`);}
  if(process.env.GS_JSON)fs.writeFileSync(process.env.GS_JSON,JSON.stringify(out));process.exit();})();
