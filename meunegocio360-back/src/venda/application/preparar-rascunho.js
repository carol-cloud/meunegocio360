import { hojeNoFuso } from '../../shared/datas.js';
import { calcularTotais } from '../domain/regras.js';
import { erroLimiteDoTotal } from './erros.js';
import { buscarItensAtivos, garantirClienteAtivo } from './validar-vinculos.js';

// Comum à criação e à edição: valida cliente e itens (RN-02), copia o snapshot do catálogo
// (RN-05), aplica o preço padrão (RN-03) e calcula os totais (RN-04).
export async function prepararRascunho({
  dados,
  empresa,
  consultaClientes,
  consultaItens,
  agora,
  trx,
}) {
  const { clienteId, dataVenda, observacao } = dados;
  await garantirClienteAtivo({ consultaClientes, empresaId: empresa.id, clienteId, trx });
  const catalogo = await buscarItensAtivos({
    consultaItens,
    empresaId: empresa.id,
    itens: dados.itens,
    trx,
  });

  const itens = dados.itens.map(({ itemCatalogoId, quantidade, precoUnitario }) => {
    const { codigo, nome, tipo, unidade, preco } = catalogo.get(itemCatalogoId);
    return {
      itemCatalogoId,
      codigo,
      nome,
      tipo,
      unidade,
      quantidade,
      precoUnitario: precoUnitario ?? preco,
    };
  });
  const totais = calcularTotais(itens);
  if (!totais) throw erroLimiteDoTotal();

  return {
    venda: {
      clienteId,
      dataVenda: dataVenda ?? hojeNoFuso(agora, empresa.fusoHorario),
      observacao,
      total: totais.total,
    },
    itens: itens.map((item, indice) => ({ ...item, total: totais.totaisDosItens[indice] })),
  };
}
