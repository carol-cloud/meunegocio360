import PessoaForm from '../../../shared/ui/PessoaForm.jsx';

// Mensagens por code (RNF-FE-14, RNF-FE-29), conforme "Comportamentos e mensagens" do RF-FE-004.
const MENSAGENS = Object.freeze({
  duplicado:
    'Já existe um fornecedor com este documento. Ele pode estar inativo; busque por ele e reative.',
  conflito:
    'Os dados do fornecedor foram alterados por outra pessoa. Recarregue os dados para continuar.',
  falha: 'Não foi possível salvar o fornecedor. Verifique sua conexão e tente novamente.',
});

// Formulário de fornecedor: o formulário de pessoa compartilhado com os textos e o code de fornecedor.
export default function FornecedorForm({ fornecedor, ...props }) {
  return (
    <PessoaForm
      idPrefixo="fornecedor"
      registro={fornecedor}
      codigoDuplicado="SUPPLIER_DOCUMENT_DUPLICATE"
      mensagens={MENSAGENS}
      {...props}
    />
  );
}
