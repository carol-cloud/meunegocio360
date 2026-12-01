import { useEffect, useState } from 'react';
import Alert from 'react-bootstrap/Alert';
import Button from 'react-bootstrap/Button';
import Spinner from 'react-bootstrap/Spinner';
import Table from 'react-bootstrap/Table';
import { Link, useLocation } from 'react-router';
import { useUrlFilters } from '../../../shared/hooks/useUrlFilters.js';
import { formatarDocumento, formatarTelefone } from '../../../shared/lib/documentos.js';
import AcessoNegadoPage from '../../../shared/ui/AcessoNegadoPage.jsx';
import ConfirmModal from '../../../shared/ui/ConfirmModal.jsx';
import ErrorAlert from '../../../shared/ui/ErrorAlert.jsx';
import ListToolbar from '../../../shared/ui/ListToolbar.jsx';
import Paginacao from '../../../shared/ui/Paginacao.jsx';
import StatusBadge from '../../../shared/ui/StatusBadge.jsx';
import { useBuscaFornecedores } from '../hooks/useBuscaFornecedores.js';
import {
  useAlterarSituacaoFornecedor,
  useExcluirFornecedor,
} from '../hooks/useMutacoesFornecedor.js';
import { SITUACOES } from '../../../shared/lib/situacoes.js';

// Filtros da URL e seus padrões (RNF-FE-27): ?q=&situacao=&page=. Fora do componente para ser estável.
const PADROES = Object.freeze({ q: '', situacao: 'ATIVO' });
const SITUACOES_VALIDAS = SITUACOES.map(({ valor }) => valor);

// Mensagens por code (RNF-FE-14, RNF-FE-29), conforme "Comportamentos e mensagens" do RF-FE-004.
const MSG = {
  SUPPLIER_HAS_HISTORY:
    'Este fornecedor possui pedidos de compra ou contas a pagar vinculados e não pode ser excluído. ' +
    'Você pode inativá-lo.',
  SUPPLIER_NOT_FOUND: 'Este fornecedor não existe mais.',
  VERSION_CONFLICT:
    'O fornecedor foi alterado por outra pessoa. A lista foi atualizada; tente novamente.',
  FALHA_SITUACAO:
    'Não foi possível alterar a situação do fornecedor. Verifique sua conexão e tente novamente.',
  FALHA_EXCLUSAO: 'Não foi possível excluir o fornecedor. Verifique sua conexão e tente novamente.',
};

