import { useEffect, useRef, useState } from 'react';
import Alert from 'react-bootstrap/Alert';
import Card from 'react-bootstrap/Card';
import Spinner from 'react-bootstrap/Spinner';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { hojeNoFuso } from '../../../shared/lib/datas.js';
import AcessoNegadoPage from '../../../shared/ui/AcessoNegadoPage.jsx';
import ErrorAlert from '../../../shared/ui/ErrorAlert.jsx';
import { useEmpresa } from '../../empresa/index.js';
import StatusVendaBadge from '../components/StatusVendaBadge.jsx';
import VendaDetalhe from '../components/VendaDetalhe.jsx';
import VendaForm from '../components/VendaForm.jsx';
import {
  useCancelarVenda,
  useConfirmarVenda,
  useCriarVenda,
  useEditarVenda,
  useExcluirVenda,
} from '../hooks/useMutacoesVenda.js';
import { useVenda } from '../hooks/useVenda.js';
import { STATUS_VENDA } from '../schemas.js';

function VendaNaoEncontrada() {
  return (
    <div className="py-5">
      <title>Venda não encontrada | MeuNegócio360</title>
      <h1>Venda não encontrada</h1>
      <p className="text-body-secondary">A venda informada não existe ou foi excluída.</p>
      <Link to="/vendas">Voltar para a lista de vendas</Link>
    </div>
  );
}

function tituloDaVenda(id, venda) {
  if (!id) return 'Nova venda';
  if (!venda) return 'Venda';
  return venda.status === STATUS_VENDA.RASCUNHO
    ? 'Editar rascunho de venda'
    : `Venda nº ${venda.numero}`;
}

function Conteudo({ id }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { empresa } = useEmpresa();
  const tituloRef = useRef(null);

  // Vindos da criação do rascunho: { aviso, confirmar }. Lidos uma vez e retirados do histórico,
  // para que recarregar a página não repita o aviso nem reabra o modal.
  const [inicial] = useState(location.state);
  const [aviso, setAviso] = useState(inicial?.aviso ?? null);
  const [acessoNegado, setAcessoNegado] = useState(false);
  const [naoEncontrada, setNaoEncontrada] = useState(false);
  useEffect(() => {
    if (location.state) navigate(location.pathname, { replace: true, state: null });
  }, [location, navigate]);

  const consulta = useVenda(id);
  const criar = useCriarVenda();
  const editar = useEditarVenda();
  const excluir = useExcluirVenda();
  const confirmar = useConfirmarVenda();
  const cancelar = useCancelarVenda();

  const venda = consulta.data;
  const status = venda?.status;

  // Rascunho que virou venda confirmada: o formulário sai da tela e o título recebe o foco.
  const statusAnterior = useRef(status);
  useEffect(() => {
    if (statusAnterior.current === STATUS_VENDA.RASCUNHO && status !== STATUS_VENDA.RASCUNHO) {
      tituloRef.current?.focus();
    }
    statusAnterior.current = status;
  }, [status]);

  if (acessoNegado || consulta.error?.status === 403) return <AcessoNegadoPage />;
  // UUID malformado (400) ou inexistente (404 SALE_NOT_FOUND): mesma página.
  if (
    naoEncontrada ||
    consulta.error?.code === 'SALE_NOT_FOUND' ||
    consulta.error?.status === 400
  ) {
    return <VendaNaoEncontrada />;
  }

  const salvar = async (dados, { versao, confirmar: abrirConfirmacao }) => {
    setAviso(null);
    if (id) {
      const salva = await editar.mutateAsync({ id, dados: { ...dados, versao } });
      setAviso('Rascunho salvo.');
      return salva;
    }
    const criada = await criar.mutateAsync(dados);
    navigate(`/vendas/${criada.id}`, {
      replace: true,
      state: { aviso: 'Rascunho salvo.', confirmar: abrirConfirmacao },
    });
    return criada;
  };

  const confirmarVenda = async (dados) => {
    const confirmada = await confirmar.mutateAsync({ id, ...dados });
    setAviso(`Venda nº ${confirmada.numero} confirmada.`);
  };

  const cancelarVenda = async (dados) => {
    await cancelar.mutateAsync({ id, ...dados });
    setAviso('Venda cancelada.');
  };

  const excluirRascunho = async () => {
    await excluir.mutateAsync({ id });
    navigate('/vendas', { state: { aviso: 'Rascunho excluído.' } });
  };

  const recarregar = async () => {
    setAviso(null);
    const resultado = await consulta.refetch();
    return resultado.isSuccess ? resultado.data : null;
  };

  const titulo = tituloDaVenda(id, venda);

  return (
    <div className="py-4">
      <title>{`${titulo} | MeuNegócio360`}</title>
      <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
        <h1 className="mb-0" ref={tituloRef} tabIndex={-1}>
          {titulo}
        </h1>
        {venda && <StatusVendaBadge status={status} />}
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

      {id && consulta.isPending && (
        <div className="d-flex align-items-center gap-2 py-4" role="status">
          <Spinner animation="border" size="sm" aria-hidden="true" />
          Carregando a venda…
        </div>
      )}

      {id && consulta.isError && (
        <ErrorAlert
          acao={{
            rotulo: 'Tentar novamente',
            onClick: () => consulta.refetch(),
            disabled: consulta.isFetching,
          }}
        >
          Não foi possível carregar a venda. Verifique sua conexão e tente novamente.
        </ErrorAlert>
      )}

      {(!id || venda) && (
        <Card>
          <Card.Body className="p-3 p-md-4">
            {!id || status === STATUS_VENDA.RASCUNHO ? (
              <VendaForm
                venda={venda}
                dataPadrao={hojeNoFuso(empresa?.fusoHorario)}
                confirmarAoAbrir={Boolean(inicial?.confirmar)}
                onSalvar={salvar}
                onConfirmar={confirmarVenda}
                onExcluir={excluirRascunho}
                onVoltar={() => navigate('/vendas')}
                onRecarregar={recarregar}
                onNaoEncontrada={() => setNaoEncontrada(true)}
                onAcessoNegado={() => setAcessoNegado(true)}
              />
            ) : (
              <VendaDetalhe
                venda={venda}
                onCancelarVenda={cancelarVenda}
                onCancelada={() => tituloRef.current?.focus()}
                onRecarregar={recarregar}
                onAcessoNegado={() => setAcessoNegado(true)}
              />
            )}
          </Card.Body>
        </Card>
      )}
    </div>
  );
}

// Nova venda (/vendas/nova), rascunho e detalhe (/vendas/:id) (RF-FE-007). A key isola o estado de
// cada venda: ao criar um rascunho, a tela recomeça com os valores devolvidos pelo servidor.
export default function VendaPage() {
  const { id } = useParams();
  return <Conteudo key={id ?? 'nova'} id={id} />;
}
