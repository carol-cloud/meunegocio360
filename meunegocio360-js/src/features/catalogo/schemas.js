import { z } from 'zod';
import { decimalDeMoeda } from '../../shared/lib/moeda.js';

export const TIPOS_ITEM = Object.freeze({ PRODUTO: 'PRODUTO', SERVICO: 'SERVICO' });
export const ROTULOS_TIPO = Object.freeze({ PRODUTO: 'Produto', SERVICO: 'Serviço' });
// Unidade padrão por tipo (RF-FE-005, "Formulário do item"; RF-BE-005, RN-04).
export const UNIDADE_PADRAO = Object.freeze({ PRODUTO: 'UN', SERVICO: 'H' });

// Opções do filtro Tipo da lista (padrão Todos = sem parâmetro na API).
export const FILTRO_TIPOS = Object.freeze([
  { valor: '', rotulo: 'Todos' },
  { valor: TIPOS_ITEM.PRODUTO, rotulo: 'Produtos' },
  { valor: TIPOS_ITEM.SERVICO, rotulo: 'Serviços' },
]);

const MENSAGENS_PRECO = Object.freeze({
  VAZIO: 'Informe o preço.',
  NEGATIVO: 'O preço não pode ser negativo.',
  FORMATO: 'Informe um preço válido, como 1.234,50.',
  CASAS: 'O preço pode ter no máximo 2 casas decimais.',
  MAXIMO: 'O preço deve ser no máximo R$ 9.999.999.999,99.',
});

// Texto opcional: trim e vazio vira null (no PUT, isso limpa o valor).
const textoOpcional = (max, mensagem) =>
  z
    .string()
    .trim()
    .max(max, mensagem)
    .transform((valor) => valor || null);

// Espelha o schema do backend (RF-BE-005, RN-02 a RN-05) sem substituí-lo (RNF-020). O preço sai
// como decimal em string, sem Number (RNF-FE-28, RNF-033). Não há estoque mínimo (fora do escopo).
export const itemSchema = z.object({
  tipo: z.enum(Object.values(TIPOS_ITEM), 'Selecione o tipo.'),
  codigo: textoOpcional(40, 'O código deve ter no máximo 40 caracteres.'),
  nome: z
    .string()
    .trim()
    .min(1, 'Informe o nome.')
    .min(2, 'O nome deve ter entre 2 e 150 caracteres.')
    .max(150, 'O nome deve ter entre 2 e 150 caracteres.'),
  descricao: textoOpcional(500, 'A descrição deve ter no máximo 500 caracteres.'),
  categoriaId: z.string().transform((valor) => valor || null),
  unidade: z
    .string()
    .trim()
    .toUpperCase()
    .min(1, 'Informe a unidade.')
    .regex(/^[A-Z0-9]{1,6}$/, 'A unidade deve ter de 1 a 6 letras ou números.'),
  preco: z.string().transform((texto, ctx) => {
    const { decimal, erro } = decimalDeMoeda(texto);
    if (erro) {
      ctx.addIssue({ code: 'custom', message: MENSAGENS_PRECO[erro] });
      return z.NEVER;
    }
    return decimal;
  }),
});

export const CAMPOS_ITEM = Object.freeze([
  'tipo',
  'codigo',
  'nome',
  'descricao',
  'categoriaId',
  'unidade',
  'preco',
]);

// Nome da categoria (RF-BE-005, RN-06): 2 a 80 caracteres.
export const categoriaSchema = z.object({
  nome: z
    .string()
    .trim()
    .min(1, 'Informe o nome da categoria.')
    .min(2, 'O nome deve ter entre 2 e 80 caracteres.')
    .max(80, 'O nome deve ter entre 2 e 80 caracteres.'),
});
