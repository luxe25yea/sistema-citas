import { lazy, Suspense } from 'react'
import type { ReactNode } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Layout } from './components/Layout'
import { Skeleton } from './components/Feedback'
import { useAuth } from './lib/auth'
import type { UserRole } from './types'

// Code-splitting por ruta: el panel (con recharts) no pesa en la carga inicial.
const LoginPage = lazy(() => import('./pages/LoginPage').then((module) => ({ default: module.LoginPage })))
const RegisterPage = lazy(() => import('./pages/RegisterPage').then((module) => ({ default: module.RegisterPage })))
const Dashboard = lazy(() => import('./pages/Dashboard').then((module) => ({ default: module.Dashboard })))
const PatientsPage = lazy(() =>
  import('./pages/PatientsPage').then((module) => ({ default: module.PatientsPage })),
)
const PatientNewPage = lazy(() =>
  import('./pages/PatientNewPage').then((module) => ({ default: module.PatientNewPage })),
)
const AppointmentsPage = lazy(() =>
  import('./pages/AppointmentsPage').then((module) => ({ default: module.AppointmentsPage })),
)
const AppointmentNewPage = lazy(() =>
  import('./pages/AppointmentNewPage').then((module) => ({ default: module.AppointmentNewPage })),
)
const NotificationsPage = lazy(() =>
  import('./pages/NotificationsPage').then((module) => ({ default: module.NotificationsPage })),
)
const ServicesPage = lazy(() =>
  import('./pages/ServicesPage').then((module) => ({ default: module.ServicesPage })),
)

function PageFallback() {
  return (
    <div className="space-y-5" role="status" aria-label="Cargando vista" aria-busy="true">
      <div className="space-y-2">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(16rem,0.8fr)]">
        <Skeleton className="h-72 rounded-lg" />
        <Skeleton className="h-56 rounded-lg" />
      </div>
    </div>
  )
}

function RequireAuth({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const location = useLocation()
  if (!user) {
    return <Navigate to="/login" replace state={{ from: `${location.pathname}${location.search}` }} />
  }
  return <>{children}</>
}

function PublicOnly({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  if (user) return <Navigate to="/" replace />
  return <>{children}</>
}

function RequireRole({ allowed, children }: { allowed: UserRole[]; children: ReactNode }) {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  if (!allowed.includes(user.role)) return <Navigate to="/" replace />
  return <>{children}</>
}

export default function App() {
  return (
    <Routes>
      <Route
        path="/login"
        element={
          <PublicOnly>
            <Suspense fallback={<PageFallback />}>
              <LoginPage />
            </Suspense>
          </PublicOnly>
        }
      />
      <Route
        path="/registro"
        element={
          <PublicOnly>
            <Suspense fallback={<PageFallback />}>
              <RegisterPage />
            </Suspense>
          </PublicOnly>
        }
      />
      <Route
        element={
          <RequireAuth>
            <Layout />
          </RequireAuth>
        }
      >
        <Route
          index
          element={
            <Suspense fallback={<PageFallback />}>
              <Dashboard />
            </Suspense>
          }
        />
        <Route
          path="pacientes"
          element={
            <RequireRole allowed={['DOCTOR', 'ADMIN']}>
              <Suspense fallback={<PageFallback />}>
                <PatientsPage />
              </Suspense>
            </RequireRole>
          }
        />
        <Route
          path="pacientes/nuevo"
          element={
            <RequireRole allowed={['DOCTOR', 'ADMIN']}>
              <Suspense fallback={<PageFallback />}>
                <PatientNewPage />
              </Suspense>
            </RequireRole>
          }
        />
        <Route
          path="citas"
          element={
            <Suspense fallback={<PageFallback />}>
              <AppointmentsPage />
            </Suspense>
          }
        />
        <Route
          path="citas/nueva"
          element={
            <Suspense fallback={<PageFallback />}>
              <AppointmentNewPage />
            </Suspense>
          }
        />
        <Route
          path="notificaciones"
          element={
            <RequireRole allowed={['PATIENT', 'ADMIN']}>
              <Suspense fallback={<PageFallback />}>
                <NotificationsPage />
              </Suspense>
            </RequireRole>
          }
        />
        <Route
          path="servicios"
          element={
            <RequireRole allowed={['ADMIN']}>
              <Suspense fallback={<PageFallback />}>
                <ServicesPage />
              </Suspense>
            </RequireRole>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
