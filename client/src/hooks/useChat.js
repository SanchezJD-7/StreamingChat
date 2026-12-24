import { useEffect, useRef, useState } from 'react'
import { socket } from '../services/socket'

const STORAGE_KEY = 'stockma_chat_session'

function getStoredSession() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function useChat() {
  const [authView, setAuthView] = useState('choice')
  const [currentUser, setCurrentUser] = useState(null)
  const [users, setUsers] = useState([])
  const [selectedChat, setSelectedChat] = useState(null)
  const [messages, setMessages] = useState([])
  const [draft, setDraft] = useState('')
  const [toast, setToast] = useState(null)
  const [isRestoringSession, setIsRestoringSession] = useState(() => Boolean(getStoredSession()?.sessionToken))
  const [authLoading, setAuthLoading] = useState(false)
  const [isLoadingMessages, setIsLoadingMessages] = useState(false)
  const [registerForm, setRegisterForm] = useState({ name: '', username: '', organization: '', password: '' })
  const [loginForm, setLoginForm] = useState({ username: '', password: '' })

  const selectedChatRef = useRef(null)

  useEffect(() => {
    selectedChatRef.current = selectedChat
  }, [selectedChat])

  useEffect(() => {
    if (!toast) return undefined
    const timeout = setTimeout(() => setToast(null), 3000)
    return () => clearTimeout(timeout)
  }, [toast])

  useEffect(() => {
    function onChatMessage(message) {
      const currentChat = selectedChatRef.current
      if (!currentChat) return

      const sameDm =
        currentChat.type === 'dm' &&
        message.chatType === 'dm' &&
        message.chatTarget === currentChat.target

      const sameOrg =
        currentChat.type === 'org' &&
        message.chatType === 'org' &&
        message.chatTarget === currentChat.target

      if (sameDm || sameOrg) {
        setMessages((prev) => [...prev, message])
      }
    }

    socket.on('chatMessagee', onChatMessage)
    return () => socket.off('chatMessagee', onChatMessage)
  }, [])

  function showToast(message, type = 'success') {
    setToast({ message, type })
  }

  function clearSession() {
    localStorage.removeItem(STORAGE_KEY)
    setCurrentUser(null)
    setUsers([])
    setSelectedChat(null)
    setMessages([])
    setDraft('')
    setAuthView('choice')
  }

  function handleSessionError(response) {
    const message = response?.error
    if (
      message === 'No hay sesión activa.' ||
      message === 'Sesión no encontrada.' ||
      message === 'Sesión inválida.'
    ) {
      showToast('La sesión expiró. Inicia sesión nuevamente.', 'error')
      clearSession()
      return true
    }
    return false
  }

  function loadUsers() {
    socket.emit('usersList', (response) => {
      if (!response?.ok) {
        if (handleSessionError(response)) return
        showToast(response?.error || 'No se pudieron cargar los usuarios.', 'error')
        return
      }
      setUsers(response.users)
    })
  }

  useEffect(() => {
    function restoreSession() {
      const storedSession = getStoredSession()
      if (!storedSession?.sessionToken) {
        setIsRestoringSession(false)
        return
      }

      socket.emit('sessionRestore', { sessionToken: storedSession.sessionToken }, (response) => {
        if (!response?.ok) {
          clearSession()
          setIsRestoringSession(false)
          return
        }

        setCurrentUser(response.user)
        setAuthView('app')
        setIsRestoringSession(false)
        loadUsers()
      })
    }

    if (socket.connected) restoreSession()
    socket.on('connect', restoreSession)
    return () => { socket.off('connect', restoreSession) }
  }, [])

  function handleRegisterChange(e) {
    const { name, value } = e.target
    setRegisterForm((prev) => ({ ...prev, [name]: value }))
  }

  function handleLoginChange(e) {
    const { name, value } = e.target
    setLoginForm((prev) => ({ ...prev, [name]: value }))
  }

  function handleRegister(e) {
    e.preventDefault()
    setAuthLoading(true)

    socket.emit('register', registerForm, (response) => {
      setAuthLoading(false)
      if (!response?.ok) {
        showToast(response?.error || 'No se pudo completar el registro.', 'error')
        return
      }

      showToast('Registro guardado correctamente.', 'success')
      setLoginForm({ username: registerForm.username, password: '' })
      setRegisterForm({ name: '', username: '', organization: '', password: '' })
      setAuthView('login')
    })
  }

  function handleLogin(e) {
    e.preventDefault()
    setAuthLoading(true)

    socket.emit('login', loginForm, (response) => {
      if (!response?.ok) {
        setAuthLoading(false)
        showToast(response?.error || 'No se pudo iniciar sesión.', 'error')
        return
      }

      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        sessionToken: response.sessionToken,
      }))

      setCurrentUser(response.user)
      setAuthView('app')
      showToast(`Bienvenido, ${response.user.name}.`, 'success')
      loadUsers()
      setAuthLoading(false)
    })
  }

  function openChat(chat) {
    setSelectedChat(chat)
    setMessages([])
    setIsLoadingMessages(true)

    socket.emit(
      'chatJoin',
      { chatType: chat.type, chatTarget: chat.target },
      (response) => {
        setIsLoadingMessages(false)

        if (!response?.ok) {
          if (handleSessionError(response)) return
          showToast(response?.error || 'No se pudo abrir el chat.', 'error')
          return
        }

        const normalizedChat = {
          ...chat,
          target: chat.type === 'dm' ? response.chatTarget : chat.target,
        }

        setSelectedChat(normalizedChat)
        selectedChatRef.current = normalizedChat
        setMessages(response.messages || [])
      }
    )
  }

  function handleSend(e) {
    e.preventDefault()
    const content = draft.trim()
    if (!content || !selectedChat) return

    socket.emit(
      'chatMessagee',
      {
        chatType: selectedChat.type,
        chatTarget: selectedChat.type === 'dm' ? selectedChat.userId : selectedChat.target,
        content,
      },
      (response) => {
        if (!response?.ok) {
          if (handleSessionError(response)) return
          showToast(response?.error || 'No se pudo enviar el mensaje.', 'error')
        }
      }
    )

    setDraft('')
  }

  function closeChat() {
    setSelectedChat(null)
    selectedChatRef.current = null
    setMessages([])
    setDraft('')
  }

  function logout() {
    localStorage.removeItem(STORAGE_KEY)
    setCurrentUser(null)
    setUsers([])
    setSelectedChat(null)
    setMessages([])
    setDraft('')
    setAuthView('choice')
  }

  return {
    authView,
    setAuthView,
    currentUser,
    users,
    selectedChat,
    messages,
    draft,
    setDraft,
    toast,
    isRestoringSession,
    authLoading,
    isLoadingMessages,
    registerForm,
    loginForm,
    handleRegisterChange,
    handleLoginChange,
    handleRegister,
    handleLogin,
    loadUsers,
    openChat,
    closeChat,
    handleSend,
    logout,
  }
}
