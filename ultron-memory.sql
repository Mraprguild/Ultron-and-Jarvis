begin;
create schema if not exists ultron_private;
create table if not exists ultron_private.voice_notes (
  assistant text primary key check (assistant in ('ultron','jarvis')),
  notes text[] not null default '{}' check (cardinality(notes)<=6)
);
alter table ultron_private.voice_notes enable row level security;
revoke all on ultron_private.voice_notes from public, anon, authenticated;
grant usage on schema ultron_private to service_role;
grant select,insert,update,delete on ultron_private.voice_notes to service_role;

create or replace function public.ultron_memory_v1(persona text, operation text, fact text default null)
returns text[] language plpgsql security invoker set search_path = '' as $$
declare items text[];
begin
 if persona is null or persona not in ('ultron','jarvis') then raise exception 'Invalid assistant'; end if;
 if operation='save' then
  if fact is null or length(trim(fact)) not between 1 and 240 then raise exception 'Invalid note'; end if;
  insert into ultron_private.voice_notes as v (assistant,notes) values(persona,array[trim(fact)])
  on conflict (assistant) do update set notes=
    (array_prepend(trim(fact), array_remove(v.notes,trim(fact))))[1:6]
  returning notes into items;
 elsif operation='clear' then
  delete from ultron_private.voice_notes where assistant=persona;
 elsif operation='read' then
  select notes into items from ultron_private.voice_notes where assistant=persona;
 else raise exception 'Invalid operation';
 end if;
 return coalesce(items,array[]::text[]);
end;
$$;
revoke all on function public.ultron_memory_v1(text,text,text) from public,anon,authenticated;
grant execute on function public.ultron_memory_v1(text,text,text) to service_role;
notify pgrst, 'reload schema';
commit;
