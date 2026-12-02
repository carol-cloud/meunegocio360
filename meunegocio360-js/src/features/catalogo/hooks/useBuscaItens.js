import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { catalogoApi } from '../api/catalogo-api.js';
import { itensListaKey } from './chaves.js';

export const TAMANHO_PAGINA = 20;

// Única lógica de busca de itens (RF-FE-005): usada pela lista (useBuscaItens) e pelo
// ItemCatalogoSelect (via BuscaCombobox). Os filtros vão à API (paginação no servidor, RNF-054);
// a busca anterior é cancelada pelo signal.
export function itensListaQuery({
  q = '',
  tipo = '',
  categoriaId = '',
  situacao = 'ATIVO',
  page = 0,
  size = TAMANHO_PAGINA,
}) {
  const params = { q: q.trim(), tipo, categoriaId, situacao, page, size };
  return {
    queryKey: itensListaKey(params),
    queryFn: ({ signal }) => catalogoApi.itens.listar(params, { signal }),
  };
}

export function useBuscaItens(params, { enabled = true } = {}) {
  return useQuery({ ...itensListaQuery(params), enabled, placeholderData: keepPreviousData });
}
