require('dotenv').config();

const api = process.env.API_URL || `http://localhost:${process.env.PORT || 3000}`;
const payloads = [
  { assento: 'A1', comprador: 'Ana' },
  { assento: 'A1', comprador: 'Beto' },
];

async function comprar(payload) {
  const resposta = await fetch(`${api}/reservas`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return { comprador: payload.comprador, status: resposta.status, corpo: await resposta.json() };
}

(async () => {
  const resultados = await Promise.all(payloads.map(comprar));
  for (const resultado of resultados) {
    console.log(`${resultado.comprador}: HTTP ${resultado.status}`, resultado.corpo);
  }
  const vencedores = resultados.filter((item) => item.status === 201).length;
  const conflitos = resultados.filter((item) => item.status === 409).length;
  if (vencedores !== 1 || conflitos !== 1) {
    console.error('Resultado inesperado. Confirme que a API e o PostgreSQL estão ativos e que A1 ainda não foi reservado.');
    process.exitCode = 1;
    return;
  }
  console.log('Concorrência validada: uma reserva criada e uma resposta 409.');
})().catch((error) => {
  console.error('Falha ao executar o cenário:', error.message);
  process.exitCode = 1;
});
