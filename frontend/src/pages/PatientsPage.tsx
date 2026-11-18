import { useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { listPatients } from '../api/patients'
import { Card, CardHeader } from '../components/Card'
import { Banner, EmptyState, Spinner } from '../components/Feedback'
import { PageHeader } from '../components/PageHeader'
import { Table, TBody, Td, Th, THead, Tr } from '../components/Table'
import { useAsync } from '../hooks/useAsync'
import { fullName } from '../lib/format'

interface FlashState {
  flash?: string
}

export function PatientsPage() {
  const location = useLocation()
  const flash = (location.state as FlashState | null)?.flash
  const [flashVisible, setFlashVisible] = useState(Boolean(flash))
  const [query, setQuery] = useState('')

  const { data, loading, error, reload } = useAsync(() => listPatients(), [])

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
        title="Pacientes"
        description="Registro de pacientes del patient-service."
        actions={
          <Link
            to="/pacientes/nuevo"
            className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800"
          >
            + Nuevo paciente
          </Link>
        }
      />

      {flashVisible && flash && (
        <div className="mb-4">
          <Banner tone="success" title="Listo" onClose={() => setFlashVisible(false)}>
            {flash}
          </Banner>
        </div>
      )}

      {error && (
        <div className="mb-4">
          <Banner tone="error" title="No se pudo cargar la lista">
            {error}
          </Banner>
        </div>
      )}

      <Card>
        <CardHeader
          title={`${data?.length ?? 0} paciente(s) registrado(s)`}
          description="Busca por nombre, email o teléfono"
          actions={
            <div className="flex items-center gap-2">
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Buscar…"
                className="w-48 rounded-lg border border-slate-300 px-3 py-1.5 text-sm outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100 sm:w-64"
              />
              <button
                type="button"
                onClick={reload}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
              >
                ⟳
              </button>
            </div>
          }
        />

        {loading ? (
          <Spinner label="Cargando pacientes…" />
        ) : filtered.length === 0 ? (
          <EmptyState
            title={data && data.length > 0 ? 'Sin resultados' : 'No hay pacientes registrados'}
            description={
              data && data.length > 0
                ? 'Prueba con otro término de búsqueda.'
                : 'Registra el primer paciente para poder reservar citas.'
            }
            action={
              data && data.length === 0 ? (
                <Link
                  to="/pacientes/nuevo"
                  className="mt-2 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-teal-800"
                >
                  Registrar paciente
                </Link>
              ) : undefined
            }
          />
        ) : (
          <Table>
            <THead>
              <Tr>
                <Th className="w-16">ID</Th>
                <Th>Nombre</Th>
                <Th>Email</Th>
                <Th>Teléfono</Th>
              </Tr>
            </THead>
            <TBody>
              {filtered.map((patient) => (
                <Tr key={patient.id}>
                  <Td className="tabular-nums text-slate-400">#{patient.id}</Td>
                  <Td className="font-medium text-slate-800">{fullName(patient)}</Td>
                  <Td>{patient.email}</Td>
                  <Td className="whitespace-nowrap tabular-nums">{patient.phone}</Td>
                </Tr>
              ))}
            </TBody>
          </Table>
        )}
      </Card>
    </>
  )
}
