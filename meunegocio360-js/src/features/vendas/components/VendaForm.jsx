import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import Button from 'react-bootstrap/Button';
import Form from 'react-bootstrap/Form';
import Spinner from 'react-bootstrap/Spinner';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Link } from 'react-router';
import {
  ehZero,
  formatarQuantidade,
  somarValores,
  totalDaLinha,
} from '../../../shared/lib/money.js';
import { formatarMoeda } from '../../../shared/lib/moeda.js';
import ConfirmModal from '../../../shared/ui/ConfirmModal.jsx';
import ErrorAlert from '../../../shared/ui/ErrorAlert.jsx';
import { ClienteSelect } from '../../clientes/index.js';
import { MENSAGENS_VENDA, precisaRecarregar } from '../mensagens.js';
import { MAX_OBSERVACAO, vendaSchema } from '../schemas.js';
import ConfirmarVendaModal from './ConfirmarVendaModal.jsx';
import ItensVenda from './ItensVenda.jsx';

const CAMPO_DA_API =
  /^(dataVenda|observacao|itens\.\d+\.(itemCatalogoId|quantidade|precoUnitario))$/;

function valoresDoFormulario(venda, dataPadrao) {
  return {
    cliente: venda?.cliente ?? null,
    dataVenda: venda?.dataVenda ?? dataPadrao,
    observacao: venda?.observacao ?? '',
    itens: (venda?.itens ?? []).map((item) => ({
      itemCatalogoId: item.itemCatalogoId,
      nome: item.nome,
      codigo: item.codigo,
      tipo: item.tipo,
      unidade: item.unidade,
      quantidade: formatarQuantidade(item.quantidade),
      precoUnitario: formatarMoeda(item.precoUnitario),
    })),
  };
}