// Lista de fornecedores (RF-FE-004, rota /fornecedores): busca com debounce, filtro de situação e página
// na URL, paginação no servidor e os estados de carregamento, vazio, erro e sucesso (RNF-062).
export default function FornecedoresPage() {
  const location = useLocation();
  const [aviso, setAviso] = useState(location.state?.aviso ?? null);
  const [erroLista, setErroLista] = useState(null);
  const [acessoNegado, setAcessoNegado] = useState(false);
  // Ação em confirmação: { tipo: 'inativar' | 'excluir', fornecedor, erro }.
  const [acao, setAcao] = useState(null);

  const { filtros, atualizar, irParaPagina, limpar, temFiltro } = useUrlFilters(PADROES);
  const situacao = SITUACOES_VALIDAS.includes(filtros.situacao) ? filtros.situacao : 'ATIVO';
  const consulta = useBuscaFornecedores({ q: filtros.q, situacao, page: filtros.page });
  const alterarSituacao = useAlterarSituacaoFornecedor();
  const excluir = useExcluirFornecedor();

  const pagina = consulta.data;
  // A página da URL deixou de existir (ex.: último fornecedor da última página excluído): volta uma.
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

  // Erros que fecham o modal e aparecem sobre a lista (o registro mudou ou sumiu).
  const falhaNaLista = (falha, mensagemPadrao) => {
    setAcao(null);
    if (falha?.status === 403) setAcessoNegado(true);
    else {
      // id novo a cada erro: o ErrorAlert remonta e volta a anunciar e focar a mensagem.
      const texto = MSG[falha?.code] ?? mensagemPadrao;
      setErroLista((atual) => ({ id: (atual?.id ?? 0) + 1, texto }));
    }
  };

  const mudarSituacao = (fornecedor, ativo) => {
    setAviso(null);
    alterarSituacao.mutate(
      { id: fornecedor.id, ativo, versao: fornecedor.versao },
      {
        onSuccess: () => {
          setAcao(null);
          avisar(ativo ? 'Fornecedor reativado.' : 'Fornecedor inativado.');
        },
        onError: (falha) => falhaNaLista(falha, MSG.FALHA_SITUACAO),
      },
    );
  };

  const confirmarExclusao = () => {
    setAviso(null);
    excluir.mutate(
      { id: acao.fornecedor.id },
      {
        onSuccess: () => {
          setAcao(null);
          avisar('Fornecedor excluído.');
        },
        onError: (falha) => {
          if (falha?.code === 'SUPPLIER_HAS_HISTORY') {
            // O modal permanece aberto com o erro de negócio e a opção de inativar (RNF-097).
            setAcao((atual) => ({ ...atual, erro: 'SUPPLIER_HAS_HISTORY' }));
          } else if (falha?.code === 'SUPPLIER_NOT_FOUND' || falha?.status === 403) {
            falhaNaLista(falha, MSG.FALHA_EXCLUSAO);
          } else {
            setAcao((atual) => ({ ...atual, erro: 'FALHA_EXCLUSAO' }));
          }
        },
      },
    );
  };

  const processando = alterarSituacao.isPending || excluir.isPending;
  const comHistorico = acao?.erro === 'SUPPLIER_HAS_HISTORY';

  return (
    <div className="py-4">
      <title>Fornecedores | MeuNegócio360</title>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <h1 className="mb-0">Fornecedores</h1>
        <Button as={Link} to="/fornecedores/novo" variant="primary">
          Novo fornecedor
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
        id="fornecedores"
        rotuloBusca="Buscar por nome ou documento"
        busca={filtros.q}
        onBuscar={(q) => atualizar({ q })}
        situacao={situacao}
        situacoes={SITUACOES}
        onSituacao={(valor) => atualizar({ situacao: valor })}
      />

      {consulta.isPending && (
        <div className="d-flex align-items-center gap-2 py-4" role="status">
          <Spinner animation="border" size="sm" aria-hidden="true" />
          Carregando fornecedores…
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
          Não foi possível carregar os fornecedores. Verifique sua conexão e tente novamente.
        </ErrorAlert>
      )}

      {pagina && pagina.totalElements === 0 && (
        <div className="py-4" role="status">
          {temFiltro ? (
            <>
              <p>Nenhum fornecedor encontrado para a busca.</p>
              <Button variant="outline-dark" onClick={limpar}>
                Limpar filtros
              </Button>
            </>
          ) : (
            <p>Nenhum fornecedor cadastrado. Cadastre o primeiro fornecedor.</p>
          )}
        </div>
      )}

      {pagina && pagina.totalElements > 0 && (
        <>
          {/* Tabela rola dentro do próprio contêiner em telas pequenas (sem rolagem da página). */}
          <Table responsive hover className="align-middle" aria-busy={consulta.isFetching}>
            <caption className="visually-hidden">
              Fornecedores: {pagina.totalElements} encontrado(s)
            </caption>
            <thead>
              <tr>
                <th scope="col">Nome</th>
                <th scope="col">Documento</th>
                <th scope="col">Telefone</th>
                <th scope="col">E-mail</th>
                <th scope="col">Situação</th>
                <th scope="col">Ações</th>
              </tr>
            </thead>
            <tbody>
              {pagina.content.map((fornecedor) => (
                <tr key={fornecedor.id}>
                  <th scope="row" className="fw-normal">
                    {fornecedor.nome}
                  </th>
                  <td className="text-nowrap">
                    {formatarDocumento(fornecedor.documento, fornecedor.tipoPessoa)}
                  </td>
                  <td className="text-nowrap">{formatarTelefone(fornecedor.telefone) || '—'}</td>
                  <td className="text-break">{fornecedor.email || '—'}</td>
                  <td>
                    <StatusBadge ativo={fornecedor.ativo} />
                  </td>
                  <td>
                    <div className="d-flex flex-nowrap gap-2">
                      <Button
                        as={Link}
                        to={`/fornecedores/${fornecedor.id}`}
                        variant="outline-dark"
                        aria-label={`Editar ${fornecedor.nome}`}
                      >
                        Editar
                      </Button>
                      {fornecedor.ativo ? (
                        <Button
                          variant="outline-dark"
                          aria-label={`Inativar ${fornecedor.nome}`}
                          onClick={() => setAcao({ tipo: 'inativar', fornecedor, erro: null })}
                          disabled={processando}
                        >
                          Inativar
                        </Button>
                      ) : (
                        <Button
                          variant="outline-dark"
                          aria-label={`Reativar ${fornecedor.nome}`}
                          onClick={() => mudarSituacao(fornecedor, true)}
                          disabled={processando}
                        >
                          {alterarSituacao.isPending &&
                            alterarSituacao.variables?.id === fornecedor.id && (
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
                        aria-label={`Excluir ${fornecedor.nome}`}
                        onClick={() => setAcao({ tipo: 'excluir', fornecedor, erro: null })}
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
            rotulo="Páginas de fornecedores"
            pagina={filtros.page}
            totalPaginas={pagina.totalPages}
            onMudar={irParaPagina}
            desabilitada={consulta.isFetching}
          />
        </>
      )}

      <ConfirmModal
        show={acao?.tipo === 'inativar'}
        titulo="Inativar fornecedor"
        rotuloConfirmar="Inativar"
        processando={alterarSituacao.isPending}
        onConfirmar={() => mudarSituacao(acao.fornecedor, false)}
        onCancelar={() => setAcao(null)}
      >
        Inativar o fornecedor {acao?.fornecedor.nome}? Ele deixa de aparecer entre os ativos e no
        seletor de fornecedores, e pode ser reativado depois.
      </ConfirmModal>

      {/* Com SUPPLIER_HAS_HISTORY, o mesmo modal passa a oferecer "Inativar fornecedor". */}
      <ConfirmModal
        show={acao?.tipo === 'excluir'}
        titulo="Excluir fornecedor"
        rotuloConfirmar={comHistorico ? 'Inativar fornecedor' : 'Excluir'}
        variantConfirmar={comHistorico ? 'primary' : 'danger'}
        processando={processando}
        onConfirmar={comHistorico ? () => mudarSituacao(acao.fornecedor, false) : confirmarExclusao}
        onCancelar={() => setAcao(null)}
      >
        {acao?.erro && (
          <ErrorAlert key={acao.erro}>{MSG[acao.erro] ?? MSG.FALHA_EXCLUSAO}</ErrorAlert>
        )}
        {!comHistorico && (
          <p className="mb-0">
            Excluir o fornecedor {acao?.fornecedor.nome}? Esta ação não pode ser desfeita.
          </p>
        )}
      </ConfirmModal>
    </div>
  );
}
