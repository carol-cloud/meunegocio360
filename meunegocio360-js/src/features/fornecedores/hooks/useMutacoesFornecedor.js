import { useMutation, useQueryClient } from '@tanstack/react-query';
import { fornecedoresApi } from '../api/fornecedores-api.js';
import { FORNECEDORES_KEY } from './chaves.js';

// Toda mutação invalida as consultas de fornecedores: a lista é atualizada sem recarregar a página.
function useMutacaoFornecedor(mutationFn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSettled: () => queryClient.invalidateQueries({ queryKey: FORNECEDORES_KEY }),
  });
}

export function useCadastrarFornecedor() {
  return useMutacaoFornecedor(fornecedoresApi.cadastrar);
}

export function useEditarFornecedor() {
  return useMutacaoFornecedor(({ id, dados }) => fornecedoresApi.editar(id, dados));
}

export function useAlterarSituacaoFornecedor() {
  return useMutacaoFornecedor(({ id, ativo, versao }) =>
    fornecedoresApi.alterarSituacao(id, { ativo, versao }),
  );
}

export function useExcluirFornecedor() {
  return useMutacaoFornecedor(({ id }) => fornecedoresApi.excluir(id));
}
