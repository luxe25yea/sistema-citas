import {
  ArrowRight,
  Eye,
  EyeOff,
  LogIn,
  Moon,
  ShieldCheck,
  Stethoscope,
  Sun,
  User,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Avatar } from '../components/Avatar'
import { Badge } from '../components/Badge'
import { Button } from '../components/Button'
import { InlineAlert } from '../components/Feedback'
import { Field, inputClass, inputErrorClass } from '../components/Field'
import { DEMO_ACCOUNTS, ROLE_META, useAuth } from '../lib/auth'
import { useTheme } from '../lib/theme'
import type { UserRole } from '../types'

interface LocationState {
  from?: string
}

const ROLE_ICON: Record<UserRole, typeof User> = {
  PATIENT: User,
  DOCTOR: Stethoscope,
  ADMIN: ShieldCheck,
}

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { theme, toggleTheme } = useTheme()
  const { loginWithCredentials, loginAsDemo } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)

  const redirectTo = (location.state as LocationState | null)?.from || '/'

  useEffect(() => {
    document.title = 'Iniciar sesión · Sistema de Citas'
  }, [])

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextErrors: Record<string, string> = {}
    if (!email.trim()) nextErrors.email = 'Ingresa tu correo electrónico.'
    if (!password) nextErrors.password = 'Ingresa tu contraseña.'
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors)
      return
    }

    const result = loginWithCredentials(email, password)
    if (!result.ok) {
      setError(result.error)
      return
    }
    toast.success('Sesión iniciada')
    navigate(redirectTo, { replace: true })
  }

  function handleQuickDemo(accountId: string, name: string, role: UserRole) {
    loginAsDemo(accountId)
    toast.success(`Sesión demo: ${name}`, { description: `Perfil activo: ${ROLE_META[role].label}` })
    navigate(redirectTo, { replace: true })
  }

  return (
    <div className="min-h-screen bg-canvas px-4 py-6 sm:px-6 lg:flex lg:items-center lg:justify-center lg:px-8">
      <div className="mx-auto grid w-full max-w-5xl overflow-hidden rounded-xl border border-line bg-surface shadow-sm lg:grid-cols-[1.08fr_0.92fr]">
        <div className="flex flex-col justify-between p-6 sm:p-8 lg:p-10">
          <div>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <img src="/favicon.svg" alt="" aria-hidden="true" className="h-9 w-9 shrink-0" />
                <div>
                  <p className="font-display text-sm font-semibold leading-tight text-ink">Sistema de citas</p>
                  <p className="text-[11px] text-muted">Portal clínico · Demo de roles</p>
                </div>
              </div>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
                className="rounded-md border border-line bg-surface p-2 text-muted transition-colors hover:bg-elevated hover:text-ink"
              >
                {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
            </div>

            <div className="mt-8">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-brand">Acceso al portal</p>
              <h1 className="font-display mt-1 text-2xl font-semibold tracking-tight text-ink sm:text-[28px]">
                Inicia sesión según tu rol
              </h1>
              <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
                Usa una de las cuentas de demostración o ingresa como paciente nuevo para probar cada experiencia.
              </p>
            </div>

            {error && (
              <div className="mt-5">
                <InlineAlert tone="error" title="No se pudo iniciar sesión">
                  {error}
                </InlineAlert>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              <Field label="Correo electrónico" htmlFor="login-email" required error={fieldErrors.email}>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value)
                    setError(null)
                    setFieldErrors((prev) => ({ ...prev, email: '' }))
                  }}
                  placeholder="ana.gomez@ejemplo.com"
                  aria-invalid={Boolean(fieldErrors.email)}
                  className={`${inputClass} ${fieldErrors.email ? inputErrorClass : ''}`}
                />
              </Field>

              <Field
                label="Contraseña"
                htmlFor="login-password"
                required
                error={fieldErrors.password}
                hint="Para cualquier cuenta demo la contraseña es: demo123"
              >
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => {
                      setPassword(event.target.value)
                      setError(null)
                      setFieldErrors((prev) => ({ ...prev, password: '' }))
                    }}
                    placeholder="••••••"
                    aria-invalid={Boolean(fieldErrors.password)}
                    className={`${inputClass} pr-10 ${fieldErrors.password ? inputErrorClass : ''}`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((current) => !current)}
                    aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-muted hover:text-ink"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </Field>

              <Button type="submit" className="w-full">
                <LogIn className="h-4 w-4" />
                Iniciar sesión
              </Button>
            </form>
          </div>

          <div className="mt-6 border-t border-line pt-4 text-[13px] text-muted">
            ¿Eres paciente nuevo?{' '}
            <Link to="/registro" className="font-semibold text-brand hover:underline">
              Crear cuenta de paciente
            </Link>
          </div>
        </div>

        <aside className="dashboard-hero flex flex-col justify-between border-t border-line p-6 sm:p-8 lg:border-l lg:border-t-0">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-2.5 py-1 text-[11px] font-medium text-[#f6f1e6]">
              Acceso rápido · Modo demo
            </span>
            <h2 className="font-display mt-4 text-xl font-semibold text-[#fffdf8]">
              Prueba la interfaz por perfil
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[#d7e5de]">
              Elige un rol para entrar al instante y ver cómo cambian el menú, la agenda y los permisos.
            </p>

            <div className="mt-5 space-y-2.5">
              {DEMO_ACCOUNTS.map((preset) => {
                const roleInfo = ROLE_META[preset.user.role]
                const Icon = ROLE_ICON[preset.user.role]
                return (
                  <button
                    key={preset.user.id}
                    type="button"
                    onClick={() => handleQuickDemo(preset.user.id, preset.user.name, preset.user.role)}
                    className="group flex w-full items-start gap-3 rounded-lg border border-white/20 bg-black/15 p-3.5 text-left transition-colors hover:border-white/40 hover:bg-black/25"
                  >
                    <Avatar name={preset.user.name} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-[#fffdf8]">{preset.user.name}</span>
                        <span className="inline-flex items-center gap-1 rounded bg-white/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#f6f1e6]">
                          <Icon className="h-3 w-3" />
                          {roleInfo.label}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[#d7e5de]">{preset.summary}</p>
                      <p className="mt-1 font-mono text-[10px] text-[#b9d2c7]">{preset.user.email}</p>
                    </div>
                    <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-[#c7ddd3] transition-transform group-hover:translate-x-0.5" />
                  </button>
                )
              })}
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-white/15 pt-4 text-[11px] text-[#c7ddd3]">
            <span>Sesión local en navegador</span>
            <Badge tone="neutral" dot={false}>
              Demo UI
            </Badge>
          </div>
        </aside>
      </div>
    </div>
  )
}
