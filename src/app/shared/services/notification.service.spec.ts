import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MessageService } from 'primeng/api';
import { NotificationService } from './notification.service';

describe('NotificationService', () => {
  let messageServiceSpy: jasmine.SpyObj<MessageService>;
  let service: NotificationService;

  beforeEach(() => {
    messageServiceSpy = jasmine.createSpyObj('MessageService', ['add']);
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        { provide: MessageService, useValue: messageServiceSpy },
      ],
    });
    service = TestBed.inject(NotificationService);
  });

  it('deve disparar toast de sucesso e erro via MessageService', () => {
    service.success('Salvo!');
    service.error('Falhou!');

    expect(messageServiceSpy.add).toHaveBeenCalledWith({
      severity: 'success',
      summary: 'Sucesso',
      detail: 'Salvo!',
    });
    expect(messageServiceSpy.add).toHaveBeenCalledWith({
      severity: 'error',
      summary: 'Erro',
      detail: 'Falhou!',
    });
  });
});
