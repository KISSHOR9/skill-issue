begin;
create table public.si_orders(
 id text primary key, owner uuid not null references auth.users,
 amount integer not null check(amount in (2000,5000,10000,25000,80000)),
 payment text unique, created_at timestamptz default now()
);
create table public.si_wallet(
 owner uuid primary key references auth.users, balance int not null default 0 check(balance>=0),
 items text[] not null default '{}'
);
alter table public.si_orders enable row level security;
alter table public.si_wallet enable row level security;
revoke all on public.si_orders,public.si_wallet from public,anon,authenticated;
grant select,insert,update on public.si_orders,public.si_wallet to service_role;
create function public.si_capture(oid text,pid text,paise int,uid uuid)
returns boolean language plpgsql set search_path='' as $$
declare o public.si_orders;
begin
 select * into strict o from public.si_orders where id=oid for update;
 if o.amount is distinct from paise or (uid is not null and o.owner<>uid) or pid is null then raise exception 'invalid order'; end if;
 if o.payment is not null then
  if o.payment<>pid then raise exception 'different payment'; end if;
  return false;
 end if;
 update public.si_orders set payment=pid where id=oid;
 insert into public.si_wallet as w(owner,balance) values(o.owner,case paise when 2000 then 20 when 5000 then 55 when 10000 then 120 when 25000 then 340 when 80000 then 1120 end)
 on conflict(owner) do update set balance=w.balance+excluded.balance;
 return true;
end $$;
create function public.si_unlock(uid uuid,item text)
returns public.si_wallet language plpgsql set search_path='' as $$
declare w public.si_wallet; cost int;
begin
 cost:=case item when 'robot' then 40 when 'goblin' then 40 when 'alien' then 65 when 'royal' then 110 when 'skull' then 85 else case when item ~ '^skip:([1-9][0-9]?|100)$' then 8 end end;
 select * into strict w from public.si_wallet where owner=uid for update;
 if cost is null then raise exception 'unknown item';end if;
 if item=any(w.items) then return w;end if;
 if w.balance<cost then raise exception 'insufficient balance';end if;
 update public.si_wallet set balance=balance-cost,items=array_append(items,item) where owner=uid returning * into w;
 return w;
end $$;
revoke execute on function public.si_capture(text,text,int,uuid), public.si_unlock(uuid,text) from public,anon,authenticated;
grant execute on function public.si_capture(text,text,int,uuid), public.si_unlock(uuid,text) to service_role;
commit;
