import React from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '@/context/auth';
import { useTheme } from '@/context/theme';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';

interface TopbarProps {
  title: string;
}

const getInitials = (name: string) =>
  name
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

export const Topbar: React.FC<TopbarProps> = ({ title }) => {
  const { currentUser, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  if (!currentUser) return null;

  const handleSignOut = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <header className="top">
      <nav className="crumb" aria-label="Breadcrumb">
        <span aria-current="page">{title}</span>
      </nav>

      <div className="gsearch" role="search">
        <Icon name="search" />
        <input
          id="gsearch"
          type="search"
          autoComplete="off"
          placeholder="Search people, projects, tasks…"
          aria-label="Search everything you can see"
        />
      </div>

      <div className="top-r">
        <button
          type="button"
          className="iconbtn"
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          onClick={toggleTheme}
        >
          <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
        </button>

        <div className="userchip">
          <span className="avatar" aria-hidden="true">
            {getInitials(currentUser.fullName)}
          </span>
          <span className="uc-t">
            <b>{currentUser.fullName}</b>
            <small>{currentUser.designation.name}</small>
          </span>
        </div>

        <Button size="small" aria-label="Sign out" onClick={handleSignOut}>
          <Icon name="logout" />
          <span>Sign out</span>
        </Button>
      </div>
    </header>
  );
};