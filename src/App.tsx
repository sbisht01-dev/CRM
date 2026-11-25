import { lazy, Suspense, type ReactNode } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { MarketingLayout } from '@/components/marketing/MarketingLayout';
import { Toaster } from '@/components/ui';
import { useCrm } from '@/store/CrmStore';

const Landing = lazy(() => import('@/pages/marketing/Landing'));
const Pricing = lazy(() => import('@/pages/marketing/Pricing'));
const Login = lazy(() => import('@/pages/marketing/Login'));
const Signup = lazy(() => import('@/pages/marketing/Signup'));
const MyDay = lazy(() => import('@/pages/app/MyDay'));
const Companies = lazy(() => import('@/pages/app/Companies'));
const CompanyWorkbench = lazy(() => import('@/pages/app/workbench/CompanyWorkbench'));
const ContactDetail = lazy(() => import('@/pages/app/ContactDetail'));
const Opportunities = lazy(() => import('@/pages/app/Opportunities'));
const Calendar = lazy(() => import('@/pages/app/Calendar'));
const Reports = lazy(() => import('@/pages/app/Reports'));
const Settings = lazy(() => import('@/pages/app/Settings'));
const AdminLayout = lazy(() => import('@/pages/app/admin/AdminLayout'));
const AdminUsers = lazy(() => import('@/pages/app/admin/Users'));
const AdminRoles = lazy(() => import('@/pages/app/admin/Roles'));
const AdminAudit = lazy(() => import('@/pages/app/admin/Audit'));

function RequireAuth({ children }: { children: ReactNode }) {
  const { me } = useCrm();
  // Suspended users are signed out immediately.
  return me && me.status !== 'suspended' ? <>{children}</> : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <>
      <Suspense fallback={<div style={{ minHeight: '100dvh' }} />}>
        <Routes>
          <Route element={<MarketingLayout />}>
            <Route index element={<Landing />} />
            <Route path="pricing" element={<Pricing />} />
          </Route>
          <Route path="login" element={<Login />} />
          <Route path="signup" element={<Signup />} />
          <Route
            path="app"
            element={
              <RequireAuth>
                <AppShell />
              </RequireAuth>
            }
          >
            <Route index element={<MyDay />} />
            <Route path="companies" element={<Companies />} />
            <Route path="companies/:id" element={<CompanyWorkbench />} />
            <Route path="contacts/:id" element={<ContactDetail />} />
            <Route path="opportunities" element={<Opportunities />} />
            <Route path="calendar" element={<Calendar />} />
            <Route path="reports" element={<Reports />} />
            <Route path="settings" element={<Settings />} />
            <Route path="admin" element={<AdminLayout />}>
              <Route path="users" element={<AdminUsers />} />
              <Route path="roles" element={<AdminRoles />} />
              <Route path="audit" element={<AdminAudit />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
      <Toaster />
    </>
  );
}
