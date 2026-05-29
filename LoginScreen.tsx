// ─────────────────────────────────────────────────────────────
// LoginScreen.tsx — Pantalla de login con PIN
// Ramal Viajes CRM — usuario único: Martín
// ─────────────────────────────────────────────────────────────
//
// FEATURES:
//  - Un solo usuario: Martín (administrador)
//  - PIN numérico de 4 dígitos
//  - Opción de login con contraseña de texto (toggle)
//  - Persistencia de sesión en localStorage (expirar en 8hs)
//  - "Recordar sesión" checkbox
//  - Animación de error al PIN incorrecto (shake)
//
// CONFIGURACIÓN:
//  Cambiar PIN_HASH y PASSWORD_HASH por valores reales.
//  Para producción usar bcrypt en un backend.
//  Para el MVP del CRM, el PIN se guarda en una variable de entorno:
//    VITE_CRM_PIN=1234
//    VITE_CRM_PASSWORD=ramal2026
//
// USO EN App.tsx:
//  - Envolver las rutas en un <AuthGuard />
//  - AuthGuard chequea localStorage 'ramal_session'
//  - Si no hay sesión válida → mostrar <LoginScreen />
//
// ─────────────────────────────────────────────────────────────

import { useState, useEffect } from 'react'
import { Plane, Delete, Eye, EyeOff } from 'lucide-react'
import { cn } from '@/lib/utils'

// ── Configuración ─────────────────────────────────────────────
const CORRECT_PIN      = import.meta.env.VITE_CRM_PIN      ?? '1234'
const CORRECT_PASSWORD = import.meta.env.VITE_CRM_PASSWORD ?? 'ramal2026'
const SESSION_KEY      = 'ramal_session'
const SESSION_HOURS    = 8

export function isSessionValid(): boolean {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    if (!raw) return false
    const { expiry } = JSON.parse(raw)
    return Date.now() < expiry
  } catch {
    return false
  }
}

function saveSession(remember: boolean) {
  const hours = remember ? SESSION_HOURS * 7 : SESSION_HOURS   // 7 días si "recordar"
  localStorage.setItem(SESSION_KEY, JSON.stringify({
    user: 'martin',
    expiry: Date.now() + hours * 3600 * 1000,
  }))
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY)
}

// ── Componente ────────────────────────────────────────────────
interface Props { onSuccess: () => void }

