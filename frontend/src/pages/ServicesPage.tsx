import { Activity, ArrowUpRight, Bell, CalendarDays, Database, Radar, RefreshCw, Users } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Badge } from '../components/Badge'
import { Button } from '../components/Button'
import { Card, CardHeader } from '../components/Card'
import { PageHeader } from '../components/PageHeader'

type Health = 'checking' | 'up' | 'down' | 'manual'

interface ServiceCheck {
  name: string
  port: number
  probe: string
  role: string
  icon: LucideIcon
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
    role: 'Registro y descubrimiento',
    icon: Radar,
  },
  {
    name: 'patient-service',
    port: 8081,
    probe: '/api/patients',
    role: 'Registro de pacientes',
    icon: Users,
  },
  {
    name: 'appointment-service',
    port: 8082,
    probe: '/api/appointments',
    role: 'Citas y agenda',
    icon: CalendarDays,
  },
  {
    name: 'notification-service',
    port: 8083,
    probe: '/api/notifications',
    role: 'Notificaciones',
    icon: Bell,
  },
]

const CONSOLE_HOST = typeof window !== 'undefined' ? window.location.hostname : 'localhost'

const CONSOLES = [
  { label: 'Dashboard de Eureka', href: `http://${CONSOLE_HOST}:8761`, detail: 'Servicios registrados en estado UP' },
  { label: 'Consola H2 · pacientes', href: `http://${CONSOLE_HOST}:8081/h2-console`, detail: 'jdbc:h2:mem:patients · sa' },
  {
    label: 'Consola H2 · citas',
    href: `http://${CONSOLE_HOST}:8082/h2-console`,
    detail: 'jdbc:h2:mem:appointments · sa',
  },
  {
    label: 'Consola H2 · notificaciones',
    href: `http://${CONSOLE_HOST}:8083/h2-console`,
    detail: 'jdbc:h2:mem:notifications · sa',
  },
]

async function checkService(service: ServiceCheck): Promise<HealthResult> {
  if (!service.probe) {
    return { state: 'manual', latencyMs: null, detail: 'consola local' }
  }

  const startedAt = performance.now()
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), 5000)
  try {
    const response = await fetch(service.probe, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    })
    return {
      state: response.ok ? 'up' : 'down',
      latencyMs: Math.round(performance.now() - startedAt),
      detail: `HTTP ${response.status}`,
    }
  } catch {
    return {
      state: 'down',
      latencyMs: Math.round(performance.now() - startedAt),
      detail: 'sin respuesta',
    }
  } finally {
    window.clearTimeout(timeout)
  }
}

const STATUS_BADGE = {
  checking: { tone: 'warning', label: 'Verificando' },
  up: { tone: 'success', label: 'En línea' },
  down: { tone: 'danger', label: 'Caído' },
  manual: { tone: 'neutral', label: 'Revisión manual' },
} as const

