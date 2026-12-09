import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { useAuth } from '@/context/auth';
import { AppLayout } from '@/layouts/AppLayout';
import { resolveHomeRoute } from '@/layouts/config/navItems';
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
      <p className="sub">Screen API integration coming next.</p>
    </div>
  </div>
);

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
          <Route path="/login" element={<LoginPage />} />
          <Route path="*" element={<LoginPage />} />
        </Routes>
      </BrowserRouter>
    );
  }

  const defaultRoute = resolveHomeRoute(currentUser);

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<Navigate to={defaultRoute} replace />} />
          <Route path="/login" element={<Navigate to={defaultRoute} replace />} />
          <Route path="/myday" element={<MyDayPage />} />
          <Route path="/timesheet" element={<MyTimesheetPage />} />
          <Route path="/tasks" element={<MyTasksPage />} />
          <Route path="/projects" element={<MyProjectsPage />} />
          <Route path="/profile" element={<MyProfilePage />} />

          <Route path="/locations" element={<NavPlaceholder title="Locations" />} />
          <Route path="/labs" element={<NavPlaceholder title="CoE labs" />} />
          <Route path="/org" element={<NavPlaceholder title="Organisation" />} />
          <Route path="/logs" element={<NavPlaceholder title="Daily logs" />} />
          <Route path="/approvals" element={<NavPlaceholder title="Timesheet approvals" />} />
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