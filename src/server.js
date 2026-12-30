require('dotenv').config();
const express = require('express');
const pool = require('./config/db');
const reservaRoutes = require('./routes/reservaRoutes');

const app = express();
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
app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(500).json({ erro: 'Erro interno do servidor.' });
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
