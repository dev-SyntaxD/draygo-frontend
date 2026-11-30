'use client';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/dashboard/components/ui/alert-dialog';

interface ConfirmationDialogProps {
  open: boolean;
  title: string;
  description: string;
  cancelText?: string;
  confirmText?: string;
  isLoading?: boolean;
  variant?: 'default' | 'danger';
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmationDialog({
  open,
  title,
  description,
  cancelText = 'Cancel',
  confirmText = 'Confirm',
  isLoading = false,
  variant = 'default',
  onCancel,
  onConfirm,
}: ConfirmationDialogProps) {
  const handleConfirmClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    onConfirm();
  };

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen && isLoading) {
      return;
    }
    if (!newOpen) {
      onCancel();
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <div className="flex justify-end gap-3">
          <AlertDialogCancel disabled={isLoading}>{cancelText}</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleConfirmClick}
            disabled={isLoading}
            className={
              variant === 'danger'
                ? 'bg-[var(--danger)] hover:bg-[var(--danger)]/90'
                : ''
            }
            style={
              variant === 'danger' ? { color: 'var(--primary-foreground)' } : undefined
            }
          >
            {isLoading ? 'Deleting...' : confirmText}
          </AlertDialogAction>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