export default function LoginScreen({ onSuccess }: Props) {
  const [mode, setMode]         = useState<'pin' | 'password'>('pin')
  const [pin, setPin]           = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw]     = useState(false)
  const [remember, setRemember] = useState(false)
  const [error, setError]       = useState('')
  const [shake, setShake]       = useState(false)

  // Auto-submit cuando el PIN está completo
  useEffect(() => {
    if (pin.length === 4) {
      setTimeout(() => attemptLogin(), 80)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pin])

  function attemptLogin() {
    const ok = mode === 'pin'
      ? pin === CORRECT_PIN
      : password === CORRECT_PASSWORD

    if (ok) {
      saveSession(remember)
      onSuccess()
    } else {
      setError(mode === 'pin' ? 'PIN incorrecto. Intentá de nuevo.' : 'Contraseña incorrecta.')
      setShake(true)
      setPin('')
      setTimeout(() => { setShake(false); setError('') }, 1500)
    }
  }

  function pinKey(k: string) {
    if (pin.length < 4) setPin(p => p + k)
  }

  function pinDel() {
    setPin(p => p.slice(0, -1))
    setError('')
  }

  // ── Render ──────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-ramal-lgray flex items-center justify-center p-4">
      <div className="w-full max-w-[340px]">

        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-14 h-14 bg-ramal-navy rounded-xl flex items-center justify-center mb-3">
            <Plane size={26} color="white" />
          </div>
          <div className="text-lg font-medium text-ramal-dark">Ramal Viajes</div>
          <div className="text-xs text-ramal-gray mt-0.5">CRM Interno</div>
        </div>

        {/* Card */}
        <div className="card p-7">

          {/* Saludo y avatar */}
          <div className="text-center mb-5">
            <div
              className="w-14 h-14 rounded-full bg-ramal-lblue flex items-center justify-center text-xl font-medium text-ramal-blue mx-auto mb-2"
            >
              MG
            </div>
            <div className="text-base font-medium text-ramal-dark">¡Hola, Martín!</div>
            <div className="text-xs text-ramal-gray mt-0.5">Administrador · Ramal Viajes</div>
          </div>

          {/* Toggle modo */}
          <div className="flex gap-1 bg-ramal-lgray rounded-lg p-1 mb-5">
            {(['pin', 'password'] as const).map(m => (
              <button
                key={m}
                onClick={() => { setMode(m); setPin(''); setPassword(''); setError('') }}
                className={cn(
                  'flex-1 py-1.5 text-xs font-medium rounded-md transition-colors',
                  mode === m
                    ? 'bg-white text-ramal-dark border border-ramal-line'
                    : 'text-ramal-gray hover:text-ramal-dark'
                )}
              >
                {m === 'pin' ? 'PIN de 4 dígitos' : 'Contraseña'}
              </button>
            ))}
          </div>

          {/* PIN mode */}
          {mode === 'pin' && (
            <div className={cn(shake && 'animate-[shake_0.4s_ease-in-out]')}>
              {/* Puntos */}
              <div className="flex justify-center gap-3 mb-5">
                {[0, 1, 2, 3].map(i => (
                  <div
                    key={i}
                    className={cn(
                      'w-3 h-3 rounded-full border transition-all',
                      i < pin.length
                        ? 'bg-ramal-navy border-ramal-navy scale-110'
                        : 'border-ramal-line bg-transparent'
                    )}
                  />
                ))}
              </div>

              {/* Teclado */}
              <div className="grid grid-cols-3 gap-2 mb-3">
                {['1','2','3','4','5','6','7','8','9'].map(k => (
                  <button
                    key={k}
                    onClick={() => pinKey(k)}
                    className="h-12 text-base font-medium border border-ramal-line rounded-lg bg-white hover:bg-ramal-lgray active:scale-95 transition-all text-ramal-dark"
                  >
                    {k}
                  </button>
                ))}
                {/* Fila final */}
                <button
                  onClick={pinDel}
                  className="h-12 border border-ramal-line rounded-lg bg-white hover:bg-ramal-lgray flex items-center justify-center text-ramal-gray"
                >
                  <Delete size={16} />
                </button>
                <button
                  onClick={() => pinKey('0')}
                  className="h-12 text-base font-medium border border-ramal-line rounded-lg bg-white hover:bg-ramal-lgray active:scale-95 transition-all text-ramal-dark"
                >
                  0
                </button>
                <button
                  onClick={attemptLogin}
                  className="h-12 border rounded-lg bg-ramal-blue border-ramal-blue text-white flex items-center justify-center hover:opacity-90 active:scale-95 transition-all"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-4 h-4"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
                </button>
              </div>
            </div>
          )}

          {/* Password mode */}
          {mode === 'password' && (
            <div className="mb-4">
              <div className="relative mb-3">
                <input
                  type={showPw ? 'text' : 'password'}
                  value={password}
                  onChange={e => { setPassword(e.target.value); setError('') }}
                  onKeyDown={e => e.key === 'Enter' && attemptLogin()}
                  placeholder="Contraseña"
                  autoFocus
                  className="w-full px-3 py-2.5 pr-9 text-sm border border-ramal-line rounded-md bg-white text-ramal-dark focus:outline-none focus:border-ramal-blue"
                />
                <button
                  type="button"
                  onClick={() => setShowPw(v => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ramal-gray hover:text-ramal-dark"
                >
                  {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              <button
                onClick={attemptLogin}
                className="w-full py-2.5 bg-ramal-navy text-white text-sm font-medium rounded-lg hover:opacity-90 transition-opacity"
              >
                Ingresar
              </button>
            </div>
          )}

          {/* Error */}
          <div className="h-4 text-center">
            {error && <p className="text-xs text-ramal-red">{error}</p>}
          </div>

          {/* Recordar sesión */}
          <label className="flex items-center gap-2 mt-3 cursor-pointer justify-center">
            <input
              type="checkbox"
              checked={remember}
              onChange={e => setRemember(e.target.checked)}
              className="w-3.5 h-3.5 accent-ramal-navy"
            />
            <span className="text-xs text-ramal-gray">Mantener sesión activa 7 días</span>
          </label>
        </div>

        <p className="text-center text-2xs text-ramal-gray mt-5">
          Ramal Viajes · Morteros, Córdoba · Acceso exclusivo
        </p>
      </div>
    </div>
  )
}

// ── AuthGuard ─────────────────────────────────────────────────
// Usar en App.tsx para proteger todas las rutas:
//
//  function AuthGuard({ children }: { children: React.ReactNode }) {
//    const [auth, setAuth] = useState(isSessionValid())
//    if (!auth) return <LoginScreen onSuccess={() => setAuth(true)} />
//    return <>{children}</>
//  }
//
//  <Route path="/" element={<AuthGuard><Layout /></AuthGuard>}>
//
export { isSessionValid, clearSession }
