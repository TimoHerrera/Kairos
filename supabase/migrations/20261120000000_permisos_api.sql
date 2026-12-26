-- Permisos de la Data API, explícitos.
-- Supabase ya no siempre da acceso automático a las tablas nuevas ("Grant API access to new tables
-- automatically" puede venir apagado). Sin estos grants, la app no puede leer ni escribir nada.
-- Solo el rol authenticated (incluye la demo anónima); anon no toca tablas. La RLS sigue filtrando por agente.

grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
revoke all on all tables in schema public from anon;
