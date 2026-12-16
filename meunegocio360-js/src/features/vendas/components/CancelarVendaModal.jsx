import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import Form from 'react-bootstrap/Form';
import { useForm, useWatch } from 'react-hook-form';
import ConfirmModal from '../../../shared/ui/ConfirmModal.jsx';
import ErrorAlert from '../../../shared/ui/ErrorAlert.jsx';
import { cancelamentoSchema, MAX_MOTIVO } from '../schemas.js';
import { MENSAGENS_VENDA, precisaRecarregar } from '../mensagens.js';

// Cancelamento com motivo obrigatório (RF-FE-007). Todo erro mantém o modal aberto com a mensagem
// de negócio, e o motivo digitado não se perde. onRecarregar busca a venda atual no servidor.
export default function CancelarVendaModal({
  show,
  onCancelarVenda,
  onFechar,
  onRecarregar,
  onAcessoNegado,
  onExited,
}) {
  const [erro, setErro] = useState(null);
  const [recarregando, setRecarregando] = useState(false);
  const {
    register,
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(cancelamentoSchema), defaultValues: { motivo: '' } });
  const motivo = useWatch({ control, name: 'motivo' });

  const fechar = () => {
    setErro(null);
    onFechar();
  };

  const enviar = handleSubmit(async (dados) => {
    setErro(null);
    try {
      await onCancelarVenda(dados);
      reset();
      fechar();
    } catch (falha) {
      const doMotivo = falha?.errors?.find(({ field }) => field === 'motivo');
      if (falha?.status === 403) onAcessoNegado();
      else if (doMotivo) {
        setError('motivo', { type: 'server', message: doMotivo.message }, { shouldFocus: true });
      } else setErro(falha?.code ?? 'FALHA');
    }
  });

  const recarregar = async () => {
    setRecarregando(true);
    const recarregou = await onRecarregar();
    setRecarregando(false);
    if (recarregou) fechar();
  };

  return (
    <ConfirmModal
      show={show}
      titulo="Cancelar venda"
      rotuloConfirmar="Cancelar venda"
      rotuloCancelar="Voltar"
      variantConfirmar="danger"
      processando={isSubmitting}
      onConfirmar={enviar}
      onCancelar={fechar}
      onExited={onExited}
    >
      {erro && (
        <ErrorAlert
          key={erro}
          acao={
            precisaRecarregar(erro)
              ? { rotulo: 'Recarregar dados', onClick: recarregar, disabled: recarregando }
              : undefined
          }
        >
          {MENSAGENS_VENDA[erro] ??
            'Não foi possível cancelar a venda. Verifique sua conexão e tente novamente.'}
        </ErrorAlert>
      )}
      <p>
        As contas a receber em aberto desta venda também serão canceladas. Esta ação não pode ser
        desfeita.
      </p>
      <Form noValidate onSubmit={enviar}>
        <Form.Group controlId="cancelamento-motivo">
          <Form.Label>Motivo</Form.Label>
          <Form.Control
            as="textarea"
            rows={3}
            maxLength={MAX_MOTIVO}
            isInvalid={Boolean(errors.motivo)}
            aria-invalid={Boolean(errors.motivo)}
            aria-describedby={`${errors.motivo ? 'cancelamento-motivo-erro ' : ''}cancelamento-motivo-contador`}
            {...register('motivo')}
          />
          <Form.Control.Feedback type="invalid" id="cancelamento-motivo-erro">
            {errors.motivo?.message}
          </Form.Control.Feedback>
          <Form.Text id="cancelamento-motivo-contador" className="d-block">
            {motivo.length} de {MAX_MOTIVO} caracteres
          </Form.Text>
        </Form.Group>
      </Form>
    </ConfirmModal>
  );
}
