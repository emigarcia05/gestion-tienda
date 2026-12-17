-- Participación (%) de cada combinación forma × entidad × cuota en el PROM. de M.C. POND.
-- 0 = esa fila no pesa. El promedio divide por la suma de los %.

ALTER TABLE "margen_contribucion_desc" ADD COLUMN IF NOT EXISTS "participacion_pct" INTEGER NOT NULL DEFAULT 0;

ALTER TABLE "margen_contribucion_desc" DROP CONSTRAINT IF EXISTS "margen_contribucion_desc_part_chk";
ALTER TABLE "margen_contribucion_desc" ADD CONSTRAINT "margen_contribucion_desc_part_chk" CHECK ("participacion_pct" BETWEEN 0 AND 100);
