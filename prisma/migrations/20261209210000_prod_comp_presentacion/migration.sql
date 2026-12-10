-- Presentaciones que se eligen en EDITAR COMBINACIÓN de Comp. Para Compra.
-- La fila de prod_comp (rubro + subrubro + calidad) no cambia.
CREATE TABLE "prod_comp_presentacion" (
  "id" TEXT NOT NULL,
  "combinacion_id" TEXT NOT NULL,
  "presentacion_id" TEXT NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "prod_comp_presentacion_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "prod_comp_presentacion_ux" ON "prod_comp_presentacion"("combinacion_id", "presentacion_id");
CREATE INDEX "prod_comp_presentacion_presentacion_idx" ON "prod_comp_presentacion"("presentacion_id");

ALTER TABLE "prod_comp_presentacion"
  ADD CONSTRAINT "prod_comp_presentacion_combinacion_id_fkey"
  FOREIGN KEY ("combinacion_id") REFERENCES "prod_comp"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "prod_comp_presentacion"
  ADD CONSTRAINT "prod_comp_presentacion_presentacion_id_fkey"
  FOREIGN KEY ("presentacion_id") REFERENCES "prod_presentaciones"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Las que ya tenían un ítem de compra quedan elegidas.
INSERT INTO "prod_comp_presentacion" ("id", "combinacion_id", "presentacion_id")
SELECT md5(item."combinacion_id" || ':' || item."presentacion_id"),
       item."combinacion_id",
       item."presentacion_id"
FROM "prod_comp_compra_item" AS item
WHERE item."presentacion_id" IS NOT NULL
GROUP BY item."combinacion_id", item."presentacion_id";
