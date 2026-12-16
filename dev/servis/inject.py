# Servis saati modülünü ana kaynak dosyaya (dev/dedemin-lokantasi.html) yerleştirir. Tekrar çalıştırılabilir.
import json,sys,os
R=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC=os.path.join(R,"dev","dedemin-lokantasi.html")
h=open(SRC,encoding="utf8").read()
js=open(os.path.join(R,"dev","servis","servis.js"),encoding="utf8").read()
js+="\n"+open(os.path.join(R,"dev","servis","gunun.js"),encoding="utf8").read()  # günün servisi + haftalık yarış
css=open(os.path.join(R,"dev","servis","servis.css"),encoding="utf8").read()
B,E="/* SERVIS-SAATI:BEGIN */","/* SERVIS-SAATI:END */"
def jl(f):
    fp=os.path.join(R,"dev","servis",f)
    return json.dumps(json.load(open(fp,encoding="utf8")) if os.path.exists(fp) else {})  # "anahtar": "data:..." biçimi build_site.py'nin resim ayırıcısıyla uyumlu
block=B+"\nconst SV_CSS="+json.dumps(css,ensure_ascii=False)+";\nconst SVIMG="+jl("svimg.json")+";\nconst RENOIMG="+jl("renoimg.json")+";\n"+js+"\n"+E+"\n"
if B in h:
    i=h.index(B);j=h.index(E)+len(E)+1;h=h[:i]+block+h[j:]
else:
    anchor="renderAll();\nrequestAnimationFrame(fitBoard);"
    assert h.count(anchor)==1,"anchor"
    h=h.replace(anchor,block+anchor,1)
def once(a,b):
    global h
    if b in h:return
    assert h.count(a)==1,("hook",a[:60]);h=h.replace(a,b,1)
# önizleme bayrağı (bulut kaydı yazma kapalı) — bulut kodundan önce
once('const SB_URL="https://yocwobzpekmeemsppztu.supabase.co"',
     'const SV_PREVIEW=(()=>{try{const h=location.hostname;return /githack|statically|localhost|127\\.0\\.0\\.1/.test(h)||/[?&]onizleme\\b/.test(location.search);}catch(e){return false;}})();\nconst SB_URL="https://yocwobzpekmeemsppztu.supabase.co"')
once('function cloudPush(keep){if(CLOUD.busy&&!keep)return;','function cloudPush(keep){if(SV_PREVIEW)return;if(CLOUD.busy&&!keep)return;')
# sürükle-bırak: Tezgâh düğmesi bir hedef
once('if(el.closest("#sell"))return "sell";','if(el.closest("#sell"))return "sell";if(el.closest("#tzBtn"))return "tz";')
once('if(t==="sell")$("sell").classList.add("target");','if(t==="sell")$("sell").classList.add("target");\n    else if(t==="tz"){const z=$("tzBtn");if(z)z.classList.add("target");}')
once('if(a.lk){toast("Tozlu eşya yerinden oynamaz. Aynısını üstüne getir!");return false;}','if(a.lk){toast("Tozlu eşya yerinden oynamaz. Aynısını üstüne getir!");return false;}\n  if(to==="tz")return tzPut(from);')
open(SRC,"w",encoding="utf8").write(h);print("ok",len(h))
