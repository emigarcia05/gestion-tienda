/**
 * Prueba de conexión a Neon/PostgreSQL.
 * Ejecutar: npm run db:test
 */
import { query } from "../src/lib/db";
import { loadEnvArchivoRaiz } from "./loadEnv";

loadEnvArchivoRaiz();

async function main() {
  console.log("Probando conexión a la base de datos...");
  try {
    const { rows } = await query<{ now: string }>("SELECT NOW() AS now");
    const now = rows[0]?.now ?? "—";
    console.log("✓ Conexión exitosa.");
    console.log("  Servidor (NOW):", now);
    process.exit(0);
  } catch (err) {
    console.error("✗ Error de conexión:", err);
    process.exit(1);
  }
}

main();
