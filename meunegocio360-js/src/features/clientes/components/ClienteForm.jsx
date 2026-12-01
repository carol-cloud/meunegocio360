import PessoaForm from '../../../shared/ui/PessoaForm.jsx';

// Mensagens por code (RNF-FE-14, RNF-FE-29), conforme "Comportamentos e mensagens" do RF-FE-003.
const MENSAGENS = Object.freeze({
  duplicado:
    'Já existe um cliente com este documento. Ele pode estar inativo; busque por ele e reative.',
  conflito:
    'Os dados do cliente foram alterados por outra pessoa. Recarregue os dados para continuar.',
  falha: 'Não foi possível salvar o cliente. Verifique sua conexão e tente novamente.',
});

// Formulário de cliente: o formulário de pessoa compartilhado com os textos e o code de cliente.
export default function ClienteForm({ cliente, ...props }) {
  return (
    <PessoaForm
      idPrefixo="cliente"
      registro={cliente}
      codigoDuplicado="CUSTOMER_DOCUMENT_DUPLICATE"
      mensagens={MENSAGENS}
      {...props}
    />
  );
}
