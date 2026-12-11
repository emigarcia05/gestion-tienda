-- Origen PAGO_ARCA de IIBB y categoría de tesorería PAGO_IIBB.
-- Va solo: el valor nuevo de un enum no se puede usar en la misma transacción en que se agrega.
ALTER TYPE "OrigenBalIibb" ADD VALUE IF NOT EXISTS 'PAGO_ARCA';
ALTER TYPE "CategoriaMovimientoTesoreria" ADD VALUE IF NOT EXISTS 'PAGO_IIBB';
