const fs = require("fs");
const files = ["docs/FRONTEND_GUIDELINES.md", "docs/BACKEND_GUIDELINES.md"];
const needles = [
  "PTOS. VTA.",
  "FORMAS DE PAGO",
  "El gráfico 1 abre",
  "Debajo, el desglose (SIN DESGLOSE e IVA",
  "las dimensiones **IVA**",
  "Dimensiones:",
];
let out = "";
for (const file of files) {
  const text = fs.readFileSync(file, "utf8");
  for (const n of needles) {
    const i = text.indexOf(n);
    out += `${file} | ${n} @ ${i}\n`;
    if (i >= 0) out += text.slice(Math.max(0, i - 40), i + 220) + "\n\n";
  }
}
fs.writeFileSync("tmp-doc-slice.txt", out);
