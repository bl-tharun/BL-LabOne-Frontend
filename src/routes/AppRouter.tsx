import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { useAuth } from '@/context/auth';
import { AppLayout } from '@/layouts/AppLayout';
import { LoginPage } from '@/features/auth/LoginPage';
import { MyDayPage } from '@/features/engineer/MyDayPage';
import { MyTimesheetPage } from '@/features/engineer/MyTimesheetPage';
import { MyTasksPage } from '@/features/engineer/MyTasksPage';
import { MyProjectsPage } from '@/features/engineer/MyProjectsPage';
import { MyProfilePage } from '@/features/engineer/MyProfilePage';

const NavPlaceholder: React.FC<{ title: string }> = ({ title }) => (
  <div className="head">
    <div>
      <h1>{title}</h1>
    </div>
  </div>
);

const VALID_HOME_ROUTES = new Set([
  '/locations',
  '/labs',
  '/org',
  '/logs',
  '/approvals',
  '/timesheet',
  '/engineers',
  '/profile',
  '/projects',
  '/tasks',
  '/assign',
  '/audit',
  '/users',
]);

function resolveHomeRoute(homePage?: string): string {
  if (!homePage) return '/logs';
  const normalized = homePage.startsWith('/') ? homePage : `/${homePage}`;
  return VALID_HOME_ROUTES.has(normalized) ? normalized : '/logs';
}

export const AppRouter: React.FC = () => {
  const { currentUser, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div style={{ display: 'grid', placeItems: 'center', minHeight: '100vh' }}>
        <p className="sub">Loading LabOne…</p>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <BrowserRouter>
        <Routes>
          <Route path="*" element={<LoginPage />} />
        </Routes>
      </BrowserRouter>
    );
  }

  const defaultRoute = resolveHomeRoute(currentUser.homePage);

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<Navigate to={defaultRoute} replace />} />
          <Route path="/logs" element={<MyDayPage />} />
          <Route path="/timesheet" element={<MyTimesheetPage />} />
          <Route path="/tasks" element={<MyTasksPage />} />
          <Route path="/projects" element={<MyProjectsPage />} />
          <Route path="/profile" element={<MyProfilePage />} />

          <Route path="/locations" element={<NavPlaceholder title="Locations" />} />
          <Route path="/labs" element={<NavPlaceholder title="CoE labs" />} />
          <Route path="/org" element={<NavPlaceholder title="Organisation" />} />
          <Route path="/approvals" element={<NavPlaceholder title="Timesheets" />} />
          <Route path="/engineers" element={<NavPlaceholder title="People" />} />
          <Route path="/assign" element={<NavPlaceholder title="Assign work" />} />
          <Route path="/audit" element={<NavPlaceholder title="Audit log" />} />
          <Route path="/users" element={<NavPlaceholder title="People and access" />} />
          <Route path="*" element={<Navigate to={defaultRoute} replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
};