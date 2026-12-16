import Form from 'react-bootstrap/Form';
import { decimalDeMoeda, formatarMoeda, mascararMoeda } from '../lib/moeda.js';

// Campo de moeda em pt-BR (RNF-FE-28), usado com o Controller do React Hook Form. `value` é o
// texto digitado; onChange recebe o texto mascarado. Ao sair do campo, um preço válido é
// normalizado: "1.234,5" → "1.234,50".
export default function MoedaInput({ value, onChange, onBlur, ...props }) {
  const normalizar = () => {
    const { decimal } = decimalDeMoeda(value);
    if (decimal) onChange(formatarMoeda(decimal));
    onBlur?.();
  };

  return (
    <Form.Control
      type="text"
      inputMode="decimal"
      autoComplete="off"
      placeholder="0,00"
      {...props}
      value={value}
      onChange={(evento) => onChange(mascararMoeda(evento.target.value))}
      onBlur={normalizar}
    />
  );
}
