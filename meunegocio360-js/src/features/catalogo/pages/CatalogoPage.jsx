import { useEffect, useState } from 'react';
import Alert from 'react-bootstrap/Alert';
import Button from 'react-bootstrap/Button';
import Spinner from 'react-bootstrap/Spinner';
import Table from 'react-bootstrap/Table';
import { Link, useLocation } from 'react-router';
import { useUrlFilters } from '../../../shared/hooks/useUrlFilters.js';
import { formatarReais } from '../../../shared/lib/moeda.js';
import { SITUACOES } from '../../../shared/lib/situacoes.js';
import AcessoNegadoPage from '../../../shared/ui/AcessoNegadoPage.jsx';
import ConfirmModal from '../../../shared/ui/ConfirmModal.jsx';
import ErrorAlert from '../../../shared/ui/ErrorAlert.jsx';
import ListToolbar from '../../../shared/ui/ListToolbar.jsx';
import Paginacao from '../../../shared/ui/Paginacao.jsx';
import StatusBadge from '../../../shared/ui/StatusBadge.jsx';
import TipoBadge from '../components/TipoBadge.jsx';
import { useBuscaItens } from '../hooks/useBuscaItens.js';
import { useCategoriasAtivas } from '../hooks/useCategorias.js';
import { useAlterarSituacaoItem, useExcluirItem } from '../hooks/useMutacoesItem.js';
import { FILTRO_TIPOS } from '../schemas.js';

// Filtros da URL e seus padrões (RNF-FE-27): ?q=&tipo=&categoriaId=&situacao=&page=.
const PADROES = Object.freeze({ q: '', tipo: '', categoriaId: '', situacao: 'ATIVO' });
const SITUACOES_VALIDAS = SITUACOES.map(({ valor }) => valor);
const TIPOS_VALIDOS = FILTRO_TIPOS.map(({ valor }) => valor);

// Mensagens por code (RNF-FE-14, RNF-FE-29), conforme "Comportamentos e mensagens" do RF-FE-005.
const MSG = {
  ITEM_HAS_HISTORY:
    'Este item possui vendas ou compras vinculadas e não pode ser excluído. Você pode inativá-lo.',
  ITEM_NOT_FOUND: 'Este item não existe mais.',
  VERSION_CONFLICT:
    'O item foi alterado por outra pessoa. A lista foi atualizada; tente novamente.',
  FALHA_SITUACAO:
    'Não foi possível alterar a situação do item. Verifique sua conexão e tente novamente.',
  FALHA_EXCLUSAO: 'Não foi possível excluir o item. Verifique sua conexão e tente novamente.',
};

