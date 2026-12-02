import { useQuery } from '@tanstack/react-query';
import { catalogoApi } from '../api/catalogo-api.js';
import { itemKey } from './chaves.js';

// Item para a tela de edição (GET /itens-catalogo/{id}).
export function useItem(id) {
  return useQuery({
    queryKey: itemKey(id),
    queryFn: ({ signal }) => catalogoApi.itens.obter(id, { signal }),
    enabled: Boolean(id),
    retry: (tentativas, erro) => erro?.status >= 500 && tentativas < 2,
  });
}
