import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { clientesApi } from '../api/clientes-api.js';
import { clientesListaKey } from './chaves.js';

export const TAMANHO_PAGINA = 20;

// Única lógica de busca de clientes (RF-FE-003): usada pela lista (useBuscaClientes) e pelo
// ClienteSelect (via BuscaCombobox), para que a busca se comporte igual em todas as telas. Cada
// combinação de parâmetros é uma chave própria e a busca anterior é cancelada pelo signal, logo um
// resultado atrasado nunca sobrescreve o novo.
export function clientesListaQuery({
  q = '',
  situacao = 'ATIVO',
  page = 0,
  size = TAMANHO_PAGINA,
}) {
  const params = { q: q.trim(), situacao, page, size };
  return {
    queryKey: clientesListaKey(params),
    queryFn: ({ signal }) => clientesApi.listar(params, { signal }),
  };
}

export function useBuscaClientes(params, { enabled = true } = {}) {
  return useQuery({
    ...clientesListaQuery(params),
    enabled,
    placeholderData: keepPreviousData,
  });
}
