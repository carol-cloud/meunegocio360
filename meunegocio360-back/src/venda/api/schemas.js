import { z } from 'zod';
import { ehUuid } from '../../shared/db/uuid.js';
import { criarSchemaDePaginacao } from '../../shared/validation/paginacao.js';
import { FILTROS_STATUS } from '../domain/regras.js';

const obrigatorio = (iss) => (iss.input === undefined ? 'é obrigatório' : 'deve ser um texto');
// RN-01, RN-04: campo desconhecido (como empresaId, total ou status) é rejeitado.
const objetoEstrito = (mensagem) => ({
  error: (iss) =>
    iss.code === 'unrecognized_keys' ? `campo não permitido: ${iss.keys.join(', ')}` : mensagem,
});
const CORPO_OBJETO = objetoEstrito('o corpo da requisição deve ser um objeto JSON');

// Campo opcional: ausente ou null vira null.
const opcional = (schema) => schema.nullish().transform((valor) => valor ?? null);

// Em minúsculas, como o banco devolve, para que os ids possam ser comparados.
const uuid = z
  .string({ error: obrigatorio })
  .refine(ehUuid, 'deve ser um UUID válido')
  .toLowerCase();

const versao = z
  .number({ error: (iss) => (iss.input === undefined ? 'é obrigatório' : 'deve ser um número') })
  .int('deve ser um número inteiro')
  .min(0, 'deve ser maior ou igual a 0');

// z.iso.date() recusa datas inexistentes (2026-02-30). A faixa de anos evita valores que o
// PostgreSQL rejeita (ano 0000) e o estouro dos 4 dígitos ao somar meses.
const data = z.iso
  .date({ error: 'deve ser uma data válida no formato AAAA-MM-DD' })
  .refine(
    (valor) => valor >= '1900-01-01' && valor <= '2999-12-31',
    'deve estar entre 1900-01-01 e 2999-12-31',
  );

// RN-03, RNF-033: decimais em string, sem sinal, vírgula ou notação científica; nunca Number.
const itemSchema = z.strictObject(
  {
    itemCatalogoId: uuid,
    quantidade: z
      .string({ error: obrigatorio })
      .regex(
        /^\d{1,6}(\.\d{1,3})?$/,
        'deve ser um decimal positivo em texto, com ponto e até 3 casas (ex.: "2.500")',
      )
      .refine((valor) => /[1-9]/.test(valor), 'deve ser maior que zero'),
    precoUnitario: opcional(
      z
        .string({ error: 'deve ser um texto' })
        .regex(
          /^\d{1,10}(\.\d{1,2})?$/,
          'deve ser um decimal não negativo em texto, com ponto e até 2 casas (ex.: "89.90")',
        ),
    ),
  },
  objetoEstrito('deve ser um objeto JSON'),
);

const camposVenda = {
  clienteId: uuid,
  dataVenda: opcional(data),
  observacao: opcional(
    z
      .string({ error: 'deve ser um texto' })
      .trim()
      .max(500, 'deve ter no máximo 500 caracteres')
      .transform((valor) => valor || null),
  ),
  // O rascunho pode ser salvo sem itens; só a confirmação os exige (RN-07).
  itens: z
    .array(itemSchema, { error: 'deve ser uma lista' })
    .max(100, 'deve ter no máximo 100 itens')
    .default([]),
};

// Entrada de POST /vendas.
export const vendaSchema = z.strictObject(camposVenda, CORPO_OBJETO);

// Entrada de PUT /vendas/{id} (RNF-BE-28).
export const editarVendaSchema = z.strictObject({ ...camposVenda, versao }, CORPO_OBJETO);

// Entrada de POST /vendas/{id}/confirmacao (RN-08).
export const confirmarVendaSchema = z.strictObject(
  {
    versao,
    parcelas: z
      .number({ error: 'deve ser um número' })
      .int('deve ser um número inteiro')
      .min(1, 'deve ser maior ou igual a 1')
      .max(12, 'deve ser menor ou igual a 12')
      .default(1),
    primeiroVencimento: opcional(data),
  },
  CORPO_OBJETO,
);

// Entrada de POST /vendas/{id}/cancelamento (RN-10).
export const cancelarVendaSchema = z.strictObject(
  {
    versao,
    motivo: z
      .string({ error: obrigatorio })
      .trim()
      .min(5, 'deve ter no mínimo 5 caracteres')
      .max(300, 'deve ter no máximo 300 caracteres'),
  },
  CORPO_OBJETO,
);

// Query de GET /vendas (RN-14, RNF-BE-13, RNF-BE-16).
export const listarVendasQuerySchema = z
  .object({
    q: z
      .string({ error: 'deve ser um texto' })
      .trim()
      .max(150, 'deve ter no máximo 150 caracteres')
      .optional(),
    status: z
      .enum(FILTROS_STATUS, { error: `deve ser um dos valores: ${FILTROS_STATUS.join(', ')}` })
      .default('TODAS'),
    clienteId: uuid.optional(),
    de: data.optional(),
    ate: data.optional(),
    ...criarSchemaDePaginacao({
      camposOrdenaveis: ['dataVenda', 'numero', 'total', 'criadoEm'],
      ordenacaoPadrao: 'dataVenda,desc',
    }),
  })
  .refine(({ de, ate }) => !de || !ate || de <= ate, {
    path: ['de'],
    error: 'não pode ser posterior a "ate"',
  });

// Parâmetro {id}: UUID malformado responde 400 VALIDATION_ERROR.
export const idParamSchema = z.object({ id: uuid });
