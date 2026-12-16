import { erroClienteInvalido, erroItemInvalido } from './erros.js';

// RN-02: o cliente precisa existir e estar ativo na empresa.
export async function garantirClienteAtivo({ consultaClientes, empresaId, clienteId, trx }) {
  if (!(await consultaClientes.buscarAtivo({ empresaId, clienteId, trx }))) {
    throw erroClienteInvalido();
  }
}

// RN-02: todos os itens precisam existir e estar ativos. Uma consulta para todas as linhas (sem
// N+1). Devolve um Map de id para o item do catálogo.
export async function buscarItensAtivos({ consultaItens, empresaId, itens, trx }) {
  const ids = [...new Set(itens.map((item) => item.itemCatalogoId))];
  const ativos = await consultaItens.buscarAtivos({ empresaId, ids, trx });
  const porId = new Map(ativos.map((item) => [item.id, item]));
  const invalidos = itens.flatMap((item, indice) => (porId.has(item.itemCatalogoId) ? [] : indice));
  if (invalidos.length > 0) throw erroItemInvalido(invalidos);
  return porId;
}
