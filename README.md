# Servicios Públicos Domiciliarios — Microservicios en Node.js

Solución para una empresa de servicios públicos domiciliarios (acueducto, energía y gas): administra clientes, servicios contratados, consumos, facturas y PQRS; enriquece los consumos con el **clima** (API REST gratuita Open-Meteo) y usa **IA generativa** (Google Gemini) para explicar los consumos y redactar borradores de respuesta a las PQRS. Todo se reporta en **tres PDF**.

- **Arquitectura:** 3 microservicios independientes (Express, CommonJS, por capas) + interfaz web en React (Vite).
- **Persistencia:** PostgreSQL en Supabase, dos esquemas (`authentication` y `servicios_publicos`), sin usar `public`.
- **Inicio de sesión:** solo con Google (OAuth 2.0, flujo *Authorization Code* implementado en el backend) y JWT HS256.

## Diagrama

```
                     ┌──────────────────────────────────────┐
                     │   Interfaz web en React (Vite)       │
                     │   rama frontend-react · Vercel       │
                     └──────────────┬───────────────────────┘
                                    │ HTTPS + JWT (Authorization: Bearer)
        ┌───────────────────────────┼──────────────────────────────────┐
        ▼                           ▼                                  ▼
┌──────────────────┐      ┌────────────────────┐   HTTPS + JWT  ┌────────────────────┐
│ 1. Autenticación │      │ 2. Servicios       │◄───────────────│ 3. Reportes e IA   │
│ srv-autenticacion│      │    públicos        │  (reenvía el   │ srv-reportes       │
│ Google OAuth 2.0 │      │ srv-servicios      │   token)       │ verifica el JWT    │
│ FIRMA el JWT     │      │ verifica el JWT    │                │ pdfkit (3 PDF)     │
└───────┬──────────┘      └───┬────────────┬───┘                └─────────┬──────────┘
        │                     │            │                              │
        ▼                     ▼            ▼                              ▼
  Supabase: esquema     Supabase: esquema   API REST externa        API de IA generativa
  authentication        servicios_publicos  Open-Meteo (clima)      Google Gemini
        ▲
        │ accounts.google.com (OAuth 2.0)
```

Los tres servicios comparten el mismo `JWT_SECRET`: autenticación lo **firma** y los otros dos lo **verifican** por sí mismos (401 si falta, es falso o venció). Ningún servicio consulta las tablas de otro: reportes pide los datos a servicios públicos por HTTPS.

## Componentes, ramas y direcciones

| Componente | Rama | Plataforma | Dirección pública | Puerto local |
|---|---|---|---|---|
| Microservicio de autenticación | `srv-autenticacion` | Vercel | https://servpub-autenticacion.vercel.app | 3001 |
| Microservicio de servicios públicos | `srv-servicios` | Vercel | https://servpub-servicios.vercel.app | 3000 |
| Microservicio de reportes e IA | `srv-reportes` | Vercel | https://servpub-reportes.vercel.app | 3002 |
| Interfaz en React | `frontend-react` | Vercel (sitio estático) | https://servpub-frontend.vercel.app | 5173 |
| Documentación, SQL, Postman y evidencias | `main` | — (no se despliega) | — | — |

Cada proyecto de Vercel está conectado al repositorio con **su propia rama como rama de producción** y un *Ignored Build Step* que solo construye esa rama. Las ramas no se fusionan entre sí ni en `main`. `GET /` en cada microservicio responde un JSON que confirma que está activo.

> **Para revisar:** abrir https://servpub-frontend.vercel.app e iniciar sesión con **cualquier cuenta de Google** (la app de Google está publicada en producción). No hay roles: toda cuenta con sesión válida ve y gestiona todo.

## Video de demostración

[`docs/video_demostracion.mp4`](docs/video_demostracion.mp4) (5 min, grabado el 11/12/2026). Recorre el sistema funcionando: inicio de sesión con Google, registro de clientes, consumos con el dato del clima traído de Open-Meteo (y el error al repetir un periodo), generación y pago de facturas, y el reporte PDF de PQRS con los borradores de respuesta sugeridos por IA. Para verlo, abrir el enlace; si GitHub no lo reproduce en la página, usar el botón de descarga (*Download raw file*).

## Decisión: cuentas y clientes

