import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { AppLayout } from '@/layouts/AppLayout';
import { LoginPage } from '@/features/auth/LoginPage';

const NavPlaceholder: React.FC<{ title: string }> = ({ title }) => (
  <div className="head">
    <div>
      <h1>{title}</h1>
    </div>
  </div>
);

export const AppRouter: React.FC = () => {
  const { currentUser } = useAuth();

  if (!currentUser) {
    return (
      <BrowserRouter>
        <Routes>
          <Route path="*" element={<LoginPage />} />
        </Routes>
      </BrowserRouter>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<NavPlaceholder title="Overview" />} />
          <Route path="/locations" element={<NavPlaceholder title="Locations" />} />
          <Route path="/labs" element={<NavPlaceholder title="CoE labs" />} />
          <Route path="/workload" element={<NavPlaceholder title="Workload" />} />
          <Route path="/org" element={<NavPlaceholder title="Organisation" />} />
          <Route path="/logs" element={<NavPlaceholder title="Daily logs" />} />
          <Route path="/approvals" element={<NavPlaceholder title="Timesheets" />} />
          <Route path="/timesheet" element={<NavPlaceholder title="My timesheet" />} />
          <Route path="/summaries" element={<NavPlaceholder title="AI summaries" />} />
          <Route path="/reviews" element={<NavPlaceholder title="Performance reviews" />} />
          <Route path="/engineers" element={<NavPlaceholder title="People" />} />
          <Route path="/profile" element={<NavPlaceholder title="My profile" />} />
          <Route path="/batches" element={<NavPlaceholder title="Batches" />} />
          <Route path="/projects" element={<NavPlaceholder title="Projects" />} />
          <Route path="/tasks" element={<NavPlaceholder title="Tasks" />} />
          <Route path="/assign" element={<NavPlaceholder title="Assign work" />} />
          <Route path="/audit" element={<NavPlaceholder title="Audit log" />} />
          <Route path="/sources" element={<NavPlaceholder title="Data sources" />} />
          <Route path="/users" element={<NavPlaceholder title="People and access" />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
};