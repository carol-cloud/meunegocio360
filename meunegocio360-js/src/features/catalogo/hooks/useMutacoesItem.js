import { useMutation, useQueryClient } from '@tanstack/react-query';
import { catalogoApi } from '../api/catalogo-api.js';
import { CATALOGO_KEY } from './chaves.js';

// Toda mutação invalida o catálogo: a lista é atualizada sem recarregar a página.
function useMutacaoCatalogo(mutationFn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSettled: () => queryClient.invalidateQueries({ queryKey: CATALOGO_KEY }),
  });
}

export function useCadastrarItem() {
  return useMutacaoCatalogo(catalogoApi.itens.cadastrar);
}

export function useEditarItem() {
  return useMutacaoCatalogo(({ id, dados }) => catalogoApi.itens.editar(id, dados));
}

export function useAlterarSituacaoItem() {
  return useMutacaoCatalogo(({ id, ativo, versao }) =>
    catalogoApi.itens.alterarSituacao(id, { ativo, versao }),
  );
}

export function useExcluirItem() {
  return useMutacaoCatalogo(({ id }) => catalogoApi.itens.excluir(id));
}
