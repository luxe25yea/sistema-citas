import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { Skeleton } from './components/Feedback'

// Code-splitting por ruta: el panel (con recharts) no pesa en la carga inicial.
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

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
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
            <Suspense fallback={<PageFallback />}>
              <PatientsPage />
            </Suspense>
          }
        />
        <Route
          path="pacientes/nuevo"
          element={
            <Suspense fallback={<PageFallback />}>
              <PatientNewPage />
            </Suspense>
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
            <Suspense fallback={<PageFallback />}>
              <NotificationsPage />
            </Suspense>
          }
        />
        <Route
          path="servicios"
          element={
            <Suspense fallback={<PageFallback />}>
              <ServicesPage />
            </Suspense>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
