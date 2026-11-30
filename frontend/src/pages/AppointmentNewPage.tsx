import { ArrowLeft, CalendarCheck, Clock3 } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { createAppointment, listAppointments } from '../api/appointments'
import { ApiError, errorMessage } from '../api/http'
import { listPatients } from '../api/patients'
import { Button, buttonClass } from '../components/Button'
import { Card, CardHeader } from '../components/Card'
import { InlineAlert } from '../components/Feedback'
import { Field, inputClass, inputErrorClass } from '../components/Field'
import { PageHeader } from '../components/PageHeader'
import { useAsync } from '../hooks/useAsync'
import {
  formatDateTime,
  fullName,
  normalizeDateTimeInput,
  nowInputValue,
  tomorrowAtTenInputValue,
} from '../lib/format'

export function AppointmentNewPage() {
  const navigate = useNavigate()
  const patients = useAsync(() => listPatients(), [])
  const appointments = useAsync(() => listAppointments(), [])

  const [patientId, setPatientId] = useState<string>('')
  const [doctorName, setDoctorName] = useState('')
  const [dateTime, setDateTime] = useState(tomorrowAtTenInputValue())
  const [reason, setReason] = useState('')
  const [whatsappOptIn, setWhatsAppOptIn] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [generalError, setGeneralError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const doctors = useMemo(() => {
    const unique = new Set((appointments.data ?? []).map((item) => item.doctorName))
    return [...unique].sort()
  }, [appointments.data])

  const selectedPatient = patients.data?.find((patient) => patient.id === Number(patientId))
  const fieldA11yProps = (name: string, hasHint = false) => ({
    required: true,
    'aria-invalid': Boolean(fieldErrors[name]),
    'aria-describedby': fieldErrors[name] ? `${name}-error` : hasHint ? `${name}-hint` : undefined,
  })

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setGeneralError(null)
    setFieldErrors({})

    try {
      const created = await createAppointment({
        patientId: Number(patientId),
        doctorName: doctorName.trim(),
        dateTime: normalizeDateTimeInput(dateTime),
        reason: reason.trim(),
        whatsappOptIn,
      })
      toast.success('Cita reservada', {
        description: `Cita #${created.id} confirmada con ${created.doctorName}.`,
      })
      navigate('/citas')
    } catch (cause) {
      if (cause instanceof ApiError) {
        setFieldErrors(cause.fieldErrors)
        if (Object.keys(cause.fieldErrors).length > 0) {
          setGeneralError('Revisa los campos marcados en rojo.')
        } else if (cause.status === 409) {
          setGeneralError(
            'Conflicto de agenda: ese médico o ese paciente ya tienen una cita en ese horario. Prueba con otra hora u otro médico.',
          )
        } else if (cause.status === 404) {
          setGeneralError('No se encontró al paciente seleccionado.')
        } else if (cause.status === 503) {
          setGeneralError('No fue posible verificar al paciente. Intenta de nuevo en unos minutos.')
        } else {
          setGeneralError(cause.message)
        }
      } else {
        setGeneralError(errorMessage(cause))
      }
      setSaving(false)
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Agenda"
        title="Reservar cita"
        description="Selecciona al paciente, el médico y un horario disponible."
        actions={
          <Link to="/citas" className={buttonClass('secondary')}>
            <ArrowLeft className="h-4 w-4" />
            Volver
          </Link>
        }
      />

      {generalError && (
        <div className="mb-4">
          <InlineAlert tone="error" title="No se pudo reservar la cita">
            {generalError}
          </InlineAlert>
        </div>
      )}

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_19rem]">
        <Card>
          <CardHeader title="Datos de la cita" description="Completa todos los campos para reservar el horario." />

          {patients.error && (
            <div className="px-5 pt-4">
              <InlineAlert tone="error" title="No se pudo cargar la lista de pacientes">
                {patients.error}
              </InlineAlert>
            </div>
          )}

          {!patients.loading && !patients.error && (patients.data?.length ?? 0) === 0 && (
            <div className="px-5 pt-4">
              <InlineAlert tone="info" title="Primero registra un paciente">
                <span>Necesitas un paciente en el directorio para reservar una cita. </span>
                <Link to="/pacientes/nuevo" className="font-semibold underline underline-offset-2">
                  Registrar paciente
                </Link>
              </InlineAlert>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5 px-5 py-6" noValidate>
            <Field
              label="Paciente"
              htmlFor="patientId"
              required
              error={fieldErrors.patientId}
              hint="Si el paciente no aparece, regístralo primero en la sección Pacientes."
            >
              <select
                id="patientId"
                value={patientId}
                onChange={(event) => setPatientId(event.target.value)}
                disabled={patients.loading || (patients.data?.length ?? 0) === 0}
                {...fieldA11yProps('patientId', true)}
                className={`${inputClass} ${fieldErrors.patientId ? inputErrorClass : ''}`}
              >
                <option value="">— Selecciona un paciente —</option>
                {(patients.data ?? []).map((patient) => (
                  <option key={patient.id} value={patient.id}>
                    #{patient.id} · {fullName(patient)} · {patient.email}
                  </option>
                ))}
              </select>
            </Field>

            <Field
              label="Médico"
              htmlFor="doctorName"
              required
              error={fieldErrors.doctorName}
              hint="Escribe el nombre o elige uno de citas anteriores."
            >
              <>
                <input
                  id="doctorName"
                  list="doctores-sugeridos"
                  value={doctorName}
                  onChange={(event) => setDoctorName(event.target.value)}
                  placeholder="Dr. Roberto Gómez"
                  {...fieldA11yProps('doctorName', true)}
                  className={`${inputClass} ${fieldErrors.doctorName ? inputErrorClass : ''}`}
                />
                <datalist id="doctores-sugeridos">
                  {doctors.map((doctor) => (
                    <option key={doctor} value={doctor} />
                  ))}
                </datalist>
              </>
            </Field>

            <Field
              label="Fecha y hora"
              htmlFor="dateTime"
              required
              error={fieldErrors.dateTime}
              hint="Selecciona una fecha y hora futuras."
            >
              <input
                id="dateTime"
                type="datetime-local"
                min={nowInputValue()}
                value={dateTime}
                onChange={(event) => setDateTime(event.target.value)}
                {...fieldA11yProps('dateTime', true)}
                className={`${inputClass} ${fieldErrors.dateTime ? inputErrorClass : ''}`}
              />
            </Field>

            <Field label="Motivo" htmlFor="reason" required error={fieldErrors.reason}>
              <textarea
                id="reason"
                rows={3}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Chequeo general"
                {...fieldA11yProps('reason')}
                className={`${inputClass} resize-y ${fieldErrors.reason ? inputErrorClass : ''}`}
              />
            </Field>

            <label className="flex items-start gap-3 rounded-md border border-line p-4 text-sm">
              <input
                type="checkbox"
                checked={whatsappOptIn}
                onChange={(event) => setWhatsAppOptIn(event.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-line text-brand focus:ring-brand"
              />
              <span>
                <span className="block font-medium text-ink">
                  El paciente autorizó recibir esta confirmación por WhatsApp
                </span>
                <span className="mt-1 block text-xs text-muted">
                  Solo se enviará si marcas esta autorización y la conexión con WhatsApp está configurada.
                </span>
              </span>
            </label>

            <div className="flex flex-wrap items-center gap-3 border-t border-line pt-5">
              <Button type="submit" disabled={saving || patients.loading || patients.error !== null || patientId === ''}>
                <CalendarCheck className="h-4 w-4" />
                {saving ? 'Reservando…' : 'Confirmar cita'}
              </Button>
              <Link to="/citas" className={buttonClass('ghost')}>
                Cancelar
              </Link>
            </div>
          </form>
        </Card>

        <Card className="h-fit xl:sticky xl:top-20">
          <CardHeader title="Resumen" description="Revisa los datos antes de confirmar." />
          <div className="space-y-3 px-5 py-5 text-sm">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-muted">Paciente</p>
              <p className="mt-0.5 font-medium text-ink">
                {selectedPatient ? fullName(selectedPatient) : 'Sin seleccionar'}
              </p>
              {selectedPatient && <p className="text-xs text-muted">{selectedPatient.email}</p>}
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wider text-muted">Médico</p>
              <p className="mt-0.5 font-medium text-ink">{doctorName.trim() || 'Sin definir'}</p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wider text-muted">Horario</p>
              <p className="mt-0.5 flex items-center gap-1.5 font-mono text-xs tabular-nums text-ink">
                <Clock3 className="h-3.5 w-3.5 text-muted" />
                {dateTime ? formatDateTime(dateTime) : '—'}
              </p>
            </div>
            <div className="rounded-md border border-line bg-elevated p-3 text-[11px] leading-relaxed text-muted">
              Al confirmar, la cita quedará en la agenda. La confirmación por WhatsApp requiere autorización del paciente.
            </div>
          </div>
        </Card>
      </div>
    </>
  )
}
