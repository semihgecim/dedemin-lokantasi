
-- Dedemin Lokantası: günün servisi haftalık skor yarışı. public.saves'e dokunmaz.
create table public.yaris_gruplar(
  code text primary key check (code ~ '^[A-Z2-9]{6}$'),
  kuran text not null,
  created_at timestamptz not null default now());
create table public.yaris_uyeler(
  code text not null references public.yaris_gruplar(code) on delete cascade,
  oyuncu text not null,
  nick text not null check (char_length(nick) between 2 and 16),
  joined_at timestamptz not null default now(),
  primary key(code,oyuncu));
create unique index yaris_uyeler_nick on public.yaris_uyeler(code, lower(nick));
create index yaris_uyeler_oyuncu on public.yaris_uyeler(oyuncu);
create table public.yaris_skorlar(
  oyuncu text not null,
  gun date not null,
  kural text not null,
  puan integer not null check (puan >= 0),
  servis integer not null check (servis between 0 and 70),
  build text,
  created_at timestamptz not null default now(),
  primary key(oyuncu,gun));
alter table public.yaris_gruplar enable row level security;
alter table public.yaris_uyeler enable row level security;
alter table public.yaris_skorlar enable row level security;
revoke all on public.yaris_gruplar, public.yaris_uyeler, public.yaris_skorlar from anon, authenticated;

-- günün kuralı (istemcideki GS_RULES sırasıyla aynı; 14 Aralık 2026 = 0)
create or replace function public.yaris_kural(d date) returns text language sql immutable set search_path = public as $f$
  select (array['yagmur','elektrik','bayram','aksam','pazar','cay','elestirmen','dugun','ogle','kar','soba','balik'])[(((d - date '2026-12-14') % 12) + 12) % 12 + 1] $f$;
create or replace function public.yaris_oyuncu(p_token text) returns text language sql immutable set search_path = public as $f$
  select case when p_token ~ '^[A-Za-z0-9]{24}$' then encode(sha256(convert_to(p_token,'UTF8')),'hex') end $f$;

create or replace function public.yaris_grup_kur(p_token text, p_nick text) returns json
language plpgsql security definer set search_path = public as $f$
declare o text := yaris_oyuncu(p_token); n text := btrim(regexp_replace(coalesce(p_nick,''),'\s+',' ','g')); c text; a text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; i int;
begin
  if o is null then return json_build_object('ok',false,'reason','anahtar'); end if;
  if n !~ '^[0-9A-Za-zÇĞİÖŞÜçğıöşü][0-9A-Za-zÇĞİÖŞÜçğıöşü ._-]{0,14}[0-9A-Za-zÇĞİÖŞÜçğıöşü._-]$' then return json_build_object('ok',false,'reason','ad'); end if;
  if (select count(*) from yaris_uyeler where oyuncu=o) >= 5 then return json_build_object('ok',false,'reason','fazla'); end if;
  if (select count(*) from yaris_gruplar where kuran=o and created_at > now() - interval '1 day') >= 3 then return json_build_object('ok',false,'reason','fazla'); end if;
  loop
    c := ''; for i in 1..6 loop c := c || substr(a, 1 + floor(random()*32)::int, 1); end loop;
    exit when not exists (select 1 from yaris_gruplar where code=c);
  end loop;
  insert into yaris_gruplar(code,kuran) values (c,o);
  insert into yaris_uyeler(code,oyuncu,nick) values (c,o,n);
  return json_build_object('ok',true,'code',c);
end $f$;

create or replace function public.yaris_katil(p_token text, p_code text, p_nick text) returns json
language plpgsql security definer set search_path = public as $f$
declare o text := yaris_oyuncu(p_token); n text := btrim(regexp_replace(coalesce(p_nick,''),'\s+',' ','g')); c text := upper(regexp_replace(coalesce(p_code,''),'[^A-Za-z2-9]','','g'));
begin
  if o is null then return json_build_object('ok',false,'reason','anahtar'); end if;
  if n !~ '^[0-9A-Za-zÇĞİÖŞÜçğıöşü][0-9A-Za-zÇĞİÖŞÜçğıöşü ._-]{0,14}[0-9A-Za-zÇĞİÖŞÜçğıöşü._-]$' then return json_build_object('ok',false,'reason','ad'); end if;
  if not exists (select 1 from yaris_gruplar where code=c) then return json_build_object('ok',false,'reason','kod'); end if;
  if exists (select 1 from yaris_uyeler where code=c and lower(nick)=lower(n) and oyuncu<>o) then return json_build_object('ok',false,'reason','ad'); end if;
  if exists (select 1 from yaris_uyeler where code=c and oyuncu=o) then
    update yaris_uyeler set nick=n where code=c and oyuncu=o;
    return json_build_object('ok',true,'code',c);
  end if;
  if (select count(*) from yaris_uyeler where code=c) >= 30 then return json_build_object('ok',false,'reason','dolu'); end if;
  if (select count(*) from yaris_uyeler where oyuncu=o) >= 5 then return json_build_object('ok',false,'reason','fazla'); end if;
  insert into yaris_uyeler(code,oyuncu,nick) values (c,o,n);
  return json_build_object('ok',true,'code',c);
