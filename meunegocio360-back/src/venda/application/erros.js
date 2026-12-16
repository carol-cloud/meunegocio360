import { AppError } from '../../shared/errors/app-error.js';

// Erros esperados do RF-BE-007 (tabela "Erros").

export function erroVendaNaoEncontrada() {
  return new AppError({
    status: 404,
    code: 'SALE_NOT_FOUND',
    title: 'Venda não encontrada',
    detail: 'A venda informada não existe.',
    tipo: 'venda-nao-encontrada',
  });
}

export function erroClienteInvalido() {
  return new AppError({
    status: 422,
    code: 'CUSTOMER_INVALID',
    title: 'Cliente inválido',
    detail: 'O cliente informado não existe ou está inativo.',
    tipo: 'cliente-invalido',
  });
}

// RN-02: `indices` são as posições das linhas com item inválido, no formato de caminho do ZodError.
export function erroItemInvalido(indices = []) {
  return new AppError({
    status: 422,
    code: 'ITEM_INVALID',
    title: 'Item inválido',
    detail: 'Um ou mais itens informados não existem ou estão inativos.',
    tipo: 'item-invalido',
    ...(indices.length > 0 && {
      errors: indices.map((indice) => ({
        field: `itens.${indice}.itemCatalogoId`,
        message: 'o item não existe ou está inativo',
      })),
    }),
  });
}

export function erroLimiteDoTotal() {
  return new AppError({
    status: 422,
    code: 'SALE_TOTAL_LIMIT_EXCEEDED',
    title: 'Total acima do limite',
    detail: 'O total de um item ou da venda excede o limite de 9999999999.99.',
    tipo: 'venda-limite-do-total',
  });
}

export function erroVendaSemItens() {
  return new AppError({
    status: 422,
    code: 'SALE_WITHOUT_ITEMS',
    title: 'Venda sem itens',
    detail: 'Inclua ao menos um item para confirmar a venda.',
    tipo: 'venda-sem-itens',
  });
}

export function erroTotalZero() {
  return new AppError({
    status: 422,
    code: 'SALE_TOTAL_ZERO',
    title: 'Venda com total zero',
    detail: 'O total da venda deve ser maior que zero para confirmá-la.',
    tipo: 'venda-total-zero',
  });
}

export function erroStatusInvalido(status) {
  return new AppError({
    status: 422,
    code: 'SALE_INVALID_STATUS',
    title: 'Operação incompatível com o status da venda',
    detail: status
      ? `A operação não é permitida para uma venda com status ${status}.`
      : 'A operação não é permitida para o status atual da venda.',
    tipo: 'venda-status-invalido',
  });
}

// RN-10: lançado pela implementação de contasReceberDaVenda (RF-BE-008).
export function erroVendaComContaPaga() {
  return new AppError({
    status: 422,
    code: 'SALE_HAS_PAID_RECEIVABLES',
    title: 'Venda com conta a receber paga',
    detail: 'A venda possui conta a receber paga. Estorne a baixa antes de cancelar a venda.',
    tipo: 'venda-com-conta-paga',
  });
}

// RN-08: depende da dataVenda gravada, por isso é verificado no caso de uso e não no schema.
export function erroPrimeiroVencimentoInvalido() {
  return new AppError({
    status: 400,
    code: 'VALIDATION_ERROR',
    title: 'Dados inválidos',
    detail: 'Um ou mais campos são inválidos.',
    tipo: 'validacao',
    errors: [{ field: 'primeiroVencimento', message: 'não pode ser anterior à data da venda' }],
  });
}

export function erroConflitoDeVersao() {
  return new AppError({
    status: 409,
    code: 'VERSION_CONFLICT',
    title: 'Conflito de versão',
    detail: 'O registro foi alterado por outra pessoa. Recarregue os dados e tente novamente.',
    tipo: 'conflito-de-versao',
  });
}
