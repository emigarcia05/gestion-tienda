-- Catálogo de entidades: se puede deshabilitar sin borrar la fila.
ALTER TABLE "cobros_entidades"
ADD COLUMN IF NOT EXISTS "habilitada" BOOLEAN NOT NULL DEFAULT TRUE;
