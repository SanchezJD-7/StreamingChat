import express from 'express'
import morgan from 'morgan'
import path from 'node:path'
import dotenv from 'dotenv'
import { Server } from 'socket.io'
import { createServer } from 'http'
import { fileURLToPath } from 'node:url'
import { createClient } from '@libsql/client'
import crypto from 'node:crypto'
import { promisify } from 'node:util'

const scryptAsync = promisify(crypto.scrypt)

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

dotenv.config()

const port = process.env.PORT || 3000
const app = express()
const server = createServer(app)
const io = new Server(server, { cors: { origin: '*' } })

const dbUrl = process.env.DB_URL
const dbToken = process.env.DB_TOKEN

if (!dbUrl || !dbToken) {
    console.error('Faltan DB_URL o DB_TOKEN en las variables de entorno (.env). Abortando.')
    process.exit(1)
}

const db = createClient({
    url: dbUrl,
    authToken: dbToken
})

async function hashPassword(password) {
    const salt = crypto.randomBytes(16).toString('hex')
    const hash = (await scryptAsync(password, salt, 64)).toString('hex')
    return `${salt}:${hash}`
}

async function verifyPassword(password, storedValue) {
    if (!storedValue || !storedValue.includes(':')) return false
    const [salt, originalHash] = storedValue.split(':')
    const hashBuffer = await scryptAsync(password, salt, 64)
    const originalBuffer = Buffer.from(originalHash, 'hex')

    if (originalBuffer.length !== hashBuffer.length) return false
    return crypto.timingSafeEqual(originalBuffer, hashBuffer)
}

function createSessionToken() {
    return crypto.randomBytes(32).toString('hex')
}

await db.execute(`
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        username TEXT UNIQUE,
        phone TEXT NOT NULL UNIQUE,
        organization TEXT NOT NULL,
        password_hash TEXT,
        session_token TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
`)

try {
    await db.execute('ALTER TABLE users ADD COLUMN password_hash TEXT')
} catch (error) { }

try {
    await db.execute('ALTER TABLE users ADD COLUMN username TEXT')
} catch (error) { }

try {
    await db.execute('ALTER TABLE users ADD COLUMN session_token TEXT')
} catch (error) { }

try {
    await db.execute('CREATE UNIQUE INDEX IF NOT EXISTS idx_users_username ON users(username)')
} catch (error) { }

await db.execute(`
    CREATE TABLE IF NOT EXISTS chat_messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        content TEXT NOT NULL,
        username TEXT NOT NULL,
        sender_id INTEGER NOT NULL,
        chat_type TEXT NOT NULL,
        chat_target TEXT NOT NULL,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
`)

const clientDist = path.resolve(__dirname, '../client/dist')

function getDmTarget(userIdA, userIdB) {
    const [first, second] = [Number(userIdA), Number(userIdB)].sort((a, b) => a - b)
    return `dm:${first}:${second}`
}

function getRoomName(chatType, chatTarget) {
    if (chatType === 'org') return `org:${chatTarget}`
    return chatTarget
}

function toIsoInstant(value) {
    if (!value) return value
    const text = String(value)
    if (text.includes('T')) return text
    return `${text.replace(' ', 'T')}Z`
}

async function getMessages(chatType, chatTarget) {
    const roomTarget = chatType === 'org' ? chatTarget : chatTarget
    const result = await db.execute({
        sql: `
            SELECT id, content, username, sender_id, chat_type, chat_target, created_at
            FROM chat_messages
            WHERE chat_type = ? AND chat_target = ?
            ORDER BY id ASC
        `,
        args: [chatType, roomTarget]
    })

    return result.rows.map((row) => ({
        id: Number(row.id),
        content: row.content,
        username: row.username,
        senderId: Number(row.sender_id),
        chatType: row.chat_type,
        chatTarget: row.chat_target,
        createdAt: toIsoInstant(row.created_at)
    }))
}