// Rascunho de venda (RF-FE-007, "Formulário da venda"; RHF + Zod, RNF-FE-20 a 22 e 25).
// - onSalvar(dados, { versao, confirmar }) devolve a venda salva; na criação, a página navega para
//   /vendas/:id e, com `confirmar`, reabre este formulário com `confirmarAoAbrir`.
// - onConfirmar({ versao, parcelas, primeiroVencimento }) e onExcluir() propagam a falha da API.
// - onRecarregar() devolve a venda atual do servidor, ou null se não conseguir buscá-la.
export default function VendaForm({
  venda,
  dataPadrao,
  confirmarAoAbrir = false,
  onSalvar,
  onConfirmar,
  onExcluir,
  onVoltar,
  onRecarregar,
  onNaoEncontrada,
  onAcessoNegado,
}) {
  const edicao = Boolean(venda);
  // Venda do servidor da qual os valores atuais partiram: dá a versão e os totais oficiais.
  const [base, setBase] = useState(venda);
  const [erro, setErro] = useState(null);
  const [acao, setAcao] = useState(null);
  // Modal aberto: 'confirmar' | 'excluir' | 'descartar'.
  const [modal, setModal] = useState(confirmarAoAbrir ? 'confirmar' : null);
  const [exclusao, setExclusao] = useState({ processando: false, falhas: 0 });

  const {
    register,
    control,
    handleSubmit,
    setError,
    getValues,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm({
    resolver: zodResolver(vendaSchema),
    defaultValues: valoresDoFormulario(venda, dataPadrao),
  });
  const observacao = useWatch({ control, name: 'observacao' });

  // Fechar a aba ou recarregar com alterações não salvas pede confirmação ao navegador. A navegação
  // interna não é interceptada: o BrowserRouter não suporta useBlocker.
  useEffect(() => {
    if (!isDirty) return undefined;
    const avisar = (evento) => evento.preventDefault();
    window.addEventListener('beforeunload', avisar);
    return () => window.removeEventListener('beforeunload', avisar);
  }, [isDirty]);

  // id novo a cada erro: o ErrorAlert remonta e volta a anunciar e focar a mensagem.
  const mostrarErro = (code, repetir) =>
    setErro((atual) => ({ id: (atual?.id ?? 0) + 1, code, repetir }));

  const marcarCampos = (erros) => {
    erros.forEach(({ field, message }, indice) => {
      setError(field, { type: 'server', message }, { shouldFocus: indice === 0 });
    });
    // O item da linha é somente leitura: o foco vai para a própria linha.
    const linha = /^itens\.(\d+)\.itemCatalogoId$/.exec(erros[0].field);
    if (linha) document.getElementById(`venda-itens-${linha[1]}`)?.focus();
  };

  const tratarErro = (falha, repetir) => {
    const code = falha?.code;
    if (falha?.status === 403) {
      onAcessoNegado();
    } else if (code === 'SALE_NOT_FOUND') {
      onNaoEncontrada();
    } else if (code === 'CUSTOMER_INVALID') {
      marcarCampos([{ field: 'cliente', message: MENSAGENS_VENDA.CUSTOMER_INVALID }]);
    } else if (code === 'VALIDATION_ERROR' || code === 'ITEM_INVALID') {
      const campos = falha.errors
        .map(({ field, message }) => ({
          field: field === 'clienteId' ? 'cliente' : field,
          message: code === 'ITEM_INVALID' ? MENSAGENS_VENDA.ITEM_INVALID : message,
        }))
        .filter(({ field }) => field === 'cliente' || CAMPO_DA_API.test(field));
      if (campos.length > 0) marcarCampos(campos);
      else mostrarErro(code === 'ITEM_INVALID' ? code : 'FALHA', repetir);
    } else {
      mostrarErro(MENSAGENS_VENDA[code] ? code : 'FALHA', repetir);
    }
  };

  const salvar = (confirmar) => {
    setErro(null);
    if (confirmar && getValues('itens').length === 0) {
      mostrarErro('SALE_WITHOUT_ITEMS');
      return undefined;
    }
    setAcao(confirmar ? 'confirmar' : 'salvar');
    return handleSubmit(async (dados) => {
      const total = somarValores(
        dados.itens.map((item) => totalDaLinha(item.quantidade, item.precoUnitario)),
      );
      if (confirmar && ehZero(total)) {
        mostrarErro('SALE_TOTAL_ZERO');
        return;
      }
      try {
        const salva = await onSalvar(dados, { versao: base?.versao, confirmar });
        if (!edicao) return;
        setBase(salva);
        reset(valoresDoFormulario(salva));
        if (confirmar) setModal('confirmar');
      } catch (falha) {
        tratarErro(falha, () => salvar(confirmar));
      }
    })();
  };

  // Só substitui o que foi digitado quando o usuário escolhe (RNF-FE-29).
  const recarregar = async () => {
    const atual = await onRecarregar();
    if (!atual) return;
    setBase(atual);
    reset(valoresDoFormulario(atual));
    setErro(null);
  };

  const excluir = async () => {
    setExclusao({ processando: true, falhas: 0 });
    try {
      await onExcluir();
    } catch (falha) {
      if (falha?.status === 403) onAcessoNegado();
      else if (falha?.code === 'SALE_NOT_FOUND') onNaoEncontrada();
      else setExclusao({ processando: false, falhas: 1, code: falha?.code });
    }
  };

  const acaoDoErro = () => {
    if (precisaRecarregar(erro.code) && edicao) {
      return { rotulo: 'Recarregar dados', onClick: recarregar };
    }
    if (erro.code === 'FALHA' && erro.repetir) {
      return { rotulo: 'Tentar novamente', onClick: erro.repetir, disabled: isSubmitting };
    }
    return undefined;
  };

  const propsDeErro = (campo, descritoPor) => {
    const ids = [errors[campo] ? `venda-${campo}-erro` : null, descritoPor].filter(Boolean);
    return {
      isInvalid: Boolean(errors[campo]),
      'aria-invalid': Boolean(errors[campo]),
      'aria-describedby': ids.length ? ids.join(' ') : undefined,
    };
  };

  const totaisSalvos =
    base && !isDirty ? { itens: base.itens.map((item) => item.total), total: base.total } : null;

  const rotuloComEspera = (nome, rotulo, rotuloEspera) =>
    isSubmitting && acao === nome ? (
      <>
        <Spinner as="span" animation="border" size="sm" aria-hidden="true" className="me-2" />
        {rotuloEspera}
      </>
    ) : (
      rotulo
    );

  return (
    <>
      <Form
        noValidate
        onSubmit={(evento) => {
          evento.preventDefault();
          if (!isSubmitting) salvar(false);
        }}
      >
        {erro && (
          <ErrorAlert key={erro.id} acao={acaoDoErro()}>
            {MENSAGENS_VENDA[erro.code] ??
              'Não foi possível salvar a venda. Verifique sua conexão e tente novamente.'}
            {erro.code === 'COMPANY_NOT_ACTIVE' && (
              <>
                {' '}
                <Link to="/empresa">Ir para Empresa</Link>
              </>
            )}
          </ErrorAlert>
        )}

        <div className="row">
          <div className="col-12 col-md-8">
            <Controller
              name="cliente"
              control={control}
              render={({ field }) => (
                <ClienteSelect
                  ref={field.ref}
                  value={field.value}
                  onChange={field.onChange}
                  invalid={Boolean(errors.cliente)}
                  erro={errors.cliente?.message}
                />
              )}
            />
          </div>
          <Form.Group className="col-12 col-md-4 mb-3" controlId="venda-dataVenda">
            <Form.Label>Data da venda</Form.Label>
            <Form.Control type="date" {...propsDeErro('dataVenda')} {...register('dataVenda')} />
            <Form.Control.Feedback type="invalid" id="venda-dataVenda-erro">
              {errors.dataVenda?.message}
            </Form.Control.Feedback>
          </Form.Group>
        </div>

        <ItensVenda control={control} errors={errors.itens} totaisSalvos={totaisSalvos} />

        <Form.Group className="mb-3" controlId="venda-observacao">
          <Form.Label>Observação (opcional)</Form.Label>
          <Form.Control
            as="textarea"
            rows={3}
            maxLength={MAX_OBSERVACAO}
            {...propsDeErro('observacao', 'venda-observacao-contador')}
            {...register('observacao')}
          />
          <Form.Control.Feedback type="invalid" id="venda-observacao-erro">
            {errors.observacao?.message}
          </Form.Control.Feedback>
          <Form.Text id="venda-observacao-contador" className="d-block">
            {observacao.length} de {MAX_OBSERVACAO} caracteres
          </Form.Text>
        </Form.Group>

        <div className="d-flex flex-wrap gap-2">
          <Button type="submit" variant="outline-dark" disabled={isSubmitting}>
            {rotuloComEspera('salvar', 'Salvar rascunho', 'Salvando…')}
          </Button>
          <Button variant="primary" onClick={() => salvar(true)} disabled={isSubmitting}>
            {rotuloComEspera('confirmar', 'Confirmar venda', 'Salvando…')}
          </Button>
          {edicao && (
            <Button
              variant="outline-danger"
              onClick={() => {
                setExclusao({ processando: false, falhas: 0 });
                setModal('excluir');
              }}
              disabled={isSubmitting}
            >
              Excluir rascunho
            </Button>
          )}
          <Button
            variant="outline-dark"
            onClick={() => (isDirty ? setModal('descartar') : onVoltar())}
            disabled={isSubmitting}
          >
            Cancelar
          </Button>
        </div>
      </Form>

      {/* Fora do <Form>: os modais têm formulário próprio. A key acompanha a versão salva. */}
      {base && (
        <ConfirmarVendaModal
          key={base.versao}
          show={modal === 'confirmar'}
          venda={base}
          onConfirmar={onConfirmar}
          onFechar={() => setModal(null)}
          onErroDaVenda={tratarErro}
        />
      )}

      <ConfirmModal
        show={modal === 'excluir'}
        titulo="Excluir rascunho"
        rotuloConfirmar="Excluir rascunho"
        rotuloCancelar="Voltar"
        variantConfirmar="danger"
        processando={exclusao.processando}
        onConfirmar={excluir}
        onCancelar={() => setModal(null)}
      >
        {exclusao.falhas > 0 && (
          <ErrorAlert>
            {MENSAGENS_VENDA[exclusao.code] ??
              'Não foi possível excluir o rascunho. Verifique sua conexão e tente novamente.'}
            {precisaRecarregar(exclusao.code) && ' Volte e recarregue a página.'}
          </ErrorAlert>
        )}
        <p className="mb-0">Excluir este rascunho? Esta ação não pode ser desfeita.</p>
      </ConfirmModal>

      <ConfirmModal
        show={modal === 'descartar'}
        titulo="Descartar alterações"
        rotuloConfirmar="Descartar"
        rotuloCancelar="Continuar editando"
        variantConfirmar="danger"
        onConfirmar={onVoltar}
        onCancelar={() => setModal(null)}
      >
        Há alterações não salvas nesta venda. Sair mesmo assim?
      </ConfirmModal>
    </>
  );
}
