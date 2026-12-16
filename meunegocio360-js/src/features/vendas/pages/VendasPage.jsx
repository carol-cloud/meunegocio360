import { useEffect, useEffectEvent, useState } from 'react';
import Alert from 'react-bootstrap/Alert';
import Button from 'react-bootstrap/Button';
import Form from 'react-bootstrap/Form';
import Spinner from 'react-bootstrap/Spinner';
import Table from 'react-bootstrap/Table';
import { Link, useLocation } from 'react-router';
import { useDebouncedValue } from '../../../shared/hooks/useDebouncedValue.js';
import { useUrlFilters } from '../../../shared/hooks/useUrlFilters.js';
import { ehDataValida, formatarData } from '../../../shared/lib/datas.js';
import { formatarReais } from '../../../shared/lib/moeda.js';
import AcessoNegadoPage from '../../../shared/ui/AcessoNegadoPage.jsx';
import ErrorAlert from '../../../shared/ui/ErrorAlert.jsx';
import ListToolbar from '../../../shared/ui/ListToolbar.jsx';
import Paginacao from '../../../shared/ui/Paginacao.jsx';
import { ClienteSelect, useCliente } from '../../clientes/index.js';
import StatusVendaBadge from '../components/StatusVendaBadge.jsx';
import { useBuscaVendas } from '../hooks/useBuscaVendas.js';
import { FILTRO_STATUS, STATUS_VENDA } from '../schemas.js';

// Filtros da URL e seus padrões (RNF-FE-27): ?q=&status=&clienteId=&de=&ate=&page=.
const PADROES = Object.freeze({ q: '', status: '', clienteId: '', de: '', ate: '' });
const STATUS_VALIDOS = FILTRO_STATUS.map(({ valor }) => valor);
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const DATA_INVALIDA = 'Informe uma data entre 01/01/1900 e 31/12/2999.';

// Data do período. O valor é local durante a digitação e só vai à URL depois do debounce, como na
// busca do ListToolbar: ligado direto à URL, o campo perderia dígitos do ano ao ser digitado.
function CampoData({ id, rotulo, valor, erro, onMudar }) {
  const [texto, setTexto] = useState(valor);
  const atrasado = useDebouncedValue(texto);

  // A URL mudou por fora (ex.: "Limpar filtros"): o campo acompanha.
  const [valorAnterior, setValorAnterior] = useState(valor);
  if (valor !== valorAnterior) {
    setValorAnterior(valor);
    setTexto(valor);
  }

  const publicar = useEffectEvent((data) => {
    if (data !== valor) onMudar(data);
  });
  useEffect(() => {
    publicar(atrasado);
  }, [atrasado]);

  return (
    <Form.Group className="col-6 col-md-3" controlId={id}>
      <Form.Label>{rotulo}</Form.Label>
      <Form.Control
        type="date"
        value={texto}
        onChange={(evento) => setTexto(evento.target.value)}
        isInvalid={Boolean(erro)}
        aria-invalid={Boolean(erro)}
        aria-describedby={erro ? `${id}-erro` : undefined}
      />
      <Form.Control.Feedback type="invalid" id={`${id}-erro`} role="alert">
        {erro}
      </Form.Control.Feedback>
    </Form.Group>
  );
}

