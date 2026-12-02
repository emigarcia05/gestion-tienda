-- El orden de Análisis Cat. sale de M.C. PONDERADO.
-- orden_prioridad queda solo para la prioridad estratégica, así que se limpian
-- los puestos que venían de subir y bajar.
UPDATE prod_familias
SET orden_prioridad = NULL
WHERE orden_prioridad IS NOT NULL;
