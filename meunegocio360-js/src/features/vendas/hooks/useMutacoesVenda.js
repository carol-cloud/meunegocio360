import { useMutation, useQueryClient } from '@tanstack/react-query';
import { vendasApi } from '../api/vendas-api.js';
import { vendaKey, VENDAS_LISTAS_KEY } from './chaves.js';

// A resposta das mutações é a venda completa: vai direto para o cache do detalhe (o servidor é a
// fonte da verdade dos totais), e as listas são atualizadas sem recarregar a página.
function useMutacaoVenda(mutationFn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (venda) => queryClient.setQueryData(vendaKey(venda.id), venda),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: VENDAS_LISTAS_KEY });
    },
  });
}

export function useCriarVenda() {
  return useMutacaoVenda(vendasApi.criar);
}

export function useEditarVenda() {
  return useMutacaoVenda(({ id, dados }) => vendasApi.editar(id, dados));
}

export function useConfirmarVenda() {
  return useMutacaoVenda(({ id, ...dados }) => vendasApi.confirmar(id, dados));
}

export function useCancelarVenda() {
  return useMutacaoVenda(({ id, ...dados }) => vendasApi.cancelar(id, dados));
}

export function useExcluirVenda() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id }) => vendasApi.excluir(id),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: VENDAS_LISTAS_KEY });
    },
  });
}
