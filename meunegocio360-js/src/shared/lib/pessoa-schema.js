import { z } from 'zod';
import {
  ehCnpjValido,
  ehCpfValido,
  ehTelefoneValido,
  somenteDigitos,
  TIPOS_PESSOA,
} from './documentos.js';

// Campo opcional vazio vai como null: no PUT, isso limpa o valor (RF-BE-003, RF-BE-004).
const opcional = (valor) => (valor === '' ? null : valor);

// Schema do cadastro de pessoa (cliente ou fornecedor): RF-FE-003 "Formulário", reutilizado pelo
// RF-FE-004. Espelha o backend (RF-BE-003 RN-02 a RN-04; RF-BE-004 RN-01) sem substituí-lo
// (RNF-020). Documento e telefone saem somente com dígitos (RNF-FE-28).
export const pessoaSchema = z
  .object({
    tipoPessoa: z.enum(Object.values(TIPOS_PESSOA), 'Selecione o tipo de pessoa.'),
    nome: z
      .string()
      .trim()
      .min(1, 'Informe o nome.')
      .min(2, 'O nome deve ter entre 2 e 150 caracteres.')
      .max(150, 'O nome deve ter entre 2 e 150 caracteres.'),
    documento: z.string().transform(somenteDigitos),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .max(160, 'Informe um e-mail válido.')
      .refine(
        (email) => email === '' || z.email().safeParse(email).success,
        'Informe um e-mail válido.',
      )
      .transform(opcional),
    telefone: z
      .string()
      .transform(somenteDigitos)
      .refine((tel) => tel === '' || ehTelefoneValido(tel), 'Informe um telefone válido com DDD.')
      .transform(opcional),
  })
  // O documento depende do tipo de pessoa: o erro vai para o campo documento.
  .superRefine(({ tipoPessoa, documento }, ctx) => {
    let mensagem = null;
    if (documento === '') mensagem = 'Informe o documento.';
    else if (tipoPessoa === TIPOS_PESSOA.FISICA && !ehCpfValido(documento)) {
      mensagem = 'CPF inválido.';
    } else if (tipoPessoa === TIPOS_PESSOA.JURIDICA && !ehCnpjValido(documento)) {
      mensagem = 'CNPJ inválido.';
    }
    if (mensagem) ctx.addIssue({ code: 'custom', path: ['documento'], message: mensagem });
  });

export const CAMPOS_PESSOA = Object.freeze([
  'tipoPessoa',
  'nome',
  'documento',
  'email',
  'telefone',
]);
