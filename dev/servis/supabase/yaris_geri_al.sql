-- Günün servisi yarışını tamamen kaldırır (public.saves'e dokunmaz)
drop function if exists public.yaris_grup_kur(text,text), public.yaris_katil(text,text,text), public.yaris_skor_gonder(text,date,text,integer,integer,text), public.yaris_tablo(text,text,date), public.yaris_kural(date), public.yaris_oyuncu(text);
drop table if exists public.yaris_skorlar, public.yaris_uyeler, public.yaris_gruplar;
