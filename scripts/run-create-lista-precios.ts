/**
 * Crea la tabla lista_precios_proveedores en Neon (FK a proveedores, cod_ext por trigger, px_compra_final generado).
 * Ejecutar desde la raíz: npm run db:create-lista-precios
 */
import { readFileSync } from "fs";
import { join } from "path";
import { loadEnv } from "./loadEnv";

loadEnv();

const dbUrl = process.env.DATABASE_URL;
if (!dbUrl) {
  console.error("✗ DATABASE_URL no está definida. Configurá .env con tu connection string de Neon.");
  process.exit(1);
}
if (dbUrl.includes("tu-endpoint") || dbUrl.includes("usuario:password")) {
  console.error("✗ Reemplazá DATABASE_URL en .env por la connection string real de Neon.");
  process.exit(1);
}

async function main() {
  const { getClient } = await import("../src/lib/db");
  const sqlPath = join(__dirname, "create-lista-precios-proveedores.sql");
  const sql = readFileSync(sqlPath, "utf-8");
  const client = await getClient();
  try {
    await client.query(sql);
    console.log("✓ Tabla lista_precios_proveedores creada correctamente (FK a proveedores, cod_ext por trigger, px_compra_final generado).");
  } finally {
    client.release();
  }
  process.exit(0);
}

main().catch((err) => {
  console.error("✗ Error:", err);
  process.exit(1);
});
