import { useEffect, useState } from 'react';
import Alert from 'react-bootstrap/Alert';
import Button from 'react-bootstrap/Button';
import Spinner from 'react-bootstrap/Spinner';
import Table from 'react-bootstrap/Table';
import { Link } from 'react-router';
import { useUrlFilters } from '../../../shared/hooks/useUrlFilters.js';
import { SITUACOES } from '../../../shared/lib/situacoes.js';
import AcessoNegadoPage from '../../../shared/ui/AcessoNegadoPage.jsx';
import ConfirmModal from '../../../shared/ui/ConfirmModal.jsx';
import ErrorAlert from '../../../shared/ui/ErrorAlert.jsx';
import ListToolbar from '../../../shared/ui/ListToolbar.jsx';
import Paginacao from '../../../shared/ui/Paginacao.jsx';
import StatusBadge from '../../../shared/ui/StatusBadge.jsx';
import CategoriaFormModal from '../components/CategoriaFormModal.jsx';
import { useCategorias } from '../hooks/useCategorias.js';
import {
  useAlterarSituacaoCategoria,
  useCadastrarCategoria,
  useExcluirCategoria,
  useRenomearCategoria,
} from '../hooks/useMutacoesCategoria.js';

const PADROES = Object.freeze({ q: '', situacao: 'ATIVO' });
const SITUACOES_VALIDAS = SITUACOES.map(({ valor }) => valor);

// Mensagens por code (RNF-FE-14, RNF-FE-29), conforme "Comportamentos e mensagens" do RF-FE-005.
const MSG = {
  CATEGORY_IN_USE:
    'Esta categoria possui itens vinculados e não pode ser excluída. Você pode inativá-la.',
  CATEGORY_NOT_FOUND: 'Esta categoria não existe mais.',
  VERSION_CONFLICT:
    'A categoria foi alterada por outra pessoa. A lista foi atualizada; tente novamente.',
  FALHA_SITUACAO:
    'Não foi possível alterar a situação da categoria. Verifique sua conexão e tente novamente.',
  FALHA_EXCLUSAO: 'Não foi possível excluir a categoria. Verifique sua conexão e tente novamente.',
};

