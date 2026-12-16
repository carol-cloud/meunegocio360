// Mensagens por code (RNF-FE-14, RNF-FE-29), conforme "Comportamentos e mensagens" do RF-FE-007.
export const MENSAGENS_VENDA = Object.freeze({
  CUSTOMER_INVALID: 'Selecione um cliente ativo.',
  ITEM_INVALID: 'Este item está inativo ou não existe mais. Remova-o ou escolha outro.',
  SALE_WITHOUT_ITEMS: 'Adicione ao menos um item para confirmar a venda.',
  SALE_TOTAL_ZERO: 'O total da venda precisa ser maior que zero para gerar a cobrança.',
  SALE_TOTAL_LIMIT_EXCEEDED: 'O total do item ou da venda excede o limite permitido.',
  SALE_INVALID_STATUS: 'Esta venda mudou de situação e a operação não é mais possível.',
  SALE_HAS_PAID_RECEIVABLES:
    'Esta venda possui contas a receber já pagas e não pode ser cancelada. O financeiro precisa ' +
    'estornar os pagamentos antes.',
  SALE_NOT_FOUND: 'Esta venda não existe mais.',
  COMPANY_NOT_ACTIVE: 'Cadastre ou ative a empresa para continuar.',
  VERSION_CONFLICT:
    'Os dados da venda foram alterados por outra pessoa. Recarregue os dados para continuar.',
});

// Erros em que a tela está desatualizada em relação ao servidor.
export const precisaRecarregar = (code) =>
  ['VERSION_CONFLICT', 'SALE_INVALID_STATUS', 'SALE_NOT_FOUND'].includes(code);
