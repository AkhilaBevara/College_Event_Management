import { Navigate, Route, Routes } from 'react-router-dom';
import { getDefaultRouteForRole, useAuth } from './context/AuthContext';
import ProtectedRoute from './routes/ProtectedRoute';
import DashboardLayout from './layouts/DashboardLayout';
import { Spinner } from './components/UI';
import EventCalendarView from './components/EventCalendarView';

import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';

import StudentEventsPage from './pages/student/StudentEventsPage';
import EventDetailPage from './pages/student/EventDetailPage';
import MyTicketsPage from './pages/student/MyTicketsPage';
import MyCertificatesPage from './pages/student/MyCertificatesPage';
import StudentBusesPage from './pages/student/StudentBusesPage';
import StudentAccommodationPage from './pages/student/StudentAccommodationPage';

import OrganizerEventsPage from './pages/organizer/OrganizerEventsPage';
import CreateEventPage from './pages/organizer/CreateEventPage';
import QrScannerPage from './pages/organizer/QrScannerPage';
import OrganizerFeedbackPage from './pages/organizer/OrganizerFeedbackPage';
import OrganizerAnalyticsPage from './pages/organizer/OrganizerAnalyticsPage';

import AdminApprovalPage from './pages/admin/AdminApprovalPage';
import AdminAnalyticsPage from './pages/admin/AdminAnalyticsPage';
import AdminVenuesPage from './pages/admin/AdminVenuesPage';
import AdminBusesPage from './pages/admin/AdminBusesPage';
import AdminAccommodationsPage from './pages/admin/AdminAccommodationsPage';
import AdminUsersPage from './pages/admin/AdminUsersPage';

function HomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spinner size="lg" label="Loading..." />
      </div>
    );
  }
  return <Navigate to={user ? getDefaultRouteForRole(user.role) : '/login'} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* Student Routes */}
      <Route element={<ProtectedRoute allowedRoles={['student']} />}>
        <Route path="/student" element={<DashboardLayout />}>
          <Route index element={<StudentEventsPage />} />
          <Route path="events/:id" element={<EventDetailPage />} />
          <Route path="calendar" element={<EventCalendarView detailBasePath="/student/events" />} />
          <Route path="tickets" element={<MyTicketsPage />} />
          <Route path="certificates" element={<MyCertificatesPage />} />
          <Route path="buses" element={<StudentBusesPage />} />
          <Route path="accommodation" element={<StudentAccommodationPage />} />
        </Route>
      </Route>

      {/* Organizer Routes */}
      <Route element={<ProtectedRoute allowedRoles={['organizer']} />}>
        <Route path="/organizer" element={<DashboardLayout />}>
          <Route index element={<OrganizerEventsPage />} />
          <Route path="create" element={<CreateEventPage />} />
          <Route path="edit/:id" element={<CreateEventPage />} />
          <Route path="scanner" element={<QrScannerPage />} />
          <Route path="feedback" element={<OrganizerFeedbackPage />} />
          <Route path="analytics" element={<OrganizerAnalyticsPage />} />
          <Route path="calendar" element={<EventCalendarView />} />
        </Route>
      </Route>

      {/* Admin Routes */}
      <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
        <Route path="/admin" element={<DashboardLayout />}>
          <Route index element={<AdminApprovalPage />} />
          <Route path="analytics" element={<AdminAnalyticsPage />} />
          <Route path="venues" element={<AdminVenuesPage />} />
          <Route path="buses" element={<AdminBusesPage />} />
          <Route path="accommodations" element={<AdminAccommodationsPage />} />
          <Route path="users" element={<AdminUsersPage />} />
          <Route path="calendar" element={<EventCalendarView />} />
        </Route>
      </Route>

      <Route path="*" element={<HomeRedirect />} />
    </Routes>
  );
}
