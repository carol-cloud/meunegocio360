import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { vendasApi } from '../api/vendas-api.js';
import { vendasListaKey } from './chaves.js';

const TAMANHO_PAGINA = 20;

// Lista de vendas com filtros e paginação no servidor (RNF-054); a busca anterior é cancelada
// pelo signal.
export function useBuscaVendas({ q, status, clienteId, de, ate, page }, { enabled = true } = {}) {
  const params = { q: q.trim(), status, clienteId, de, ate, page, size: TAMANHO_PAGINA };
  return useQuery({
    queryKey: vendasListaKey(params),
    queryFn: ({ signal }) => vendasApi.listar(params, { signal }),
    enabled,
    placeholderData: keepPreviousData,
  });
}
