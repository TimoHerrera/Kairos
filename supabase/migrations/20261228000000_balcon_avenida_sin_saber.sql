-- Balcón y avenida pueden no saberse: null es "el aviso no lo dice".
-- Hay que correrla antes de publicar el código que guarda null: con la columna not null, el alta falla.
-- No toca las filas que ya están: ahí un false puede ser un "no" o un "no figura", y no hay forma de distinguirlos.
alter table public.properties
  alter column balcony drop not null,
  alter column balcony drop default,
  alter column on_avenue drop not null,
  alter column on_avenue drop default;
