-- Calidad comercial de Análisis Cat. y la prioridad de la familia dentro de rubro + subrubro + calidad.

CREATE TABLE "prod_calidad" (
    "id" TEXT NOT NULL,
    "nombre" VARCHAR(80) NOT NULL,
    "orden" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "prod_calidad_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "prod_calidad_nombre_key" ON "prod_calidad"("nombre");

CREATE UNIQUE INDEX "prod_calidad_orden_key" ON "prod_calidad"("orden");

INSERT INTO "prod_calidad" ("id", "nombre", "orden", "created_at", "updated_at") VALUES
('ccalidadprimeralinea000001', 'PRIMERA LINEA', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('ccalidadintermediobueno0001', 'INTERMEDIO-BUENO', 2, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('ccalidadintermedio00000001', 'INTERMEDIO', 3, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('ccalidadintermedioecon00001', 'INTERMEDIO-ECONOMICO', 4, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('ccalidadeconomico000000001', 'ECONOMICO', 5, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

ALTER TABLE "prod_familias" ADD COLUMN "id_calidad" TEXT;
ALTER TABLE "prod_familias" ADD COLUMN "orden_prioridad" INTEGER;

CREATE INDEX "prod_familias_id_calidad_idx" ON "prod_familias"("id_calidad");

ALTER TABLE "prod_familias" ADD CONSTRAINT "prod_familias_id_calidad_fkey" FOREIGN KEY ("id_calidad") REFERENCES "prod_calidad"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
