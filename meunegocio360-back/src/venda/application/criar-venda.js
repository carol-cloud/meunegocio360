import { randomUUID } from 'node:crypto';
import { STATUS_VENDA } from '../domain/regras.js';
import { prepararRascunho } from './preparar-rascunho.js';

// Caso de uso: POST /vendas (RN-01 a RN-05). A venda nasce como rascunho, sem número.
export function makeCriarVendaUseCase({
  transacao,
  vendaRepository,
  consultaClientes,
  consultaItens,
  montarVenda,
  obterEmpresaAtiva,
  clock,
}) {
  return async function criarVenda(dados) {
    return transacao(async (trx) => {
      const empresa = await obterEmpresaAtiva(trx);
      const agora = clock.now();
      const { venda, itens } = await prepararRascunho({
        dados,
        empresa,
        consultaClientes,
        consultaItens,
        agora,
        trx,
      });
      const id = randomUUID();
      await vendaRepository.inserir(
        empresa.id,
        { ...venda, id, status: STATUS_VENDA.RASCUNHO, agora },
        trx,
      );
      await vendaRepository.inserirItens(empresa.id, id, itens, agora, trx);
      return montarVenda({ empresaId: empresa.id, id, trx });
    });
  };
}
