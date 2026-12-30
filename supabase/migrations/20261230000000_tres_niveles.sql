-- Tres niveles en la ficha: must (imprescindible), should (le importa) y could (le gustaría, nice_to_haves).
-- Hasta acá "le importa" se guardaba en must_haves y no descartaba. Se pasa a should_haves tal cual,
-- para que ninguna ficha empiece a descartar propiedades sin que el agente lo haya pedido.
-- Hay que correrla junto con el código nuevo, una sola vez, y después supabase/seed.sql (la demo usa should_haves).
alter table public.buyer_criteria
  add column should_haves text[] not null default '{}',
  add column rooms_ideal integer,
  add column bedrooms_ideal integer;

update public.buyer_criteria
set should_haves = must_haves, must_haves = '{}';

-- De qué nota salió cada dato: acompaña al cambio de nombre.
update public.buyer_criteria
set field_sources = (field_sources - 'must_haves') || jsonb_build_object('should_haves', field_sources -> 'must_haves')
where field_sources ? 'must_haves';
