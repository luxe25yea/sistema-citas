import { ArrowLeft, CalendarCheck, Clock3, Stethoscope, User } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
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
import { useAuth } from '../lib/auth'
import { parseLocalDateTime } from '../lib/calendar'
import { CLINIC_DOCTORS } from '../lib/demoData'
import {
  formatDateTime,
  fullName,
  normalizeDateTimeInput,
  nowInputValue,
  tomorrowAtTenInputValue,
} from '../lib/format'

const QUICK_SLOTS = ['09:00', '10:00', '11:30', '13:00', '16:00', '17:30']

export function AppointmentNewPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { user } = useAuth()
  const role = user?.role ?? 'ADMIN'

  const preselectedPatient = Number(searchParams.get('patient'))
  const preselectedDoctor = searchParams.get('doctor') ?? ''
  const initialPatientId =
    role === 'PATIENT'
      ? String(user?.patientId ?? '')
      : Number.isInteger(preselectedPatient) && preselectedPatient > 0
        ? String(preselectedPatient)
        : ''
  const initialDoctor = role === 'DOCTOR' ? (user?.doctorName ?? '') : preselectedDoctor

  const patients = useAsync((signal) => listPatients(signal), [])
  const appointments = useAsync((signal) => listAppointments(undefined, signal), [])

  const [patientId, setPatientId] = useState<string>(initialPatientId)
  const [doctorName, setDoctorName] = useState(initialDoctor)
  const [dateTime, setDateTime] = useState(tomorrowAtTenInputValue())
  const [reason, setReason] = useState('')
  const [whatsappOptIn, setWhatsAppOptIn] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [generalError, setGeneralError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  function clearFieldError(name: string) {
    setFieldErrors((current) => {
      if (!current[name]) return current
      const next = { ...current }
      delete next[name]
      return next
    })
  }

  function applyQuickSlot(slot: string) {
    const datePart = dateTime.split('T')[0] || tomorrowAtTenInputValue().split('T')[0]
    setDateTime(`${datePart}T${slot}`)
    clearFieldError('dateTime')
  }

  const doctors = useMemo(() => {
    const unique = new Set([
      ...CLINIC_DOCTORS.map((doctor) => doctor.name),
      ...(appointments.data ?? []).map((item) => item.doctorName),
    ])
    return [...unique].sort()
  }, [appointments.data])

  const unavailableQuickSlots = useMemo(() => {
    const selectedDate = dateTime.split('T')[0]
    const selectedDoctor = doctorName.trim()
    const selectedPatient = patientId === '' ? undefined : Number(patientId)
    const unavailable = new Set<string>()

    if (!selectedDate) return unavailable

    for (const appointment of appointments.data ?? []) {
      if (appointment.status !== 'CONFIRMED') continue
      const [appointmentDate, appointmentTime] = appointment.dateTime.split('T')
      if (appointmentDate !== selectedDate) continue

      const sameDoctor = selectedDoctor !== '' && appointment.doctorName.trim() === selectedDoctor
      const samePatient = selectedPatient !== undefined && appointment.patientId === selectedPatient
      if (sameDoctor || samePatient) unavailable.add(appointmentTime.slice(0, 5))
    }

    return unavailable
  }, [appointments.data, dateTime, doctorName, patientId])

  const selectedPatient = patients.data?.find((patient) => patient.id === Number(patientId))
  const patientDisplayName = selectedPatient
    ? fullName(selectedPatient)
    : role === 'PATIENT'
      ? user?.name
      : undefined
  const patientDisplayEmail = selectedPatient?.email ?? (role === 'PATIENT' ? user?.email : undefined)

  const fieldA11yProps = (name: string, hasHint = false) => ({
    required: true,
    'aria-invalid': Boolean(fieldErrors[name]),
    'aria-describedby': fieldErrors[name] ? `${name}-error` : hasHint ? `${name}-hint` : undefined,
  })

  function validateForm(): Record<string, string> {
    const errors: Record<string, string> = {}
    if (!patientId) errors.patientId = 'Selecciona un paciente.'
    if (!doctorName.trim()) errors.doctorName = 'Ingresa el nombre del médico.'
    if (!dateTime) {
      errors.dateTime = 'Selecciona una fecha y hora.'
    } else {
      const selectedDate = parseLocalDateTime(normalizeDateTimeInput(dateTime))
      if (Number.isNaN(selectedDate.getTime()) || selectedDate.getTime() <= Date.now()) {
        errors.dateTime = 'La fecha y hora deben ser futuras.'
      }
    }
    if (!reason.trim()) errors.reason = 'Describe el motivo de la consulta.'
    return errors
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const clientErrors = validateForm()
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors)
      setGeneralError('Revisa los campos marcados antes de confirmar la cita.')
      return
    }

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
        description={
          role === 'PATIENT'
            ? 'Elige al médico, un horario y describe el motivo de tu consulta.'
            : 'Selecciona al paciente, el médico y un horario disponible.'
        }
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

          {role !== 'PATIENT' && patients.error && (
            <div className="px-5 pt-4">
              <InlineAlert tone="error" title="No se pudo cargar la lista de pacientes">
                {patients.error}
              </InlineAlert>
            </div>
          )}

          {role !== 'PATIENT' && !patients.loading && !patients.error && (patients.data?.length ?? 0) === 0 && (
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
            {role === 'PATIENT' ? (
              <div className="flex items-center gap-3 rounded-md border border-line bg-elevated/45 px-4 py-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-md bg-brand/10 text-brand">
                  <User className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">Paciente</p>
                  <p className="text-sm font-semibold text-ink">{patientDisplayName}</p>
                  {patientDisplayEmail && <p className="text-xs text-muted">{patientDisplayEmail}</p>}
                </div>
              </div>
            ) : (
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
                  onChange={(event) => {
                    setPatientId(event.target.value)
                    clearFieldError('patientId')
                  }}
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
            )}

            {role === 'DOCTOR' ? (
              <div className="flex items-center gap-3 rounded-md border border-line bg-elevated/45 px-4 py-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-md bg-brand/10 text-brand">
                  <Stethoscope className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">Médico asignado</p>
                  <p className="text-sm font-semibold text-ink">{doctorName}</p>
                  {user?.specialty && <p className="text-xs text-muted">{user.specialty}</p>}
                </div>
              </div>
            ) : (
              <Field
                label="Médico"
                htmlFor="doctorName"
                required
                error={fieldErrors.doctorName}
                hint="Elige un especialista o escribe otro nombre."
              >
                <>
                  <div className="mb-2.5 grid gap-2 sm:grid-cols-2">
                    {CLINIC_DOCTORS.map((doctor) => {
                      const active = doctorName.trim() === doctor.name
                      return (
                        <button
                          key={doctor.name}
                          type="button"
                          onClick={() => {
                            setDoctorName(doctor.name)
                            clearFieldError('doctorName')
                          }}
                          className={`rounded-md border px-3 py-2 text-left transition-colors ${
                            active
                              ? 'border-brand bg-brand/10 text-brand'
                              : 'border-line bg-surface text-ink hover:bg-elevated'
                          }`}
                        >
                          <span className="block text-xs font-semibold">{doctor.name}</span>
                          <span className="block text-[11px] text-muted">{doctor.specialty}</span>
                        </button>
                      )
                    })}
                  </div>
                  <input
                    id="doctorName"
                    list="doctores-sugeridos"
                    value={doctorName}
                    onChange={(event) => {
                      setDoctorName(event.target.value)
                      clearFieldError('doctorName')
                    }}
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
            )}

            <Field
              label="Fecha y hora"
              htmlFor="dateTime"
              required
              error={fieldErrors.dateTime}
              hint="Selecciona una fecha y hora futuras, o elige un horario rápido."
            >
              <>
                <input
                  id="dateTime"
                  type="datetime-local"
                  min={nowInputValue()}
                  value={dateTime}
                  onChange={(event) => {
                    setDateTime(event.target.value)
                    clearFieldError('dateTime')
                  }}
                  {...fieldA11yProps('dateTime', true)}
                  className={`${inputClass} ${fieldErrors.dateTime ? inputErrorClass : ''}`}
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {QUICK_SLOTS.map((slot) => {
                    const selected = dateTime.endsWith(`T${slot}`)
                    const unavailable = unavailableQuickSlots.has(slot)
                    return (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => applyQuickSlot(slot)}
                        disabled={appointments.loading || appointments.error !== null || unavailable}
                        title={unavailable ? `${slot} ya está ocupado para este médico o paciente.` : undefined}
                        aria-label={`${slot}${unavailable ? ', ocupado' : ''}`}
                        className={`rounded-md border px-2.5 py-1 font-mono text-[11px] font-medium transition-colors ${
                          selected
                            ? 'border-brand bg-brand/10 text-brand'
                            : 'border-line bg-surface text-muted hover:bg-elevated hover:text-ink'
                        } disabled:cursor-not-allowed disabled:opacity-45 ${
                          unavailable ? 'line-through' : ''
                        }`}
                      >
                        {slot}
                      </button>
                    )
                  })}
                </div>
                <p className="mt-2 text-[11px] leading-relaxed text-muted" role="status">
                  {appointments.loading
                    ? 'Consultando horarios ocupados…'
                    : appointments.error
                      ? 'No se pudo consultar la agenda; el servidor validará el horario al confirmar.'
                      : 'Los horarios reservados para el médico o paciente seleccionado están deshabilitados.'}
                </p>
              </>
            </Field>

            <Field label="Motivo" htmlFor="reason" required error={fieldErrors.reason}>
              <textarea
                id="reason"
                rows={3}
                value={reason}
                onChange={(event) => {
                  setReason(event.target.value)
                  clearFieldError('reason')
                }}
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
              <Button
                type="submit"
                disabled={saving || patientId === '' || (role !== 'PATIENT' && (patients.loading || patients.error !== null))}
              >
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
                {patientDisplayName || 'Sin seleccionar'}
              </p>
              {patientDisplayEmail && <p className="text-xs text-muted">{patientDisplayEmail}</p>}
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
