-- Cx Mercadería: costo = % del precio de lista en rubros sin costo de compra.
-- Va solo: el valor nuevo de un enum no se puede usar en la misma transacción en que se agrega.
ALTER TYPE "bal_cx_mercaderia_origen_costo" ADD VALUE IF NOT EXISTS 'px_lista';
