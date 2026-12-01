import { useState } from 'react';
import Card from 'react-bootstrap/Card';
import Spinner from 'react-bootstrap/Spinner';
import { Link, useNavigate, useParams } from 'react-router';
import AcessoNegadoPage from '../../../shared/ui/AcessoNegadoPage.jsx';
import ErrorAlert from '../../../shared/ui/ErrorAlert.jsx';
import FornecedorForm from '../components/FornecedorForm.jsx';
import { useFornecedor } from '../hooks/useFornecedor.js';
import { useCadastrarFornecedor, useEditarFornecedor } from '../hooks/useMutacoesFornecedor.js';

function FornecedorNaoEncontrado() {
  return (
    <div className="py-5">
      <title>Fornecedor não encontrado | MeuNegócio360</title>
      <h1>Fornecedor não encontrado</h1>
      <p className="text-body-secondary">O fornecedor informado não existe ou foi excluído.</p>
      <Link to="/fornecedores">Voltar para a lista de fornecedores</Link>
    </div>
  );
}

// Cadastro (/fornecedores/novo) e edição (/fornecedores/:id) de fornecedor (RF-FE-004).
export default function FornecedorFormPage() {
  const { id } = useParams();
  const edicao = Boolean(id);
  const navigate = useNavigate();
  const [acessoNegado, setAcessoNegado] = useState(false);
  const consulta = useFornecedor(id);
  const cadastrar = useCadastrarFornecedor();
  const editar = useEditarFornecedor();

  const titulo = edicao ? 'Editar fornecedor' : 'Novo fornecedor';
  const voltar = (aviso) => navigate('/fornecedores', aviso ? { state: { aviso } } : undefined);

  if (acessoNegado || consulta.error?.status === 403) return <AcessoNegadoPage />;
  // UUID malformado (400) ou inexistente (404 SUPPLIER_NOT_FOUND): mesma página.
  if (consulta.error?.code === 'SUPPLIER_NOT_FOUND' || consulta.error?.status === 400) {
    return <FornecedorNaoEncontrado />;
  }

  const salvar = async (dados, { versao }) => {
    if (edicao) {
      await editar.mutateAsync({ id, dados: { ...dados, versao } });
      voltar('Fornecedor atualizado com sucesso.');
    } else {
      await cadastrar.mutateAsync(dados);
      voltar('Fornecedor cadastrado com sucesso.');
    }
  };

  // VERSION_CONFLICT: busca a versão atual no servidor só quando o usuário pede.
  const recarregar = async () => (await consulta.refetch()).data;

  return (
    <div className="py-4">
      <title>{`${titulo} | MeuNegócio360`}</title>
      <h1 className="mb-3">{titulo}</h1>

      {edicao && consulta.isPending && (
        <div className="d-flex align-items-center gap-2 py-4" role="status">
          <Spinner animation="border" size="sm" aria-hidden="true" />
          Carregando o fornecedor…
        </div>
      )}

      {edicao && consulta.isError && (
        <ErrorAlert
          acao={{
            rotulo: 'Tentar novamente',
            onClick: () => consulta.refetch(),
            disabled: consulta.isFetching,
          }}
        >
          Não foi possível carregar o fornecedor. Verifique sua conexão e tente novamente.
        </ErrorAlert>
      )}

      {(!edicao || consulta.data) && (
        <Card>
          <Card.Body className="p-4">
            <FornecedorForm
              key={id ?? 'novo'}
              fornecedor={consulta.data}
              rotuloSalvar={edicao ? 'Salvar alterações' : 'Cadastrar fornecedor'}
              onSalvar={salvar}
              onCancelar={() => voltar()}
              onRecarregar={edicao ? recarregar : undefined}
              onAcessoNegado={() => setAcessoNegado(true)}
            />
          </Card.Body>
        </Card>
      )}
    </div>
  );
}
