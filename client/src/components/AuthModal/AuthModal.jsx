import { useEffect, useRef, useState } from 'react'
import './AuthModal.css'
import logo from '../../assets/Stockma_logo.png'
import CircularProgress from '@mui/material/CircularProgress'

const ORGANIZATIONS = ['Banco 1', 'Banco 2', 'Banco 3']

export function AuthModal({ authView, setAuthView, registerForm, loginForm, onRegisterChange, onLoginChange, onRegister, onLogin, toast, authLoading }) {
  const [orgOpen, setOrgOpen] = useState(false)
  const orgRef = useRef(null)

  useEffect(() => {
    function handleClickOutside(event) {
      if (orgRef.current && !orgRef.current.contains(event.target)) {
        setOrgOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  function handleOrganizationSelect(value) {
    onRegisterChange({ target: { name: 'organization', value } })
    setOrgOpen(false)
  }

  function handleRegisterSubmit(e) {
    if (!registerForm.organization) {
      e.preventDefault()
      setOrgOpen(true)
      return
    }
    onRegister(e)
  }

  return (
    <div className='auth-layout'>
      <div className={`modal-card ${authView === 'register' ? 'modal-card--register' : ''}`}>
        {authView === 'choice' && (
          <>
            <div className='modal-brand'>
              <img src={logo} alt='Stockma' className='modal-logo' />
              <p className='modal-eyebrow'>Stockma chat</p>
            </div>
            <h1 className='modal-title'>Streaming chat con Stockma.io</h1>
            <p className='modal-text'>
              Inicia sesión o regístrate para chatear con usuarios y organizaciones.
            </p>
            <div className='modal-actions'>
              <button className='btn-primary' onClick={() => setAuthView('login')}>Iniciar sesión</button>
              <button className='btn-secondary' onClick={() => setAuthView('register')}>Registrarse </button>
            </div>
          </>
        )}

        {authView === 'register' && (
          <>
            <div className='modal-brand'>
              <img src={logo} alt='Stockma' className='modal-logo' />
              <p className='modal-eyebrow'>Stockma chat</p>
            </div>
            <h2 className='modal-title'>Bienvenido al panel de registro</h2>
            <form className='form' onSubmit={handleRegisterSubmit}>

              <div className='form-grid'>

                <label className='field'>
                  <span>Nombre</span>
                  <input name='name' value={registerForm.name} onChange={onRegisterChange} required />
                </label>

                <label className='field'>
                  <span>Nombre de usuario</span>
                  <input name='username' value={registerForm.username} onChange={onRegisterChange} required />
                </label>

                <div className='field'>
                  <span>Organización</span>
                  <div className={`custom-select ${orgOpen ? 'is-open' : ''}`} ref={orgRef}>
                    <button
                      type='button'
                      className={`custom-select-trigger ${!registerForm.organization ? 'is-placeholder' : ''}`}
                      onClick={() => setOrgOpen((prev) => !prev)}
                      aria-haspopup='listbox'
                      aria-expanded={orgOpen}
                    >
                      <span>{registerForm.organization || 'Selecciona una organización'}</span>
                      <svg className='custom-select-caret' width='16' height='16' viewBox='0 0 24 24' fill='none' aria-hidden='true'>
                        <path d='M6 9l6 6 6-6' stroke='currentColor' strokeWidth='1.8' strokeLinecap='round' strokeLinejoin='round' />
                      </svg>
                    </button>

                    {orgOpen && (
                      <div className='custom-select-menu' role='listbox'>
                        {ORGANIZATIONS.map((org) => (
                          <button
                            key={org}
                            type='button'
                            role='option'
                            aria-selected={registerForm.organization === org}
                            className={`custom-select-option ${registerForm.organization === org ? 'is-selected' : ''}`}
                            onClick={() => handleOrganizationSelect(org)}
                          >
                            <span>{org}</span>
                            {registerForm.organization === org && (
                              <svg width='16' height='16' viewBox='0 0 24 24' fill='none' aria-hidden='true'>
                                <path d='M5 12.5l4 4 10-9' stroke='currentColor' strokeWidth='1.8' strokeLinecap='round' strokeLinejoin='round' />
                              </svg>
                            )}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <label className='field'>
                  <span>Contraseña</span>
                  <input name='password' type='password' value={registerForm.password} onChange={onRegisterChange} required minLength={6} />
                </label>
              </div>

              {toast?.type === 'error' && <p className='form-error'>{toast.message}</p>}

              <div className='modal-actions'>
                <button type='button' className='btn-secondary' onClick={() => setAuthView('choice')}> Cancelar </button>
                <button type='submit' className='btn-primary btn-loading' disabled={authLoading}>{authLoading && <CircularProgress size={18} color='inherit' />} Guardar</button>
              </div>
            </form>
          </>
        )}

        {authView === 'login' && (
          <>
            <div className='modal-brand'>
              <img src={logo} alt='Stockma' className='modal-logo' />
              <p className='modal-eyebrow'>Stockma chat</p>
            </div>
            <h2 className='modal-title'>Iniciar sesión</h2>
            <form className='form' onSubmit={onLogin}>

              <label className='field'>
                <span>Nombre de usuario</span>
                <input name='username' value={loginForm.username} onChange={onLoginChange} required />
              </label>

              <label className='field'>
                <span>Contraseña</span>
                <input name='password' type='password' value={loginForm.password} onChange={onLoginChange} required />
              </label>

              {toast?.type === 'error' && <p className='form-error'>{toast.message}</p>}

              <div className='modal-actions'>
                <button type='button' className='btn-secondary' onClick={() => setAuthView('choice')}>  Cancelar </button>
                <button type='submit' className='btn-primary btn-loading' disabled={authLoading}>{authLoading && <CircularProgress size={18} color='inherit' />} Entrar </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  )
}
