import { useRef, useState } from 'react';
import Button from 'react-bootstrap/Button';
import Form from 'react-bootstrap/Form';
import { Controller, useFieldArray, useWatch } from 'react-hook-form';
import { decimalDeQuantidade, somarValores, totalDaLinha } from '../../../shared/lib/money.js';
import {
  decimalDeMoeda,
  formatarMoeda,
  formatarReais,
  mascararMoeda,
} from '../../../shared/lib/moeda.js';
import MoedaInput from '../../../shared/ui/MoedaInput.jsx';
import { ItemCatalogoSelect, TipoBadge } from '../../catalogo/index.js';
import { MAX_ITENS } from '../schemas.js';

// Total da linha a partir do texto digitado; null enquanto quantidade ou preço é inválido.
function totalDigitado({ quantidade, precoUnitario }) {
  const { decimal: q } = decimalDeQuantidade(quantidade);
  const { decimal: preco } = decimalDeMoeda(precoUnitario);
  return q && preco ? totalDaLinha(q, preco) : null;
}

// Itens do rascunho (RF-FE-007, "Tabela de itens"). Os totais são derivados dos valores do
// formulário, sem estado próprio. `totaisSalvos` ({ itens, total }) são os do servidor e prevalecem
// enquanto não há alteração pendente. Cada linha tem rótulos visíveis e vira cartão em 360 px.
export default function ItensVenda({ control, errors, totaisSalvos }) {
  const { fields, append, remove } = useFieldArray({ control, name: 'itens' });
  const valores = useWatch({ control, name: 'itens' }) ?? [];
  const seletorRef = useRef(null);
  // Nova key a cada item adicionado: o seletor volta vazio.
  const [adicoes, setAdicoes] = useState(0);

  const totais = totaisSalvos?.itens ?? valores.map(totalDigitado);
  const total = totaisSalvos?.total ?? somarValores(totais.filter((valor) => valor !== null));
  const cheio = fields.length >= MAX_ITENS;

  const adicionar = (item) => {
    if (!item) return;
    append(
      {
        itemCatalogoId: item.id,
        nome: item.nome,
        codigo: item.codigo,
        tipo: item.tipo,
        unidade: item.unidade,
        quantidade: '',
        precoUnitario: formatarMoeda(item.preco),
      },
      { shouldFocus: true, focusName: `itens.${fields.length}.quantidade` },
    );
    setAdicoes((atual) => atual + 1);
  };

  // O botão some com a linha: o foco vai para o seletor de itens, e não para o topo da página.
  const remover = (indice) => {
    remove(indice);
    seletorRef.current?.focus();
  };

  return (
    <section aria-labelledby="venda-itens-titulo" className="mb-4">
      <h2 className="h4" id="venda-itens-titulo">
        Itens
      </h2>

      {/* Enter na busca, sem sugestão ativa, não deve enviar o formulário. */}
      <div onKeyDown={(evento) => evento.key === 'Enter' && evento.preventDefault()}>
        <ItemCatalogoSelect
          key={adicoes}
          ref={seletorRef}
          label="Adicionar item"
          value={null}
          onChange={adicionar}
          disabled={cheio}
        />
      </div>
      {cheio && <p>A venda atingiu o limite de {MAX_ITENS} itens.</p>}

      {fields.length === 0 && <p>Nenhum item adicionado.</p>}

      <ul className="list-unstyled mb-3">
        {fields.map((linha, indice) => {
          const id = `venda-itens-${indice}`;
          const erros = errors?.[indice];
          const propsDeErro = (campo) => ({
            isInvalid: Boolean(erros?.[campo]),
            'aria-invalid': Boolean(erros?.[campo]),
            'aria-describedby': erros?.[campo] ? `${id}-${campo}-erro` : undefined,
          });
          const nomeOculto = <span className="visually-hidden"> de {linha.nome}</span>;

          return (
            <li key={linha.id} id={id} tabIndex={-1} className="border rounded p-3 mb-2">
              <div className="row g-2 align-items-start">
                <div className="col-12 col-lg-4">
                  <span className="form-label d-block">Item</span>
                  <span className="fw-semibold text-break">{linha.nome}</span>{' '}
                  {linha.codigo && <small className="text-break">{linha.codigo}</small>}{' '}
                  <TipoBadge tipo={linha.tipo} />
                  {erros?.itemCatalogoId && (
                    <div className="invalid-feedback d-block" role="alert">
                      {erros.itemCatalogoId.message}
                    </div>
                  )}
                </div>

                <Form.Group className="col-6 col-lg-2" controlId={`${id}-quantidade`}>
                  <Form.Label>
                    Quantidade{nomeOculto} ({linha.unidade})
                  </Form.Label>
                  <Controller
                    name={`itens.${indice}.quantidade`}
                    control={control}
                    render={({ field }) => (
                      <Form.Control
                        type="text"
                        inputMode="decimal"
                        autoComplete="off"
                        {...propsDeErro('quantidade')}
                        {...field}
                        onChange={(evento) => field.onChange(mascararMoeda(evento.target.value))}
                      />
                    )}
                  />
                  <Form.Control.Feedback type="invalid" id={`${id}-quantidade-erro`}>
                    {erros?.quantidade?.message}
                  </Form.Control.Feedback>
                </Form.Group>

                <Form.Group className="col-6 col-lg-2" controlId={`${id}-precoUnitario`}>
                  <Form.Label>Preço unitário{nomeOculto} (R$)</Form.Label>
                  <Controller
                    name={`itens.${indice}.precoUnitario`}
                    control={control}
                    render={({ field }) => (
                      <MoedaInput {...propsDeErro('precoUnitario')} {...field} />
                    )}
                  />
                  <Form.Control.Feedback type="invalid" id={`${id}-precoUnitario-erro`}>
                    {erros?.precoUnitario?.message}
                  </Form.Control.Feedback>
                </Form.Group>

                <div className="col-6 col-lg-2">
                  <span className="form-label d-block">Total</span>
                  <span className="text-break">{formatarReais(totais[indice])}</span>
                </div>

                <div className="col-6 col-lg-2 text-end align-self-center">
                  <Button
                    variant="outline-danger"
                    aria-label={`Remover ${linha.nome}`}
                    onClick={() => remover(indice)}
                  >
                    Remover
                  </Button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <p className="fs-5 fw-semibold text-end text-break mb-0" aria-live="polite">
        Total da venda: {formatarReais(total)}
      </p>
    </section>
  );
}
