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
import { fullName, normalizeDateTimeInput, nowInputValue, tomorrowAtTenInputValue } from '../lib/format'

export function AppointmentNewPage() {
  const navigate = useNavigate()
  const patients = useAsync(() => listPatients(), [])
  const appointments = useAsync(() => listAppointments(), [])

  const [patientId, setPatientId] = useState<string>('')
  const [doctorName, setDoctorName] = useState('')
  const [dateTime, setDateTime] = useState(tomorrowAtTenInputValue())
  const [reason, setReason] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [generalError, setGeneralError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const doctors = useMemo(() => {
    const unique = new Set((appointments.data ?? []).map((item) => item.doctorName))
    return [...unique].sort()
  }, [appointments.data])

  const selectedPatient = patients.data?.find((patient) => patient.id === Number(patientId))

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
      })
      toast.success('Cita reservada', {
        description: `Cita #${created.id} confirmada con ${created.doctorName}. La notificación ya se envió al paciente.`,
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
          setGeneralError('El paciente seleccionado no existe en patient-service.')
        } else if (cause.status === 503) {
          setGeneralError('patient-service no está disponible: no se pudo validar al paciente.')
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
        eyebrow="appointment-service"
        title="Reservar cita"
        description="Valida el paciente por OpenFeign, controla conflictos de agenda y despacha la notificación."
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

      <div className="grid gap-4 lg:grid-cols-[1fr_20rem]">
        <Card glow>
          <CardHeader title="Datos de la cita" description="Todos los campos son obligatorios." />

          {patients.error && (
            <div className="px-5 pt-4">
              <InlineAlert tone="error" title="No se pudo cargar la lista de pacientes">
                {patients.error}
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

            <Field label="Médico" htmlFor="doctorName" required error={fieldErrors.doctorName}>
              <>
                <input
                  id="doctorName"
                  list="doctores-sugeridos"
                  value={doctorName}
                  onChange={(event) => setDoctorName(event.target.value)}
                  placeholder="Dr. Roberto Gómez"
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
              hint="Debe ser una fecha futura. Se envía como hora local, sin zona horaria."
            >
              <input
                id="dateTime"
                type="datetime-local"
                min={nowInputValue()}
                value={dateTime}
                onChange={(event) => setDateTime(event.target.value)}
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
                className={`${inputClass} resize-y ${fieldErrors.reason ? inputErrorClass : ''}`}
              />
            </Field>

            <div className="flex flex-wrap items-center gap-3 border-t border-line pt-5">
              <Button type="submit" disabled={saving || patientId === ''}>
                <CalendarCheck className="h-4 w-4" />
                {saving ? 'Reservando…' : 'Confirmar cita'}
              </Button>
              <Link to="/citas" className={buttonClass('ghost')}>
                Cancelar
              </Link>
            </div>
          </form>
        </Card>

        <Card className="h-fit">
          <CardHeader title="Resumen" description="Se actualiza mientras completas el formulario" />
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
                {dateTime ? dateTime.replace('T', ' ') : '—'}
              </p>
            </div>
            <div className="rounded-xl border border-line bg-elevated/30 p-3 text-[11px] leading-relaxed text-muted">
              Al confirmar, appointment-service valida al paciente con OpenFeign y envía la notificación a
              notification-service de forma desacoplada.
            </div>
          </div>
        </Card>
      </div>
    </>
  )
}
