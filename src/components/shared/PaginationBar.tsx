import React from 'react';
import type { PageMetadata } from '@/types/api';
import { Button } from '@/components/ui/Button';

export interface PaginationBarProps {
  pageMeta: PageMetadata;
  isLoading: boolean;
  onPageChange: (page: number) => void;
  onSizeChange?: (size: number) => void;
}

export const PaginationBar: React.FC<PaginationBarProps> = ({
  pageMeta,
  isLoading,
  onPageChange,
  onSizeChange,
}) => {
  const { number, size, totalElements, totalPages } = pageMeta;
  if (totalElements === 0) return null;

  const start = number * size + 1;
  const end = Math.min(totalElements, (number + 1) * size);
  const canPrev = number > 0 && !isLoading;
  const canNext = number + 1 < totalPages && !isLoading;

  return (
    <div
      className="row"
      style={{ justifyContent: 'space-between', marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--line)' }}
    >
      <span className="note">
        Showing {start}–{end} of {totalElements}
      </span>
      <div className="row">
        {onSizeChange && (
          <select
            aria-label="Rows per page"
            className="st"
            value={size}
            disabled={isLoading}
            onChange={(event) => onSizeChange(Number(event.target.value))}
          >
            {[10, 25, 50, 100].map((opt) => (
              <option key={opt} value={opt}>
                {opt} / page
              </option>
            ))}
          </select>
        )}
        <Button size="small" disabled={!canPrev} onClick={() => onPageChange(number - 1)}>
          ‹ Previous
        </Button>
        <span className="note">
          Page {number + 1} of {Math.max(1, totalPages)}
        </span>
        <Button size="small" disabled={!canNext} onClick={() => onPageChange(number + 1)}>
          Next ›
        </Button>
      </div>
    </div>
  );
};
