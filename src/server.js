require('dotenv').config();
const express = require('express');
const crypto = require('crypto');
const pool = require('./config/db');
const reservaRoutes = require('./routes/reservaRoutes');

const app = express();
app.use((req, res, next) => {
  req.requestId = crypto.randomUUID();
  res.setHeader('X-Request-Id', req.requestId);
  next();
});
app.use(express.json());
app.get('/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: 'connected' });
  } catch (_error) {
    res.status(503).json({ status: 'error', database: 'disconnected' });
  }
});
app.use('/reservas', reservaRoutes);
app.use(async (error, req, res, _next) => {
  const status = Number.isInteger(error.status) && error.status >= 400 && error.status <= 599
    ? error.status
    : 500;
  // Use o caminho declarado pela rota quando disponível, sem query string.
  const routePath = req.route?.path ? `${req.baseUrl}${req.route.path}` : req.path;
  const errorCode = String(error.code || error.name || `HTTP_${status}`).slice(0, 80);
  const category = status >= 500 ? 'servidor' : 'requisicao';
  const fingerprint = crypto
    .createHash('sha256')
    .update(`${category}|${errorCode}|${req.method}|${routePath}`)
    .digest('hex');

  // Não grava corpo, query string, stack trace, tokens ou mensagem original.
  console.error(`[${req.requestId}] ${req.method} ${routePath} falhou (${status}, ${errorCode})`);
  try {
    const catalogo = await pool.query(
      `INSERT INTO erros_catalogo (codigo, fingerprint, categoria, resumo)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (fingerprint) DO UPDATE SET ultima_ocorrencia = NOW()
       RETURNING id`,
      [errorCode, fingerprint, category, `Falha ${errorCode} em ${req.method} ${routePath}`.slice(0, 240)],
    );
    await pool.query(
      `INSERT INTO erros_ocorrencias (erro_id, metodo, rota, status_http, request_id, ambiente, detalhes_tecnicos)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [catalogo.rows[0].id, req.method, routePath.slice(0, 200), status, req.requestId, process.env.NODE_ENV || 'development', errorCode],
    );
  } catch (loggingError) {
    console.error(`[${req.requestId}] Falha ao gravar erro no banco (${loggingError.code || loggingError.name})`);
  }

  return res.status(status).json({
    erro: status >= 500 ? 'Erro interno do servidor.' : 'Não foi possível processar a solicitação.',
    requestId: req.requestId,
  });
});

const port = Number(process.env.PORT || 3000);
const server = app.listen(port, () => console.log(`API de reservas disponível na porta ${port}`));

async function shutdown() {
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
