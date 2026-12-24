# Stockma chat

Demo de chat en tiempo real con **Node.js + Express + Socket.IO + React + Turso (libSQL)**.

La idea es poder practicar WebSockets: cómo se emiten y reciben eventos para chatear en tiempo real con usuarios o con tu organización.

La app permite:
- Registrarse con nombre, nombre de usuario, organización y contraseña.
- Iniciar sesión con nombre de usuario y contraseña.
- Chatear en tiempo real con otros usuarios de la red.
- Chatear por organización (Banco 1, Banco 2, Banco 3).
- Ver historial de mensajes guardado en la base de datos.

## Demo en línea

- URL pública: **https://streamingchat-m5k4.onrender.com**

> Para que dos personas se vean **en tiempo real**, ambas deben estar conectadas al **mismo servidor** (la misma URL).

## Requisitos para correrlo en local

- Node.js 18+ (recomendado 20+)
- npm
- Una cuenta en [Turso](https://turso.tech/) (tiene plan gratuito)

## 1. Clonar e instalar

```bash
git clone <URL_DEL_REPO>
cd StreamingChat
npm install
cd client
npm install
cd ..
```

## 2. Crear la base de datos en Turso

Si ya tienes una base Turso, puedes usarla. Si no, estos son los pasos generales:

1. Crea una cuenta en Turso: https://turso.tech/
2. Instala la CLI de Turso (opcional, también puedes hacerlo desde el panel web): https://docs.turso.tech/cli/introduction
3. Crea una base de datos.
4. Obtén:
   - **DB_URL**: la URL de la base (ejemplo: `libsql://tu-db-usuario.turso.io`)
   - **DB_TOKEN**: el token de autenticación

Guías oficiales:
- https://docs.turso.tech/quickstart
- https://docs.turso.tech/sdk/ts/quickstart

## 3. Configurar variables de entorno

Crea un archivo `.env` en la raíz del proyecto (puedes copiar `.env.example`):

```env
DB_URL=libsql://tu-db-usuario.turso.io
DB_TOKEN=tu_token_de_turso
PORT=3000
```

Notas:
- `DB_URL` y `DB_TOKEN` son necesarios para conectar la app a la base de datos.
- No subas el archivo `.env` a GitHub.
- El proyecto también tiene una URL por defecto en `server/index.js`, pero para tu propio entorno usa tu `DB_URL` y `DB_TOKEN`.

## 4. Ejecutar en local

### Opción A: desarrollo recomendado (cambios en vivo)

Usa 2 terminales:

Terminal 1 (backend, reinicia al cambiar `server/`):

```bash
npm run dev
```

Terminal 2 (frontend, recarga al cambiar `client/src`):

```bash
cd client
npm run dev
```

Abre la URL que muestra Vite (normalmente `http://localhost:5173`).

> Esta es la opción recomendada para desarrollar. No necesitas hacer build en cada cambio.

### Opción B: app integrada (build + server)

Esta opción sirve para probar como quedaría en producción (Express sirviendo `client/dist`).

```bash
cd client
npm run build
cd ..
npm run dev
```

Abre `http://localhost:3000`.

> Si usas esta opción, cada cambio de frontend requiere volver a ejecutar `npm run build` en `client`, porque `localhost:3000` carga los archivos compilados de `dist`.

## 5. Probar la app

1. Abre la app.
2. Registra un usuario (nombre, nombre de usuario, organización y contraseña).
3. Inicia sesión con nombre de usuario y contraseña.
4. Abre otra pestaña/navegador y registra otro usuario.
5. Selecciona un usuario o una organización y envía mensajes.

Qué validar:
- El chat entre usuarios funciona en tiempo real.
- El chat de organización funciona en tiempo real.
- Si no hay mensajes previos, aparece: “Aún no has interactuado...”.
- La sesión permanece abierta hasta cerrar sesión.
- El historial se carga desde la DB al abrir un chat.

## Cómo probar con otra persona

### Opción recomendada (deploy)
1. Despliega la app (Render/Railway/Fly).
2. Comparte la URL pública.
3. Cada persona entra a la misma URL y prueba en tiempo real.

### Opción local
- Cada persona puede clonar el repo y correrlo localmente.
- Si ambos usan la misma base Turso (mismo `DB_URL` y `DB_TOKEN`), compartirán datos/historial.
- Para verse en tiempo real deben estar conectados al **mismo servidor** (no a dos servidores locales distintos).

## Despliegue (referencia)

- Build:
  ```bash
  npm install && npm install --prefix client && npm run build --prefix client
  ```
- Start:
  ```bash
  node ./server/index.js
  ```
- Variables de entorno en la plataforma:
  - `DB_URL`
  - `DB_TOKEN`
  - `PORT` (normalmente la plataforma la asigna)

## Estructura del proyecto

```text
.
├── server/
│   └── index.js        # Servidor Express + Socket.IO + acceso a Turso
├── client/
│   ├── src/
│   │   ├── App.jsx     # UI principal
│   │   ├── hooks/      # Lógica de chat/sesión
│   │   ├── components/ # Componentes (AuthModal, Sidebar, ChatPanel, Toast)
│   │   └── services/   # Cliente Socket.IO
│   └── dist/           # Build de producción (generado)
├── .env.example        # Ejemplo de variables de entorno
├── .env                # Variables de entorno (no subir a Git)
└── package.json
```

## Notas

- La contraseña se guarda hasheada en la base de datos (scrypt).
- No subas el archivo `.env` a GitHub.
- Si cambias el frontend y usas la app servida por Express, ejecuta `npm run build` en `client`.