// Lista do catálogo (RF-FE-005, rota /catalogo): busca com debounce, filtros de tipo, categoria e
// situação e página na URL, paginação no servidor e os estados de carregamento, vazio, erro e
// sucesso (RNF-062). Sem estoque mínimo.
export default function CatalogoPage() {
  const location = useLocation();
  const [aviso, setAviso] = useState(location.state?.aviso ?? null);
  const [erroLista, setErroLista] = useState(null);
  const [acessoNegado, setAcessoNegado] = useState(false);
  // Ação em confirmação: { tipo: 'inativar' | 'excluir', item, erro }.
  const [acao, setAcao] = useState(null);

  const { filtros, atualizar, irParaPagina, limpar, temFiltro } = useUrlFilters(PADROES);
  const situacao = SITUACOES_VALIDAS.includes(filtros.situacao) ? filtros.situacao : 'ATIVO';
  const tipo = TIPOS_VALIDOS.includes(filtros.tipo) ? filtros.tipo : '';
  const consulta = useBuscaItens({
    q: filtros.q,
    tipo,
    categoriaId: filtros.categoriaId,
    situacao,
    page: filtros.page,
  });
  const categorias = useCategoriasAtivas();
  const alterarSituacao = useAlterarSituacaoItem();
  const excluir = useExcluirItem();

  const pagina = consulta.data;
  // A página da URL deixou de existir (ex.: último item da última página excluído): volta uma.
  const paginaInexistente =
    pagina &&
    !consulta.isPlaceholderData &&
    pagina.totalPages > 0 &&
    filtros.page >= pagina.totalPages;
  useEffect(() => {
    if (paginaInexistente) irParaPagina(pagina.totalPages - 1);
  }, [paginaInexistente, pagina?.totalPages, irParaPagina]);

  if (acessoNegado || consulta.error?.status === 403) return <AcessoNegadoPage />;

  const opcoesCategoria = [
    { valor: '', rotulo: 'Sem filtro' },
    ...(categorias.data ?? []).map(({ id, nome }) => ({ valor: id, rotulo: nome })),
  ];
  // Categoria da URL que não está entre as ativas (ex.: inativada): continua selecionável.
  if (filtros.categoriaId && !opcoesCategoria.some(({ valor }) => valor === filtros.categoriaId)) {
    opcoesCategoria.push({ valor: filtros.categoriaId, rotulo: 'Categoria selecionada' });
  }

  const avisar = (texto) => {
    setErroLista(null);
    setAviso(texto);
  };

  // Erros que fecham o modal e aparecem sobre a lista (o registro mudou ou sumiu).
  const falhaNaLista = (falha, mensagemPadrao) => {
    setAcao(null);
    if (falha?.status === 403) setAcessoNegado(true);
    else {
      const texto = MSG[falha?.code] ?? mensagemPadrao;
      setErroLista((atual) => ({ id: (atual?.id ?? 0) + 1, texto }));
    }
  };

  const mudarSituacao = (item, ativo) => {
    setAviso(null);
    alterarSituacao.mutate(
      { id: item.id, ativo, versao: item.versao },
      {
        onSuccess: () => {
          setAcao(null);
          avisar(ativo ? 'Item reativado.' : 'Item inativado.');
        },
        onError: (falha) => falhaNaLista(falha, MSG.FALHA_SITUACAO),
      },
    );
  };

  const confirmarExclusao = () => {
    setAviso(null);
    excluir.mutate(
      { id: acao.item.id },
      {
        onSuccess: () => {
          setAcao(null);
          avisar('Item excluído.');
        },
        onError: (falha) => {
          if (falha?.code === 'ITEM_HAS_HISTORY') {
            // O modal permanece aberto com o erro de negócio e a opção de inativar (RNF-097).
            setAcao((atual) => ({ ...atual, erro: 'ITEM_HAS_HISTORY' }));
          } else if (falha?.code === 'ITEM_NOT_FOUND' || falha?.status === 403) {
            falhaNaLista(falha, MSG.FALHA_EXCLUSAO);
          } else {
            setAcao((atual) => ({ ...atual, erro: 'FALHA_EXCLUSAO' }));
          }
        },
      },
    );
  };

  const processando = alterarSituacao.isPending || excluir.isPending;
  const comHistorico = acao?.erro === 'ITEM_HAS_HISTORY';

  return (
    <div className="py-4">
      <title>Catálogo | MeuNegócio360</title>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <h1 className="mb-0">Catálogo</h1>
        <div className="d-flex flex-wrap gap-2">
          <Button as={Link} to="/catalogo/categorias" variant="outline-dark">
            Categorias
          </Button>
          <Button as={Link} to="/catalogo/novo" variant="primary">
            Novo item
          </Button>
        </div>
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
        id="catalogo"
        rotuloBusca="Buscar por nome ou código"
        busca={filtros.q}
        onBuscar={(q) => atualizar({ q })}
        filtros={[
          {
            id: 'tipo',
            rotulo: 'Tipo',
            valor: tipo,
            opcoes: FILTRO_TIPOS,
            onMudar: (valor) => atualizar({ tipo: valor }),
          },
          {
            id: 'categoria',
            rotulo: 'Categoria',
            valor: filtros.categoriaId,
            opcoes: opcoesCategoria,
            onMudar: (valor) => atualizar({ categoriaId: valor }),
          },
        ]}
        situacao={situacao}
        situacoes={SITUACOES}
        onSituacao={(valor) => atualizar({ situacao: valor })}
      />

      {consulta.isPending && (
        <div className="d-flex align-items-center gap-2 py-4" role="status">
          <Spinner animation="border" size="sm" aria-hidden="true" />
          Carregando o catálogo…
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
          Não foi possível carregar o catálogo. Verifique sua conexão e tente novamente.
        </ErrorAlert>
      )}

      {pagina && pagina.totalElements === 0 && (
        <div className="py-4" role="status">
          {temFiltro ? (
            <>
              <p>Nenhum item encontrado para os filtros aplicados.</p>
              <Button variant="outline-dark" onClick={limpar}>
                Limpar filtros
              </Button>
            </>
          ) : (
            <p>O catálogo está vazio. Cadastre o primeiro produto ou serviço.</p>
          )}
        </div>
      )}

      {pagina && pagina.totalElements > 0 && (
        <>
          {/* Tabela rola dentro do próprio contêiner em telas pequenas (sem rolagem da página). */}
          <Table responsive hover className="align-middle" aria-busy={consulta.isFetching}>
            <caption className="visually-hidden">
              Itens do catálogo: {pagina.totalElements} encontrado(s)
            </caption>
            <thead>
              <tr>
                <th scope="col">Código</th>
                <th scope="col">Nome</th>
                <th scope="col">Tipo</th>
                <th scope="col">Categoria</th>
                <th scope="col">Unidade</th>
                <th scope="col" className="text-end">
                  Preço
                </th>
                <th scope="col">Situação</th>
                <th scope="col">Ações</th>
              </tr>
            </thead>
            <tbody>
              {pagina.content.map((item) => (
                <tr key={item.id}>
                  <td className="text-nowrap">{item.codigo || '—'}</td>
                  <th scope="row" className="fw-normal">
                    {item.nome}
                  </th>
                  <td>
                    <TipoBadge tipo={item.tipo} />
                  </td>
                  <td>{item.categoria?.nome || '—'}</td>
                  <td>{item.unidade}</td>
                  <td className="text-nowrap text-end">{formatarReais(item.preco)}</td>
                  <td>
                    <StatusBadge ativo={item.ativo} />
                  </td>
                  <td>
                    <div className="d-flex flex-nowrap gap-2">
                      <Button
                        as={Link}
                        to={`/catalogo/${item.id}`}
                        variant="outline-dark"
                        aria-label={`Editar ${item.nome}`}
                      >
                        Editar
                      </Button>
                      {item.ativo ? (
                        <Button
                          variant="outline-dark"
                          aria-label={`Inativar ${item.nome}`}
                          onClick={() => setAcao({ tipo: 'inativar', item, erro: null })}
                          disabled={processando}
                        >
                          Inativar
                        </Button>
                      ) : (
                        <Button
                          variant="outline-dark"
                          aria-label={`Reativar ${item.nome}`}
                          onClick={() => mudarSituacao(item, true)}
                          disabled={processando}
                        >
                          {alterarSituacao.isPending &&
                            alterarSituacao.variables?.id === item.id && (
                              <Spinner
                                as="span"
                                animation="border"
                                size="sm"
                                aria-hidden="true"
                                className="me-2"
                              />
                            )}
                          Reativar
                        </Button>
                      )}
                      <Button
                        variant="outline-danger"
                        aria-label={`Excluir ${item.nome}`}
                        onClick={() => setAcao({ tipo: 'excluir', item, erro: null })}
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
            rotulo="Páginas do catálogo"
            pagina={filtros.page}
            totalPaginas={pagina.totalPages}
            onMudar={irParaPagina}
            desabilitada={consulta.isFetching}
          />
        </>
      )}

      <ConfirmModal
        show={acao?.tipo === 'inativar'}
        titulo="Inativar item"
        rotuloConfirmar="Inativar"
        processando={alterarSituacao.isPending}
        onConfirmar={() => mudarSituacao(acao.item, false)}
        onCancelar={() => setAcao(null)}
      >
        Inativar o item {acao?.item.nome}? Ele deixa de aparecer entre os ativos e no seletor de
        itens, e pode ser reativado depois.
      </ConfirmModal>

      {/* Com ITEM_HAS_HISTORY, o mesmo modal passa a oferecer "Inativar item". */}
      <ConfirmModal
        show={acao?.tipo === 'excluir'}
        titulo="Excluir item"
        rotuloConfirmar={comHistorico ? 'Inativar item' : 'Excluir'}
        variantConfirmar={comHistorico ? 'primary' : 'danger'}
        processando={processando}
        onConfirmar={comHistorico ? () => mudarSituacao(acao.item, false) : confirmarExclusao}
        onCancelar={() => setAcao(null)}
      >
        {acao?.erro && (
          <ErrorAlert key={acao.erro}>{MSG[acao.erro] ?? MSG.FALHA_EXCLUSAO}</ErrorAlert>
        )}
        {!comHistorico && (
          <p className="mb-0">Excluir o item {acao?.item.nome}? Esta ação não pode ser desfeita.</p>
        )}
      </ConfirmModal>
    </div>
  );
}
