import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { catalogoApi } from '../api/catalogo-api.js';
import { categoriasListaKey } from './chaves.js';

export const TAMANHO_PAGINA_CATEGORIAS = 20;
// Tamanho máximo de página da API (RNF-BE-13): o filtro e o formulário mostram até 100 categorias
// ativas, o que atende à gestão mínima do RF-FE-005.
const MAXIMO_CATEGORIAS_ATIVAS = 100;

// Lista paginada da tela de categorias (/catalogo/categorias).
export function useCategorias({ q = '', situacao = 'ATIVO', page = 0 }) {
  const params = { q: q.trim(), situacao, page, size: TAMANHO_PAGINA_CATEGORIAS };
  return useQuery({
    queryKey: categoriasListaKey(params),
    queryFn: ({ signal }) => catalogoApi.categorias.listar(params, { signal }),
    placeholderData: keepPreviousData,
  });
}

// Categorias ativas, ordenadas por nome, para o filtro da lista e o select do formulário.
export function useCategoriasAtivas() {
  const params = { q: '', situacao: 'ATIVO', page: 0, size: MAXIMO_CATEGORIAS_ATIVAS };
  return useQuery({
    queryKey: categoriasListaKey(params),
    queryFn: ({ signal }) => catalogoApi.categorias.listar(params, { signal }),
    select: (pagina) => pagina.content,
  });
}
