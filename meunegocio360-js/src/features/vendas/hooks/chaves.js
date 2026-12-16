// Chaves do TanStack Query da feature (RNF-FE-04).
export const VENDAS_LISTAS_KEY = ['vendas', 'lista'];
export const vendasListaKey = (params) => [...VENDAS_LISTAS_KEY, params];
export const vendaKey = (id) => ['vendas', 'detalhe', id];
