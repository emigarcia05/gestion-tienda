-- Consulta de stock: la sucursal pide que reserven el saldo confirmado.
ALTER TYPE "notificacion_tipo" ADD VALUE IF NOT EXISTS 'stock_reservar';