Las **cuentas** (personas que inician sesión con Google, esquema `authentication`) son distintas de los **clientes** de la empresa (esquema `servicios_publicos`). Se decidió que **una cuenta (funcionario) gestiona varios clientes**: cada cliente guarda en `cuenta_id` la cuenta que lo registró (dato tomado del JWT, solo como auditoría y sin llave foránea, porque pertenece a otro microservicio). Como no hay roles, toda cuenta con sesión válida ve y gestiona todos los clientes.

## Flujo de inicio de sesión (OAuth 2.0 + JWT)

1. El frontend envía al navegador a `GET /api/auth/google`.
2. El servicio genera un `state` aleatorio, lo **guarda en la base de datos** (vence en 10 min) y redirige a Google pidiendo solo `openid email profile`.
3. Google regresa a `GET /api/auth/google/callback?code=...&state=...`. Se comprueba y se borra el `state` (protección CSRF). Si la persona canceló o Google no entregó un correo, se regresa al frontend con `?error=...&mensaje=...` (error claro).
4. El backend cambia el `code` por los tokens de Google (con el `client_secret`, que solo vive en variables de entorno) y lee el perfil. **El correo identifica la cuenta**: si existe se reutiliza, si no se crea.
5. Se crea un **código de un solo uso** (vence en 5 minutos, guardado en la base) y se redirige a `APP_REDIRECT_URL?codigo=...`. El JWT **nunca viaja en la URL**.
6. El frontend hace `POST /api/auth/oauth/token` con el código y recibe el JWT (id de la cuenta, correo y vencimiento, firmado con HS256, duración `JWT_EXPIRES_IN`). Lo guarda en `localStorage` y lo envía en `Authorization: Bearer` a los tres servicios.

Para probar sin el frontend: poner `APP_REDIRECT_URL=<auth>/api/auth/oauth/resultado`; esa ruta muestra el código recibido.

## API REST externa: Open-Meteo (clima)

- **Qué es:** API pública y gratuita, sin llave. Se usan la geocodificación (`GEOCODING_API_URL`) para convertir la ciudad del cliente en coordenadas y el histórico diario (`CLIMA_API_URL`) para el periodo.
- **Cuándo se llama:** al registrar un consumo (`POST /api/consumos`).
- **Qué dato guarda:** la **temperatura promedio (°C)** y la **precipitación total (mm)** de la ciudad del cliente durante el periodo del consumo (del día 1 al fin de mes, o hasta hoy).
- **Dónde se usa en el negocio:** se muestra al registrar el consumo, va en la tabla del historial de consumos (PDF 2), en la factura (PDF 1) y es la base del análisis de la IA, que explica las variaciones de consumo según el calor y la lluvia.
- **Tolerancia a fallas:** si Open-Meteo no responde o falla, el consumo **se registra igual** con el clima en `null`, se registra el error en el servidor y la respuesta trae un `aviso`. La llamada tiene tiempo límite (4 s), un reintento (patrón Decorador) y un **Circuit Breaker** que, tras 3 fallas seguidas, deja de llamar durante 60 s para no demorar los registros.

## API de IA generativa: Google Gemini

- **Modelo:** `gemini-3.5-flash-lite` (capa gratuita de Google AI Studio; configurable con `IA_MODELO`). Llave solo en la variable `IA_API_KEY`.
- **Historial de consumos (PDF 2):** se envían los consumos reales del cliente por servicio y periodo con su temperatura y lluvia. El prompt pide un párrafo "Tendencia:" (máx. 90 palabras, relacionando consumo y clima, sin inventar cifras) y otro "Recomendación de ahorro:" (máx. 50 palabras).
- **PQRS (PDF 3):** se envían las PQRS **abiertas** (cliente, tipo, asunto, descripción) en una sola llamada y se pide un JSON `[{"id", "borrador"}]` con un borrador formal y empático de máx. 80 palabras por PQRS, sin prometer compensaciones ni fechas.
- **Uso del texto:** se imprime en el PDF con la etiqueta **"SUGERIDO POR IA (Google Gemini) – Borrador que debe revisar un funcionario antes de enviarse al cliente"**. El borrador **no** cambia la PQRS a respondida: eso solo pasa con `PUT /api/pqrs/:id/responder`.
- **Si la IA falla o se agota la cuota (429):** el PDF se genera igual con un texto fijo que lo indica; nunca se cae el servicio ni se detiene la descarga.

