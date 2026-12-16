import { z } from 'zod';
import { ehDataValida } from '../../shared/lib/datas.js';
import { decimalDeQuantidade } from '../../shared/lib/money.js';
import { decimalDeMoeda } from '../../shared/lib/moeda.js';

export const STATUS_VENDA = Object.freeze({
  RASCUNHO: 'RASCUNHO',
  CONFIRMADA: 'CONFIRMADA',
  CANCELADA: 'CANCELADA',
});
export const ROTULOS_STATUS = Object.freeze({
  RASCUNHO: 'Rascunho',
  CONFIRMADA: 'Confirmada',
  CANCELADA: 'Cancelada',
});

// Opções do filtro Status da lista (padrão Todas = sem parâmetro na API).
export const FILTRO_STATUS = Object.freeze([
  { valor: '', rotulo: 'Todas' },
  ...Object.values(STATUS_VENDA).map((valor) => ({ valor, rotulo: ROTULOS_STATUS[valor] })),
]);

export const MAX_ITENS = 100;
export const MAX_PARCELAS = 12;
export const MAX_OBSERVACAO = 500;
export const MAX_MOTIVO = 300;

const QUANTIDADE_INVALIDA = 'Informe uma quantidade maior que zero.';
const MENSAGENS_QUANTIDADE = Object.freeze({
  VAZIO: QUANTIDADE_INVALIDA,
  ZERO: QUANTIDADE_INVALIDA,
  NEGATIVO: QUANTIDADE_INVALIDA,
  FORMATO: 'Informe uma quantidade válida, como 2,5.',
  CASAS: 'A quantidade pode ter no máximo 3 casas decimais.',
  MAXIMO: 'A quantidade deve ser no máximo 999.999,999.',
});
const MENSAGENS_PRECO = Object.freeze({
  VAZIO: 'Informe o preço.',
  NEGATIVO: 'O preço não pode ser negativo.',
  FORMATO: 'Informe um preço válido, como 1.234,50.',
  CASAS: 'O preço pode ter no máximo 2 casas decimais.',
  MAXIMO: 'O preço deve ser no máximo R$ 9.999.999.999,99.',
});

// Texto pt-BR → decimal em string, sem Number (RNF-FE-28, RNF-033).
const decimal = (ler, mensagens) =>
  z.string().transform((texto, ctx) => {
    const resultado = ler(texto);
    if (resultado.erro) {
      ctx.addIssue({ code: 'custom', message: mensagens[resultado.erro] });
      return z.NEVER;
    }
    return resultado.decimal;
  });

const data = (obrigatoria) =>
  z
    .string()
    .min(1, { error: obrigatoria, abort: true })
    .refine(ehDataValida, 'Informe uma data entre 01/01/1900 e 31/12/2999.');

// Espelha o schema do backend (RF-BE-007) sem substituí-lo (RNF-020). A saída é o corpo do
// POST/PUT: nome, tipo e demais dados de exibição das linhas são descartados e nenhum total sai.
export const vendaSchema = z
  .object({
    cliente: z.object({ id: z.string() }, 'Selecione o cliente.'),
    dataVenda: data('Informe a data da venda.'),
    observacao: z
      .string()
      .trim()
      .max(MAX_OBSERVACAO, `A observação deve ter no máximo ${MAX_OBSERVACAO} caracteres.`)
      .transform((valor) => valor || null),
    itens: z.array(
      z.object({
        itemCatalogoId: z.string(),
        quantidade: decimal(decimalDeQuantidade, MENSAGENS_QUANTIDADE),
        precoUnitario: decimal(decimalDeMoeda, MENSAGENS_PRECO),
      }),
    ),
  })
  .transform(({ cliente, ...dados }) => ({ clienteId: cliente.id, ...dados }));

// Confirmação (RN-08): o primeiro vencimento não pode ser anterior à data da venda.
export const criarConfirmacaoSchema = (dataVenda) =>
  z.object({
    parcelas: z.coerce.number().int().min(1).max(MAX_PARCELAS),
    primeiroVencimento: data('Informe o primeiro vencimento.').refine(
      (valor) => valor >= dataVenda,
      'O primeiro vencimento não pode ser anterior à data da venda.',
    ),
  });

// Cancelamento (RN-10): motivo obrigatório.
export const cancelamentoSchema = z.object({
  motivo: z
    .string()
    .trim()
    .min(5, 'Informe o motivo com ao menos 5 caracteres.')
    .max(MAX_MOTIVO, `O motivo deve ter no máximo ${MAX_MOTIVO} caracteres.`),
});
