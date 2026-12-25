import { ConfirmationService } from 'primeng/api';
import { confirmAction } from './confirm-action.util';

describe('confirmAction', () => {
  it('deve delegar para ConfirmationService.confirm com rótulos padrão quando disponível', () => {
    const confirmSpy = jasmine.createSpy('confirm');
    const mockService = { confirm: confirmSpy } as unknown as ConfirmationService;
    const onAccept = jasmine.createSpy('accept');

    confirmAction(mockService, {
      header: 'Remover item',
      message: 'Tem certeza?',
      accept: onAccept,
    });

    expect(confirmSpy).toHaveBeenCalledWith(
      jasmine.objectContaining({
        header: 'Remover item',
        message: 'Tem certeza?',
        acceptLabel: 'Confirmar',
        rejectLabel: 'Cancelar',
        accept: onAccept,
      }),
    );
    expect(onAccept).not.toHaveBeenCalled();
  });

  it('deve respeitar acceptLabel e rejectLabel customizados', () => {
    const confirmSpy = jasmine.createSpy('confirm');
    const mockService = { confirm: confirmSpy } as unknown as ConfirmationService;
    const onAccept = jasmine.createSpy('accept');

    confirmAction(mockService, {
      header: 'Inativar sessão',
      message: 'Deseja inativar?',
      acceptLabel: 'Inativar',
      rejectLabel: 'Voltar',
      accept: onAccept,
    });

    expect(confirmSpy).toHaveBeenCalledWith(
      jasmine.objectContaining({
        acceptLabel: 'Inativar',
        rejectLabel: 'Voltar',
      }),
    );
  });

  it('deve executar accept diretamente quando ConfirmationService for null', () => {
    const onAccept = jasmine.createSpy('accept');

    confirmAction(null, {
      header: 'Remover item',
      message: 'Tem certeza?',
      accept: onAccept,
    });

    expect(onAccept).toHaveBeenCalledTimes(1);
  });
});
