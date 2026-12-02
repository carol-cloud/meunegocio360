import { useState } from 'react';
import Card from 'react-bootstrap/Card';
import Spinner from 'react-bootstrap/Spinner';
import { Link, useNavigate, useParams } from 'react-router';
import AcessoNegadoPage from '../../../shared/ui/AcessoNegadoPage.jsx';
import ErrorAlert from '../../../shared/ui/ErrorAlert.jsx';
import ItemForm from '../components/ItemForm.jsx';
import { useItem } from '../hooks/useItem.js';
import { useCadastrarItem, useEditarItem } from '../hooks/useMutacoesItem.js';

function ItemNaoEncontrado() {
  return (
    <div className="py-5">
      <title>Item não encontrado | MeuNegócio360</title>
      <h1>Item não encontrado</h1>
      <p className="text-body-secondary">O item informado não existe ou foi excluído.</p>
      <Link to="/catalogo">Voltar para o catálogo</Link>
    </div>
  );
}

// Cadastro (/catalogo/novo) e edição (/catalogo/:id) de produto ou serviço (RF-FE-005).
export default function ItemFormPage() {
  const { id } = useParams();
  const edicao = Boolean(id);
  const navigate = useNavigate();
  const [acessoNegado, setAcessoNegado] = useState(false);
  const consulta = useItem(id);
  const cadastrar = useCadastrarItem();
  const editar = useEditarItem();

  const titulo = edicao ? 'Editar item' : 'Novo item';
  const voltar = (aviso) => navigate('/catalogo', aviso ? { state: { aviso } } : undefined);

  if (acessoNegado || consulta.error?.status === 403) return <AcessoNegadoPage />;
  // UUID malformado (400) ou inexistente (404 ITEM_NOT_FOUND): mesma página.
  if (consulta.error?.code === 'ITEM_NOT_FOUND' || consulta.error?.status === 400) {
    return <ItemNaoEncontrado />;
  }

  const salvar = async (dados, { versao }) => {
    if (edicao) {
      await editar.mutateAsync({ id, dados: { ...dados, versao } });
      voltar('Item atualizado com sucesso.');
    } else {
      await cadastrar.mutateAsync(dados);
      voltar('Item cadastrado com sucesso.');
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
          Carregando o item…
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
          Não foi possível carregar o item. Verifique sua conexão e tente novamente.
        </ErrorAlert>
      )}

      {(!edicao || consulta.data) && (
        <Card>
          <Card.Body className="p-4">
            <ItemForm
              key={id ?? 'novo'}
              item={consulta.data}
              rotuloSalvar={edicao ? 'Salvar alterações' : 'Cadastrar item'}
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