## Endpoints

### srv-autenticacion
| Método y ruta | Entrada | Resultado |
|---|---|---|
| `GET /` | — | 200, servicio activo |
| `GET /api/auth/google` | — | 302 a Google con `state` |
| `GET /api/auth/google/callback` | `code`, `state` (de Google) | 302 a `APP_REDIRECT_URL?codigo=...` o `?error=...` |
| `POST /api/auth/oauth/token` | `{ "codigo" }` | 200 `{ token, tipo, expiraEn, cuenta }`; 400 si falta; 401 si es inválido, ya se usó o venció |
| `GET /api/auth/oauth/resultado` | `?codigo=` | 200 mostrando el código (prueba sin frontend) |
| `GET /api/auth/perfil` | Token | 200 con id, correo, nombre, foto y fechas (sin datos internos) |

### srv-servicios (todos exigen token)
| Recurso | Endpoints |
|---|---|
| Clientes | `GET /api/clientes` · `GET /api/clientes/:id` (con sus servicios) · `POST /api/clientes` · `PUT /api/clientes/:id` · `DELETE /api/clientes/:id` (borrado lógico) |
| Servicios contratados | `GET /api/servicios` · `GET /api/servicios/cliente/:clienteId` · `POST /api/servicios` · `PUT /api/servicios/:id` · `DELETE /api/servicios/:id` |
| Consumos | `GET /api/consumos/servicio/:servicioId` · `POST /api/consumos` · `PUT /api/consumos/:id` · `DELETE /api/consumos/:id` |
| Facturas | `GET /api/facturas/cliente/:clienteId` · `GET /api/facturas/:id` (detalle para reportes) · `POST /api/facturas` · `PUT /api/facturas/:id/pagar` |
| PQRS | `GET /api/pqrs` · `GET /api/pqrs/:id` · `POST /api/pqrs` · `PUT /api/pqrs/:id` (editar si está abierta) · `PUT /api/pqrs/:id/responder` · `DELETE /api/pqrs/:id` |

Cuerpos de ejemplo:

```json
POST /api/clientes   { "documento": "1001234567", "nombre": "María Peña", "direccion": "Calle 10 # 43-21", "ciudad": "Medellín", "telefono": "3001234567", "correo": "maria@example.com" }
POST /api/servicios  { "clienteId": 1, "tipo": "Energía", "numeroMedidor": "EN-550912" }
POST /api/consumos   { "servicioId": 2, "periodo": "2026-11", "fechaLectura": "2026-12-01", "cantidad": 150 }
POST /api/facturas   { "consumoId": 5 }
POST /api/pqrs       { "clienteId": 1, "tipo": "Reclamo", "asunto": "Cobro alto", "descripcion": "..." }
PUT  /api/pqrs/1/responder  { "respuesta": "..." }
```

Reglas de negocio: borrado lógico de clientes (`estado = 0`, los listados muestran solo activos); tipos `Acueducto`, `Energía` o `Gas`; un cliente no puede tener dos servicios **activos** del mismo tipo (409); el valor de la factura se calcula en el servidor con la tarifa del tipo de servicio (cualquier `valorTotal` enviado se ignora); una PQRS nace `abierta` y pasa a `respondida` solo al registrar la respuesta (409 si ya estaba respondida); no se puede eliminar un servicio con consumos o facturas (409) ni modificar/eliminar un consumo ya facturado (409).

Tarifas (patrón Estrategia): Acueducto: cargo fijo $12.500 + $4.200/m³ (desde 22 m³ el m³ sube 30 %). Energía: $850/kWh (desde 173 kWh sube 20 %). Gas: cargo fijo $4.000 + $3.100/m³.

En el frontend, consumos y facturas no se editan desde la pantalla (solo se registran, se eliminan o se pagan) para que nadie cambie una lectura ya facturada; el `PUT /api/consumos/:id` sí existe en la API.

