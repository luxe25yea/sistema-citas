import { useCallback, useEffect, useState } from 'react'
import { Card, CardHeader } from '../components/Card'
import { PageHeader } from '../components/PageHeader'
import { Table, TBody, Td, Th, THead, Tr } from '../components/Table'

type Health = 'checking' | 'up' | 'down'

interface ServiceCheck {
  name: string
  port: number
  probe: string
  role: string
}

interface HealthResult {
  state: Health
  latencyMs: number | null
  detail: string
}

const SERVICES: ServiceCheck[] = [
  {
    name: 'eureka-server',
    port: 8761,
    probe: '',
    role: 'Registro y descubrimiento de servicios',
  },
  {
    name: 'patient-service',
    port: 8081,
    probe: '/api/patients',
    role: 'Registro y consulta de pacientes',
  },
  {
    name: 'appointment-service',
    port: 8082,
    probe: '/api/appointments',
    role: 'Reserva de citas y control de agenda',
  },
  {
    name: 'notification-service',
    port: 8083,
    probe: '/api/notifications',
    role: 'Registro de notificaciones',
  },
]

async function checkService(service: ServiceCheck): Promise<HealthResult> {
  // Eureka no se consulta vía proxy: se muestra como enlace al dashboard.
  if (!service.probe) {
    return { state: 'up', latencyMs: null, detail: 'Ver dashboard' }
  }

  const startedAt = performance.now()
  try {
    const controller = new AbortController()
    const timeout = window.setTimeout(() => controller.abort(), 5000)
    const response = await fetch(service.probe, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    })
    window.clearTimeout(timeout)
    const latencyMs = Math.round(performance.now() - startedAt)
    return {
      state: response.ok ? 'up' : 'down',
      latencyMs,
      detail: `HTTP ${response.status}`,
    }
  } catch {
    return {
      state: 'down',
      latencyMs: Math.round(performance.now() - startedAt),
      detail: 'sin respuesta',
    }
  }
}

const DOT: Record<Health, string> = {
  checking: 'bg-amber-400 animate-pulse',
  up: 'bg-emerald-500',
  down: 'bg-rose-500',
}

const LABEL: Record<Health, string> = {
  checking: 'Verificando…',
  up: 'En línea',
  down: 'Sin respuesta',
}

export function ServicesPage() {
  const [results, setResults] = useState<Record<string, HealthResult>>({})

  const runChecks = useCallback(async () => {
    setResults((current) => {
      const next = { ...current }
      for (const service of SERVICES) next[service.name] = { state: 'checking', latencyMs: null, detail: '' }
      return next
    })

    const checks = await Promise.all(
      SERVICES.map(async (service) => [service.name, await checkService(service)] as const),
    )
    setResults(Object.fromEntries(checks))
  }, [])

  useEffect(() => {
    void runChecks()
  }, [runChecks])

  return (
    <>
      <PageHeader
        title="Servicios"
        description="Estado de los microservicios Spring Boot y consolas de infraestructura."
        actions={
          <button
            type="button"
            onClick={() => void runChecks()}
            className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800"
          >
            Volver a verificar
          </button>
        }
      />

      <Card>
        <CardHeader title="Microservicios" description="Los puertos se consultan a través del proxy /api" />
        <Table>
          <THead>
            <Tr>
              <Th>Servicio</Th>
              <Th>Puerto</Th>
              <Th>Responsabilidad</Th>
              <Th>Estado</Th>
              <Th>Latencia</Th>
            </Tr>
          </THead>
          <TBody>
            {SERVICES.map((service) => {
              const result = results[service.name]
              const state = result?.state ?? 'checking'
              return (
                <Tr key={service.name}>
                  <Td className="font-mono text-xs font-semibold text-slate-800">{service.name}</Td>
                  <Td className="tabular-nums">{service.port}</Td>
                  <Td className="text-slate-600">{service.role}</Td>
                  <Td>
                    <span className="inline-flex items-center gap-2 text-sm font-medium">
                      <span className={`h-2.5 w-2.5 rounded-full ${DOT[state]}`} />
                      {LABEL[state]}
                      <span className="text-xs font-normal text-slate-400">{result?.detail}</span>
                    </span>
                  </Td>
                  <Td className="tabular-nums text-slate-500">
                    {result?.latencyMs != null ? `${result.latencyMs} ms` : '—'}
                  </Td>
                </Tr>
              )
            })}
          </TBody>
        </Table>
      </Card>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader title="Consolas de infraestructura" description="Se abren en una pestaña nueva" />
          <ul className="space-y-2 px-5 py-4 text-sm">
            <li>
              <a
                href="http://localhost:8761"
                target="_blank"
                rel="noreferrer"
                className="font-medium text-teal-700 hover:text-teal-900 hover:underline"
              >
                Dashboard de Eureka (8761)
              </a>
              <p className="text-xs text-slate-500">Servicios registrados y su estado UP.</p>
            </li>
            <li>
              <a
                href="http://localhost:8081/h2-console"
                target="_blank"
                rel="noreferrer"
                className="font-medium text-teal-700 hover:text-teal-900 hover:underline"
              >
                Consola H2 · pacientes (8081)
              </a>
              <p className="text-xs text-slate-500">JDBC: jdbc:h2:mem:patients · usuario sa</p>
            </li>
            <li>
              <a
                href="http://localhost:8082/h2-console"
                target="_blank"
                rel="noreferrer"
                className="font-medium text-teal-700 hover:text-teal-900 hover:underline"
              >
                Consola H2 · citas (8082)
              </a>
              <p className="text-xs text-slate-500">JDBC: jdbc:h2:mem:appointments · usuario sa</p>
            </li>
            <li>
              <a
                href="http://localhost:8083/h2-console"
                target="_blank"
                rel="noreferrer"
                className="font-medium text-teal-700 hover:text-teal-900 hover:underline"
              >
                Consola H2 · notificaciones (8083)
              </a>
              <p className="text-xs text-slate-500">JDBC: jdbc:h2:mem:notifications · usuario sa</p>
            </li>
          </ul>
        </Card>

        <Card>
          <CardHeader title="Arquitectura" description="Flujo de una reserva de cita" />
          <div className="space-y-3 px-5 py-4 text-sm text-slate-600">
            <p>
              <span className="font-semibold text-slate-800">Navegador → nginx/Vite</span> resuelve las rutas
              relativas <code className="rounded bg-slate-100 px-1 text-xs">/api/*</code> hacia cada servicio, así
              que no hace falta configurar CORS.
            </p>
            <ol className="list-decimal space-y-1 pl-5">
              <li>El front envía la cita a appointment-service.</li>
              <li>appointment-service valida el paciente con patient-service (OpenFeign).</li>
              <li>Verifica conflictos de médico y paciente en el mismo horario.</li>
              <li>Guarda la cita y despacha la notificación a notification-service.</li>
              <li>El front recarga la agenda y la bandeja de notificaciones.</li>
            </ol>
            <p className="text-xs text-slate-500">
              Los datos viven en H2 en memoria con <code className="rounded bg-slate-100 px-1">create-drop</code>: se
              reinician en cada arranque del contenedor.
            </p>
          </div>
        </Card>
      </div>
    </>
  )
}
