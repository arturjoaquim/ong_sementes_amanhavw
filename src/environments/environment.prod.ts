export const environment = {
  production: true,
  apiUrl: '/api',  // será usado pelo NGINX para redirecionar para o backend
  cache: {
    /** Tempo padrão de cache em memória (ms) para consultas iniciais das páginas (3 minutos). */
    defaultTtlMs: 180_000,
  },
};
