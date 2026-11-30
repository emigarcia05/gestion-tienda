-- La familia es la combinación rubro + sub-rubro + marca + línea.
-- Sub-rubro y línea vacíos forman parte de la clave. Las filas manuales que queden se descartan.

ALTER TABLE "prod_familias" DROP CONSTRAINT IF EXISTS "prod_familias_familia_nombre_chk";

DROP INDEX IF EXISTS "prod_familias_familia_nombre_key";

ALTER TABLE "prod_familias" ALTER COLUMN "familia_nombre" TYPE VARCHAR(480);

DELETE FROM "prod_familias";

ALTER TABLE "prod_familias"
  ADD COLUMN "clave" VARCHAR(280) NOT NULL,
  ADD COLUMN "id_rubro" TEXT NOT NULL,
  ADD COLUMN "id_sub_rubro" TEXT,
  ADD COLUMN "id_marca" TEXT NOT NULL,
  ADD COLUMN "id_marca_linea" TEXT;

ALTER TABLE "prod_familias"
  ADD CONSTRAINT "prod_familias_id_rubro_fkey"
  FOREIGN KEY ("id_rubro") REFERENCES "prod_rubros"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "prod_familias"
  ADD CONSTRAINT "prod_familias_id_sub_rubro_fkey"
  FOREIGN KEY ("id_sub_rubro") REFERENCES "prod_sub_rubros"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "prod_familias"
  ADD CONSTRAINT "prod_familias_id_marca_fkey"
  FOREIGN KEY ("id_marca") REFERENCES "prod_marcas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "prod_familias"
  ADD CONSTRAINT "prod_familias_id_marca_linea_fkey"
  FOREIGN KEY ("id_marca_linea") REFERENCES "prod_marcas_linea"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE UNIQUE INDEX "prod_familias_clave_key" ON "prod_familias"("clave");

CREATE INDEX "prod_familias_id_rubro_idx" ON "prod_familias"("id_rubro");
CREATE INDEX "prod_familias_id_sub_rubro_idx" ON "prod_familias"("id_sub_rubro");
CREATE INDEX "prod_familias_id_marca_idx" ON "prod_familias"("id_marca");
CREATE INDEX "prod_familias_id_marca_linea_idx" ON "prod_familias"("id_marca_linea");

INSERT INTO "prod_familias" (
  "id", "clave", "familia_nombre", "id_rubro", "id_sub_rubro", "id_marca", "id_marca_linea", "created_at", "updated_at"
)
SELECT
  gen_random_uuid()::text,
  c."id_rubro" || '|' || coalesce(c."id_sub_rubro", '-') || '|' || c."id_marca" || '|' || coalesce(c."id_marca_linea", '-'),
  r."nombre" || ' · ' || coalesce(s."nombre", 'SIN SUB-RUBRO') || ' · ' || m."nombre" || ' · ' || coalesce(l."nombre", 'SIN LÍNEA'),
  c."id_rubro",
  c."id_sub_rubro",
  c."id_marca",
  c."id_marca_linea",
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
FROM (
  SELECT DISTINCT "id_rubro", "id_sub_rubro", "id_marca", "id_marca_linea"
  FROM "prod_lista"
  WHERE "id_rubro" IS NOT NULL AND "id_marca" IS NOT NULL
) AS c
JOIN "prod_rubros" AS r ON r."id" = c."id_rubro"
JOIN "prod_marcas" AS m ON m."id" = c."id_marca"
LEFT JOIN "prod_sub_rubros" AS s ON s."id" = c."id_sub_rubro"
LEFT JOIN "prod_marcas_linea" AS l ON l."id" = c."id_marca_linea"
WHERE (c."id_sub_rubro" IS NULL OR s."id_rubro" = c."id_rubro")
  AND (c."id_marca_linea" IS NULL OR l."id_marca" = c."id_marca");

UPDATE "prod_lista" AS p
SET "familia_id" = f."id"
FROM "prod_familias" AS f
WHERE p."id_rubro" IS NOT NULL
  AND p."id_marca" IS NOT NULL
  AND p."id_rubro" = f."id_rubro"
  AND p."id_marca" = f."id_marca"
  AND p."id_sub_rubro" IS NOT DISTINCT FROM f."id_sub_rubro"
  AND p."id_marca_linea" IS NOT DISTINCT FROM f."id_marca_linea";
