// Review sheet: every *.svg in <dir> at 150px and 24px, then reference originals.
// Run from the repo root:
//   node docs/ingredient-icons/tools/sheet.mjs <dir> <ref1,ref2,...>
// Refs are filenames in public/icons/ingredients without ".svg". Writes <dir>/_check.png.
import sharp from "sharp";
import fs from "node:fs";

const dir = process.argv[2];
const refs = (process.argv[3] || "").split(",").filter(Boolean);
const mine = fs
  .readdirSync(dir)
  .filter((f) => f.endsWith(".svg"))
  .map((f) => `${dir}/${f}`);
const all = [...mine, ...refs.map((r) => `public/icons/ingredients/${r}.svg`)];
const cols = 6;
const cw = 170;
const ch = 200;

const render = (p, size) =>
  sharp(p, { density: Math.round(((72 * size) / 100) * 8) })
    .resize(size, size, { fit: "contain", background: "#fff" })
    .flatten({ background: "#fff" })
    .png()
    .toBuffer();

(async () => {
  const comp = [];
  for (const [i, p] of all.entries()) {
    const x = 10 + (i % cols) * cw;
    const y = 10 + Math.floor(i / cols) * ch;
    comp.push({ input: await render(p, 150), left: x, top: y });
    comp.push({ input: await render(p, 24), left: x + 63, top: y + 156 });
  }
  const rows = Math.ceil(all.length / cols);
  await sharp({
    create: { width: cols * cw + 20, height: rows * ch + 20, channels: 3, background: "#fff" },
  })
    .composite(comp)
    .png()
    .toFile(`${dir}/_check.png`);
})();
