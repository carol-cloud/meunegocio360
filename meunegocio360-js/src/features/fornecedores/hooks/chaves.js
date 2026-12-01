// Chaves do TanStack Query da feature (RNF-FE-04). Invalidar FORNECEDORES_KEY atualiza lista,
// seletor e detalhes de uma vez.
export const FORNECEDORES_KEY = ['fornecedores'];
export const fornecedoresListaKey = (params) => [...FORNECEDORES_KEY, 'lista', params];
export const fornecedorKey = (id) => [...FORNECEDORES_KEY, 'detalhe', id];
