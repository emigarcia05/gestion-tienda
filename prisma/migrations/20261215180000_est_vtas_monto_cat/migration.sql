-- Categorías de monto de venta (filtro MONTO VTA en Vtas, Ptos y Cobros).
-- [desde, hasta): el peso igual a hasta pertenece a la categoría que empieza ahí.

CREATE TABLE "est_vtas_monto_cat" (
    "id" TEXT NOT NULL,
    "nombre" VARCHAR(80) NOT NULL,
    "desde" INTEGER NOT NULL,
    "hasta" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "est_vtas_monto_cat_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "est_vtas_monto_cat_rango_check" CHECK ("desde" >= 0 AND "desde" < "hasta")
);

CREATE UNIQUE INDEX "est_vtas_monto_cat_nombre_key" ON "est_vtas_monto_cat"("nombre");

CREATE INDEX "est_vtas_monto_cat_desde_idx" ON "est_vtas_monto_cat"("desde");
