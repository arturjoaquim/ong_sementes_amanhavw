import { ConfirmationService } from 'primeng/api';

export interface ConfirmActionOptions {
  header: string;
  message: string;
  acceptLabel?: string;
  rejectLabel?: string;
  accept: () => void;
}

/**
 * Displays a PrimeNG confirmation dialog when ConfirmationService is available,
 * falling back to immediate execution in isolated test environments without it.
 */
export function confirmAction(
  confirmationService: ConfirmationService | null,
  options: ConfirmActionOptions,
): void {
  if (confirmationService) {
    confirmationService.confirm({
      header: options.header,
      message: options.message,
      acceptLabel: options.acceptLabel ?? 'Confirmar',
      rejectLabel: options.rejectLabel ?? 'Cancelar',
      accept: options.accept,
    });
    return;
  }

  options.accept();
}
