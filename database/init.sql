CREATE TABLE IF NOT EXISTS reservas (
  id BIGSERIAL PRIMARY KEY,
  assento VARCHAR(20) NOT NULL,
  comprador VARCHAR(120) NOT NULL,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT reservas_assento_unique UNIQUE (assento)
);
