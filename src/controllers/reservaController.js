const pool = require('../config/db');

async function criarReserva(req, res, next) {
  const { assento, comprador } = req.body || {};
  if (typeof assento !== 'string' || !assento.trim() || typeof comprador !== 'string' || !comprador.trim()) {
    return res.status(400).json({ erro: 'Informe assento e comprador como textos não vazios.' });
  }

  try {
    const resultado = await pool.query(
      'INSERT INTO reservas (assento, comprador) VALUES ($1, $2) RETURNING id, assento, comprador, criado_em',
      [assento.trim().toUpperCase(), comprador.trim()],
    );
    return res.status(201).json(resultado.rows[0]);
  } catch (error) {
    if (error.code === '23505' && error.constraint === 'reservas_assento_unique') {
      return res.status(409).json({ erro: 'Este assento já foi reservado.', assento: assento.trim().toUpperCase() });
    }
    return next(error);
  }
}

module.exports = { criarReserva };
