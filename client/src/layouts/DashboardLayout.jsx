import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import {
  Award,
  BarChart3,
  Building2,
  Bus,
  Calendar,
  CheckSquare,
  Compass,
  GraduationCap,
  Hotel,
  LogOut,
  Menu,
  MessageSquare,
  PlusCircle,
  QrCode,
  Ticket,
  Users,
  X,
} from 'lucide-react';

const ROLE_MENUS = {
  student: [
    { to: '/student', label: 'Browse Events', icon: Compass, end: true },
    { to: '/student/calendar', label: 'Event Calendar', icon: Calendar },
    { to: '/student/tickets', label: 'My Tickets', icon: Ticket },
    { to: '/student/certificates', label: 'My Certificates', icon: Award },
    { to: '/student/buses', label: 'Bus Shuttle Routes', icon: Bus },
    { to: '/student/accommodation', label: 'Accommodation', icon: Hotel },
  ],
  organizer: [
    { to: '/organizer', label: 'My Events', icon: Compass, end: true },
    { to: '/organizer/create', label: 'Create Event', icon: PlusCircle },
    { to: '/organizer/scanner', label: 'QR Attendance Scanner', icon: QrCode },
    { to: '/organizer/feedback', label: 'Feedback & Ratings', icon: MessageSquare },
    { to: '/organizer/analytics', label: 'Analytics', icon: BarChart3 },
    { to: '/organizer/calendar', label: 'Campus Calendar', icon: Calendar },
  ],
  admin: [
    { to: '/admin', label: 'Approval Queue', icon: CheckSquare, end: true },
    { to: '/admin/analytics', label: 'Analytics Dashboard', icon: BarChart3 },
    { to: '/admin/venues', label: 'Venues', icon: Building2 },
    { to: '/admin/buses', label: 'Bus Routes', icon: Bus },
    { to: '/admin/accommodations', label: 'Accommodations', icon: Hotel },
    { to: '/admin/users', label: 'Users & Accounts', icon: Users },
    { to: '/admin/calendar', label: 'Campus Calendar', icon: Calendar },
  ],
};

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const menu = ROLE_MENUS[user?.role] || [];

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out');
    navigate('/login');
  };

  const SidebarContent = () => (
    <div className="flex h-full flex-col justify-between bg-slate-900 text-slate-100">
      <div>
        <div className="flex items-center gap-3 border-b border-slate-800 px-5 py-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow">
            <GraduationCap className="h-6 w-6" />
          </div>
          <div>
            <p className="text-base font-bold tracking-tight text-white">CampusPulse</p>
            <p className="text-xs capitalize text-indigo-300">{user?.role} Portal</p>
          </div>
        </div>

        <nav className="mt-4 space-y-1 px-3">
          {menu.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-slate-800 p-4">
        <div className="mb-3 rounded-lg bg-slate-800/80 p-3">
          <p className="truncate text-sm font-semibold text-white">{user?.name}</p>
          <p className="truncate text-xs text-slate-400">{user?.email}</p>
          {user?.clubName && (
            <p className="mt-1 truncate text-xs text-indigo-300">{user.clubName}</p>
          )}
          {user?.studentId && (
            <p className="mt-1 truncate text-xs text-indigo-300">ID: {user.studentId}</p>
          )}
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-sm font-medium text-slate-200 transition hover:bg-slate-800"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block">
        <div className="sticky top-0 h-screen">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/60"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="relative z-10 w-64">
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="absolute right-3 top-4 rounded-lg p-1 text-slate-300 hover:bg-slate-800"
            >
              <X className="h-5 w-5" />
            </button>
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="text-sm font-semibold text-slate-700 sm:text-base">
              College Event Management System
            </h1>
          </div>
          <div className="flex items-center gap-3 text-xs sm:text-sm">
            <span className="rounded-full bg-indigo-50 px-3 py-1 font-semibold capitalize text-indigo-700">
              {user?.role}
            </span>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
