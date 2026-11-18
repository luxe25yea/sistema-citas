import { Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { AppointmentNewPage } from './pages/AppointmentNewPage'
import { AppointmentsPage } from './pages/AppointmentsPage'
import { Dashboard } from './pages/Dashboard'
import { NotificationsPage } from './pages/NotificationsPage'
import { PatientNewPage } from './pages/PatientNewPage'
import { PatientsPage } from './pages/PatientsPage'
import { ServicesPage } from './pages/ServicesPage'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="pacientes" element={<PatientsPage />} />
        <Route path="pacientes/nuevo" element={<PatientNewPage />} />
        <Route path="citas" element={<AppointmentsPage />} />
        <Route path="citas/nueva" element={<AppointmentNewPage />} />
        <Route path="notificaciones" element={<NotificationsPage />} />
        <Route path="servicios" element={<ServicesPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
