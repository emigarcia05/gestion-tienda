-- Formato del PDF de presupuesto: clasico (una tabla) u opciones (cada ítem con sus formas de pago).
ALTER TABLE "vtas_comprobantes"
  ADD COLUMN "formato_presupuesto" VARCHAR(16) NOT NULL DEFAULT 'clasico';

ALTER TABLE "vtas_comprobantes"
  ADD CONSTRAINT "vtas_comprobantes_formato_presupuesto_chk"
  CHECK ("formato_presupuesto" IN ('clasico', 'opciones'));