### srv-reportes (todos exigen token; responden `application/pdf` como adjunto)
| Ruta | Contenido | Archivo |
|---|---|---|
| `GET /api/reportes/factura/:facturaId` | Cliente, servicio, periodo, consumo, tarifa, cargo fijo, valor total, estado de pago y clima del periodo | `factura_<id>_periodo_<AAAA-MM>.pdf` |
| `GET /api/reportes/consumos/:clienteId` | Tabla de consumos por servicio y periodo con temperatura y lluvia + análisis sugerido por IA | `historial_consumos_cliente_<id>.pdf` |
| `GET /api/reportes/pqrs` | PQRS agrupadas por cliente con tipo, asunto, estado y fecha; borrador de IA en las abiertas | `reporte_pqrs_<fecha>.pdf` |

Los tres llevan título, fecha y hora de generación, correo de la cuenta que lo pidió, "Página X de Y", tildes y eñes; quien no tiene registros aparece con "Sin registros". Sin token: 401. Si servicios públicos no responde: 503 (o 502 si responde con error) en JSON, nunca un PDF incompleto (el PDF se genera completo en memoria y solo entonces se envía).

**Paquete para el PDF:** [`pdfkit`](https://www.npmjs.com/package/pdfkit) `^0.17.2`, instalado con `npm install pdfkit` y declarado en `dependencies` de `srv-reportes`. Se usan las fuentes estándar Helvetica (codificación WinAnsi, con tildes y ñ).

## Patrones de diseño

Se eligieron los **cuatro patrones del material de clase**: *"4 patrones de diseño que deberías saber para desarrollo web: Observador, Singleton, Estrategia y Decorador"* (freeCodeCamp en español). Los cuatro están implementados en el proyecto, sin librerías, y se usan en el funcionamiento real.

| Patrón | Servicio y archivo | Problema que resuelve | Justificación |
|---|---|---|---|
| **Singleton** | srv-autenticacion y srv-servicios: `src/config/db.js` (`BaseDeDatos.obtenerInstancia()`); srv-servicios: `src/eventos/EventosNegocio.js` (`EventosNegocio.obtenerInstancia()`) | Abrir muchas conexiones a Supabase (el plan gratuito tiene pocas), o tener varias listas de observadores distintas | Una sola instancia del pool `postgres` por proceso, que comparten todos los repositorios, y un solo sujeto de eventos al que avisan todos los services |
| **Estrategia (Strategy)** | srv-servicios: `src/tarifas/estrategiasTarifa.js` | Cada tipo de servicio se cobra distinto (cargo fijo, consumo básico, recargo). Con `if/else` el cálculo crecería con cada servicio nuevo | `CalculadoraTarifa` elige en tiempo de ejecución la estrategia según el tipo (`TarifaAcueducto`, `TarifaEnergia`, `TarifaGas`). Agregar un servicio es agregar una clase sin tocar el cálculo existente, y el valor siempre se calcula en el servidor |
| **Observador (Observer)** | srv-servicios: `src/eventos/EventosNegocio.js` (sujeto), `src/eventos/observadores.js` (observadores) y `src/eventos/index.js` (suscripción) | Varias reacciones ante un mismo hecho del negocio (auditoría, alertas) sin llenar los services de código ajeno | Relación uno a muchos. Al registrar un consumo, generar o pagar una factura y registrar o responder una PQRS, el service llama a `eventos.notificar(...)` y el sujeto ejecuta `actualizar()` en cada observador suscrito: `RegistroAuditoria` deja constancia de qué pasó y qué cuenta lo hizo, y `AlertaConsumoAlto` avisa si el consumo subió 30 % o más frente al periodo anterior. Para agregar otra reacción (por ejemplo, enviar un correo) basta con suscribir otro observador. Un observador que falle no detiene la operación |
| **Decorador (Decorator)** | srv-servicios: `src/externos/decoradores.js`; srv-reportes: `src/ia/decoradores.js` | Agregar reintentos y registro de tiempos a las llamadas a Open-Meteo y a Gemini sin cambiar su código | `conReintentos()` y `conRegistroDeTiempo()` envuelven la función original y le agregan comportamiento; la función base no cambia |

**Otras piezas de apoyo del código** (no se presentan como patrones de la evaluación): adaptadores que convierten las respuestas de Google, Open-Meteo y Gemini al formato del proyecto (`*Adapter.js`); un "cortacircuitos" que deja de llamar a Open-Meteo durante 60 s después de 3 fallas seguidas (`CircuitBreaker.js`); una clase que arma cada PDF de principio a fin (`ReportesFacade.js`) con su generador según el tipo (`FabricaReportes.js`); y repositorios que guardan todo el SQL de cada tabla (`src/repositories/`).

## Validación, encapsulamiento y errores

- **Validación en el servidor** (`src/utils/validaciones.js` y setters de las clases de dominio): textos obligatorios y con tamaño máximo de la columna, documento solo números, correo con formato válido (el de la cuenta viene de Google), tipo de servicio y de PQRS dentro de la lista, consumo número positivo, fecha de lectura no futura y no anterior al periodo, periodo `AAAA-MM` no futuro, identificadores enteros positivos. Responde **400 con el campo** que falla: `{"error": "...", "campo": "nombre"}`.
- **Campos calculados o de control** (valor de la factura, estado de la PQRS, estado del cliente) no tienen setter público: se ignoran si vienen en el cuerpo.
- **Encapsulamiento:** clases de dominio con campos privados `#` y getters/setters que validan (`Cuenta`, `Cliente`, `ServicioContratado`, `Consumo`, `Factura`, `Pqrs`). Las respuestas no incluyen secretos ni datos internos (el perfil no devuelve el id de Google).
- **Capas:** rutas → middleware (`verificarToken`) → controladores (solo `req`/`res`) → services (reglas) → repositorios/modelos (SQL, sin `req`/`res`). En **srv-reportes**, que no tiene base de datos, la capa de datos es el cliente HTTP `src/clientes/ServiciosApiClient.js` (pide los datos a servicios públicos por HTTPS) y las clases de reporte de `src/reportes/` (también con campos privados).
- **Errores:** `try/catch` en controladores, base de datos, API externa, IA, llamadas entre servicios y generación del PDF; manejador central `src/middleware/errorHandler.js` en cada servicio que traduce a 400/401/404/409/500/502/503 y nunca envía la traza ni el SQL (el detalle queda en el registro del servidor).

## Base de datos (Supabase)

Scripts en [`parametrization/`](parametrization):

- `01_authentication.sql`: esquema `authentication` (cuenta, oauth_estado, codigo_sesion).
- `02_servicios_publicos.sql`: esquema `servicios_publicos` (cliente, servicio_contratado, consumo, factura, pqrs) con **datos de ejemplo ficticios**.
- `03_rol_aplicacion.sql`: crea el rol **`servpub_app`** (mínimo privilegio: solo lee y escribe datos de los dos esquemas, no puede crear ni borrar tablas) con una contraseña aleatoria generada por PostgreSQL, y las políticas RLS que le permiten trabajar con las filas. La contraseña nunca va al repositorio: solo a `DATABASE_URL` en el panel de Vercel.

Se ejecutan en Supabase → SQL Editor (o con cualquier cliente PostgreSQL). Las tablas **no** están en `public`, se revocan permisos a los roles `anon` y `authenticated` y todas tienen **Row Level Security** activado (por la Data API los roles `anon`/`authenticated` no ven ninguna fila; solo el rol de la aplicación tiene política). Conexión por el **pooler** con SSL: en Vercel se usa el modo **transaction (puerto 6543)** con `prepare: false` (variable `DB_PREPARE=false`), como pide la sección 9.3. Usuario `servpub_app.<ref-del-proyecto>` (el rol propio de la aplicación; el pooler acepta cualquier rol con el formato `rol.ref`), host `aws-1-ca-central-1.pooler.supabase.com`:

```
DATABASE_URL=postgresql://servpub_app.<ref>:<contraseña>@aws-1-ca-central-1.pooler.supabase.com:6543/postgres
```

Supabase se usa solo como base de datos (sin Supabase Auth).

## Variables de entorno

| Servicio | Variable | Descripción |
|---|---|---|
| Los tres | `PORT` | Puerto local (3001, 3000, 3002) |
| Los tres | `JWT_SECRET` | **El mismo** en los tres; firma/verifica el JWT |
| Los tres | `CORS_ORIGINS` | Orígenes permitidos o `*` |
| autenticación | `DATABASE_URL`, `DB_PREPARE` | Conexión a Supabase (pooler) |
| autenticación | `JWT_EXPIRES_IN` | Duración del JWT (ej. `8h`) |
| autenticación | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI` | Credenciales OAuth de Google y URL de retorno |
| autenticación | `APP_REDIRECT_URL` | A dónde vuelve el usuario con el código de un solo uso (el frontend) |
| servicios | `DATABASE_URL`, `DB_PREPARE` | Conexión a Supabase (pooler) |
| servicios | `CLIMA_API_URL`, `GEOCODING_API_URL`, `CLIMA_TIMEOUT_MS` | API REST externa Open-Meteo |
| reportes | `SERVICIOS_API_URL`, `SERVICIOS_TIMEOUT_MS` | Dirección HTTPS del microservicio de servicios públicos |
| reportes | `IA_API_URL`, `IA_MODELO`, `IA_API_KEY`, `IA_TIMEOUT_MS` | API de Google Gemini |
| frontend | `VITE_AUTH_URL`, `VITE_SERVICIOS_URL`, `VITE_REPORTES_URL` | Direcciones públicas de los tres microservicios |

Cada rama trae su `.env.example` sin valores secretos. Los valores reales están solo en `.env` (local, ignorado por git) y en el panel de Vercel.

## Configuración de Google (OAuth 2.0)

1. Google Cloud Console → proyecto **Servicios Publicos OAuth** → Google Auth Platform → *Información de la marca* (nombre de la app y correo de asistencia) → *Público*: **Externo**.
2. *Clientes* → **Crear cliente** → tipo **Aplicación web** → URI de redireccionamiento autorizados: `https://servpub-autenticacion.vercel.app/api/auth/google/callback` y `http://localhost:3001/api/auth/google/callback`.
3. Copiar el ID de cliente y el secreto en `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET` (solo en el panel de Vercel / `.env`).
4. Alcances: `openid email profile`.
5. *Información de la marca*: página principal `https://servpub-frontend.vercel.app/`, política de privacidad `https://servpub-frontend.vercel.app/privacidad.html` y dominios autorizados `servpub-autenticacion.vercel.app` y `servpub-frontend.vercel.app`.
6. *Público* → **Publicar app**: la app está **En producción**, así que **cualquier cuenta de Google puede iniciar sesión** (incluida la del instructor). Como solo pide alcances básicos (`openid email profile`), Google no exige verificación ni muestra la pantalla de "app no verificada".

## Instalación local

Requisitos: Node.js 20.12 o superior, git y un proyecto de Supabase.

```bash
git clone https://github.com/sneyderbedoya260/servicios-publicos.git
cd servicios-publicos
# Ejecutar parametrization/01_authentication.sql y 02_servicios_publicos.sql en Supabase

# Cada componente en su propia carpeta (worktree) y su propia terminal:
git worktree add ../srv-autenticacion srv-autenticacion
git worktree add ../srv-servicios srv-servicios
git worktree add ../srv-reportes srv-reportes
git worktree add ../frontend-react frontend-react

cd ../srv-autenticacion && cp .env.example .env && npm install && npm start   # http://localhost:3001
cd ../srv-servicios     && cp .env.example .env && npm install && npm start   # http://localhost:3000
cd ../srv-reportes      && cp .env.example .env && npm install && npm start   # http://localhost:3002
cd ../frontend-react    && cp .env.example .env && npm install && npm run dev # http://localhost:5173
```

Llenar cada `.env` (mismo `JWT_SECRET` en los tres servicios).

## Despliegue (Vercel)

1. Por cada componente, crear un proyecto en Vercel importando este repositorio (o `vercel link` desde la carpeta de la rama).
2. En *Settings → Environments → Production* cambiar la **rama de producción** a la rama del componente (`srv-autenticacion`, `srv-servicios`, `srv-reportes`, `frontend-react`) y en *Settings → Git → Ignored Build Step* usar `if [ "$VERCEL_GIT_COMMIT_REF" = "<rama>" ]; then exit 1; else exit 0; fi`.
3. Los microservicios traen `vercel.json` (todas las rutas van a `api/index.js`, que exporta la app de Express; localmente `npm start` usa `src/server.js` con `PORT`). El frontend se detecta como Vite.
4. Configurar las variables de entorno de la tabla anterior en *Settings → Environment Variables* y volver a desplegar.
5. Registrar en Google la URL de retorno del servicio de autenticación desplegado.

## Pruebas con Postman

Colección: [`postman/servicios-publicos.postman_collection.json`](postman/servicios-publicos.postman_collection.json), apunta a las direcciones desplegadas e incluye casos correctos y de error (400, 401, 404, 409). Para obtener el token: iniciar sesión con Google en https://servpub-frontend.vercel.app, abrir las herramientas del navegador (F12) → *Application/Aplicación* → *Local Storage* → `https://servpub-frontend.vercel.app`, copiar el valor de la clave `token` y pegarlo en la variable `token` de la colección. La petición **"Canjear código por JWT"** necesita un código de un solo uso recién emitido que no haya canjeado el frontend (con `APP_REDIRECT_URL` apuntando a `/api/auth/oauth/resultado`, ver arriba); sin él responde 401, que es el comportamiento esperado para un código inválido o ya usado.

## Evidencias y PDF de ejemplo

Todas tomadas sobre el sistema **desplegado** (10/12/2026), con la cuenta de Google del aprendiz:

| Captura | Qué muestra |
|---|---|
| [01](docs/evidencias/01_despliegue_vercel_autenticacion.jpg) · [02](docs/evidencias/02_despliegue_vercel_servicios.jpg) · [03](docs/evidencias/03_despliegue_vercel_reportes.jpg) · [04](docs/evidencias/04_despliegue_vercel_frontend.jpg) | Despliegue de cada componente en Vercel (estado *Ready*, dominio y rama de origen) |
| [05a](docs/evidencias/05a_login_pantalla_inicio.jpg) · [05b](docs/evidencias/05b_login_google_elegir_cuenta.jpg) · [05c](docs/evidencias/05c_login_google_consentimiento.jpg) · [05d](docs/evidencias/05d_login_exitoso_sesion_iniciada.jpg) | Inicio de sesión con Google (OAuth 2.0): pantalla de inicio, elección de cuenta, consentimiento (`openid email profile`) y sesión iniciada |
| [06](docs/evidencias/06_cliente_error_validacion_400.png) · [07](docs/evidencias/07_cliente_creado.png) | Clientes: error 400 mostrado de forma legible (indica el campo) y cliente creado |
| [08](docs/evidencias/08_servicios_contratados_409_duplicado.png) | Servicios contratados: creación y error 409 por servicio activo duplicado |
| [09](docs/evidencias/09_consumo_con_dato_open_meteo.png) | Consumo registrado con el **dato traído por la API externa** (Open-Meteo: temperatura y lluvia) |
| [10](docs/evidencias/10_facturas_generada_y_pagada.png) | Facturas: valor calculado en el servidor y factura marcada como pagada |
| [11](docs/evidencias/11_pqrs_registrada_y_respondida.png) | PQRS: registro (abierta) y respuesta (respondida) |
| [12](docs/evidencias/12_reporte_factura_descargado.png) · [13](docs/evidencias/13_reporte_consumos_descargado.png) · [14](docs/evidencias/14_reporte_pqrs_descargado.png) | Descarga de cada uno de los tres reportes PDF desde la interfaz |
| [15](docs/evidencias/15_texto_ia_historial_consumos.png) · [16](docs/evidencias/16_texto_ia_borradores_pqrs.png) | **Texto generado por IA** (Gemini) dentro de los PDF, marcado como sugerido |
| [17](docs/evidencias/17_pdf_factura.png) | PDF de factura |

PDF generados por el sistema desplegado: [`docs/reporte_factura_ejemplo.pdf`](docs/reporte_factura_ejemplo.pdf), [`docs/reporte_consumos_ejemplo.pdf`](docs/reporte_consumos_ejemplo.pdf), [`docs/reporte_pqrs_ejemplo.pdf`](docs/reporte_pqrs_ejemplo.pdf).

## Riesgos y decisiones de diseño

- **Falla de un servicio externo:** el clima y la IA son "enriquecimientos": si fallan, la operación principal sigue (consumo guardado con `null`, PDF con texto fijo). El Circuit Breaker evita esperar a un servicio caído.
- **Nube con varias instancias:** el `state` de OAuth y los códigos de un solo uso se guardan en la base de datos, no en memoria; el PDF se genera en memoria y se envía directo (no se guardan archivos).
- **Seguridad del token:** el JWT no viaja en la URL (código de un solo uso de 5 minutos, marcado como usado en una sola sentencia SQL para que no se pueda canjear dos veces).
- **Cuota de la IA:** las PQRS abiertas se envían en **una sola** llamada a Gemini para no gastar la cuota gratuita.
