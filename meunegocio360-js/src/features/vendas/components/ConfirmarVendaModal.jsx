import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import Form from 'react-bootstrap/Form';
import { useForm, useWatch } from 'react-hook-form';
import { formatarData } from '../../../shared/lib/datas.js';
import ConfirmModal from '../../../shared/ui/ConfirmModal.jsx';
import ErrorAlert from '../../../shared/ui/ErrorAlert.jsx';
import { criarConfirmacaoSchema, MAX_PARCELAS } from '../schemas.js';

const CAMPOS = ['parcelas', 'primeiroVencimento'];
const PARCELAS = Array.from({ length: MAX_PARCELAS }, (_, indice) => indice + 1);

// Condições de pagamento da confirmação (RF-FE-007, "Modal de confirmação"). Falhas de rede e erros
// dos campos ficam no modal; os de negócio (que exigem mexer no rascunho) fecham o modal e só
// então vão a onErroDaVenda, para que o foco termine na mensagem e não no botão de origem.
export default function ConfirmarVendaModal({ show, venda, onConfirmar, onFechar, onErroDaVenda }) {
  const [falhas, setFalhas] = useState(0);
  const [erroDaVenda, setErroDaVenda] = useState(null);
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(criarConfirmacaoSchema(venda.dataVenda)),
    defaultValues: { parcelas: 1, primeiroVencimento: venda.dataVenda },
  });
  const parcelas = Number(useWatch({ control, name: 'parcelas' }));
  const vencimento = useWatch({ control, name: 'primeiroVencimento' });

  const enviar = handleSubmit(async (dados) => {
    setFalhas(0);
    try {
      await onConfirmar({ ...dados, versao: venda.versao });
    } catch (falha) {
      const doFormulario = (falha?.errors ?? []).filter(({ field }) => CAMPOS.includes(field));
      if (falha?.code === 'VALIDATION_ERROR' && doFormulario.length > 0) {
        doFormulario.forEach(({ field, message }, indice) =>
          setError(field, { type: 'server', message }, { shouldFocus: indice === 0 }),
        );
      } else if (falha?.status >= 400 && falha.status < 500) {
        setErroDaVenda(falha);
        onFechar();
      } else {
        setFalhas((atual) => atual + 1);
      }
    }
  });

  return (
    <ConfirmModal
      show={show}
      titulo="Confirmar venda"
      rotuloConfirmar="Confirmar venda"
      rotuloCancelar="Voltar"
      processando={isSubmitting}
      onConfirmar={enviar}
      onCancelar={onFechar}
      restoreFocus={!erroDaVenda}
      onExited={() => {
        if (erroDaVenda) onErroDaVenda(erroDaVenda);
        setErroDaVenda(null);
      }}
    >
      {falhas > 0 && (
        <ErrorAlert key={falhas}>
          Não foi possível confirmar a venda. Verifique sua conexão e tente novamente.
        </ErrorAlert>
      )}
      <Form noValidate onSubmit={enviar}>
        <Form.Group className="mb-3" controlId="confirmacao-parcelas">
          <Form.Label>Parcelas</Form.Label>
          <Form.Select isInvalid={Boolean(errors.parcelas)} {...register('parcelas')}>
            {PARCELAS.map((numero) => (
              <option key={numero} value={numero}>
                {numero}
              </option>
            ))}
          </Form.Select>
          <Form.Control.Feedback type="invalid">{errors.parcelas?.message}</Form.Control.Feedback>
        </Form.Group>
        <Form.Group className="mb-3" controlId="confirmacao-vencimento">
          <Form.Label>Primeiro vencimento</Form.Label>
          <Form.Control
            type="date"
            min={venda.dataVenda}
            isInvalid={Boolean(errors.primeiroVencimento)}
            aria-invalid={Boolean(errors.primeiroVencimento)}
            aria-describedby={errors.primeiroVencimento ? 'confirmacao-vencimento-erro' : undefined}
            {...register('primeiroVencimento')}
          />
          <Form.Control.Feedback type="invalid" id="confirmacao-vencimento-erro">
            {errors.primeiroVencimento?.message}
          </Form.Control.Feedback>
        </Form.Group>
      </Form>
      <p className="mb-0" aria-live="polite">
        A venda gerará {parcelas} {parcelas === 1 ? 'conta' : 'contas'} a receber, a primeira com
        vencimento em {formatarData(vencimento)}.
      </p>
    </ConfirmModal>
  );
}