io.on('connection', (socket) => {
    console.log(`Usuario conectado: ${socket.id}`)

    socket.on('register', async (data, callback) => {
        const name = data?.name?.trim()
        const username = data?.username?.trim()
        const organization = data?.organization?.trim()
        const password = data?.password?.trim()

        if (!name || !username || !organization || !password) {
            callback?.({ ok: false, error: 'Completa nombre, usuario, organización y contraseña' })
            return
        }

        if (password.length < 6) {
            callback?.({ ok: false, error: 'La contraseña debe tener al menos 6 caracteres' })
            return
        }

        try {
            const existing = await db.execute({
                sql: 'SELECT id FROM users WHERE username = ?',
                args: [username]
            })

            if (existing.rows.length > 0) {
                callback?.({ ok: false, error: 'Ese nombre de usuario ya está registrado' })
                return
            }

            const passwordHash = await hashPassword(password)
            const phone = `auto-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`

            await db.execute({
                sql: 'INSERT INTO users (name, username, phone, organization, password_hash) VALUES (?, ?, ?, ?, ?)',
                args: [name, username, phone, organization, passwordHash]
            })

            callback?.({ ok: true })
        } catch (error) {
            console.error('Error en register:', error)
            callback?.({ ok: false, error: 'No se pudo registrar el usuario' })
        }
    })

    socket.on('login', async (data, callback) => {
        const username = data?.username?.trim()
        const password = data?.password?.trim()

        if (!username || !password) {
            callback?.({ ok: false, error: 'Completa usuario y contraseña' })
            return
        }

        try {
            const result = await db.execute({
                sql: 'SELECT id, name, username, phone, organization, password_hash FROM users WHERE username = ?',
                args: [username]
            })

            const user = result.rows[0]
            const passwordOk = user ? await verifyPassword(password, user.password_hash) : false
            if (!user || !passwordOk) {
                callback?.({ ok: false, error: 'Usuario o contraseña incorrectos' })
                return
            }

            const sessionToken = createSessionToken()
            await db.execute({
                sql: 'UPDATE users SET session_token = ? WHERE id = ?',
                args: [sessionToken, user.id]
            })

            socket.data.user = {
                id: Number(user.id),
                name: user.name,
                username: user.username,
                phone: user.phone,
                organization: user.organization
            }

            callback?.({ ok: true, user: socket.data.user, sessionToken })
        } catch (error) {
            console.error('Error en login:', error)
            callback?.({ ok: false, error: 'No se pudo iniciar sesión' })
        }
    })

    socket.on('sessionRestore', async (data, callback) => {
        const sessionToken = data?.sessionToken?.trim()

        if (!sessionToken) {
            callback?.({ ok: false, error: 'Sesión inválida' })
            return
        }

        try {
            const result = await db.execute({
                sql: 'SELECT id, name, username, phone, organization FROM users WHERE session_token = ?',
                args: [sessionToken]
            })

            const user = result.rows[0]
            if (!user) {
                callback?.({ ok: false, error: 'Sesión no encontrada' })
                return
            }

            socket.data.user = {
                id: Number(user.id),
                name: user.name,
                username: user.username,
                phone: user.phone,
                organization: user.organization
            }

            callback?.({ ok: true, user: socket.data.user })
        } catch (error) {
            console.error('Error en sessionRestore:', error)
            callback?.({ ok: false, error: 'No se pudo restaurar la sesión' })
        }
    })

    socket.on('usersList', async (callback) => {
        try {
            const currentUser = socket.data.user
            if (!currentUser) {
                callback?.({ ok: false, error: 'No hay sesión activa' })
                return
            }

            const result = await db.execute({
                sql: 'SELECT id, name, username, phone, organization FROM users WHERE id != ? ORDER BY name ASC',
                args: [currentUser.id]
            })

            const users = result.rows.map((row) => ({
                id: Number(row.id),
                name: row.name,
                username: row.username,
                phone: row.phone,
                organization: row.organization
            }))

            callback?.({ ok: true, users })
        } catch (error) {
            console.error('Error en usersList:', error)
            callback?.({ ok: false, error: 'No se pudo cargar la lista de usuarios' })
        }
    })

    socket.on('chatJoin', async (data, callback) => {
        try {
            const currentUser = socket.data.user
            if (!currentUser) {
                callback?.({ ok: false, error: 'No hay sesión activa' })
                return
            }

            const { chatType } = data ?? {}
            let chatTarget = data?.chatTarget

            if (chatType === 'dm') {
                chatTarget = getDmTarget(currentUser.id, chatTarget)
            }

            if (!chatType || !chatTarget) {
                callback?.({ ok: false, error: 'Chat inválido' })
                return
            }

            const roomName = getRoomName(chatType, chatTarget)
            socket.join(roomName)

            const messages = await getMessages(chatType, chatTarget)
            callback?.({ ok: true, messages, chatTarget })
        } catch (error) {
            console.error('Error en chatJoin:', error)
            callback?.({ ok: false, error: 'No se pudo abrir el chat' })
        }
    })

    socket.on('chatMessagee', async (data, callback) => {
        try {
            const currentUser = socket.data.user
            if (!currentUser) {
                callback?.({ ok: false, error: 'No hay sesión activa' })
                return
            }

            const { chatType } = data ?? {}
            const content = data?.content?.trim()
            let chatTarget = data?.chatTarget

            if (!content || !chatType || !chatTarget) {
                callback?.({ ok: false, error: 'Mensaje inválido' })
                return
            }

            if (chatType === 'dm') {
                chatTarget = getDmTarget(currentUser.id, chatTarget)
            }

            const roomName = getRoomName(chatType, chatTarget)

            const result = await db.execute({
                sql: `
                    INSERT INTO chat_messages (content, username, sender_id, chat_type, chat_target)
                    VALUES (?, ?, ?, ?, ?)
                `,
                args: [content, currentUser.name, currentUser.id, chatType, chatTarget]
            })

            const message = {
                id: Number(result.lastInsertRowid),
                content,
                username: currentUser.name,
                senderId: currentUser.id,
                chatType,
                chatTarget,
                createdAt: new Date().toISOString()
            }

            io.to(roomName).emit('chatMessagee', message)
            callback?.({ ok: true, message })
        } catch (error) {
            console.error('Error en chatMessage:', error)
            callback?.({ ok: false, error: 'No se pudo enviar el mensaje' })
        }
    })

    socket.on('disconnect', () => {
        console.log(`El usuario ${socket.id} se ha desconectado`)
    })
})

app.use(morgan('dev'))
app.use(express.static(clientDist))

app.get('/health', (_req, res) => { res.json({ ok: true }) })

app.use((req, res) => { res.sendFile(path.join(clientDist, 'index.html')) })

server.listen(port, () => { console.log(`Server is running on port ${port}`) })
