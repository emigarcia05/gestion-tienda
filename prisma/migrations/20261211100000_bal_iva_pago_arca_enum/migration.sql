-- Origen PAGO_ARCA y categoría de tesorería PAGO_ARCA.
-- Va solo: el valor nuevo de un enum no se puede usar en la misma transacción en que se agrega.
ALTER TYPE "OrigenBalIva" ADD VALUE IF NOT EXISTS 'PAGO_ARCA';
ALTER TYPE "CategoriaMovimientoTesoreria" ADD VALUE IF NOT EXISTS 'PAGO_ARCA';