// Gestão mínima de categorias (RF-FE-005, rota /catalogo/categorias): lista com busca e situação,
// Nova categoria e Renomear em modal, inativar/reativar e excluir com confirmação.
export default function CategoriasPage() {
  const [aviso, setAviso] = useState(null);
  const [erroLista, setErroLista] = useState(null);
  const [acessoNegado, setAcessoNegado] = useState(false);
  // Modal de formulário: { categoria } (renomear) ou { categoria: null } (nova).
  const [formulario, setFormulario] = useState(null);
  // Ação em confirmação: { tipo: 'inativar' | 'excluir', categoria, erro }.
  const [acao, setAcao] = useState(null);

  const { filtros, atualizar, irParaPagina, limpar, temFiltro } = useUrlFilters(PADROES);
  const situacao = SITUACOES_VALIDAS.includes(filtros.situacao) ? filtros.situacao : 'ATIVO';
  const consulta = useCategorias({ q: filtros.q, situacao, page: filtros.page });
  const cadastrar = useCadastrarCategoria();
  const renomear = useRenomearCategoria();
  const alterarSituacao = useAlterarSituacaoCategoria();
  const excluir = useExcluirCategoria();

  const pagina = consulta.data;
  const paginaInexistente =
    pagina &&
    !consulta.isPlaceholderData &&
    pagina.totalPages > 0 &&
    filtros.page >= pagina.totalPages;
  useEffect(() => {
    if (paginaInexistente) irParaPagina(pagina.totalPages - 1);
  }, [paginaInexistente, pagina?.totalPages, irParaPagina]);

  if (acessoNegado || consulta.error?.status === 403) return <AcessoNegadoPage />;

  const avisar = (texto) => {
    setErroLista(null);
    setAviso(texto);
  };

  const falhaNaLista = (falha, mensagemPadrao) => {
    setAcao(null);
    if (falha?.status === 403) setAcessoNegado(true);
    else {
      const texto = MSG[falha?.code] ?? mensagemPadrao;
      setErroLista((atual) => ({ id: (atual?.id ?? 0) + 1, texto }));
    }
  };

  // Os erros do formulário (nome duplicado, validação) são tratados dentro do modal.
  const salvarCategoria = async ({ nome }) => {
    setAviso(null);
    const categoria = formulario?.categoria;
    if (categoria) {
      await renomear.mutateAsync({ id: categoria.id, nome, versao: categoria.versao });
      avisar('Categoria renomeada.');
    } else {
      await cadastrar.mutateAsync({ nome });
      avisar('Categoria criada.');
    }
    setFormulario(null);
  };

  const mudarSituacao = (categoria, ativo) => {
    setAviso(null);
    alterarSituacao.mutate(
      { id: categoria.id, ativo, versao: categoria.versao },
      {
        onSuccess: () => {
          setAcao(null);
          avisar(ativo ? 'Categoria reativada.' : 'Categoria inativada.');
        },
        onError: (falha) => falhaNaLista(falha, MSG.FALHA_SITUACAO),
      },
    );
  };

  const confirmarExclusao = () => {
    setAviso(null);
    excluir.mutate(
      { id: acao.categoria.id },
      {
        onSuccess: () => {
          setAcao(null);
          avisar('Categoria excluída.');
        },
        onError: (falha) => {
          if (falha?.code === 'CATEGORY_IN_USE') {
            // O modal permanece aberto com o erro de negócio e a opção de inativar.
            setAcao((atual) => ({ ...atual, erro: 'CATEGORY_IN_USE' }));
          } else if (falha?.code === 'CATEGORY_NOT_FOUND' || falha?.status === 403) {
            falhaNaLista(falha, MSG.FALHA_EXCLUSAO);
          } else {
            setAcao((atual) => ({ ...atual, erro: 'FALHA_EXCLUSAO' }));
          }
        },
      },
    );
  };

  const processando = alterarSituacao.isPending || excluir.isPending;
  const emUso = acao?.erro === 'CATEGORY_IN_USE';

  return (
    <div className="py-4">
      <title>Categorias do catálogo | MeuNegócio360</title>
      <p className="mb-2">
        <Link to="/catalogo">Voltar para o catálogo</Link>
      </p>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <h1 className="mb-0">Categorias</h1>
        <Button variant="primary" onClick={() => setFormulario({ categoria: null })}>
          Nova categoria
        </Button>
      </div>

      <div aria-live="polite">
        {aviso && (
          <Alert
            variant="success"
            dismissible
            closeLabel="Fechar aviso"
            onClose={() => setAviso(null)}
          >
            {aviso}
          </Alert>
        )}
      </div>
      {erroLista && <ErrorAlert key={erroLista.id}>{erroLista.texto}</ErrorAlert>}

      <ListToolbar
        id="categorias"
        rotuloBusca="Buscar por nome"
        busca={filtros.q}
        onBuscar={(q) => atualizar({ q })}
        situacao={situacao}
        situacoes={SITUACOES}
        onSituacao={(valor) => atualizar({ situacao: valor })}
      />

      {consulta.isPending && (
        <div className="d-flex align-items-center gap-2 py-4" role="status">
          <Spinner animation="border" size="sm" aria-hidden="true" />
          Carregando categorias…
        </div>
      )}

      {consulta.isError && !pagina && (
        <ErrorAlert
          acao={{
            rotulo: 'Tentar novamente',
            onClick: () => consulta.refetch(),
            disabled: consulta.isFetching,
          }}
        >
          Não foi possível carregar as categorias. Verifique sua conexão e tente novamente.
        </ErrorAlert>
      )}

      {pagina && pagina.totalElements === 0 && (
        <div className="py-4" role="status">
          {temFiltro ? (
            <>
              <p>Nenhuma categoria encontrada para a busca.</p>
              <Button variant="outline-dark" onClick={limpar}>
                Limpar filtros
              </Button>
            </>
          ) : (
            <p>Nenhuma categoria cadastrada. Crie a primeira categoria.</p>
          )}
        </div>
      )}

      {pagina && pagina.totalElements > 0 && (
        <>
          <Table responsive hover className="align-middle" aria-busy={consulta.isFetching}>
            <caption className="visually-hidden">
              Categorias: {pagina.totalElements} encontrada(s)
            </caption>
            <thead>
              <tr>
                <th scope="col">Nome</th>
                <th scope="col">Situação</th>
                <th scope="col">Ações</th>
              </tr>
            </thead>
            <tbody>
              {pagina.content.map((categoria) => (
                <tr key={categoria.id}>
                  <th scope="row" className="fw-normal">
                    {categoria.nome}
                  </th>
                  <td>
                    <StatusBadge
                      ativo={categoria.ativo}
                      rotuloAtivo="Ativa"
                      rotuloInativo="Inativa"
                    />
                  </td>
                  <td>
                    <div className="d-flex flex-nowrap gap-2">
                      <Button
                        variant="outline-dark"
                        aria-label={`Renomear ${categoria.nome}`}
                        onClick={() => setFormulario({ categoria })}
                        disabled={processando}
                      >
                        Renomear
                      </Button>
                      {categoria.ativo ? (
                        <Button
                          variant="outline-dark"
                          aria-label={`Inativar ${categoria.nome}`}
                          onClick={() => setAcao({ tipo: 'inativar', categoria, erro: null })}
                          disabled={processando}
                        >
                          Inativar
                        </Button>
                      ) : (
                        <Button
                          variant="outline-dark"
                          aria-label={`Reativar ${categoria.nome}`}
                          onClick={() => mudarSituacao(categoria, true)}
                          disabled={processando}
                        >
                          Reativar
                        </Button>
                      )}
                      <Button
                        variant="outline-danger"
                        aria-label={`Excluir ${categoria.nome}`}
                        onClick={() => setAcao({ tipo: 'excluir', categoria, erro: null })}
                        disabled={processando}
                      >
                        Excluir
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>

          <Paginacao
            rotulo="Páginas de categorias"
            pagina={filtros.page}
            totalPaginas={pagina.totalPages}
            onMudar={irParaPagina}
            desabilitada={consulta.isFetching}
          />
        </>
      )}

      <CategoriaFormModal
        show={Boolean(formulario)}
        categoria={formulario?.categoria}
        onSalvar={salvarCategoria}
        onFechar={() => setFormulario(null)}
        onAcessoNegado={() => setAcessoNegado(true)}
      />

      <ConfirmModal
        show={acao?.tipo === 'inativar'}
        titulo="Inativar categoria"
        rotuloConfirmar="Inativar"
        processando={alterarSituacao.isPending}
        onConfirmar={() => mudarSituacao(acao.categoria, false)}
        onCancelar={() => setAcao(null)}
      >
        Inativar a categoria {acao?.categoria.nome}? Ela deixa de aparecer no filtro e no formulário
        de itens, e pode ser reativada depois.
      </ConfirmModal>

      {/* Com CATEGORY_IN_USE, o mesmo modal passa a oferecer "Inativar categoria". */}
      <ConfirmModal
        show={acao?.tipo === 'excluir'}
        titulo="Excluir categoria"
        rotuloConfirmar={emUso ? 'Inativar categoria' : 'Excluir'}
        variantConfirmar={emUso ? 'primary' : 'danger'}
        processando={processando}
        onConfirmar={emUso ? () => mudarSituacao(acao.categoria, false) : confirmarExclusao}
        onCancelar={() => setAcao(null)}
      >
        {acao?.erro && (
          <ErrorAlert key={acao.erro}>{MSG[acao.erro] ?? MSG.FALHA_EXCLUSAO}</ErrorAlert>
        )}
        {!emUso && (
          <p className="mb-0">
            Excluir a categoria {acao?.categoria.nome}? Esta ação não pode ser desfeita.
          </p>
        )}
      </ConfirmModal>
    </div>
  );
}
