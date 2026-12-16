import React, { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { isApiError } from '@/utils/problemErrors';

export interface ConfirmDeleteModalProps {
  title: string;
  description: string;
  confirmLabel?: string;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}

export const ConfirmDeleteModal: React.FC<ConfirmDeleteModalProps> = ({
  title,
  description,
  confirmLabel = 'Delete',
  onConfirm,
  onClose,
}) => {
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleConfirm = async () => {
    setError(null);
    setIsDeleting(true);
    try {
      await onConfirm();
      onClose();
    } catch (err) {
      setError(isApiError(err) ? err.message : 'Could not complete delete. Please try again.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Modal title={title} onClose={onClose}>
      <p style={{ marginTop: 0 }}>{description}</p>
      {error && (
        <p className="err" role="alert">
          {error}
        </p>
      )}
      <div className="row end" style={{ marginTop: 16 }}>
        <Button onClick={onClose} disabled={isDeleting}>
          Cancel
        </Button>
        <Button variant="danger" onClick={() => void handleConfirm()} disabled={isDeleting}>
          {isDeleting ? 'Deleting…' : confirmLabel}
        </Button>
      </div>
    </Modal>
  );
};
