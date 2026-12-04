import { ArrowLeft, Save } from 'lucide-react'
import { useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { ApiError, errorMessage } from '../api/http'
import { createPatient } from '../api/patients'
import { Button, buttonClass } from '../components/Button'
import { Card, CardHeader } from '../components/Card'
import { InlineAlert } from '../components/Feedback'
import { Field, inputClass, inputErrorClass } from '../components/Field'
import { PageHeader } from '../components/PageHeader'
import type { CreatePatientInput } from '../types'

const EMPTY_FORM: CreatePatientInput = { firstName: '', lastName: '', email: '', phone: '' }

export function PatientNewPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState<CreatePatientInput>(EMPTY_FORM)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [generalError, setGeneralError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  function update<K extends keyof CreatePatientInput>(key: K, value: string) {
    setForm((current) => ({ ...current, [key]: value }))
    setFieldErrors((current) => {
      if (!current[key]) return current
      const next = { ...current }
      delete next[key]
      return next
    })
  }

  function validateForm(): Record<string, string> {
    const errors: Record<string, string> = {}
    if (!form.firstName.trim()) errors.firstName = 'Ingresa el nombre del paciente.'
    if (!form.lastName.trim()) errors.lastName = 'Ingresa el apellido del paciente.'
    const email = form.email.trim()
    if (!email) errors.email = 'Ingresa el correo electrónico.'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Ingresa un correo electrónico válido.'
    if (!form.phone.trim()) errors.phone = 'Ingresa un teléfono de contacto.'
    return errors
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const clientErrors = validateForm()
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors)
      setGeneralError('Revisa los campos marcados antes de continuar.')
      return
    }

    setSaving(true)
    setGeneralError(null)
    setFieldErrors({})

    try {
      const created = await createPatient({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
      })
      toast.success('Paciente registrado', {
        description: `${created.firstName} ${created.lastName} se guardó con el ID #${created.id}.`,
      })
      navigate('/pacientes')
    } catch (cause) {
      if (cause instanceof ApiError) {
        setFieldErrors(cause.fieldErrors)
        setGeneralError(
          cause.status === 409 ? 'Ya existe un paciente con ese email. Usa uno distinto.' : cause.message,
        )
      } else {
        setGeneralError(errorMessage(cause))
      }
      setSaving(false)
    }
  }

  const inputProps = (key: keyof CreatePatientInput) => ({
    id: key,
    value: form[key],
    onChange: (event: ChangeEvent<HTMLInputElement>) => update(key, event.target.value),
    className: `${inputClass} ${fieldErrors[key] ? inputErrorClass : ''}`,
    required: true,
    'aria-invalid': Boolean(fieldErrors[key]),
    'aria-describedby': fieldErrors[key]
      ? `${key}-error`
      : key === 'email' || key === 'phone'
        ? `${key}-hint`
        : undefined,
  })

  return (
    <>
      <PageHeader
        eyebrow="Directorio"
        title="Nuevo paciente"
        description="Completa los datos de contacto para registrar a un paciente."
        actions={
          <Link to="/pacientes" className={buttonClass('secondary')}>
            <ArrowLeft className="h-4 w-4" />
            Volver
          </Link>
        }
      />

      {generalError && (
        <div className="mb-4">
          <InlineAlert tone="error" title="No se pudo registrar el paciente">
            {generalError}
          </InlineAlert>
        </div>
      )}

      <Card className="max-w-3xl">
        <CardHeader title="Datos del paciente" description="Todos los campos son obligatorios." />
        <form onSubmit={handleSubmit} className="space-y-5 bg-surface px-5 py-6" noValidate>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Nombre" htmlFor="firstName" required error={fieldErrors.firstName}>
              <input {...inputProps('firstName')} type="text" placeholder="Ana" autoComplete="given-name" />
            </Field>
            <Field label="Apellido" htmlFor="lastName" required error={fieldErrors.lastName}>
              <input {...inputProps('lastName')} type="text" placeholder="Gómez" autoComplete="family-name" />
            </Field>
          </div>

          <Field
            label="Correo electrónico"
            htmlFor="email"
            required
            error={fieldErrors.email}
            hint="Usaremos este correo para las notificaciones de citas."
          >
            <input {...inputProps('email')} type="email" placeholder="ana.gomez@ejemplo.com" autoComplete="email" />
          </Field>

          <Field label="Teléfono" htmlFor="phone" required error={fieldErrors.phone} hint="Ejemplo: +52 55 5555 0101">
            <input {...inputProps('phone')} type="tel" placeholder="+52 55 5555 0101" autoComplete="tel" />
          </Field>

          <div className="flex flex-wrap items-center gap-3 border-t border-line pt-5">
            <Button type="submit" disabled={saving}>
              <Save className="h-4 w-4" />
              {saving ? 'Guardando…' : 'Registrar paciente'}
            </Button>
            <Link to="/pacientes" className={buttonClass('ghost')}>
              Cancelar
            </Link>
          </div>
        </form>
      </Card>
    </>
  )
}
