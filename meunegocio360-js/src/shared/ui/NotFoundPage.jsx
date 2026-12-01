import { Link } from 'react-router';

// Renderizada dentro do main do AppLayout (RF-FE-006: um único main por tela).
export default function NotFoundPage() {
  return (
    <div className="py-5 text-center">
      <title>Página não encontrada | MeuNegócio360</title>
      <h1>Página não encontrada</h1>
      <p className="text-body-secondary">O endereço acessado não existe.</p>
      <Link to="/">Ir para a página inicial</Link>
    </div>
  );
}
