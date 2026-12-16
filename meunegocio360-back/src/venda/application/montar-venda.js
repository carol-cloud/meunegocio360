import { ENTIDADE_VENDA } from '../domain/regras.js';
import { erroVendaNaoEncontrada } from './erros.js';

// Monta a venda completa da API: itens (snapshot), cliente, autores, contas a receber e histórico.
// Os nomes vêm das consultas públicas das outras features (RNF-BE-05, RN-12).
export function criarMontadorDeVenda({
  vendaRepository,
  consultaClientes,
  consultaUsuarios,
  auditoria,
  contasReceberDaVenda,
}) {
  return async function montarVenda({ empresaId, id, trx }) {
    const venda = await vendaRepository.buscarPorId(empresaId, id, { trx });
    if (!venda) throw erroVendaNaoEncontrada();

    const itens = await vendaRepository.buscarItens(empresaId, id, { trx });
    const [cliente] = await consultaClientes.buscarResumos({
      empresaId,
      ids: [venda.clienteId],
      trx,
    });
    const historico = await auditoria.listar(
      { empresaId, entidade: ENTIDADE_VENDA, entidadeId: id },
      trx,
    );

    const idsDeUsuarios = [
      venda.confirmadaPor,
      venda.canceladaPor,
      ...historico.map((registro) => registro.usuarioId),
    ].filter(Boolean);
    const usuarios = await consultaUsuarios.buscarNomes({ ids: [...new Set(idsDeUsuarios)], trx });
    const nomes = new Map(usuarios.map(({ id: usuarioId, nome }) => [usuarioId, nome]));
    const autor = (usuarioId) =>
      usuarioId ? { id: usuarioId, nome: nomes.get(usuarioId) ?? null } : null;

    const contasReceber = [];
    for (const { resumir } of contasReceberDaVenda) {
      contasReceber.push(...(await resumir({ empresaId, vendaId: id, trx })));
    }

    return {
      ...venda,
      cliente,
      itens,
      confirmadaPor: autor(venda.confirmadaPor),
      canceladaPor: autor(venda.canceladaPor),
      contasReceber,
      historico: historico.map(({ usuarioId, ...registro }) => ({
        ...registro,
        usuario: usuarioId ? (nomes.get(usuarioId) ?? null) : 'Sistema',
      })),
    };
  };
}
