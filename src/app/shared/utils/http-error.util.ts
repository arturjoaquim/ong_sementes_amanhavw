export interface ApiErrorResponse {
  status?: number;
  error?: string;
  message?: string;
  fieldErrors?: Record<string, string> | null;
  timestamp?: string;
  path?: string;
}

export interface ParsedApiError {
  message: string;
  fieldErrors: Record<string, string> | null;
  isBusinessError: boolean;
}

const GENERIC_UNEXPECTED_ERROR =
  'Ocorreu um erro inesperado no servidor. Tente novamente mais tarde.';
const NETWORK_UNAVAILABLE_ERROR =
  'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.';

const BUSINESS_HTTP_STATUSES = new Set([400, 403, 404, 409, 422]);

/**
 * Interpreta o erro HTTP retornado pelo back-end conforme o status code:
 * - 400/403/404/409/422: exibe a mensagem de negócio/validação em português do back-end e fieldErrors.
 * - 0 (rede) ou 5xx: exibe mensagem genérica amigável sem expor detalhes internos.
 */
export function parseApiError(
  err: unknown,
  fallbackMessage = GENERIC_UNEXPECTED_ERROR,
): ParsedApiError {
  const httpErr = err as { status?: number; error?: ApiErrorResponse | string } | null | undefined;
  const status = httpErr?.status;

  if (status === 0) {
    return {
      message: NETWORK_UNAVAILABLE_ERROR,
      fieldErrors: null,
      isBusinessError: false,
    };
  }

  if (typeof status === 'number' && BUSINESS_HTTP_STATUSES.has(status)) {
    const body = httpErr?.error;
    const backendMessage =
      typeof body === 'object' && body !== null && typeof body.message === 'string'
        ? body.message.trim()
        : '';
    const fieldErrors =
      typeof body === 'object' && body !== null && body.fieldErrors
        ? body.fieldErrors
        : null;

    return {
      message: backendMessage || 'Não foi possível concluir a operação. Verifique os dados informados.',
      fieldErrors,
      isBusinessError: true,
    };
  }

  return {
    message: fallbackMessage,
    fieldErrors: null,
    isBusinessError: false,
  };
}
