import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { fornecedoresApi } from '../api/fornecedores-api.js';
import { fornecedoresListaKey } from './chaves.js';

export const TAMANHO_PAGINA = 20;

// Única lógica de busca de fornecedores (RF-FE-004): usada pela lista (useBuscaFornecedores) e pelo
// FornecedorSelect (via BuscaCombobox), para que a busca se comporte igual em todas as telas. Cada
// combinação de parâmetros é uma chave própria e a busca anterior é cancelada pelo signal, logo um
// resultado atrasado nunca sobrescreve o novo.
export function fornecedoresListaQuery({
  q = '',
  situacao = 'ATIVO',
  page = 0,
  size = TAMANHO_PAGINA,
}) {
  const params = { q: q.trim(), situacao, page, size };
  return {
    queryKey: fornecedoresListaKey(params),
    queryFn: ({ signal }) => fornecedoresApi.listar(params, { signal }),
  };
}

export function useBuscaFornecedores(params, { enabled = true } = {}) {
  return useQuery({
    ...fornecedoresListaQuery(params),
    enabled,
    placeholderData: keepPreviousData,
  });
}
