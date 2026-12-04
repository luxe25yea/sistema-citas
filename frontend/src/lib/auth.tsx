import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import type { AuthUser, UserRole } from '../types'

interface StoredAccount {
  user: AuthUser
  password: string
}

export interface DemoAccountPreset {
  user: AuthUser
  password: string
  summary: string
}

export const DEMO_ACCOUNTS: DemoAccountPreset[] = [
  {
    user: {
      id: 'patient-1',
      name: 'Ana Gómez',
      email: 'ana.gomez@ejemplo.com',
      role: 'PATIENT',
      patientId: 1,
    },
    password: 'demo123',
    summary: 'Reserva sus citas, consulta su agenda y revisa sus avisos.',
  },
  {
    user: {
      id: 'doctor-1',
      name: 'Dr. Roberto Gomez',
      email: 'roberto.gomez@clinica.local',
      role: 'DOCTOR',
      doctorName: 'Dr. Roberto Gomez',
      specialty: 'Medicina General',
    },
    password: 'demo123',
    summary: 'Ve sus consultas del día, calendario semanal y directorio de pacientes.',
  },
  {
    user: {
      id: 'admin-1',
      name: 'Laura Méndez',
      email: 'admin@clinica.local',
      role: 'ADMIN',
    },
    password: 'demo123',
    summary: 'Acceso completo a pacientes, agenda global, avisos y servicios.',
  },
]

const SESSION_KEY = 'sistema-citas:demo-session:v1'
const ACCOUNTS_KEY = 'sistema-citas:demo-accounts:v1'

function readRegisteredAccounts(): StoredAccount[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(ACCOUNTS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as StoredAccount[]) : []
  } catch {
    return []
  }
}

function readInitialSession(): AuthUser | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(SESSION_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as AuthUser
    return parsed?.id && parsed?.role ? parsed : null
  } catch {
    return null
  }
}

export const ROLE_META: Record<UserRole, { label: string; tone: 'info' | 'brand' | 'neutral' }> = {
  PATIENT: { label: 'Paciente', tone: 'info' },
  DOCTOR: { label: 'Médico', tone: 'brand' },
  ADMIN: { label: 'Administración', tone: 'neutral' },
}

interface RegisterPatientAccountInput {
  firstName: string
  lastName: string
  email: string
  password: string
  patientId?: number
}

interface AuthContextValue {
  user: AuthUser | null
  loginWithCredentials: (email: string, password: string) => { ok: true } | { ok: false; error: string }
  loginAsDemo: (accountId: string) => void
  registerPatientAccount: (input: RegisterPatientAccountInput) => { ok: true } | { ok: false; error: string }
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(readInitialSession)

  const persistUser = useCallback((next: AuthUser | null) => {
    setUser(next)
    if (typeof window === 'undefined') return
    if (next) {
      window.localStorage.setItem(SESSION_KEY, JSON.stringify(next))
    } else {
      window.localStorage.removeItem(SESSION_KEY)
    }
  }, [])

  const loginWithCredentials = useCallback(
    (email: string, password: string): { ok: true } | { ok: false; error: string } => {
      const normalized = email.trim().toLowerCase()
      const allAccounts: StoredAccount[] = [
        ...DEMO_ACCOUNTS.map((item) => ({ user: item.user, password: item.password })),
        ...readRegisteredAccounts(),
      ]
      const match = allAccounts.find(
        (account) => account.user.email.toLowerCase() === normalized && account.password === password,
      )
      if (!match) {
        return { ok: false, error: 'Correo o contraseña incorrectos. Prueba con una cuenta demo.' }
      }
      persistUser(match.user)
      return { ok: true }
    },
    [persistUser],
  )

  const loginAsDemo = useCallback(
    (accountId: string) => {
      const preset = DEMO_ACCOUNTS.find((item) => item.user.id === accountId)
      if (preset) persistUser(preset.user)
    },
    [persistUser],
  )

  const registerPatientAccount = useCallback(
    (input: RegisterPatientAccountInput): { ok: true } | { ok: false; error: string } => {
      const normalized = input.email.trim().toLowerCase()
      const existing = [
        ...DEMO_ACCOUNTS.map((item) => item.user.email.toLowerCase()),
        ...readRegisteredAccounts().map((item) => item.user.email.toLowerCase()),
      ]
      if (existing.includes(normalized)) {
        return { ok: false, error: 'Ya existe una cuenta registrada con ese correo electrónico.' }
      }

      const registered = readRegisteredAccounts()
      const nextPatientId = input.patientId ?? 100 + registered.length + 1
      const newUser: AuthUser = {
        id: `patient-${nextPatientId}`,
        name: `${input.firstName.trim()} ${input.lastName.trim()}`,
        email: normalized,
        role: 'PATIENT',
        patientId: nextPatientId,
      }

      const updated = [...registered, { user: newUser, password: input.password }]
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(updated))
      }
      persistUser(newUser)
      return { ok: true }
    },
    [persistUser],
  )

  const logout = useCallback(() => persistUser(null), [persistUser])

  const value = useMemo(
    () => ({ user, loginWithCredentials, loginAsDemo, registerPatientAccount, logout }),
    [user, loginWithCredentials, loginAsDemo, registerPatientAccount, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth debe usarse dentro de <AuthProvider>')
  }
  return context
}
