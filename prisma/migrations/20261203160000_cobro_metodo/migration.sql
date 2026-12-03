-- Método elegido al cobrar. Null si la cuota no nombra métodos o el cobro es anterior.
ALTER TABLE "tesoreria_movimientos" ADD COLUMN IF NOT EXISTS "metodo_id" TEXT;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'tesoreria_movimientos_metodo_id_fkey'
  ) THEN
    ALTER TABLE "tesoreria_movimientos"
      ADD CONSTRAINT "tesoreria_movimientos_metodo_id_fkey"
      FOREIGN KEY ("metodo_id") REFERENCES "cobros_metodos"("id")
      ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS "tesoreria_movimientos_metodo_idx"
  ON "tesoreria_movimientos" ("metodo_id");

ALTER TABLE "clientes_cobros" ADD COLUMN IF NOT EXISTS "metodo_nombre" TEXT;
