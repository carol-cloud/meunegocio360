import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import Button from 'react-bootstrap/Button';
import Form from 'react-bootstrap/Form';
import Spinner from 'react-bootstrap/Spinner';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Link } from 'react-router';
import { decimalDeMoeda, formatarMoeda, mascararMoeda } from '../../../shared/lib/moeda.js';
import ErrorAlert from '../../../shared/ui/ErrorAlert.jsx';
import { useCategoriasAtivas } from '../hooks/useCategorias.js';
import { CAMPOS_ITEM, itemSchema, ROTULOS_TIPO, TIPOS_ITEM, UNIDADE_PADRAO } from '../schemas.js';

const MAX_DESCRICAO = 500;

const VAZIO = {
  tipo: TIPOS_ITEM.PRODUTO,
  codigo: '',
  nome: '',
  descricao: '',
  categoriaId: '',
  unidade: UNIDADE_PADRAO.PRODUTO,
  preco: '',
};

function valoresDoFormulario(item) {
  if (!item) return VAZIO;
  return {
    tipo: item.tipo,
    codigo: item.codigo ?? '',
    nome: item.nome ?? '',
    descricao: item.descricao ?? '',
    categoriaId: item.categoria?.id ?? '',
    unidade: item.unidade ?? '',
    preco: formatarMoeda(item.preco),
  };
}

// Mensagens por code (RNF-FE-14, RNF-FE-29), conforme "Comportamentos e mensagens" do RF-FE-005.
const MENSAGENS = Object.freeze({
  ITEM_CODE_DUPLICATE: 'Já existe um item com este código.',
  CATEGORY_INVALID: 'Selecione uma categoria ativa.',
  ITEM_TYPE_IMMUTABLE: 'O tipo do item não pode ser alterado depois de criado.',
  VERSION_CONFLICT:
    'Os dados do item foram alterados por outra pessoa. Recarregue os dados para continuar.',
  FALHA: 'Não foi possível salvar o item. Verifique sua conexão e tente novamente.',
});

function Campo({ id, rotulo, erro, children }) {
  return (
    <Form.Group className="mb-3" controlId={id}>
      <Form.Label>{rotulo}</Form.Label>
      {children}
      <Form.Control.Feedback type="invalid" id={`${id}-erro`}>
        {erro}
      </Form.Control.Feedback>
    </Form.Group>
  );
}

