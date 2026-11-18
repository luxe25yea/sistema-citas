import { useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ApiError, errorMessage } from '../api/http'
import { createPatient } from '../api/patients'
import { Card, CardHeader } from '../components/Card'
import { Banner } from '../components/Feedback'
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
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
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
      navigate('/pacientes', {
        state: { flash: `Paciente ${created.firstName} ${created.lastName} registrado con el ID #${created.id}.` },
      })
    } catch (cause) {
      if (cause instanceof ApiError) {
        setFieldErrors(cause.fieldErrors)
        setGeneralError(
          cause.status === 409
            ? 'Ya existe un paciente con ese email. Usa uno distinto.'
            : cause.message,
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
  })

  return (
    <>
      <PageHeader
        title="Nuevo paciente"
        description="Los datos se envían al patient-service (POST /patients)."
        actions={
          <Link
            to="/pacientes"
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            ← Volver
          </Link>
        }
      />

      {generalError && (
        <div className="mb-4">
          <Banner tone="error" title="No se pudo registrar el paciente" onClose={() => setGeneralError(null)}>
            {generalError}
          </Banner>
        </div>
      )}

      <Card className="max-w-3xl">
        <CardHeader title="Datos del paciente" description="Todos los campos son obligatorios." />
        <form onSubmit={handleSubmit} className="space-y-4 px-5 py-5" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nombre" htmlFor="firstName" required error={fieldErrors.firstName}>
              <input {...inputProps('firstName')} type="text" placeholder="Ana" autoComplete="given-name" />
            </Field>
            <Field label="Apellido" htmlFor="lastName" required error={fieldErrors.lastName}>
              <input {...inputProps('lastName')} type="text" placeholder="Gómez" autoComplete="family-name" />
            </Field>
          </div>

          <Field
            label="Email"
            htmlFor="email"
            required
            error={fieldErrors.email}
            hint="Debe ser único: el backend rechaza emails duplicados con HTTP 409."
          >
            <input {...inputProps('email')} type="email" placeholder="ana.gomez@ejemplo.com" autoComplete="email" />
          </Field>

          <Field label="Teléfono" htmlFor="phone" required error={fieldErrors.phone} hint="Ejemplo: +54 11 5555 0101">
            <input {...inputProps('phone')} type="tel" placeholder="+54 11 5555 0101" autoComplete="tel" />
          </Field>

          <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? 'Guardando…' : 'Registrar paciente'}
            </button>
            <Link to="/pacientes" className="text-sm font-medium text-slate-500 hover:text-slate-800">
              Cancelar
            </Link>
          </div>
        </form>
      </Card>
    </>
  )
}
