import './App.css'
import CircularProgress from '@mui/material/CircularProgress'
import { AuthModal } from './components/AuthModal/AuthModal'
import { ChatPanel } from './components/ChatPanel/ChatPanel'
import { Sidebar } from './components/Sidebar/Sidebar'
import { useChat } from './hooks/useChat'

export default function App() {
  const chat = useChat()

  if (chat.isRestoringSession) {
    return (
      <div className="app auth-backdrop">
        <div className="session-loading-screen">
          <CircularProgress size={32} />
        </div>
      </div>
    )
  }

  if (!chat.currentUser) {
    return (
      <div className="app auth-backdrop">
        <AuthModal
          authView={chat.authView}
          setAuthView={chat.setAuthView}
          registerForm={chat.registerForm}
          loginForm={chat.loginForm}
          onRegisterChange={chat.handleRegisterChange}
          onLoginChange={chat.handleLoginChange}
          onRegister={chat.handleRegister}
          onLogin={chat.handleLogin}
          toast={chat.toast}
          authLoading={chat.authLoading}
        />
      </div>
    )
  }

  return (
    <div className="app">

      <div className={`workspace ${chat.selectedChat ? 'mobile-chat-open' : 'mobile-chat-closed'}`}>
        <Sidebar
          currentUser={chat.currentUser}
          users={chat.users}
          selectedChat={chat.selectedChat}
          onOpenChat={chat.openChat}
          onRefreshUsers={chat.loadUsers}
          onLogout={chat.logout}
        />

        <ChatPanel
          currentUser={chat.currentUser}
          selectedChat={chat.selectedChat}
          messages={chat.messages}
          draft={chat.draft}
          onDraftChange={chat.setDraft}
          onSend={chat.handleSend}
          isLoadingMessages={chat.isLoadingMessages}
          onBack={chat.closeChat}
        />
      </div>
    </div>
  )
}
