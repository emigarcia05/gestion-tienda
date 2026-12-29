import dotenv from "dotenv";
import { existsSync, readFileSync } from "fs";
import { join } from "path";

/** Carga `.env` o, si falta, `.env.local` desde cwd. La primera coincidencia gana. */
export function loadEnv(): void {
  const root = process.cwd();
  for (const name of [".env", ".env.local"]) {
    const envPath = join(root, name);
    if (existsSync(envPath)) {
      const env = readFileSync(envPath, "utf-8");
      for (const line of env.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith("#")) continue;
        const m = trimmed.match(/^([^=]+)=(.*)$/);
        if (m) process.env[m[1].trim()] = m[2].trim().replace(/^["']|["']$/g, "");
      }
      return;
    }
  }
}

/** Carga `.env` de la raíz con dotenv: primero relativo al script, después cwd. */
export function loadEnvDotenv(): void {
  dotenv.config({ path: join(__dirname, "..", ".env") });
  dotenv.config({ path: join(process.cwd(), ".env") });
}

/** Carga solo `.env` de la raíz, línea a línea, sin `.env.local`. */
export function loadEnvArchivoRaiz(): void {
  const envPath = join(__dirname, "..", ".env");
  if (existsSync(envPath)) {
    const env = readFileSync(envPath, "utf-8");
    for (const line of env.split("\n")) {
      const m = line.match(/^([^#=]+)=(.*)$/);
      if (m) process.env[m[1].trim()] = m[2].trim().replace(/^["']|["']$/g, "");
    }
  }
}
