-- Líneas de una marca. prod_lista puede apuntar a una; null = sin línea.

CREATE TABLE "prod_marcas_linea" (
    "id" TEXT NOT NULL,
    "id_marca" TEXT NOT NULL,
    "nombre" VARCHAR(120) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "prod_marcas_linea_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "prod_marcas_linea_marca_nombre_ux" ON "prod_marcas_linea"("id_marca", "nombre");

CREATE INDEX "prod_marcas_linea_id_marca_idx" ON "prod_marcas_linea"("id_marca");

ALTER TABLE "prod_marcas_linea" ADD CONSTRAINT "prod_marcas_linea_id_marca_fkey" FOREIGN KEY ("id_marca") REFERENCES "prod_marcas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "prod_lista" ADD COLUMN "id_marca_linea" TEXT;

CREATE INDEX "prod_lista_id_marca_linea_idx" ON "prod_lista"("id_marca_linea");

ALTER TABLE "prod_lista" ADD CONSTRAINT "prod_lista_id_marca_linea_fkey" FOREIGN KEY ("id_marca_linea") REFERENCES "prod_marcas_linea"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
