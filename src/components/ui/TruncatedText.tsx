import React from 'react';

export interface TruncatedTextProps {
  text: string;
  maxWidth?: number | string;
  as?: 'span' | 'small' | 'b';
  className?: string;
}

export const TruncatedText: React.FC<TruncatedTextProps> = ({
  text,
  maxWidth = 280,
  as: Tag = 'span',
  className,
}) => (
  <Tag
    className={`trunc${className ? ` ${className}` : ''}`}
    style={{ maxWidth }}
    title={text}
  >
    {text}
  </Tag>
);
