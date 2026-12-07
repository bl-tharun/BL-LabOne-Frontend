import React from 'react';
import { Icon, type IconName } from './Icon';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'primary' | 'danger';
  size?: 'default' | 'small';
  icon?: IconName;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'default',
  size = 'default',
  icon,
  children,
  className = '',
  type = 'button',
  ...rest
}) => {
  const cls = [
    'btn',
    variant === 'primary' ? 'primary' : variant === 'danger' ? 'danger' : '',
    size === 'small' ? 'small' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button type={type} className={cls} {...rest}>
      {icon && <Icon name={icon} />}
      {children}
    </button>
  );
};

export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  icon: IconName;
  label: string;
  small?: boolean;
  danger?: boolean;
}

export const IconButton: React.FC<IconButtonProps> = ({
  icon,
  label,
  small = false,
  danger = false,
  className = '',
  type = 'button',
  ...rest
}) => {
  const cls = ['iconbtn', small ? 'sm' : '', danger ? 'danger-ic' : '', className]
    .filter(Boolean)
    .join(' ');
  return (
    <button type={type} className={cls} aria-label={label} title={label} {...rest}>
      <Icon name={icon} />
    </button>
  );
};
