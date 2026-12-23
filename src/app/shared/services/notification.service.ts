import { Injectable, inject } from '@angular/core';
import { MessageService } from 'primeng/api';

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly messageService = inject(MessageService, { optional: true });

  success(detail: string, summary = 'Sucesso'): void {
    this.messageService?.add({ severity: 'success', summary, detail });
  }

  error(detail: string, summary = 'Erro'): void {
    this.messageService?.add({ severity: 'error', summary, detail });
  }

  info(detail: string, summary = 'Aviso'): void {
    this.messageService?.add({ severity: 'info', summary, detail });
  }
}
