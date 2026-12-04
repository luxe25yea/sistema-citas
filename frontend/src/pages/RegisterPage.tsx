import { ArrowLeft, Eye, EyeOff, Moon, Sun, UserPlus } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { createPatient } from '../api/patients'
import { Button, buttonClass } from '../components/Button'
import { InlineAlert } from '../components/Feedback'
import { Field, inputClass, inputErrorClass } from '../components/Field'
import { useAuth } from '../lib/auth'
import { useTheme } from '../lib/theme'

export function RegisterPage() {
  const navigate = useNavigate()
  const { theme, toggleTheme } = useTheme()
  const { registerPatientAccount } = useAuth()

  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [generalError, setGeneralError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    document.title = 'Crear cuenta · Sistema de Citas'
  }, [])

  function clearError(field: string) {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev
      const next = { ...prev }
      delete next[field]
      return next
    })
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const errors: Record<string, string> = {}
    if (!firstName.trim()) errors.firstName = 'Ingresa tu nombre.'
    if (!lastName.trim()) errors.lastName = 'Ingresa tu apellido.'
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = 'Ingresa un correo electrónico válido.'
    }
    if (!phone.trim()) errors.phone = 'Ingresa tu teléfono de contacto.'
    if (password.length < 4) errors.password = 'Usa una contraseña de al menos 4 caracteres.'

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      setGeneralError('Revisa los campos marcados antes de continuar.')
      return
    }

    setSaving(true)
    setGeneralError(null)
    try {
      const createdPatient = await createPatient({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        phone: phone.trim(),
      })

      const authResult = registerPatientAccount({
        firstName,
        lastName,
        email,
        password,
        patientId: createdPatient.id,
      })

      if (!authResult.ok) {
        setGeneralError(authResult.error)
        setSaving(false)
        return
      }

      toast.success('Cuenta de paciente creada', {
        description: `Bienvenido, ${createdPatient.firstName}. Ya puedes reservar tus citas.`,
      })
      navigate('/', { replace: true })
    } catch (cause) {
      setGeneralError(cause instanceof Error ? cause.message : 'No se pudo completar el registro.')
      setSaving(false)
    }
  }

  return (
    <div className="min-h-screen bg-canvas px-4 py-6 sm:px-6 lg:flex lg:items-center lg:justify-center lg:px-8">
      <div className="mx-auto w-full max-w-xl rounded-xl border border-line bg-surface p-6 shadow-sm sm:p-8">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img src="/favicon.svg" alt="" aria-hidden="true" className="h-9 w-9 shrink-0" />
            <div>
              <p className="font-display text-sm font-semibold text-ink">Registro de paciente</p>
              <p className="text-[11px] text-muted">Portal clínico · Modo demo</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
              className="rounded-md border border-line bg-surface p-2 text-muted transition-colors hover:bg-elevated hover:text-ink"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <Link to="/login" className={buttonClass('secondary', 'sm')}>
              <ArrowLeft className="h-3.5 w-3.5" />
              Volver
            </Link>
          </div>
        </div>

        <h1 className="font-display mt-6 text-2xl font-semibold tracking-tight text-ink">Crea tu cuenta</h1>
        <p className="mt-1 text-[13px] text-muted">
          Los nuevos registros obtienen automáticamente el rol de <strong>Paciente</strong>.
        </p>

        {generalError && (
          <div className="mt-4">
            <InlineAlert tone="error" title="No se pudo crear la cuenta">
              {generalError}
            </InlineAlert>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nombre" htmlFor="reg-firstName" required error={fieldErrors.firstName}>
              <input
                id="reg-firstName"
                value={firstName}
                onChange={(e) => {
                  setFirstName(e.target.value)
                  clearError('firstName')
                }}
                placeholder="Mariana"
                className={`${inputClass} ${fieldErrors.firstName ? inputErrorClass : ''}`}
              />
            </Field>
            <Field label="Apellido" htmlFor="reg-lastName" required error={fieldErrors.lastName}>
              <input
                id="reg-lastName"
                value={lastName}
                onChange={(e) => {
                  setLastName(e.target.value)
                  clearError('lastName')
                }}
                placeholder="Torres"
                className={`${inputClass} ${fieldErrors.lastName ? inputErrorClass : ''}`}
              />
            </Field>
          </div>

          <Field label="Correo electrónico" htmlFor="reg-email" required error={fieldErrors.email}>
            <input
              id="reg-email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                clearError('email')
              }}
              placeholder="mariana.torres@ejemplo.com"
              className={`${inputClass} ${fieldErrors.email ? inputErrorClass : ''}`}
            />
          </Field>

          <Field label="Teléfono" htmlFor="reg-phone" required error={fieldErrors.phone} hint="Para confirmaciones por WhatsApp.">
            <input
              id="reg-phone"
              type="tel"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value)
                clearError('phone')
              }}
              placeholder="+52 55 1234 5678"
              className={`${inputClass} ${fieldErrors.phone ? inputErrorClass : ''}`}
            />
          </Field>

          <Field label="Contraseña" htmlFor="reg-password" required error={fieldErrors.password}>
            <div className="relative">
              <input
                id="reg-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value)
                  clearError('password')
                }}
                placeholder="Mínimo 4 caracteres"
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

          <Button type="submit" disabled={saving} className="w-full">
            <UserPlus className="h-4 w-4" />
            {saving ? 'Creando cuenta…' : 'Registrarme como paciente'}
          </Button>
        </form>
      </div>
    </div>
  )
}
