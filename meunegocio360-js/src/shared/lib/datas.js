// Datas em pt-BR. Datas de negócio (AAAA-MM-DD) são tratadas como texto, sem Date, para não
// mudarem de dia com o fuso; instantes (ISO 8601 UTC, RNF-033) são exibidos no fuso da empresa.

const DATA_MINIMA = '1900-01-01';
const DATA_MAXIMA = '2999-12-31';

// Data existente e dentro da faixa aceita pelo backend (RF-BE-007).
export function ehDataValida(data) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data) || data < DATA_MINIMA || data > DATA_MAXIMA) return false;
  const instante = new Date(`${data}T00:00:00Z`);
  return !Number.isNaN(instante.getTime()) && instante.toISOString().startsWith(data);
}

// "2026-12-10" → "10/12/2026"; ausente → "—".
export function formatarData(data) {
  return data ? data.split('-').reverse().join('/') : '—';
}

// "2026-12-10T14:30:00Z" → "10/12/2026, 11:30" (America/Recife); ausente → "—".
export function formatarDataHora(instante, fuso) {
  if (!instante) return '—';
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: fuso,
  }).format(new Date(instante));
}

// Dia de hoje no fuso informado, como AAAA-MM-DD.
export function hojeNoFuso(fuso) {
  const partes = new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: fuso,
  }).formatToParts(new Date());
  const parte = (tipo) => partes.find(({ type }) => type === tipo).value;
  return `${parte('year')}-${parte('month')}-${parte('day')}`;
}