end $f$;

-- skor: oyuncu+gün başına bir kez yazılır, sonra değişmez. Sınırlar: dev/servis/test/gs_bot.js kusursuz bot × 1,5
create or replace function public.yaris_skor_gonder(p_token text, p_day date, p_rule text, p_score integer, p_served integer, p_build text) returns json
language plpgsql security definer set search_path = public as $f$
declare o text := yaris_oyuncu(p_token); t timestamp := now() at time zone 'Europe/Istanbul'; caps jsonb := '{"yagmur": {"mps": 49, "cap": 2550}, "elektrik": {"mps": 49, "cap": 3350}, "bayram": {"mps": 55, "cap": 2850}, "aksam": {"mps": 62, "cap": 3250}, "pazar": {"mps": 49, "cap": 2400}, "cay": {"mps": 55, "cap": 4150}, "elestirmen": {"mps": 147, "cap": 3350}, "dugun": {"mps": 61, "cap": 2400}, "ogle": {"mps": 49, "cap": 2550}, "kar": {"mps": 59, "cap": 2850}, "soba": {"mps": 49, "cap": 3450}, "balik": {"mps": 49, "cap": 2250}}'::jsonb; k jsonb;
begin
  if o is null then return json_build_object('ok',false,'reason','anahtar'); end if;
  if p_day is null or not (p_day = t::date or (p_day = t::date - 1 and t::time < time '00:30')) then return json_build_object('ok',false,'reason','gun'); end if;
  if p_rule is distinct from yaris_kural(p_day) then return json_build_object('ok',false,'reason','kural'); end if;
  k := caps -> p_rule;
  if p_served is null or p_score is null or p_served < 0 or p_served > 70 or p_score < 0
     or p_score > p_served * (k->>'mps')::int or p_score > (k->>'cap')::int then return json_build_object('ok',false,'reason','sinir'); end if;
  insert into yaris_skorlar(oyuncu,gun,kural,puan,servis,build) values (o,p_day,p_rule,p_score,p_served,left(coalesce(p_build,''),40))
  on conflict (oyuncu,gun) do nothing;
  if not found then return json_build_object('ok',false,'reason','tekrar'); end if;
  return json_build_object('ok',true);
end $f$;

-- haftalık tablo: grup kodunu bilen görür; sadece takma ad ve puan döner
create or replace function public.yaris_tablo(p_token text, p_code text, p_week date) returns json
language plpgsql security definer stable set search_path = public as $f$
declare o text := yaris_oyuncu(p_token); c text := upper(regexp_replace(coalesce(p_code,''),'[^A-Za-z2-9]','','g')); t date := (now() at time zone 'Europe/Istanbul')::date;
begin
  if not exists (select 1 from yaris_gruplar where code=c) then return json_build_object('ok',false,'reason','kod'); end if;
  if p_week is null or extract(isodow from p_week) <> 1 then return json_build_object('ok',false,'reason','hafta'); end if;
  return json_build_object('ok',true,'rows',coalesce((
    select json_agg(json_build_object('nick',r.nick,'total',r.total,'days',r.days,'today',r.today,'me',r.me) order by r.total desc, lower(r.nick))
    from (select u.nick, coalesce(sum(s.puan),0)::int total, count(s.gun)::int days,
                 max(s.puan) filter (where s.gun = t) today, (u.oyuncu = o) me
          from yaris_uyeler u left join yaris_skorlar s on s.oyuncu=u.oyuncu and s.gun between p_week and p_week + 6
          where u.code=c group by u.oyuncu, u.nick) r),'[]'::json));
end $f$;

revoke all on function public.yaris_kural(date), public.yaris_oyuncu(text) from public, anon, authenticated;
revoke all on function public.yaris_grup_kur(text,text), public.yaris_katil(text,text,text), public.yaris_skor_gonder(text,date,text,integer,integer,text), public.yaris_tablo(text,text,date) from public;
grant execute on function public.yaris_grup_kur(text,text), public.yaris_katil(text,text,text), public.yaris_skor_gonder(text,date,text,integer,integer,text), public.yaris_tablo(text,text,date) to anon, authenticated;
