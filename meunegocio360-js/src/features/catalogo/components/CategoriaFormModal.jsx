import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import Button from 'react-bootstrap/Button';
import Form from 'react-bootstrap/Form';
import Modal from 'react-bootstrap/Modal';
import Spinner from 'react-bootstrap/Spinner';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router';
import ErrorAlert from '../../../shared/ui/ErrorAlert.jsx';
import { categoriaSchema } from '../schemas.js';

// Mensagens por code (RNF-FE-14), conforme "Comportamentos e mensagens" do RF-FE-005.
const MENSAGENS = Object.freeze({
  CATEGORY_NAME_DUPLICATE: 'Já existe uma categoria com este nome.',
  VERSION_CONFLICT:
    'A categoria foi alterada por outra pessoa. Feche, confira a lista atualizada e tente novamente.',
  FALHA: 'Não foi possível salvar a categoria. Verifique sua conexão e tente novamente.',
});

// Conteúdo do modal: montado só enquanto aberto, para começar sempre com os valores da categoria.
function FormularioCategoria({ categoria, onSalvar, onFechar, onAcessoNegado }) {
  const [erro, setErro] = useState(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(categoriaSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange',
    shouldFocusError: true,
    defaultValues: { nome: categoria?.nome ?? '' },
  });

  const enviar = handleSubmit(async (dados) => {
    setErro(null);
    try {
      await onSalvar(dados);
    } catch (falha) {
      if (falha?.code === 'CATEGORY_NAME_DUPLICATE') {
        setError(
          'nome',
          { type: 'server', message: MENSAGENS.CATEGORY_NAME_DUPLICATE },
          { shouldFocus: true },
        );
      } else if (
        falha?.code === 'VALIDATION_ERROR' &&
        falha.errors.some(({ field }) => field === 'nome')
      ) {
        const { message } = falha.errors.find(({ field }) => field === 'nome');
        setError('nome', { type: 'server', message }, { shouldFocus: true });
      } else if (falha?.status === 403 && onAcessoNegado) {
        onAcessoNegado();
      } else {
        setErro(
          falha?.code === 'VERSION_CONFLICT' || falha?.code === 'COMPANY_NOT_ACTIVE'
            ? falha.code
            : 'FALHA',
        );
      }
    }
  });

  return (
    <Form noValidate onSubmit={enviar}>
      <Modal.Body>
        {erro && (
          <ErrorAlert key={erro}>
            {erro === 'COMPANY_NOT_ACTIVE' ? (
              <>
                Cadastre ou ative a empresa para continuar.{' '}
                <Link to="/empresa">Ir para Empresa</Link>
              </>
            ) : (
              MENSAGENS[erro]
            )}
          </ErrorAlert>
        )}
        <Form.Group controlId="categoria-nome">
          <Form.Label>Nome da categoria</Form.Label>
          <Form.Control
            type="text"
            autoComplete="off"
            maxLength={80}
            autoFocus
            isInvalid={Boolean(errors.nome)}
            aria-invalid={Boolean(errors.nome)}
            aria-describedby={errors.nome ? 'categoria-nome-erro' : undefined}
            {...register('nome')}
          />
          <Form.Control.Feedback type="invalid" id="categoria-nome-erro">
            {errors.nome?.message}
          </Form.Control.Feedback>
        </Form.Group>
      </Modal.Body>
      <Modal.Footer>
        <Button variant="outline-dark" onClick={onFechar} disabled={isSubmitting}>
          Cancelar
        </Button>
        <Button type="submit" variant="primary" disabled={isSubmitting}>
          {isSubmitting && (
            <Spinner as="span" animation="border" size="sm" aria-hidden="true" className="me-2" />
          )}
          {categoria ? 'Salvar nome' : 'Criar categoria'}
        </Button>
      </Modal.Footer>
    </Form>
  );
}

// Modal de criar ou renomear categoria (RF-FE-005, /catalogo/categorias). O react-bootstrap
// prende o foco no modal e o devolve ao botão de origem ao fechar (RNF-FE-09).
// onSalvar({ nome }) devolve uma Promise; em caso de sucesso, quem chama fecha o modal.
export default function CategoriaFormModal({
  show,
  categoria,
  onSalvar,
  onFechar,
  onAcessoNegado,
}) {
  return (
    <Modal
      show={show}
      onHide={onFechar}
      centered
      restoreFocus
      aria-labelledby="categoria-modal-titulo"
    >
      <Modal.Header closeButton closeLabel="Fechar">
        <Modal.Title as="h2" className="h4" id="categoria-modal-titulo">
          {categoria ? 'Renomear categoria' : 'Nova categoria'}
        </Modal.Title>
      </Modal.Header>
      {show && (
        <FormularioCategoria
          key={categoria?.id ?? 'nova'}
          categoria={categoria}
          onSalvar={onSalvar}
          onFechar={onFechar}
          onAcessoNegado={onAcessoNegado}
        />
      )}
    </Modal>
  );
}
