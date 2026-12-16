import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useId, useState } from 'react';
import Button from 'react-bootstrap/Button';
import Form from 'react-bootstrap/Form';
import { useDebouncedValue } from '../hooks/useDebouncedValue.js';
import { formatarDocumento } from '../lib/documentos.js';

const MINIMO_CARACTERES = 2;

// Combobox genérico de busca (padrão combobox ARIA), base do ClienteSelect (RF-FE-003), do
// FornecedorSelect (RF-FE-004) e do ItemCatalogoSelect (RF-FE-005): debounce de 400 ms, a partir
// de 2 caracteres, estados anunciados por aria-live e operação por teclado.
// - consultaOpcoes(termo): opções do TanStack Query (queryKey/queryFn) da busca da feature, as
//   mesmas usadas pela sua lista; a resposta é uma página com `content`.
// - textos: { nenhum, um, varios } (ex.: 'Nenhum cliente encontrado', 'cliente encontrado', ...).
// - renderOpcao(opcao): conteúdo de cada sugestão (padrão: nome e documento formatado).
// - paraValor(opcao): objeto entregue ao onChange (padrão: { id, nome, documento }).
// - erro: mensagem de validação, ligada ao campo (RNF-FE-21); ref: o campo, para receber o foco.
// onChange recebe paraValor(opcao) ou null quando o texto selecionado é apagado/alterado.
const opcaoDePessoa = (opcao) => (
  <>
    <span className="fw-semibold">{opcao.nome}</span>{' '}
    <small>{formatarDocumento(opcao.documento, opcao.tipoPessoa)}</small>
  </>
);
const valorDePessoa = (opcao) => ({ id: opcao.id, nome: opcao.nome, documento: opcao.documento });

export default function BuscaCombobox({
  value = null,
  onChange,
  ref,
  invalid = false,
  erro,
  disabled = false,
  label,
  consultaOpcoes,
  textos,
  renderOpcao = opcaoDePessoa,
  paraValor = valorDePessoa,
  placeholder = 'Buscar por nome ou documento',
}) {
  const id = useId();
  const idLista = `${id}-lista`;
  const [texto, setTexto] = useState(value?.nome ?? '');
  const [aberto, setAberto] = useState(false);
  const [ativo, setAtivo] = useState(-1);

  // O valor mudou por fora (ex.: formulário recarregado): o campo acompanha.
  const [valorAnterior, setValorAnterior] = useState(value);
  if (value?.id !== valorAnterior?.id) {
    setValorAnterior(value);
    setTexto(value?.nome ?? '');
  }

  const termo = useDebouncedValue(texto.trim());
  const buscar = aberto && termo.length >= MINIMO_CARACTERES;
  const busca = useQuery({
    ...consultaOpcoes(termo),
    enabled: buscar,
    placeholderData: keepPreviousData,
  });
  const opcoes = buscar && !busca.isError ? (busca.data?.content ?? []) : [];
  const aguardando = aberto && texto.trim() !== termo;
  const listaVisivel = aberto && opcoes.length > 0;

  let status = '';
  if (aberto && texto.trim().length < MINIMO_CARACTERES) {
    status = `Digite ao menos ${MINIMO_CARACTERES} caracteres para buscar.`;
  } else if (aberto && (aguardando || busca.isFetching)) status = 'Buscando…';
  else if (buscar && busca.isError) status = 'Erro ao buscar.';
  else if (buscar && busca.isSuccess && opcoes.length === 0) status = textos.nenhum;
  else if (listaVisivel) {
    status = `${opcoes.length} ${opcoes.length === 1 ? textos.um : textos.varios}.`;
  }

  const selecionar = (opcao) => {
    onChange(paraValor(opcao));
    setTexto(opcao.nome);
    setAberto(false);
    setAtivo(-1);
  };

  const digitar = (evento) => {
    setTexto(evento.target.value);
    setAberto(true);
    setAtivo(-1);
    if (value) onChange(null);
  };

  const teclar = (evento) => {
    switch (evento.key) {
      case 'ArrowDown':
        evento.preventDefault();
        if (!aberto) setAberto(true);
        else if (opcoes.length) setAtivo((atual) => Math.min(atual + 1, opcoes.length - 1));
        break;
      case 'ArrowUp':
        evento.preventDefault();
        if (opcoes.length) setAtivo((atual) => Math.max(atual - 1, 0));
        break;
      case 'Enter':
        if (listaVisivel && ativo >= 0) {
          evento.preventDefault();
          selecionar(opcoes[ativo]);
        }
        break;
      case 'Escape':
        if (aberto) {
          evento.preventDefault();
          setAberto(false);
          setAtivo(-1);
        }
        break;
      case 'Tab':
        setAberto(false);
        break;
      default:
    }
  };

  const idOpcao = (indice) => `${id}-opcao-${indice}`;

  return (
    <Form.Group className="mb-3 position-relative" controlId={`${id}-campo`}>
      <Form.Label>{label}</Form.Label>
      <Form.Control
        ref={ref}
        type="text"
        role="combobox"
        autoComplete="off"
        placeholder={placeholder}
        aria-autocomplete="list"
        aria-expanded={listaVisivel}
        aria-controls={idLista}
        aria-activedescendant={listaVisivel && ativo >= 0 ? idOpcao(ativo) : undefined}
        aria-describedby={erro ? `${id}-erro ${id}-status` : `${id}-status`}
        aria-invalid={invalid}
        isInvalid={invalid}
        disabled={disabled}
        value={texto}
        onChange={digitar}
        onKeyDown={teclar}
        onBlur={() => setAberto(false)}
      />

      {erro && (
        <Form.Control.Feedback type="invalid" id={`${id}-erro`}>
          {erro}
        </Form.Control.Feedback>
      )}

      <ul
        id={idLista}
        role="listbox"
        aria-label={`Sugestões de ${label.toLowerCase()}`}
        className="list-group position-absolute w-100 z-3 shadow"
        hidden={!listaVisivel}
      >
        {opcoes.map((opcao, indice) => (
          <li
            key={opcao.id}
            id={idOpcao(indice)}
            role="option"
            aria-selected={indice === ativo}
            className={`list-group-item list-group-item-action${indice === ativo ? ' active' : ''}`}
            // mousedown evita o blur do campo antes do clique selecionar a opção.
            onMouseDown={(evento) => evento.preventDefault()}
            onClick={() => selecionar(opcao)}
          >
            {renderOpcao(opcao)}
          </li>
        ))}
      </ul>

      <div id={`${id}-status`} aria-live="polite" className="form-text">
        {status}
        {buscar && busca.isError && (
          <Button
            variant="link"
            size="sm"
            className="p-0 ms-1 align-baseline"
            onMouseDown={(evento) => evento.preventDefault()}
            onClick={() => busca.refetch()}
          >
            Tentar novamente
          </Button>
        )}
      </div>
    </Form.Group>
  );
}
