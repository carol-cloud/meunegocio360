import { toVendaResponse, toVendaResumoResponse } from './mappers.js';
import {
  cancelarVendaSchema,
  confirmarVendaSchema,
  editarVendaSchema,
  idParamSchema,
  listarVendasQuerySchema,
  vendaSchema,
} from './schemas.js';

// Controllers finos (RNF-BE-01): validam a entrada, chamam o caso de uso e devolvem o DTO.
export function makeVendaController({
  listarVendas,
  consultarVenda,
  criarVenda,
  editarVenda,
  excluirVenda,
  confirmarVenda,
  cancelarVenda,
}) {
  return {
    async listar(req, res) {
      const pagina = await listarVendas(listarVendasQuerySchema.parse(req.query));
      res.status(200).json({ ...pagina, content: pagina.content.map(toVendaResumoResponse) });
    },

    async consultar(req, res) {
      const { id } = idParamSchema.parse(req.params);
      res.status(200).json(toVendaResponse(await consultarVenda(id)));
    },

    async criar(req, res) {
      const venda = await criarVenda(vendaSchema.parse(req.body));
      res.status(201).location(`/api/v1/vendas/${venda.id}`).json(toVendaResponse(venda));
    },

    async editar(req, res) {
      const { id } = idParamSchema.parse(req.params);
      const venda = await editarVenda(id, editarVendaSchema.parse(req.body));
      res.status(200).json(toVendaResponse(venda));
    },

    async excluir(req, res) {
      const { id } = idParamSchema.parse(req.params);
      await excluirVenda(id);
      res.status(204).end();
    },

    async confirmar(req, res) {
      const { id } = idParamSchema.parse(req.params);
      const dados = confirmarVendaSchema.parse(req.body);
      const venda = await confirmarVenda(id, { ...dados, usuarioId: req.usuario.id });
      res.status(200).json(toVendaResponse(venda));
    },

    async cancelar(req, res) {
      const { id } = idParamSchema.parse(req.params);
      const dados = cancelarVendaSchema.parse(req.body);
      const venda = await cancelarVenda(id, { ...dados, usuarioId: req.usuario.id });
      res.status(200).json(toVendaResponse(venda));
    },
  };
}
