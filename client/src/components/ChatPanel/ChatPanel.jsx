import { useEffect, useRef, Fragment } from 'react'
import './ChatPanel.css'
import logo from '../../assets/Stockma_logo.png'
import ArrowForwardIcon from '@mui/icons-material/ArrowForward'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'

function formatTime(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleTimeString('es-AR', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

function dayKey(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
}

function formatDayLabel(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''

  const now = new Date()
  const dayStart = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const diffDays = Math.round((dayStart(now) - dayStart(date)) / 86400000)

  if (diffDays === 0) return 'Hoy'
  if (diffDays === 1) return 'Ayer'
  if (diffDays === 2) return 'Anteayer'

  const month = date.toLocaleDateString('es-AR', { month: 'long' })
  const monthLabel = month.charAt(0).toUpperCase() + month.slice(1)
  return `${monthLabel} ${date.getDate()}, ${date.getFullYear()}`
}

function Avatar({ name }) {
  const initial = (name || '?').trim().charAt(0).toUpperCase() || '?'
  return <div className="avatar" aria-hidden="true">{initial}</div>
}

export function ChatPanel({ currentUser, selectedChat, messages, draft, onDraftChange, onSend, isLoadingMessages, onBack }) {
  const listRef = useRef(null)

  useEffect(() => {
    const node = listRef.current
    if (node) node.scrollTop = node.scrollHeight
  }, [messages])

  const chatTitle = selectedChat
    ? selectedChat.type === 'org'
      ? `Organización: ${selectedChat.target}`
      : `Chat con ${selectedChat.name}`
    : 'Selecciona un chat'

  const chatSubtitle = selectedChat
    ? selectedChat.type === 'org'
      ? 'Canal de tu organización'
      : `Usuario de la red · ${selectedChat.organization}`
    : 'Elige un usuario o tu organización para empezar'

  return (
    <main className="chat-panel">
      <header className="chat-header">
        <div className="chat-header-left">
          <button type="button" className="back-btn" onClick={onBack} aria-label="Volver">
            <ArrowBackIcon fontSize="small" />
          </button>
          <div className="brand-mark" aria-hidden="true">
            <img src={logo} alt="" className="brand-logo" />
          </div>
          <div className="chat-header-info">
            <p className="chat-title">{chatTitle}</p>
            <p className="chat-subtitle">
              <span className="status-dot" aria-hidden="true" />
              <span className="chat-subtitle-text">{chatSubtitle}</span>
            </p>
          </div>
        </div>
      </header>

      <section className="messages" ref={listRef} aria-label="Mensajes del chat">
        {!selectedChat && (
          <div className="empty-chat">
            <p className="empty-chat-title">No hay un chat seleccionado</p>
            <p className="empty-chat-text">
              Elige tu organización o un usuario de la red para ver el historial y empezar a chatear.
            </p>
          </div>
        )}

        {selectedChat && !isLoadingMessages && messages.length === 0 && (
          <div className="empty-chat">
            <p className="empty-chat-title">Todavía no hay mensajes</p>
            <p className="empty-chat-text">
              {selectedChat.type === 'org'
                ? 'Aún no has interactuado con esta organización'
                : 'Aún no has interactuado con esta persona'}
            </p>
          </div>
        )}

        {messages.map((msg, index) => {
          const prev = messages[index - 1]
          const label = formatDayLabel(msg.createdAt)
          const startsNewDay = !prev || dayKey(prev.createdAt) !== dayKey(msg.createdAt)
          const mine = currentUser && msg.senderId === currentUser.id
          return (
            <Fragment key={msg.id}>
              {startsNewDay && label && (
                <div className="day-divider">
                  <span>{label}</span>
                </div>
              )}
              <article className={`message-row ${mine ? 'mine' : 'theirs'}`}>
                {!mine && <Avatar name={msg.username} />}
                <div className="bubble-wrap">
                  {!mine && <p className="author">{msg.username}</p>}
                  <div className="bubble">
                    <p className="bubble-text">{msg.content}</p>
                    <span className="bubble-time">{formatTime(msg.createdAt)}</span>
                  </div>
                </div>
              </article>
            </Fragment>
          )
        })}
      </section>

      <footer className="composer">
        <form className="composer-form" onSubmit={onSend}>
          <input
            className="composer-input"
            type="text"
            value={draft}
            onChange={(e) => onDraftChange(e.target.value)}
            placeholder={selectedChat ? 'Escribe un mensaje' : 'Selecciona un chat para escribir'}
            aria-label="Escribe un mensaje"
            autoComplete="off"
            disabled={!selectedChat || !currentUser}
          />
          <button className="send-btn" type="submit" disabled={!draft.trim() || !selectedChat || !currentUser} aria-label="Enviar">
            <ArrowForwardIcon fontSize="small" aria-hidden="true" />
          </button>
        </form>
      </footer>
    </main>
  )
}
