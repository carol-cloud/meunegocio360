import { useState } from 'react';
import Alert from 'react-bootstrap/Alert';
import Button from 'react-bootstrap/Button';
import Table from 'react-bootstrap/Table';
import { Link } from 'react-router';
import { formatarData, formatarDataHora } from '../../../shared/lib/datas.js';
import { formatarDocumento } from '../../../shared/lib/documentos.js';
import { formatarQuantidade } from '../../../shared/lib/money.js';
import { formatarReais } from '../../../shared/lib/moeda.js';
import { PERFIS } from '../../../shared/lib/perfis.js';
import { useAuth } from '../../auth/index.js';
import { TipoBadge } from '../../catalogo/index.js';
import { useEmpresa } from '../../empresa/index.js';
import { STATUS_VENDA } from '../schemas.js';
import CancelarVendaModal from './CancelarVendaModal.jsx';

const ACOES = Object.freeze({ VENDA_CONFIRMADA: 'Confirmada', VENDA_CANCELADA: 'Cancelada' });
const SEM_NOME = 'usuário não identificado';

function Dado({ termo, children }) {
  return (
    <div className="col-12 col-md-4 mb-3">
      <dt>{termo}</dt>
      <dd className="mb-0 text-break">{children}</dd>
    </div>
  );
}

// Venda confirmada ou cancelada, somente leitura (RF-FE-007). Datas e horas no fuso da empresa.
export default function VendaDetalhe({
  venda,
  onCancelarVenda,
  onCancelada,
  onRecarregar,
  onAcessoNegado,
}) {
  const { usuario } = useAuth();
  const { empresa } = useEmpresa();
  const [cancelando, setCancelando] = useState(false);

  const fuso = empresa?.fusoHorario;
  const confirmada = venda.status === STATUS_VENDA.CONFIRMADA;
  // O OPERADOR_COMERCIAL não acessa as contas a receber: vê só o resumo, sem link.
  const acessaContas = usuario?.perfil === PERFIS.ADMIN;

  return (
    <>
      {venda.status === STATUS_VENDA.CANCELADA && (
        <Alert variant="danger" role="status" className="text-break">
          Venda cancelada em {formatarDataHora(venda.canceladaEm, fuso)} por{' '}
          {venda.canceladaPor?.nome ?? SEM_NOME}. Motivo: {venda.motivoCancelamento}
        </Alert>
      )}

      <dl className="row mb-0">
        <Dado termo="Cliente">
          {venda.cliente.nome} ({formatarDocumento(venda.cliente.documento)})
        </Dado>
        <Dado termo="Data da venda">{formatarData(venda.dataVenda)}</Dado>
        <Dado termo="Observação">{venda.observacao || '—'}</Dado>
      </dl>

      <h2 className="h4">Itens</h2>
      <Table responsive className="align-middle">
        <caption className="visually-hidden">Itens da venda</caption>
        <thead>
          <tr>
            <th scope="col">Item</th>
            <th scope="col" className="text-end">
              Quantidade
            </th>
            <th scope="col" className="text-end">
              Preço unitário
            </th>
            <th scope="col" className="text-end">
              Total
            </th>
          </tr>
        </thead>
        <tbody>
          {venda.itens.map((item) => (
            <tr key={item.id}>
              <th scope="row" className="fw-normal">
                {item.nome} {item.codigo && <small>{item.codigo}</small>}{' '}
                <TipoBadge tipo={item.tipo} />
              </th>
              <td className="text-nowrap text-end">
                {formatarQuantidade(item.quantidade)} {item.unidade}
              </td>
              <td className="text-nowrap text-end">{formatarReais(item.precoUnitario)}</td>
              <td className="text-nowrap text-end">{formatarReais(item.total)}</td>
            </tr>
          ))}
        </tbody>
      </Table>
      <p className="fs-5 fw-semibold text-end">Total da venda: {formatarReais(venda.total)}</p>

      <h2 className="h4">Contas a receber geradas</h2>
      {venda.contasReceber.length === 0 ? (
        <p>Nenhuma conta a receber vinculada a esta venda.</p>
      ) : (
        <ul>
          {venda.contasReceber.map((conta) => {
            const texto =
              `Parcela ${conta.parcela} de ${conta.totalParcelas}: ` +
              `${formatarReais(conta.valor)}, vencimento em ${formatarData(conta.vencimento)}`;
            return (
              <li key={conta.id}>
                {acessaContas ? <Link to={`/contas-receber/${conta.id}`}>{texto}</Link> : texto}
              </li>
            );
          })}
        </ul>
      )}

      <h2 className="h4">Histórico</h2>
      <ol>
        {venda.historico.map((registro) => (
          <li key={`${registro.acao}-${registro.ocorridoEm}`} className="text-break">
            {ACOES[registro.acao] ?? 'Atualizada'} por {registro.usuario ?? SEM_NOME} em{' '}
            {formatarDataHora(registro.ocorridoEm, fuso)}
            {registro.detalhe && `: ${registro.detalhe}`}
          </li>
        ))}
      </ol>

      <div className="d-flex flex-wrap gap-2">
        <Button as={Link} to="/vendas" variant="outline-dark">
          Voltar para a lista
        </Button>
        {confirmada && (
          <Button variant="outline-danger" onClick={() => setCancelando(true)}>
            Cancelar venda
          </Button>
        )}
      </div>

      <CancelarVendaModal
        show={cancelando}
        onCancelarVenda={({ motivo }) => onCancelarVenda({ motivo, versao: venda.versao })}
        onFechar={() => setCancelando(false)}
        onRecarregar={onRecarregar}
        onAcessoNegado={onAcessoNegado}
        // Com a venda cancelada, o botão de origem deixou de existir: a página recebe o foco.
        onExited={() => !confirmada && onCancelada()}
      />
    </>
  );
}
