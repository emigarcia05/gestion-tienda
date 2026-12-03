-- Método fijo del catálogo global. Si el id o el nombre ya existen, no se duplica.
-- ON CONFLICT (nombre) no alcanza: Postgres igual rechaza el id repetido.
INSERT INTO "cobros_metodos" ("id", "nombre", "orden", "habilitada", "created_at", "updated_at")
SELECT 'cobros_metodo_otro', 'OTRO', 0, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
WHERE NOT EXISTS (
  SELECT 1
  FROM "cobros_metodos"
  WHERE "id" = 'cobros_metodo_otro' OR "nombre" = 'OTRO'
);
