-- Marketing deja de ser un área. Quien solo tenía `marketing`
-- pasa a Ventas (`gestion-productos`).

UPDATE "usuarios"
SET "modulos_permitidos" = (
  SELECT COALESCE(array_agg(m ORDER BY ord), ARRAY[]::TEXT[])
  FROM (
    SELECT DISTINCT ON (m) m, ord
    FROM (
      SELECT x AS m, ordinality AS ord
      FROM unnest("modulos_permitidos") WITH ORDINALITY AS t(x, ordinality)
      WHERE x <> 'marketing'
    ) mapped
    ORDER BY m, ord
  ) uniq
)
WHERE 'marketing' = ANY ("modulos_permitidos");

UPDATE "usuarios"
SET "modulos_permitidos" = ARRAY['gestion-productos']::TEXT[]
WHERE "super_usuario" = false
  AND COALESCE(array_length("modulos_permitidos", 1), 0) = 0;

ALTER TABLE "usuarios"
  DROP CONSTRAINT IF EXISTS "usuarios_modulos_permitidos_check";

ALTER TABLE "usuarios"
  ADD CONSTRAINT "usuarios_modulos_permitidos_check"
  CHECK (
    "modulos_permitidos" <@ ARRAY[
      'gestion-productos',
      'finanzas',
      'area-finanzas'
    ]::TEXT[]
  );

DROP TABLE IF EXISTS "mkt_publi_obj";
DROP TABLE IF EXISTS "mkt_publi_redes";
DROP TABLE IF EXISTS "mkt_publi";
DROP TABLE IF EXISTS "mkt_publicaciones_ideas_detalle_redes";
DROP TABLE IF EXISTS "mkt_publi_ideas_detalle";
DROP TABLE IF EXISTS "mkt_publi_ideas_secciones";
DROP TABLE IF EXISTS "mkt_publi_tipo_redes";
DROP TABLE IF EXISTS "mkt_publi_tipo_contenido";
DROP TABLE IF EXISTS "mkt_contenido_drive_url";
DROP TABLE IF EXISTS "mkt_contenido_drive_tipo";
DROP TABLE IF EXISTS "mkt_colores_marca";

DROP TYPE IF EXISTS "MktPubliObjPeriodo";
DROP TYPE IF EXISTS "MktPubliObjEje";
