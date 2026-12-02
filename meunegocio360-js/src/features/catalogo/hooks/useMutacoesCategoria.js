import { useMutation, useQueryClient } from '@tanstack/react-query';
import { catalogoApi } from '../api/catalogo-api.js';
import { CATALOGO_KEY } from './chaves.js';

// Toda mutação de categoria invalida o catálogo inteiro: lista de categorias, filtro e select do
// formulário de itens e a coluna Categoria da lista de itens (RF-FE-005, "Pontos de atenção").
function useMutacaoCatalogo(mutationFn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSettled: () => queryClient.invalidateQueries({ queryKey: CATALOGO_KEY }),
  });
}

export function useCadastrarCategoria() {
  return useMutacaoCatalogo(catalogoApi.categorias.cadastrar);
}

export function useRenomearCategoria() {
  return useMutacaoCatalogo(({ id, nome, versao }) =>
    catalogoApi.categorias.renomear(id, { nome, versao }),
  );
}

export function useAlterarSituacaoCategoria() {
  return useMutacaoCatalogo(({ id, ativo, versao }) =>
    catalogoApi.categorias.alterarSituacao(id, { ativo, versao }),
  );
}

export function useExcluirCategoria() {
  return useMutacaoCatalogo(({ id }) => catalogoApi.categorias.excluir(id));
}
