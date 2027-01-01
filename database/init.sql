CREATE TABLE IF NOT EXISTS reservas (
  id BIGSERIAL PRIMARY KEY,
  assento VARCHAR(20) NOT NULL,
  comprador VARCHAR(120) NOT NULL,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT reservas_assento_unique UNIQUE (assento)
);


-- Catálogo agregado: uma linha por tipo/fingerprint de erro recorrente.
CREATE TABLE IF NOT EXISTS erros_catalogo (
  id BIGSERIAL PRIMARY KEY,
  codigo VARCHAR(80) NOT NULL,
  fingerprint CHAR(64) NOT NULL UNIQUE,
  categoria VARCHAR(40) NOT NULL DEFAULT 'aplicacao',
  resumo VARCHAR(240) NOT NULL,
  primeira_ocorrencia TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ultima_ocorrencia TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  total_ocorrencias BIGINT NOT NULL DEFAULT 0 CHECK (total_ocorrencias >= 0),
  resolvido BOOLEAN NOT NULL DEFAULT FALSE,
  resolvido_em TIMESTAMPTZ,
  CHECK ((resolvido = FALSE AND resolvido_em IS NULL) OR (resolvido = TRUE AND resolvido_em IS NOT NULL))
);

-- Eventos individuais, sem corpo da requisição, tokens, senhas ou dados pessoais.
CREATE TABLE IF NOT EXISTS erros_ocorrencias (
  id BIGSERIAL PRIMARY KEY,
  erro_id BIGINT NOT NULL REFERENCES erros_catalogo(id) ON DELETE RESTRICT,
  ocorrido_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  metodo VARCHAR(10),
  rota VARCHAR(200),
  status_http SMALLINT CHECK (status_http BETWEEN 400 AND 599),
  request_id VARCHAR(80),
  ambiente VARCHAR(40),
  detalhes_tecnicos TEXT
);

CREATE INDEX IF NOT EXISTS erros_ocorrencias_erro_data_idx
  ON erros_ocorrencias (erro_id, ocorrido_em DESC);
CREATE INDEX IF NOT EXISTS erros_ocorrencias_data_idx
  ON erros_ocorrencias (ocorrido_em DESC);
CREATE INDEX IF NOT EXISTS erros_catalogo_ativos_idx
  ON erros_catalogo (ultima_ocorrencia DESC) WHERE resolvido = FALSE;

CREATE OR REPLACE FUNCTION atualizar_resumo_erro()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE erros_catalogo
  SET primeira_ocorrencia = LEAST(primeira_ocorrencia, NEW.ocorrido_em),
      ultima_ocorrencia = GREATEST(ultima_ocorrencia, NEW.ocorrido_em),
      total_ocorrencias = total_ocorrencias + 1
  WHERE id = NEW.erro_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS erros_ocorrencias_atualizar_resumo ON erros_ocorrencias;
CREATE TRIGGER erros_ocorrencias_atualizar_resumo
AFTER INSERT ON erros_ocorrencias
FOR EACH ROW EXECUTE FUNCTION atualizar_resumo_erro();
