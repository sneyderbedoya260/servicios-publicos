-- =====================================================================
-- Esquema authentication (lo usa SOLO el microservicio srv-autenticacion)
-- Ejecutar en Supabase > SQL Editor. No se usa el esquema public.
-- =====================================================================
create schema if not exists authentication;

-- Cuentas que inician sesión con Google. El correo identifica la cuenta.
create table if not exists authentication.cuenta (
  id              serial primary key,
  correo          varchar(150) not null unique,
  nombre          varchar(120) not null,
  google_id       varchar(60),
  foto_url        varchar(500),
  fecha_creacion  timestamptz not null default now(),
  ultimo_ingreso  timestamptz
);

-- Parámetro state de OAuth (protección CSRF). Se guarda en la base y no en memoria,
-- porque el servicio puede tener varias instancias en la nube.
create table if not exists authentication.oauth_estado (
  estado          varchar(64) primary key,
  fecha_creacion  timestamptz not null default now(),
  vence           timestamptz not null
);

-- Código de un solo uso que el frontend cambia por el JWT (vence en 5 minutos).
create table if not exists authentication.codigo_sesion (
  codigo          varchar(64) primary key,
  cuenta_id       integer not null references authentication.cuenta(id) on delete cascade,
  vence           timestamptz not null,
  usado           boolean not null default false,
  fecha_uso       timestamptz
);

-- Supabase expone por su Data API solo los esquemas configurados (public);
-- además se quitan permisos a los roles anónimos por seguridad.
revoke all on schema authentication from anon, authenticated;
revoke all on all tables in schema authentication from anon, authenticated;

-- Row Level Security activado: sin políticas, los roles anon/authenticated no ven filas.
-- El microservicio entra con el dueño de las tablas (postgres), que no se ve afectado.
alter table authentication.cuenta enable row level security;
alter table authentication.oauth_estado enable row level security;
alter table authentication.codigo_sesion enable row level security;

-- Datos de ejemplo ficticios
insert into authentication.cuenta (correo, nombre)
values ('funcionario.demo@example.com', 'Funcionario de Prueba')
on conflict (correo) do nothing;
