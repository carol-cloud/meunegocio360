import { useQuery } from '@tanstack/react-query';
import { fornecedoresApi } from '../api/fornecedores-api.js';
import { fornecedorKey } from './chaves.js';

// Fornecedor para a tela de edição (GET /fornecedores/{id}).
export function useFornecedor(id) {
  return useQuery({
    queryKey: fornecedorKey(id),
    queryFn: ({ signal }) => fornecedoresApi.obter(id, { signal }),
    enabled: Boolean(id),
    retry: (tentativas, erro) => erro?.status >= 500 && tentativas < 2,
  });
}
