import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { createAppointment, listAppointments } from '../api/appointments'
import { ApiError, errorMessage } from '../api/http'
import { listPatients } from '../api/patients'
import { Card, CardHeader } from '../components/Card'
import { Banner } from '../components/Feedback'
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

  const minDateTime = nowInputValue()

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
      navigate('/citas', {
        state: {
          flash: `Cita #${created.id} confirmada para el ${created.dateTime.replace('T', ' ').slice(0, 16)} con ${created.doctorName}. Se envió la notificación al paciente.`,
        },
      })
    } catch (cause) {
      if (cause instanceof ApiError) {
        setFieldErrors(cause.fieldErrors)
        if (Object.keys(cause.fieldErrors).length > 0) {
          setGeneralError('Revisa los campos marcados en rojo.')
        } else if (cause.status === 409) {
          setGeneralError(
            'Conflicto de agenda: ese médico o ese paciente ya tienen una cita en ese mismo horario. Prueba con otra hora u otro médico.',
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
        title="Reservar cita"
        description="Valida el paciente vía OpenFeign, controla conflictos de agenda y despacha la notificación."
        actions={
          <Link
            to="/citas"
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            ← Volver
          </Link>
        }
      />

      {generalError && (
        <div className="mb-4">
          <Banner tone="error" title="No se pudo reservar la cita" onClose={() => setGeneralError(null)}>
            {generalError}
          </Banner>
        </div>
      )}

      <Card className="max-w-3xl">
        <CardHeader title="Datos de la cita" description="Todos los campos son obligatorios." />

        {patients.error && (
          <div className="px-5 pt-4">
            <Banner tone="error" title="No se pudo cargar la lista de pacientes">
              {patients.error}
            </Banner>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 px-5 py-5" noValidate>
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
              min={minDateTime}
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

          <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
            <button
              type="submit"
              disabled={saving || patientId === ''}
              className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? 'Reservando…' : 'Confirmar cita'}
            </button>
            <Link to="/citas" className="text-sm font-medium text-slate-500 hover:text-slate-800">
              Cancelar
            </Link>
          </div>
        </form>
      </Card>
    </>
  )
}
