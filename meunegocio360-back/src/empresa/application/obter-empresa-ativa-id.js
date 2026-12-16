import { erroEmpresaNaoAtiva } from './erros.js';

// Igual a obterEmpresaAtivaId, mas devolve também o fuso horário, usado nas regras de data
// (RF-BE-007). Só expõe o que as outras features precisam.
export function makeObterEmpresaAtiva({ empresaRepository }) {
  return async function obterEmpresaAtiva(trx) {
    const empresa = await empresaRepository.buscarAtiva({ trx });
    if (!empresa) throw erroEmpresaNaoAtiva();
    return { id: empresa.id, fusoHorario: empresa.fusoHorario };
  };
}

// Função pública de empresa ativa (RNF-096): resolve o empresa_id no servidor para as demais
// features, que a recebem injetada pelo app.js. Sem empresa ativa, 422 COMPANY_NOT_ACTIVE.
export function makeObterEmpresaAtivaId({ empresaRepository }) {
  return async function obterEmpresaAtivaId(trx) {
    const empresa = await empresaRepository.buscarAtiva({ trx });
    if (!empresa) throw erroEmpresaNaoAtiva();
    return empresa.id;
  };
}
