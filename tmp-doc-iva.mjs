import fs from "node:fs";
const p = "docs/BACKEND_GUIDELINES.md";
let s = fs.readFileSync(p, "utf8");
const q = "`accionEquilibrioRelacionIva`";
if (s.includes(q)) {
  console.log("already");
} else {
  const needle = "estadoObjetivoRelacionIva";
  const i = s.indexOf(needle);
  if (i < 0) throw new Error("missing");
  const insert =
    "estadoObjetivoRelacionIva` (`EXCESO IVA` debajo del mínimo, `FALTANTE IVA` encima, `EQUILIBRO` dentro). `accionEquilibrioRelacionIva`: mercadería con IVA 21 % para tocar el borde; debajo del mínimo factura ventas (sube el débito), encima del máximo compra (sube el crédito)";
  s = s.slice(0, i) + insert + s.slice(i + needle.length);
  fs.writeFileSync(p, s);
  console.log("ok");
}
