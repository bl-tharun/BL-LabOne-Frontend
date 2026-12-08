import React from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '@/components/ui/Icon';
import type { NavGroup } from '../config/navItems';

interface SidebarProps {
  navGroups: NavGroup[];
  activeKey: string;
}

export const Sidebar: React.FC<SidebarProps> = ({ navGroups, activeKey }) => (
  <aside className="side">
    <div className="brand">
      <span className="logo" aria-hidden="true">
        BL
      </span>
      <span>LabzOne</span>
    </div>

    <nav aria-label="Main">
      {navGroups.map(([groupName, items]) => (
        <div key={groupName} className="navgrp">
          <div className="navlbl">{groupName}</div>
          {items.map((item) => {
            const isOn = activeKey === item.key;
            return (
              <Link
                key={item.key}
                to={item.path}
                className={`nav-a${isOn ? ' on' : ''}`}
                aria-current={isOn ? 'page' : undefined}
              >
                <Icon name={item.icon} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  </aside>
);