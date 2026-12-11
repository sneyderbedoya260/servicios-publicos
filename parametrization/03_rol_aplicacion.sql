-- =====================================================================
-- Rol propio de los microservicios (mínimo privilegio)
-- Ejecutar DESPUÉS de 01 y 02. Los microservicios se conectan por el pooler
-- con el usuario  servpub_app.<ref-del-proyecto>  en vez de postgres:
--   * solo puede leer y escribir datos (select/insert/update/delete);
--   * no puede crear, borrar ni alterar tablas;
--   * las tablas tienen RLS: este rol tiene una política que le permite todo,
--     mientras que anon/authenticated (Data API) no ven ninguna fila.
-- La contraseña NO va en el repositorio: se genera aleatoria dentro de la base
-- (bloque de abajo) y se copia solo a la variable DATABASE_URL del panel de Vercel.
-- =====================================================================

-- 1) Crear el rol con una contraseña aleatoria generada por PostgreSQL
create temp table _clave as
  select replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '') as clave;

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'servpub_app') then
    execute format('alter role servpub_app with login password %L', (select clave from _clave));
  else
    execute format('create role servpub_app with login password %L', (select clave from _clave));
  end if;
end $$;

-- 2) Permisos solo sobre los dos esquemas del proyecto
grant usage on schema authentication, servicios_publicos to servpub_app;
grant select, insert, update, delete on all tables in schema authentication, servicios_publicos to servpub_app;
grant usage, select on all sequences in schema authentication, servicios_publicos to servpub_app;

-- 3) Políticas RLS: el rol de la aplicación puede trabajar con todas las filas
do $$
declare t record;
begin
  for t in
    select schemaname, tablename from pg_tables
    where schemaname in ('authentication', 'servicios_publicos')
  loop
    execute format('drop policy if exists servpub_app_todo on %I.%I', t.schemaname, t.tablename);
    execute format('create policy servpub_app_todo on %I.%I for all to servpub_app using (true) with check (true)',
                   t.schemaname, t.tablename);
  end loop;
end $$;

-- 4) Mostrar la contraseña generada (copiarla al panel de Vercel; no guardarla en el repositorio)
select clave from _clave;
