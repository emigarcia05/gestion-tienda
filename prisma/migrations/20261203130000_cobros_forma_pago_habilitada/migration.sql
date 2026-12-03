-- Forma de pago: se puede deshabilitar sin borrar cobros ni descuentos.
ALTER TABLE "cobros_forma_pago"
ADD COLUMN IF NOT EXISTS "habilitada" BOOLEAN NOT NULL DEFAULT TRUE;
