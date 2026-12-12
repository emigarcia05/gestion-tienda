-- Varias referencias de Px Competencia por comparación.
-- La elegida sigue en prod_comp.cod_tienda_px_ref + competencia_id_px_ref.
-- El precio no se copia. Borrar el producto, el competidor o la comparación borra la opción.

CREATE TABLE "prod_comp_px_ref" (
    "id" TEXT NOT NULL,
    "combinacion_id" TEXT NOT NULL,
    "cod_tienda" TEXT NOT NULL,
    "competencia_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "prod_comp_px_ref_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "prod_comp_px_ref_ux"
  ON "prod_comp_px_ref"("combinacion_id", "cod_tienda", "competencia_id");

CREATE INDEX "prod_comp_px_ref_cod_tienda_idx" ON "prod_comp_px_ref"("cod_tienda");
CREATE INDEX "prod_comp_px_ref_competencia_id_idx" ON "prod_comp_px_ref"("competencia_id");

ALTER TABLE "prod_comp_px_ref"
  ADD CONSTRAINT "prod_comp_px_ref_combinacion_id_fkey"
  FOREIGN KEY ("combinacion_id") REFERENCES "prod_comp"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "prod_comp_px_ref"
  ADD CONSTRAINT "prod_comp_px_ref_cod_tienda_fkey"
  FOREIGN KEY ("cod_tienda") REFERENCES "prod_lista"("cod_tienda")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "prod_comp_px_ref"
  ADD CONSTRAINT "prod_comp_px_ref_competencia_id_fkey"
  FOREIGN KEY ("competencia_id") REFERENCES "prod_competencia"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO "prod_comp_px_ref" ("id", "combinacion_id", "cod_tienda", "competencia_id")
SELECT gen_random_uuid()::text, "id", "cod_tienda_px_ref", "competencia_id_px_ref"
FROM "prod_comp"
WHERE "cod_tienda_px_ref" IS NOT NULL
  AND "competencia_id_px_ref" IS NOT NULL;
