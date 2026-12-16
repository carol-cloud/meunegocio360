import { useQuery } from '@tanstack/react-query';
import { vendasApi } from '../api/vendas-api.js';
import { vendaKey } from './chaves.js';

// Venda completa, com itens, contas e histórico (GET /vendas/{id}).
export function useVenda(id) {
  return useQuery({
    queryKey: vendaKey(id),
    queryFn: ({ signal }) => vendasApi.obter(id, { signal }),
    enabled: Boolean(id),
  });
}
