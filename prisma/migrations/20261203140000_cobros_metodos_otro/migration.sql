-- Método fijo del catálogo global. Si ya existe por nombre, no se duplica.
INSERT INTO "cobros_metodos" ("id", "nombre", "orden", "habilitada", "created_at", "updated_at")
VALUES ('cobros_metodo_otro', 'OTRO', 0, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("nombre") DO NOTHING;
