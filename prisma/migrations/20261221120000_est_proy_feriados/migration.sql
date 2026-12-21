-- Feriados de Proyecciones: medio día o cerrado.
-- Pisa el peso del día de semana al repartir el mes proyectado.

CREATE TYPE "AperturaFeriadoProyeccion" AS ENUM ('MEDIO_DIA', 'CERRADO');

CREATE TABLE "est_proy_feriados" (
    "id" TEXT NOT NULL,
    "fecha" DATE NOT NULL,
    "nombre" VARCHAR(80) NOT NULL,
    "apertura" "AperturaFeriadoProyeccion" NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "est_proy_feriados_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "est_proy_feriados_fecha_key" ON "est_proy_feriados"("fecha");
