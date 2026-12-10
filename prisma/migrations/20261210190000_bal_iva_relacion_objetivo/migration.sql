-- Rango objetivo de la relación de Balance IVA. Una sola fila.

CREATE TABLE "bal_iva_relacion_objetivo" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "minimo_pct" INTEGER NOT NULL,
    "maximo_pct" INTEGER NOT NULL,

    CONSTRAINT "bal_iva_relacion_objetivo_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "bal_iva_relacion_objetivo_unica_chk" CHECK ("id" = 1),
    CONSTRAINT "bal_iva_relacion_objetivo_rango_chk" CHECK (
        "minimo_pct" BETWEEN -100 AND 100
        AND "maximo_pct" BETWEEN -100 AND 100
        AND "minimo_pct" <= "maximo_pct"
    )
);
