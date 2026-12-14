-- Una fila por marcación entera 0…300. Categoría y M.C. POND. PROM. se llenan al actualizar.
-- El % de venta con IVA queda en fin_ana_mc_formulas. SIN IVA es el complemento a 100.

CREATE TABLE "fin_ana_mc_marcacion" (
    "marcacion" INTEGER NOT NULL,
    "categoria" TEXT,
    "mc_pond_prom" DECIMAL(5,1),
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "fin_ana_mc_marcacion_pkey" PRIMARY KEY ("marcacion"),
    CONSTRAINT "fin_ana_mc_marcacion_rango_chk" CHECK ("marcacion" >= 0 AND "marcacion" <= 300)
);

INSERT INTO "fin_ana_mc_marcacion" ("marcacion")
SELECT generate_series(0, 300);

INSERT INTO "fin_ana_mc_formulas" ("id", "codigo", "etiqueta", "valor", "orden", "created_at", "updated_at")
VALUES (
    'fin_mc_form_participacion_con_iva',
    'PARTICIPACION_CON_IVA',
    'PARTICIPACION VTA CON IVA',
    50,
    40,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
)
ON CONFLICT ("codigo") DO NOTHING;
