-- =====================================================================
-- Esquema servicios_publicos (lo usa SOLO el microservicio srv-servicios)
-- Ejecutar en Supabase > SQL Editor. No se usa el esquema public.
-- =====================================================================
create schema if not exists servicios_publicos;

-- Clientes de la empresa. Borrado lógico con estado = 0.
-- cuenta_id = cuenta de Google que lo registró (sin llave foránea: es de otro microservicio).
create table if not exists servicios_publicos.cliente (
  id              serial primary key,
  documento       varchar(15)  not null,
  nombre          varchar(100) not null,
  direccion       varchar(150) not null,
  ciudad          varchar(60)  not null,
  telefono        varchar(20),
  correo          varchar(120),
  estado          smallint not null default 1 check (estado in (0, 1)),
  cuenta_id       integer,
  fecha_registro  timestamptz not null default now()
);
-- No puede haber dos clientes ACTIVOS con el mismo documento
create unique index if not exists ux_cliente_documento_activo
  on servicios_publicos.cliente (documento) where estado = 1;

-- Servicios contratados: Acueducto, Energía o Gas
create table if not exists servicios_publicos.servicio_contratado (
  id              serial primary key,
  cliente_id      integer not null references servicios_publicos.cliente(id),
  tipo            varchar(10) not null check (tipo in ('Acueducto', 'Energía', 'Gas')),
  numero_medidor  varchar(30) not null,
  estado          smallint not null default 1 check (estado in (0, 1)),
  fecha_inicio    date not null default current_date
);
-- Un cliente no puede tener dos servicios ACTIVOS del mismo tipo
create unique index if not exists ux_servicio_cliente_tipo_activo
  on servicios_publicos.servicio_contratado (cliente_id, tipo) where estado = 1;

