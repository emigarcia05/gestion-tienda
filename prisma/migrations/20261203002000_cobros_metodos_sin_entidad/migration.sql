-- El método deja de pertenecer a una entidad. Queda un catálogo global con nombre único.
-- Si el mismo nombre estaba en varias entidades, se conserva una fila y los vínculos apuntan a esa.

UPDATE "cobros_metodos"
SET "nombre" = upper(trim("nombre"));

WITH ranked AS (
  SELECT
    "id",
    first_value("id") OVER (PARTITION BY "nombre" ORDER BY "orden", "id") AS conservar_id,
    row_number() OVER (PARTITION BY "nombre" ORDER BY "orden", "id") AS rn
  FROM "cobros_metodos"
)
DELETE FROM "cobros_cuota_vinculo_metodos" AS v
USING ranked AS d
WHERE v."metodo_id" = d."id"
  AND d.rn > 1
  AND EXISTS (
    SELECT 1
    FROM "cobros_cuota_vinculo_metodos" AS v2
    WHERE v2."cuota_id" = v."cuota_id"
      AND v2."pago_id" = v."pago_id"
      AND v2."entidad_id" = v."entidad_id"
      AND v2."metodo_id" = d.conservar_id
  );

WITH ranked AS (
  SELECT
    "id",
    first_value("id") OVER (PARTITION BY "nombre" ORDER BY "orden", "id") AS conservar_id,
    row_number() OVER (PARTITION BY "nombre" ORDER BY "orden", "id") AS rn
  FROM "cobros_metodos"
)
UPDATE "cobros_cuota_vinculo_metodos" AS v
SET "metodo_id" = d.conservar_id
FROM ranked AS d
WHERE v."metodo_id" = d."id"
  AND d.rn > 1
  AND v."metodo_id" <> d.conservar_id;

WITH ranked AS (
  SELECT
    "id",
    row_number() OVER (PARTITION BY "nombre" ORDER BY "orden", "id") AS rn
  FROM "cobros_metodos"
)
DELETE FROM "cobros_metodos" AS m
USING ranked AS d
WHERE m."id" = d."id"
  AND d.rn > 1;

ALTER TABLE "cobros_metodos" DROP CONSTRAINT IF EXISTS "cobros_metodos_entidad_id_fkey";

DROP INDEX IF EXISTS "cobros_metodos_entidad_nombre_key";
DROP INDEX IF EXISTS "cobros_metodos_entidad_id_idx";

ALTER TABLE "cobros_metodos" DROP COLUMN IF EXISTS "entidad_id";

CREATE UNIQUE INDEX IF NOT EXISTS "cobros_metodos_nombre_key" ON "cobros_metodos" ("nombre");
