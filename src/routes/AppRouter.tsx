import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { useAuth } from '@/context/auth';
import { AppLayout } from '@/layouts/AppLayout';
import { getAllowedPaths, resolveHomeRoute } from '@/layouts/config/navItems';
import { LoginPage } from '@/features/auth/LoginPage';
import { MyDayPage } from '@/features/engineer/MyDayPage';
import { MyTimesheetPage } from '@/features/engineer/MyTimesheetPage';
import { MyTasksPage } from '@/features/engineer/MyTasksPage';
import { MyProfilePage } from '@/features/engineer/MyProfilePage';
import { ProjectsPage } from '@/features/projects/ProjectsPage';
import { ProjectDetailPage } from '@/features/projects/ProjectDetailPage';
import { ExecutiveOverviewPage } from '@/features/executive/ExecutiveOverviewPage';
import { AssignWorkPage } from '@/features/tasks/AssignWorkPage';
import { LocationsPage } from '@/features/org/LocationsPage';
import { LocationDetailPage } from '@/features/org/LocationDetailPage';
import { CoeLabsPage } from '@/features/org/CoeLabsPage';
import { CoeLabDetailPage } from '@/features/org/CoeLabDetailPage';
import { OrgPage } from '@/features/org/OrgPage';
import { PeoplePage } from '@/features/people/PeoplePage';
import { PersonDetailPage } from '@/features/people/PersonDetailPage';
import { UsersAccessPage } from '@/features/people/UsersAccessPage';

const NavPlaceholder: React.FC<{ title: string }> = ({ title }) => (
  <div className="head">
    <div>
      <h1>{title}</h1>
      <p className="sub">Screen API integration coming next.</p>
    </div>
  </div>
);

interface RoleGuardProps {
  allowed: boolean;
  fallback: string;
  children: React.ReactElement;
}

const RoleGuard: React.FC<RoleGuardProps> = ({ allowed, fallback, children }) =>
  allowed ? children : <Navigate to={fallback} replace />;

export const AppRouter: React.FC = () => {
  const { currentUser, isLoading, restoreError } = useAuth();

  if (isLoading) {
    return (
      <div className="page-loader" role="status" aria-live="polite">
        <div className="page-loader-inner">
          <span className="spinner" aria-hidden="true" />
          <span>Loading LabOne…</span>
        </div>
      </div>
    );
  }

  if (!currentUser && restoreError) {
    return (
      <div className="page-loader" role="alert">
        <div className="page-loader-inner">
          <span>{restoreError}</span>
          <button type="button" className="btn primary" onClick={() => window.location.reload()}>
            Try again
          </button>
        </div>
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
  const allowedPaths = getAllowedPaths(currentUser);
  const guard = (path: string, element: React.ReactElement) => (
    <RoleGuard allowed={allowedPaths.has(path)} fallback={defaultRoute}>
      {element}
    </RoleGuard>
  );

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<Navigate to={defaultRoute} replace />} />
          <Route path="/login" element={<Navigate to={defaultRoute} replace />} />

          <Route path="/myday" element={guard('/myday', <MyDayPage />)} />
          <Route path="/timesheet" element={guard('/timesheet', <MyTimesheetPage />)} />
          <Route path="/tasks" element={guard('/tasks', <MyTasksPage />)} />
          <Route path="/projects" element={guard('/projects', <ProjectsPage />)} />
          <Route path="/projects/:id" element={guard('/projects', <ProjectDetailPage />)} />
          <Route path="/profile" element={guard('/profile', <MyProfilePage />)} />

          <Route
            path="/overview"
            element={guard('/overview', <ExecutiveOverviewPage />)}
          />
          <Route path="/locations" element={guard('/locations', <LocationsPage />)} />
          <Route path="/locations/:id" element={guard('/locations', <LocationDetailPage />)} />
          <Route path="/labs" element={guard('/labs', <CoeLabsPage />)} />
          <Route path="/labs/:id" element={guard('/labs', <CoeLabDetailPage />)} />
          <Route path="/org" element={guard('/org', <OrgPage />)} />
          <Route path="/logs" element={guard('/logs', <NavPlaceholder title="Daily logs" />)} />
          <Route
            path="/approvals"
            element={guard('/approvals', <NavPlaceholder title="Timesheet approvals" />)}
          />
          <Route path="/engineers" element={guard('/engineers', <PeoplePage />)} />
          <Route path="/engineers/:id" element={guard('/engineers', <PersonDetailPage />)} />
          <Route path="/assign" element={guard('/assign', <AssignWorkPage />)} />
          <Route path="/audit" element={guard('/audit', <NavPlaceholder title="Audit log" />)} />
          <Route path="/users" element={guard('/users', <UsersAccessPage />)} />
          <Route path="*" element={<Navigate to={defaultRoute} replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
};