-- Consumos (lecturas por periodo) con el dato de clima traído de Open-Meteo
create table if not exists servicios_publicos.consumo (
  id                    serial primary key,
  servicio_id           integer not null references servicios_publicos.servicio_contratado(id),
  periodo               char(7) not null check (periodo ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  fecha_lectura         date not null,
  cantidad              numeric(12, 2) not null check (cantidad > 0),
  temperatura_promedio  numeric(5, 2),
  precipitacion_total   numeric(8, 2),
  fuente_clima          varchar(80),
  fecha_registro        timestamptz not null default now(),
  unique (servicio_id, periodo)
);

-- Facturas: el valor lo calcula el servidor con la tarifa del tipo de servicio
create table if not exists servicios_publicos.factura (
  id                 serial primary key,
  consumo_id         integer not null unique references servicios_publicos.consumo(id),
  servicio_id        integer not null references servicios_publicos.servicio_contratado(id),
  cliente_id         integer not null references servicios_publicos.cliente(id),
  periodo            char(7) not null,
  consumo            numeric(12, 2) not null,
  unidad             varchar(5) not null,
  tarifa             numeric(12, 2) not null,
  cargo_fijo         numeric(12, 2) not null,
  valor_total        numeric(14, 2) not null,
  estado             varchar(10) not null default 'pendiente' check (estado in ('pendiente', 'pagada')),
  fecha_emision      timestamptz not null default now(),
  fecha_vencimiento  date not null,
  fecha_pago         timestamptz
);

-- PQRS: nace abierta y pasa a respondida al registrar la respuesta
create table if not exists servicios_publicos.pqrs (
  id               serial primary key,
  cliente_id       integer not null references servicios_publicos.cliente(id),
  tipo             varchar(10) not null check (tipo in ('Petición', 'Queja', 'Reclamo', 'Sugerencia')),
  asunto           varchar(120) not null,
  descripcion      varchar(1000) not null,
  estado           varchar(10) not null default 'abierta' check (estado in ('abierta', 'respondida')),
  respuesta        varchar(1000),
  fecha_creacion   timestamptz not null default now(),
  fecha_respuesta  timestamptz
);

revoke all on schema servicios_publicos from anon, authenticated;
revoke all on all tables in schema servicios_publicos from anon, authenticated;

-- Row Level Security activado (sin políticas: anon/authenticated no ven filas).
alter table servicios_publicos.cliente enable row level security;
alter table servicios_publicos.servicio_contratado enable row level security;
alter table servicios_publicos.consumo enable row level security;
alter table servicios_publicos.factura enable row level security;
alter table servicios_publicos.pqrs enable row level security;

-- =====================================================================
-- Datos de ejemplo FICTICIOS
-- =====================================================================
insert into servicios_publicos.cliente (documento, nombre, direccion, ciudad, telefono, correo, cuenta_id) values
  ('1001234567', 'María Fernanda Peña',   'Calle 10 # 43-21',        'Medellín', '3001234567', 'maria.pena@example.com', 1),
  ('1009876543', 'Juan Camilo Muñoz',     'Carrera 7 # 72-15',       'Bogotá',   '3109876543', 'juan.munoz@example.com', 1),
  ('1012345678', 'Ana Sofía Gutiérrez',   'Avenida 6N # 25-40',      'Cali',     '3201112233', null,                     1),
  ('9001112223', 'Panadería El Buen Año', 'Calle 84 # 45-10 Local 2','Barranquilla', '6053334455', 'contacto@example.com', 1);

insert into servicios_publicos.servicio_contratado (cliente_id, tipo, numero_medidor, fecha_inicio) values
  (1, 'Acueducto', 'AC-100231', '2025-01-15'),
  (1, 'Energía',   'EN-550912', '2025-01-15'),
  (1, 'Gas',       'GA-778120', '2025-03-01'),
  (2, 'Acueducto', 'AC-200877', '2025-06-10'),
  (2, 'Energía',   'EN-660345', '2025-06-10'),
  (3, 'Energía',   'EN-770111', '2026-02-01');

-- Consumos con el clima ya consultado a Open-Meteo para cada periodo
insert into servicios_publicos.consumo (servicio_id, periodo, fecha_lectura, cantidad, temperatura_promedio, precipitacion_total, fuente_clima) values
  (1, '2026-08', '2026-09-01', 14.5, 22.40, 141.20, 'Open-Meteo (Medellín, 2026-08-01 a 2026-08-31)'),
  (1, '2026-09', '2026-10-01', 16.0, 22.10, 180.60, 'Open-Meteo (Medellín, 2026-09-01 a 2026-09-30)'),
  (1, '2026-10', '2026-11-01', 18.5, 21.70, 260.30, 'Open-Meteo (Medellín, 2026-10-01 a 2026-10-31)'),
  (2, '2026-09', '2026-10-01', 142.0, 22.10, 180.60, 'Open-Meteo (Medellín, 2026-09-01 a 2026-09-30)'),
  (2, '2026-10', '2026-11-01', 188.0, 21.70, 260.30, 'Open-Meteo (Medellín, 2026-10-01 a 2026-10-31)'),
  (4, '2026-10', '2026-11-02', 21.0, 14.90, 120.40, 'Open-Meteo (Bogotá, 2026-10-01 a 2026-10-31)'),
  (5, '2026-10', '2026-11-02', 120.0, 14.90, 120.40, 'Open-Meteo (Bogotá, 2026-10-01 a 2026-10-31)');

-- Facturas calculadas con las mismas tarifas del servidor (Strategy)
insert into servicios_publicos.factura (consumo_id, servicio_id, cliente_id, periodo, consumo, unidad, tarifa, cargo_fijo, valor_total, estado, fecha_emision, fecha_vencimiento, fecha_pago) values
  (1, 1, 1, '2026-08', 14.5, 'm³', 4200, 12500, 73400.00, 'pagada', '2026-09-01 08:00-05', '2026-09-16', '2026-09-10 10:30-05'),
  (2, 1, 1, '2026-09', 16.0, 'm³', 4200, 12500, 79700.00, 'pagada', '2026-10-01 08:00-05', '2026-10-16', '2026-10-12 15:20-05'),
  (5, 2, 1, '2026-10', 188.0, 'kWh', 850, 0, 162350.00, 'pendiente', '2026-11-01 08:00-05', '2026-11-16', null);

insert into servicios_publicos.pqrs (cliente_id, tipo, asunto, descripcion, estado, respuesta, fecha_respuesta) values
  (1, 'Reclamo',    'Cobro alto de energía', 'La factura de energía de octubre llegó mucho más alta que los meses anteriores y en casa somos las mismas personas.', 'abierta', null, null),
  (2, 'Petición',   'Cambio de medidor',     'Solicito la revisión y el cambio del medidor de acueducto porque el vidrio está roto y no se ven los números.', 'abierta', null, null),
  (1, 'Sugerencia', 'Factura digital',       'Sería bueno recibir la factura solo por correo electrónico para ahorrar papel.', 'respondida', 'Gracias por su sugerencia. Desde el próximo periodo podrá activar la factura digital en nuestras oficinas.', now()),
  (3, 'Queja',      'Cortes de energía',     'En el barrio se han presentado tres cortes de energía esta semana sin aviso previo.', 'abierta', null, null);
