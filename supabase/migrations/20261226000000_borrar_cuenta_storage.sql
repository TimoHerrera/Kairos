-- Borrar la cuenta: Supabase ya no permite borrar filas de storage.objects desde SQL
-- ("Direct deletion from storage tables is not allowed"), y eso cancelaba todo el borrado.
-- Los archivos los borra la app con la Storage API antes de llamar a esta función.
create or replace function public.kairos_borrar_cuenta()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'No hay una sesión iniciada';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.kairos_borrar_cuenta() from public, anon;
grant execute on function public.kairos_borrar_cuenta() to authenticated;