export function ServicesPage() {
  const [results, setResults] = useState<Record<string, HealthResult>>({})

  const runChecks = useCallback(async () => {
    setResults(Object.fromEntries(SERVICES.map((service) => [service.name, { state: 'checking' as Health, latencyMs: null, detail: '' }])))

    const checks = await Promise.all(
      SERVICES.map(async (service) => [service.name, await checkService(service)] as const),
    )
    setResults(Object.fromEntries(checks))
  }, [])

  useEffect(() => {
    void runChecks()
  }, [runChecks])

  const online = SERVICES.filter((service) => results[service.name]?.state === 'up').length
  const monitoredServices = SERVICES.filter((service) => service.probe !== '')
  const isChecking = Object.keys(results).length === 0 || Object.values(results).some((result) => result.state === 'checking')

  return (
    <>
      <PageHeader
        eyebrow="infraestructura"
        title="Servicios"
        description="Estado de los servicios, herramientas de administración y recorrido de una reserva."
        actions={
          <Button variant="secondary" onClick={() => void runChecks()} disabled={isChecking}>
            <RefreshCw className={`h-4 w-4 ${isChecking ? 'animate-spin' : ''}`} />
            Volver a verificar
          </Button>
        }
      />

      <div
        role="status"
        aria-live="polite"
        className="mb-4 rounded-lg border border-line bg-surface px-4 py-3 text-sm font-medium text-ink"
      >
        {isChecking
          ? 'Comprobando los servicios…'
          : `${online} de ${monitoredServices.length} APIs responden. Eureka se verifica desde su consola.`}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-busy={isChecking}>
        {SERVICES.map((service) => {
          const result = results[service.name]
          const state = result?.state ?? 'checking'
          const badge = STATUS_BADGE[state]
          const Icon = service.icon

          return (
            <div
              key={service.name}
              className="rounded-lg border border-line bg-surface p-4 shadow-sm shadow-slate-900/[0.025] transition-colors hover:border-brand/50 [data-theme=dark]:shadow-black/10"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-md bg-brand/10 text-brand">
                  <Icon className="h-[17px] w-[17px]" strokeWidth={1.8} />
                </span>
                <Badge tone={badge.tone}>{badge.label}</Badge>
              </div>

              <p className="mt-3 font-mono text-[13px] font-semibold text-ink">{service.name}</p>
              <p className="mt-0.5 text-xs text-muted">{service.role}</p>

              <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1 border-t border-line pt-3 text-[11px]">
                <span className="text-muted">Puerto</span>
                <span className="text-right font-mono tabular-nums text-ink">:{service.port}</span>
                <span className="text-muted">Respuesta</span>
                <span className="text-right text-ink">{result?.detail || 'En espera'}</span>
                <span className="text-muted">Latencia</span>
                <span className="text-right tabular-nums text-ink">
                  {result?.latencyMs != null ? `${result.latencyMs} ms` : '—'}
                </span>
              </div>
            </div>
          )
        })}
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Consolas de infraestructura"
            description="Accesos a los paneles de diagnóstico y bases locales."
          />
          <ul className="divide-y divide-[var(--line)]">
            {CONSOLES.map((console) => (
              <li key={console.href}>
                <a
                  href={console.href}
                  target="_blank"
                  rel="noreferrer"
                  className="group flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-elevated/30"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-elevated/60 text-muted ring-1 ring-inset ring-line">
                    <Database className="h-3.5 w-3.5" strokeWidth={1.8} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-ink group-hover:text-brand">
                      {console.label}
                    </span>
                    <span className="block truncate font-mono text-[11px] text-muted">{console.detail}</span>
                  </span>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-muted/60 transition-colors group-hover:text-brand" />
                </a>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <CardHeader title="Arquitectura" description="Flujo de una reserva de cita" />
          <div className="space-y-4 px-5 py-5 text-sm text-muted">
            <p className="leading-relaxed">
              El navegador llama rutas relativas{' '}
              <code className="rounded-md border border-line bg-elevated/60 px-1.5 py-0.5 font-mono text-[11px] text-brand">
                /api/*
              </code>{' '}
              y nginx (o Vite en dev) las resuelve hacia cada servicio. Al ser mismo origen, no hace falta CORS.
            </p>

            <ol className="space-y-2.5">
              {[
                'El front envía la cita a appointment-service.',
                'appointment-service valida el paciente vía OpenFeign.',
                'Verifica conflictos de médico y paciente en el horario.',
                'Guarda la cita y despacha la notificación.',
                'La UI recarga agenda y bandeja.',
              ].map((step, index) => (
                <li key={step} className="flex gap-2.5">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-brand/10 font-mono text-[10px] font-bold text-brand">
                    {index + 1}
                  </span>
                  <span className="text-[13px] leading-relaxed">{step}</span>
                </li>
              ))}
            </ol>

            <p className="rounded-md border border-line bg-elevated p-3 text-[11px] leading-relaxed">
              <Activity className="mr-1 inline h-3 w-3 text-brand" />
              Los datos viven en H2 en memoria con <code className="font-mono">create-drop</code>: se reinician en
              cada arranque del contenedor.
            </p>
          </div>
        </Card>
      </div>
    </>
  )
}