// Lista de vendas (RF-FE-007, rota /vendas): busca com debounce, filtros de status, cliente e
// período e página na URL, paginação no servidor e os estados de carregamento, vazio, erro e
// sucesso (RNF-062).
export default function VendasPage() {
  const location = useLocation();
  const [aviso, setAviso] = useState(location.state?.aviso ?? null);

  const { filtros, atualizar, irParaPagina, limpar, temFiltro } = useUrlFilters(PADROES);
  const { q, de, ate, page } = filtros;
  // Valores desconhecidos na URL são ignorados, em vez de virarem um erro 400.
  const status = STATUS_VALIDOS.includes(filtros.status) ? filtros.status : '';
  const clienteId = UUID.test(filtros.clienteId) ? filtros.clienteId : '';

  const erroDe = de && !ehDataValida(de) ? DATA_INVALIDA : null;
  let erroAte = ate && !ehDataValida(ate) ? DATA_INVALIDA : null;
  if (!erroDe && !erroAte && de && ate && de > ate) {
    erroAte = 'A data final não pode ser anterior à inicial.';
  }
  const periodoValido = !erroDe && !erroAte;

  const consulta = useBuscaVendas(
    { q, status, clienteId, de, ate, page },
    { enabled: periodoValido },
  );
  // A URL guarda só o id: o nome exibido no filtro vem do cadastro.
  const cliente = useCliente(clienteId);

  const pagina = periodoValido ? consulta.data : undefined;
  // A página da URL deixou de existir (ex.: último rascunho da última página excluído): volta uma.
  const paginaInexistente =
    pagina && !consulta.isPlaceholderData && pagina.totalPages > 0 && page >= pagina.totalPages;
  useEffect(() => {
    if (paginaInexistente) irParaPagina(pagina.totalPages - 1);
  }, [paginaInexistente, pagina?.totalPages, irParaPagina]);

  if (consulta.error?.status === 403) return <AcessoNegadoPage />;

  return (
    <div className="py-4">
      <title>Vendas | MeuNegócio360</title>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <h1 className="mb-0">Vendas</h1>
        <Button as={Link} to="/vendas/nova" variant="primary">
          Nova venda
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

      <ListToolbar
        id="vendas"
        rotuloBusca="Buscar por número ou cliente"
        busca={q}
        onBuscar={(valor) => atualizar({ q: valor })}
        filtros={[
          {
            id: 'status',
            rotulo: 'Status',
            valor: status,
            opcoes: FILTRO_STATUS,
            onMudar: (valor) => atualizar({ status: valor }),
          },
        ]}
      />
      <div className="row g-2 align-items-start mb-3">
        <div className="col-12 col-md-6">
          <ClienteSelect
            value={clienteId && cliente.data ? cliente.data : null}
            onChange={(escolhido) => atualizar({ clienteId: escolhido?.id ?? '' })}
          />
          {clienteId && (
            <Button
              variant="outline-dark"
              aria-label="Limpar filtro de cliente"
              onClick={() => atualizar({ clienteId: '' })}
            >
              Limpar
            </Button>
          )}
        </div>
        <CampoData
          id="vendas-de"
          rotulo="De"
          valor={de}
          erro={erroDe}
          onMudar={(valor) => atualizar({ de: valor })}
        />
        <CampoData
          id="vendas-ate"
          rotulo="Até"
          valor={ate}
          erro={erroAte}
          onMudar={(valor) => atualizar({ ate: valor })}
        />
      </div>

      {periodoValido && consulta.isPending && (
        <div className="d-flex align-items-center gap-2 py-4" role="status">
          <Spinner animation="border" size="sm" aria-hidden="true" />
          Carregando vendas…
        </div>
      )}

      {periodoValido && consulta.isError && !pagina && (
        <ErrorAlert
          acao={{
            rotulo: 'Tentar novamente',
            onClick: () => consulta.refetch(),
            disabled: consulta.isFetching,
          }}
        >
          {consulta.error.code === 'COMPANY_NOT_ACTIVE' ? (
            <>
              Cadastre ou ative a empresa para continuar. <Link to="/empresa">Ir para Empresa</Link>
            </>
          ) : (
            'Não foi possível carregar as vendas. Verifique sua conexão e tente novamente.'
          )}
        </ErrorAlert>
      )}

      {pagina && pagina.totalElements === 0 && (
        <div className="py-4" role="status">
          {temFiltro ? (
            <>
              <p>Nenhuma venda encontrada para os filtros aplicados.</p>
              <Button variant="outline-dark" onClick={limpar}>
                Limpar filtros
              </Button>
            </>
          ) : (
            <p>Nenhuma venda registrada. Registre a primeira venda.</p>
          )}
        </div>
      )}

      {pagina && pagina.totalElements > 0 && (
        <>
          {/* Tabela rola dentro do próprio contêiner em telas pequenas (sem rolagem da página). */}
          <Table responsive hover className="align-middle" aria-busy={consulta.isFetching}>
            <caption className="visually-hidden">
              Vendas: {pagina.totalElements} encontrada(s)
            </caption>
            <thead>
              <tr>
                <th scope="col">Nº</th>
                <th scope="col">Data</th>
                <th scope="col">Cliente</th>
                <th scope="col" className="text-end">
                  Total
                </th>
                <th scope="col">Status</th>
                <th scope="col">Ações</th>
              </tr>
            </thead>
            <tbody>
              {pagina.content.map((venda) => (
                <tr key={venda.id}>
                  <td>{venda.numero ?? '—'}</td>
                  <td className="text-nowrap">{formatarData(venda.dataVenda)}</td>
                  <th scope="row" className="fw-normal">
                    {venda.cliente.nome}
                  </th>
                  <td className="text-nowrap text-end">
                    {venda.status === STATUS_VENDA.CANCELADA ? (
                      <s>{formatarReais(venda.total)}</s>
                    ) : (
                      formatarReais(venda.total)
                    )}
                  </td>
                  <td>
                    <StatusVendaBadge status={venda.status} />
                  </td>
                  <td>
                    <Button
                      as={Link}
                      to={`/vendas/${venda.id}`}
                      variant="outline-dark"
                      aria-label={
                        venda.numero
                          ? `Abrir venda nº ${venda.numero}`
                          : `Abrir rascunho de ${venda.cliente.nome}`
                      }
                    >
                      Abrir
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>

          <Paginacao
            rotulo="Páginas de vendas"
            pagina={page}
            totalPaginas={pagina.totalPages}
            onMudar={irParaPagina}
            desabilitada={consulta.isFetching}
          />
        </>
      )}
    </div>
  );
}
