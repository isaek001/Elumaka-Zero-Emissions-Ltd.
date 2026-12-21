-- ============================================================================
-- Elumaka Zero Emissions Ltd. — Migration 5 of 5
-- Realtime notifications
--
-- Publish the notifications table on Supabase Realtime so the account shell
-- can refresh unread badges and lists while signed in. RLS still decides which
-- rows each signed-in user receives.
-- ============================================================================

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1
       from pg_publication_tables
       where pubname = 'supabase_realtime'
         and schemaname = 'public'
         and tablename = 'notifications'
     )
  then
    alter publication supabase_realtime add table public.notifications;
  end if;
end
$$;