// Formulário de produto ou serviço (RF-FE-005, "Formulário do item"; RHF + Zod, RNF-FE-20 a 22 e
// 25). Sem estoque mínimo. onSalvar(dados, { versao }) recebe os dados validados (preço como
// decimal em string) e a versão em que o formulário foi carregado (RNF-BE-28).
export default function ItemForm({
  item,
  rotuloSalvar = 'Salvar',
  onSalvar,
  onCancelar,
  onRecarregar,
  onAcessoNegado,
}) {
  const edicao = Boolean(item);
  const [erro, setErro] = useState(null);
  const [versao, setVersao] = useState(item?.versao);
  const categorias = useCategoriasAtivas();

  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    getValues,
    getFieldState,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(itemSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange',
    shouldFocusError: true,
    defaultValues: valoresDoFormulario(item),
  });

  const tipo = useWatch({ control, name: 'tipo' });
  const descricao = useWatch({ control, name: 'descricao' }) ?? '';

  // Na criação, a unidade padrão acompanha o tipo enquanto o usuário não a alterou.
  const trocarTipo = (novoTipo) => {
    const unidadeAtual = getValues('unidade');
    const usuarioAlterou =
      getFieldState('unidade').isDirty && unidadeAtual !== UNIDADE_PADRAO[getValues('tipo')];
    setValue('tipo', novoTipo);
    if (!usuarioAlterou) setValue('unidade', UNIDADE_PADRAO[novoTipo]);
  };

  // A categoria escolhida pode não estar entre as ativas (ex.: inativada depois): continua visível.
  const opcoesCategoria = categorias.data ?? [];
  const categoriaAtual = item?.categoria;
  const categoriaForaDaLista =
    categoriaAtual && !opcoesCategoria.some(({ id }) => id === categoriaAtual.id);

  const tratarErro = (falha) => {
    switch (falha?.code) {
      case 'VALIDATION_ERROR': {
        const doFormulario = falha.errors.filter(({ field }) => CAMPOS_ITEM.includes(field));
        doFormulario.forEach(({ field, message }, indice) =>
          setError(field, { type: 'server', message }, { shouldFocus: indice === 0 }),
        );
        if (doFormulario.length === 0) setErro({ tipo: 'FALHA' });
        break;
      }
      case 'ITEM_CODE_DUPLICATE':
        setError(
          'codigo',
          { type: 'server', message: MENSAGENS.ITEM_CODE_DUPLICATE },
          { shouldFocus: true },
        );
        break;
      case 'CATEGORY_INVALID':
        setError(
          'categoriaId',
          { type: 'server', message: MENSAGENS.CATEGORY_INVALID },
          { shouldFocus: true },
        );
        categorias.refetch();
        break;
      case 'ITEM_TYPE_IMMUTABLE':
      case 'VERSION_CONFLICT':
      case 'COMPANY_NOT_ACTIVE':
        setErro({ tipo: falha.code });
        break;
      default:
        if (falha?.status === 403 && onAcessoNegado) onAcessoNegado();
        else setErro({ tipo: 'FALHA' });
    }
  };

  const enviar = handleSubmit(async (dados) => {
    setErro(null);
    try {
      await onSalvar(dados, { versao });
    } catch (falha) {
      tratarErro(falha);
    }
  });

  // Recarregar só substitui o que foi digitado quando o usuário escolhe (RNF-FE-29).
  const recarregar = async () => {
    const atual = await onRecarregar?.();
    if (atual) {
      reset(valoresDoFormulario(atual));
      setVersao(atual.versao);
    }
    setErro(null);
  };

  const acaoDoErro = () => {
    if (erro.tipo === 'VERSION_CONFLICT' && onRecarregar) {
      return { rotulo: 'Recarregar dados', onClick: recarregar };
    }
    if (erro.tipo === 'FALHA') {
      return { rotulo: 'Tentar novamente', onClick: enviar, disabled: isSubmitting };
    }
    return undefined;
  };

  const propsDeErro = (campo, descritoPor) => {
    const ids = [errors[campo] ? `item-${campo}-erro` : null, descritoPor].filter(Boolean);
    return {
      isInvalid: Boolean(errors[campo]),
      'aria-invalid': Boolean(errors[campo]),
      'aria-describedby': ids.length ? ids.join(' ') : undefined,
    };
  };

  // Ao sair do campo, um preço válido é normalizado: "1.234,5" → "1.234,50".
  const normalizarPreco = (field) => () => {
    const { decimal } = decimalDeMoeda(field.value);
    if (decimal) field.onChange(formatarMoeda(decimal));
    field.onBlur();
  };

  return (
    <Form noValidate onSubmit={enviar}>
      {erro && (
        <ErrorAlert key={erro.tipo} acao={acaoDoErro()}>
          {erro.tipo === 'COMPANY_NOT_ACTIVE' ? (
            <>
              Cadastre ou ative a empresa para continuar. <Link to="/empresa">Ir para Empresa</Link>
            </>
          ) : (
            (MENSAGENS[erro.tipo] ?? MENSAGENS.FALHA)
          )}
        </ErrorAlert>
      )}

      <fieldset
        className="mb-3"
        disabled={edicao}
        aria-describedby={edicao ? 'item-tipo-ajuda' : undefined}
      >
        <legend className="form-label fs-6 mb-2">Tipo</legend>
        {Object.values(TIPOS_ITEM).map((valor) => (
          <Form.Check
            key={valor}
            inline
            type="radio"
            id={`item-tipo-${valor}`}
            name="tipo"
            label={ROTULOS_TIPO[valor]}
            value={valor}
            checked={tipo === valor}
            onChange={() => trocarTipo(valor)}
            isInvalid={Boolean(errors.tipo)}
          />
        ))}
        {edicao && (
          <Form.Text id="item-tipo-ajuda" className="d-block">
            O tipo não pode ser alterado depois de criado.
          </Form.Text>
        )}
        {errors.tipo && (
          <div className="invalid-feedback d-block" id="item-tipo-erro">
            {errors.tipo.message}
          </div>
        )}
      </fieldset>

      <div className="row">
        <div className="col-12 col-md-8">
          <Campo id="item-nome" rotulo="Nome" erro={errors.nome?.message}>
            <Form.Control
              type="text"
              autoComplete="off"
              maxLength={150}
              {...propsDeErro('nome')}
              {...register('nome')}
            />
          </Campo>
        </div>
        <div className="col-12 col-md-4">
          <Campo id="item-codigo" rotulo="Código (opcional)" erro={errors.codigo?.message}>
            <Form.Control
              type="text"
              autoComplete="off"
              maxLength={40}
              {...propsDeErro('codigo')}
              {...register('codigo')}
            />
          </Campo>
        </div>
      </div>

      <Campo id="item-descricao" rotulo="Descrição (opcional)" erro={errors.descricao?.message}>
        <Form.Control
          as="textarea"
          rows={3}
          maxLength={MAX_DESCRICAO}
          {...propsDeErro('descricao', 'item-descricao-contador')}
          {...register('descricao')}
        />
        <Form.Text id="item-descricao-contador" className="d-block" aria-live="polite">
          {descricao.length} de {MAX_DESCRICAO} caracteres
        </Form.Text>
      </Campo>

      <div className="row">
        <div className="col-12 col-md-6">
          <Campo
            id="item-categoriaId"
            rotulo="Categoria (opcional)"
            erro={errors.categoriaId?.message}
          >
            <Form.Select {...propsDeErro('categoriaId')} {...register('categoriaId')}>
              <option value="">Sem categoria</option>
              {categoriaForaDaLista && (
                <option value={categoriaAtual.id}>{categoriaAtual.nome} (inativa)</option>
              )}
              {opcoesCategoria.map((categoria) => (
                <option key={categoria.id} value={categoria.id}>
                  {categoria.nome}
                </option>
              ))}
            </Form.Select>
            {categorias.isError && (
              <Form.Text className="d-block">
                Não foi possível carregar as categorias.{' '}
                <Button
                  variant="link"
                  size="sm"
                  className="p-0 align-baseline"
                  onClick={() => categorias.refetch()}
                >
                  Tentar novamente
                </Button>
              </Form.Text>
            )}
          </Campo>
        </div>
        <div className="col-6 col-md-2">
          <Campo id="item-unidade" rotulo="Unidade" erro={errors.unidade?.message}>
            <Controller
              name="unidade"
              control={control}
              render={({ field }) => (
                <Form.Control
                  type="text"
                  autoComplete="off"
                  maxLength={6}
                  className="text-uppercase"
                  {...propsDeErro('unidade')}
                  {...field}
                  onChange={(evento) => field.onChange(evento.target.value.toUpperCase())}
                />
              )}
            />
          </Campo>
        </div>
        <div className="col-6 col-md-4">
          <Campo id="item-preco" rotulo="Preço (R$)" erro={errors.preco?.message}>
            <Controller
              name="preco"
              control={control}
              render={({ field }) => (
                <Form.Control
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="0,00"
                  {...propsDeErro('preco')}
                  {...field}
                  onChange={(evento) => field.onChange(mascararMoeda(evento.target.value))}
                  onBlur={normalizarPreco(field)}
                />
              )}
            />
          </Campo>
        </div>
      </div>

      <div className="d-flex flex-wrap gap-2 mt-2">
        <Button type="submit" variant="primary" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Spinner as="span" animation="border" size="sm" aria-hidden="true" className="me-2" />
              Salvando…
            </>
          ) : (
            rotuloSalvar
          )}
        </Button>
        {onCancelar && (
          <Button variant="outline-dark" onClick={onCancelar} disabled={isSubmitting}>
            Cancelar
          </Button>
        )}
      </div>
    </Form>
  );
}
