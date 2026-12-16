// Datas de negócio: strings AAAA-MM-DD, sem hora. A aritmética usa Date.UTC, para que o fuso do
// processo nunca troque o dia. Strings nesse formato podem ser comparadas com < e >.

const formatadores = new Map();

function formatadorDoFuso(fusoHorario) {
  if (!formatadores.has(fusoHorario)) {
    formatadores.set(
      fusoHorario,
      new Intl.DateTimeFormat('en-US', {
        timeZone: fusoHorario,
        calendar: 'gregory',
        numberingSystem: 'latn',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }),
    );
  }
  return formatadores.get(fusoHorario);
}

const emPartes = (data) => data.split('-').map(Number);
const deUtc = (milissegundos) => new Date(milissegundos).toISOString().slice(0, 10);

// Data corrente no fuso da empresa (RF-BE-002, RN-05). `agora` vem do clock injetado.
export function hojeNoFuso(agora, fusoHorario) {
  const partes = Object.fromEntries(
    formatadorDoFuso(fusoHorario)
      .formatToParts(agora)
      .map(({ type, value }) => [type, value]),
  );
  return `${partes.year}-${partes.month}-${partes.day}`;
}

export function somarDias(data, dias) {
  const [ano, mes, dia] = emPartes(data);
  return deUtc(Date.UTC(ano, mes - 1, dia + dias));
}

// Mesmo dia do mês de destino; quando o dia não existe, usa o último dia (31/01 + 1 mês = 28/02).
export function somarMeses(data, meses) {
  const [ano, mes, dia] = emPartes(data);
  const ultimoDia = new Date(Date.UTC(ano, mes + meses, 0)).getUTCDate();
  return deUtc(Date.UTC(ano, mes - 1 + meses, Math.min(dia, ultimoDia)));
}
