import { ehRascunho } from '../domain/regras.js';
import { erroStatusInvalido, erroVendaNaoEncontrada } from './erros.js';

// Caso de uso: DELETE /vendas/{id} (RN-06). Só rascunho; o repositório repete o filtro de status,
// para que uma confirmação simultânea não seja apagada.
export function makeExcluirVendaUseCase({ transacao, vendaRepository, obterEmpresaAtiva }) {
  return async function excluirVenda(id) {
    return transacao(async (trx) => {
      const { id: empresaId } = await obterEmpresaAtiva(trx);
      const venda = await vendaRepository.buscarPorId(empresaId, id, { trx });
      if (!venda) throw erroVendaNaoEncontrada();
      if (!ehRascunho(venda)) throw erroStatusInvalido(venda.status);
      if ((await vendaRepository.excluirRascunho(empresaId, id, trx)) === 0) {
        throw erroStatusInvalido();
      }
    });
  };
}
