import { CalendarDays, RefreshCw, Search, UserPlus, Users } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { listPatients } from '../api/patients'
import { Avatar } from '../components/Avatar'
import { buttonClass } from '../components/Button'
import { Card, CardHeader } from '../components/Card'
import { EmptyState, InlineAlert, TableSkeleton } from '../components/Feedback'
import { PageHeader } from '../components/PageHeader'
import { Table, TBody, Td, Th, THead, Tr } from '../components/Table'
import { useAsync } from '../hooks/useAsync'
import { fullName } from '../lib/format'

interface FlashState {
  flash?: string
}

export function PatientsPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')

  const { data, loading, error, reload } = useAsync(() => listPatients(), [])

  // El alta de paciente navega aquí con un mensaje en el state: lo mostramos como toast
  useEffect(() => {
    const flash = (location.state as FlashState | null)?.flash
    if (flash) {
      toast.success(flash)
      navigate(location.pathname, { replace: true, state: null })
    }
  }, [location.pathname, location.state, navigate])

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase()
    const patients = data ?? []
    if (!term) return patients
    return patients.filter((patient) =>
      [fullName(patient), patient.email, patient.phone].join(' ').toLowerCase().includes(term),
    )
  }, [data, query])

  return (
    <>
      <PageHeader
        eyebrow="patient-service"
        title="Pacientes"
        description="Registro y consulta de pacientes. El email es único: el backend rechaza duplicados con HTTP 409."
        actions={
          <Link to="/pacientes/nuevo" className={buttonClass('primary')}>
            <UserPlus className="h-4 w-4" strokeWidth={2} />
            Nuevo paciente
          </Link>
        }
      />

      {error && (
        <div className="mb-4">
          <InlineAlert tone="error" title="No se pudo cargar la lista">
            {error}
          </InlineAlert>
        </div>
      )}

      <Card>
        <CardHeader
          title={`${data?.length ?? 0} paciente(s)`}
          description="Busca por nombre, email o teléfono"
          actions={
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted/70" />
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Buscar…"
                  className="w-44 rounded-xl border border-line bg-elevated/40 py-1.5 pl-8 pr-3 text-sm text-ink outline-none transition placeholder:text-muted/50 focus:border-brand/50 focus:ring-4 focus:ring-brand/10 sm:w-60"
                />
              </div>
              <button
                type="button"
                onClick={reload}
                title="Recargar"
                aria-label="Recargar"
                className="rounded-xl border border-line bg-elevated/40 p-2 text-muted transition-colors hover:border-brand/30 hover:text-ink"
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </button>
            </div>
          }
        />

        {loading ? (
          <TableSkeleton rows={5} cols={4} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={query ? Search : Users}
            title={data && data.length > 0 ? 'Sin resultados' : 'No hay pacientes registrados'}
            description={
              data && data.length > 0
                ? 'Prueba con otro término de búsqueda.'
                : 'Registra el primer paciente para poder reservar citas.'
            }
            action={
              data && data.length === 0 ? (
                <Link to="/pacientes/nuevo" className={buttonClass('primary', 'sm', 'mt-1')}>
                  Registrar paciente
                </Link>
              ) : undefined
            }
          />
        ) : (
          <Table>
            <THead>
              <Tr>
                <Th>Paciente</Th>
                <Th>Teléfono</Th>
                <Th className="w-20">ID</Th>
                <Th className="text-right">Acciones</Th>
              </Tr>
            </THead>
            <TBody>
              {filtered.map((patient) => (
                <Tr key={patient.id}>
                  <Td>
                    <span className="flex items-center gap-3">
                      <Avatar name={fullName(patient)} />
                      <span className="min-w-0">
                        <span className="block truncate font-medium text-ink">{fullName(patient)}</span>
                        <span className="block truncate text-xs text-muted">{patient.email}</span>
                      </span>
                    </span>
                  </Td>
                  <Td className="whitespace-nowrap font-mono text-xs tabular-nums text-muted">{patient.phone}</Td>
                  <Td>
                    <span className="rounded-md border border-line bg-elevated/50 px-1.5 py-0.5 font-mono text-[11px] tabular-nums text-muted">
                      #{patient.id}
                    </span>
                  </Td>
                  <Td className="text-right">
                    <Link
                      to={`/citas?patient=${patient.id}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-line px-2.5 py-1 text-[11px] font-semibold text-muted transition-colors hover:border-brand/30 hover:text-brand"
                    >
                      <CalendarDays className="h-3 w-3" />
                      Citas
                    </Link>
                  </Td>
                </Tr>
              ))}
            </TBody>
          </Table>
        )}
      </Card>
    </>
  )
}
