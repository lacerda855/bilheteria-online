const express = require('express');
const { criarReserva } = require('../controllers/reservaController');

const router = express.Router();
router.post('/', criarReserva);
module.exports = router;
