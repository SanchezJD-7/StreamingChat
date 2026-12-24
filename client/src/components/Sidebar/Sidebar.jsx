import './Sidebar.css'
import logo from '../../assets/Stockma_logo.png'

export function Sidebar({ currentUser, users, selectedChat, onOpenChat, onRefreshUsers, onLogout }) {
  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-brand">
          <img src={logo} alt="Stockma" className="sidebar-logo" />
          <div>
            <p className="chat-title">Stockma chat</p>
            <p className="chat-subtitle">
              <span className="status-dot" aria-hidden="true" />
              <span className="chat-subtitle-text">{currentUser ? `${currentUser.name} · ${currentUser.organization}` : 'Sin sesión'}</span>
            </p>
          </div>
        </div>
      </div>

      <div className="sidebar-section">
        <p className="section-label">Mi organización</p>
        <button
          className={`list-item ${selectedChat?.type === 'org' ? 'active' : ''}`}
          onClick={() =>
            currentUser &&
            onOpenChat({ type: 'org', target: currentUser.organization, name: currentUser.organization })
          }
          disabled={!currentUser}
        >
          <span className="list-item-title">{currentUser?.organization || '—'}</span>
          <span className="list-item-meta">Chat grupal</span>
        </button>
      </div>

      <div className="sidebar-section sidebar-users">
        <div className="section-row">
          <p className="section-label">Usuarios de la red</p>
          <button className="link-btn" onClick={onRefreshUsers} disabled={!currentUser}>Actualizar</button>
        </div>

        <div className="users-list">
          {users.length === 0 && (
            <p className="empty-list">No hay otros usuarios registrados todavía</p>
          )}

          {users.map((user) => (
            <button
              key={user.id}
              className={`list-item ${selectedChat?.type === 'dm' && selectedChat?.userId === user.id ? 'active' : ''}`}
              onClick={() =>
                onOpenChat({
                  type: 'dm',
                  target: user.id,
                  userId: user.id,
                  name: user.name,
                  organization: user.organization,
                })
              }
            >
              <span className="list-item-title">{user.name}</span>
              <span className="list-item-meta">{user.organization} · @{user.username || user.name}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="sidebar-footer">
        <button className="btn-secondary btn-full" onClick={onLogout} disabled={!currentUser}>Cerrar sesión</button>
      </div>
    </aside>
  )
}
