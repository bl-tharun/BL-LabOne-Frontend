import React, { useMemo } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { getNavGroups } from './config/navItems';
import { Sidebar } from './components/SideBar';
import { Topbar } from './components/TopBar';

export const AppLayout: React.FC = () => {
  const { currentUser } = useAuth();
  const location = useLocation();

  const navGroups = useMemo(
    () => (currentUser ? getNavGroups(currentUser.level) : []),
    [currentUser]
  );

  const flatItems = useMemo(() => navGroups.flatMap((g) => g[1]), [navGroups]);
  const activeKey = location.pathname.split('/').filter(Boolean)[0] || 'overview';
  const activeItem = flatItems.find((x) => x.key === activeKey);

  if (!currentUser) return null;

  return (
    <div className="app">
      <Sidebar navGroups={navGroups} activeKey={activeKey} />
      <div className="main">
        <Topbar title={activeItem?.label || 'LabzOne'} />
        <main id="view">
          <Outlet />
        </main>
      </div>
    </div>
  );
};