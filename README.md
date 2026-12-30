# bilheteria-online

API de reservas de ingressos construída com Node.js, Express e PostgreSQL.

## Requisitos

- Node.js 18 ou superior
- Docker Desktop com o mecanismo Linux em execução

## Como executar

```powershell
docker compose up -d
npm install
npm start
```

A API fica disponível em `http://localhost:3000`. Verifique o banco em `GET /health`.

Crie uma reserva enviando `POST /reservas` com JSON:

```json
{
  "assento": "A1",
  "comprador": "Ana"
}
```

Uma reserva criada retorna `201`; se o assento já estiver ocupado, retorna `409`.

## Teste de concorrência

Com a API e o PostgreSQL em execução e o assento `A1` ainda livre:

```powershell
npm run test:concorrencia
```
