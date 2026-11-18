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
    <div className="space-y-4">
      <Skeleton className="h-8 w-56" />
      <Skeleton className="h-4 w-80" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-28 rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-64 rounded-2xl" />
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
