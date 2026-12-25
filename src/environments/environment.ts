export const environment = {
  production: false,
  apiUrl: 'http://localhost:8080/api',
  cache: {
    /** Tempo padrão de cache em memória (ms) para consultas iniciais das páginas (3 minutos). */
    defaultTtlMs: 180_000,
  },
};
