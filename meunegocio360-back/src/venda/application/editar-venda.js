import { ehRascunho } from '../domain/regras.js';
import { erroConflitoDeVersao, erroStatusInvalido, erroVendaNaoEncontrada } from './erros.js';
import { prepararRascunho } from './preparar-rascunho.js';

// Caso de uso: PUT /vendas/{id} (RN-02 a RN-06, RNF-BE-28). Só rascunho; os itens são substituídos
// por completo. A venda é atualizada antes dos itens: o UPDATE com versao trava a linha e barra
// edições concorrentes.
export function makeEditarVendaUseCase({
  transacao,
  vendaRepository,
  consultaClientes,
  consultaItens,
  montarVenda,
  obterEmpresaAtiva,
  clock,
}) {
  return async function editarVenda(id, { versao, ...dados }) {
    return transacao(async (trx) => {
      const empresa = await obterEmpresaAtiva(trx);
      const atual = await vendaRepository.buscarPorId(empresa.id, id, { trx });
      if (!atual) throw erroVendaNaoEncontrada();
      if (!ehRascunho(atual)) throw erroStatusInvalido(atual.status);

      const agora = clock.now();
      const { venda, itens } = await prepararRascunho({
        dados,
        empresa,
        consultaClientes,
        consultaItens,
        agora,
        trx,
      });
      const linhas = await vendaRepository.atualizar(empresa.id, id, versao, venda, agora, trx);
      if (linhas === 0) throw erroConflitoDeVersao();
      await vendaRepository.excluirItens(empresa.id, id, trx);
      await vendaRepository.inserirItens(empresa.id, id, itens, agora, trx);
      return montarVenda({ empresaId: empresa.id, id, trx });
    });
  };
}
