import { readdirSync, statSync } from "fs";
import { join } from "path";

/** Recorre `dir` y junta archivos `.ts` / `.tsx`. */
export function walkSrcTs(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walkSrcTs(p, acc);
    else if (/\.(ts|tsx)$/.test(name)) acc.push(p);
  }
  return acc;
}
