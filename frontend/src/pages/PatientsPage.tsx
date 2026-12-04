import { CalendarDays, Plus, RefreshCw, Search, UserPlus, Users, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { listPatients } from '../api/patients'
import { Avatar } from '../components/Avatar'
import { buttonClass } from '../components/Button'
import { Card, CardHeader } from '../components/Card'
import { EmptyState, InlineAlert, TableSkeleton } from '../components/Feedback'
import { PageHeader } from '../components/PageHeader'
import { Table, TBody, Td, Th, THead, Tr } from '../components/Table'
import { useAsync } from '../hooks/useAsync'
import { fullName } from '../lib/format'

export function PatientsPage() {
  const [query, setQuery] = useState('')

  const { data, loading, error, reload } = useAsync((signal) => listPatients(signal), [])

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase()
    const patients = data ?? []
    if (!term) return patients
    return patients.filter((patient) =>
      [fullName(patient), patient.email, patient.phone].join(' ').toLowerCase().includes(term),
    )
  }, [data, query])
  const hasQuery = query.trim().length > 0

  return (
    <>
      <PageHeader
        eyebrow="Directorio"
        title="Pacientes"
        description="Consulta y administra la información de contacto de tus pacientes."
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
          title={
            hasQuery
              ? `${filtered.length} ${filtered.length === 1 ? 'resultado' : 'resultados'}`
              : `${data?.length ?? 0} ${(data?.length ?? 0) === 1 ? 'paciente' : 'pacientes'}`
          }
          description={hasQuery ? `de ${data?.length ?? 0} pacientes · nombre, email o teléfono` : 'Busca por nombre, email o teléfono'}
          actions={
            <div className="flex w-full items-center gap-2 sm:w-auto">
              <div className="relative min-w-0 flex-1 sm:flex-none">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted/70" />
                <input
                  type="search"
                  aria-label="Buscar pacientes"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Nombre, email o teléfono"
                  className="w-full rounded-md border border-line bg-surface py-2 pl-8 pr-3 text-[13px] text-ink outline-none transition placeholder:text-muted/60 focus:border-brand focus:ring-2 focus:ring-brand/15 sm:w-60"
                />
              </div>
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Limpiar búsqueda"
                  className="rounded-md border border-line bg-surface p-2 text-muted transition-colors hover:bg-elevated hover:text-ink"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={reload}
                title="Recargar"
                aria-label="Recargar"
                disabled={loading}
                className="rounded-md border border-line bg-surface p-2 text-muted transition-colors hover:bg-elevated hover:text-ink disabled:cursor-wait disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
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
          <>
            <ul className="divide-y divide-[var(--line)] sm:hidden">
              {filtered.map((patient) => (
                <li key={patient.id} className="flex items-center gap-3 px-4 py-4">
                  <Avatar name={fullName(patient)} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink">{fullName(patient)}</p>
                    <p className="truncate text-xs text-muted">{patient.email}</p>
                    <p className="mt-1 font-mono text-xs tabular-nums text-muted">{patient.phone}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <Link
                      to={`/citas?patient=${patient.id}`}
                      aria-label={`Ver citas de ${fullName(patient)}`}
                      className="inline-flex items-center gap-1 rounded-md border border-line bg-surface px-2.5 py-2 text-xs font-semibold text-muted transition-colors hover:bg-elevated hover:text-ink"
                    >
                      <CalendarDays className="h-3.5 w-3.5" />
                      Citas
                    </Link>
                    <Link
                      to={`/citas/nueva?patient=${patient.id}`}
                      aria-label={`Agendar cita para ${fullName(patient)}`}
                      className="inline-flex items-center gap-1 rounded-md border border-brand/30 bg-brand/10 px-2.5 py-2 text-xs font-semibold text-brand transition-colors hover:bg-brand/15"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Agendar
                    </Link>
                  </div>
                </li>
              ))}
            </ul>

            <div className="hidden sm:block">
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
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            to={`/citas?patient=${patient.id}`}
                            className="inline-flex items-center gap-1 rounded-md border border-line bg-surface px-2.5 py-1.5 text-[11px] font-semibold text-muted transition-colors hover:border-brand/30 hover:text-brand"
                          >
                            <CalendarDays className="h-3 w-3" />
                            Citas
                          </Link>
                          <Link
                            to={`/citas/nueva?patient=${patient.id}`}
                            className="inline-flex items-center gap-1 rounded-md border border-brand/25 bg-brand/10 px-2.5 py-1.5 text-[11px] font-semibold text-brand transition-colors hover:bg-brand/15"
                          >
                            <Plus className="h-3 w-3" />
                            Agendar
                          </Link>
                        </div>
                      </Td>
                    </Tr>
                  ))}
                </TBody>
              </Table>
            </div>
          </>
        )}
      </Card>
    </>
  )
}
