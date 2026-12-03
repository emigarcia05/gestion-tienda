-- cobros_cuotas.numero admite 0. Null queda para filas viejas sin cantidad.

ALTER TABLE "cobros_cuotas" DROP CONSTRAINT IF EXISTS "cobros_cuotas_numero_chk";

ALTER TABLE "cobros_cuotas"
  ADD CONSTRAINT "cobros_cuotas_numero_chk"
  CHECK ("numero" IS NULL OR "numero" >= 0);
