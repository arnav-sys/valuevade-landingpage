// TTF -> WOFF2 with no dependencies: node tools/ttf2woff2.js in.ttf out.woff2
// Uses the WOFF2 "null transform" for glyf/loca (allowed by the spec), so every table is copied as-is
// and the whole font is Brotli-compressed with Node's built-in zlib. Smaller than the TTF, valid for browsers.
const fs = require('fs');
const zlib = require('zlib');

const KNOWN = ['cmap', 'head', 'hhea', 'hmtx', 'maxp', 'name', 'OS/2', 'post', 'cvt ', 'fpgm', 'glyf', 'loca', 'prep', 'CFF ', 'VORG',
  'EBDT', 'EBLC', 'gasp', 'hdmx', 'kern', 'LTSH', 'PCLT', 'VDMX', 'vhea', 'vmtx', 'BASE', 'GDEF', 'GPOS', 'GSUB', 'EBSC', 'JSTF',
  'MATH', 'CBDT', 'CBLC', 'COLR', 'CPAL', 'SVG ', 'sbix', 'acnt', 'avar', 'bdat', 'bloc', 'bsln', 'cvar', 'fdsc', 'feat', 'fmtx',
  'fvar', 'gvar', 'hsty', 'just', 'lcar', 'mort', 'morx', 'opbd', 'prop', 'trak', 'Zapf', 'Silf', 'Glat', 'Gloc', 'Feat', 'Sill'];

function base128(n) {
  const out = [];
  do { out.unshift(n & 0x7f); n = Math.floor(n / 128); } while (n > 0);
  for (let i = 0; i < out.length - 1; i++) out[i] |= 0x80;
  return out;
}

const [inPath, outPath] = process.argv.slice(2);
if (!inPath || !outPath) { console.error('usage: node tools/ttf2woff2.js in.ttf out.woff2'); process.exit(1); }
const src = fs.readFileSync(inPath);
const flavor = src.readUInt32BE(0);
if (flavor !== 0x00010000 && flavor !== 0x74727565) throw new Error('Not a TrueType font');
const numTables = src.readUInt16BE(4);
const tables = [];
for (let i = 0; i < numTables; i++) {
  const o = 12 + i * 16;
  tables.push({ tag: src.toString('latin1', o, o + 4), offset: src.readUInt32BE(o + 8), length: src.readUInt32BE(o + 12) });
}
// Table order: by tag, with loca directly after glyf (as the reference encoder writes it).
tables.sort((a, b) => (a.tag < b.tag ? -1 : a.tag > b.tag ? 1 : 0));
const li = tables.findIndex(t => t.tag === 'loca');
if (li >= 0) {
  const loca = tables.splice(li, 1)[0];
  tables.splice(tables.findIndex(t => t.tag === 'glyf') + 1, 0, loca);
}

const dir = [];
for (const t of tables) {
  const k = KNOWN.indexOf(t.tag);
  const xform = t.tag === 'glyf' || t.tag === 'loca' ? 3 : 0; // 3 = null transform for glyf/loca, 0 = null for the rest
  dir.push((xform << 6) | (k >= 0 ? k : 63));
  if (k < 0) for (let i = 0; i < 4; i++) dir.push(t.tag.charCodeAt(i));
  dir.push(...base128(t.length));
}

const data = Buffer.concat(tables.map(t => src.subarray(t.offset, t.offset + t.length)));
const comp = zlib.brotliCompressSync(data, {
  params: {
    [zlib.constants.BROTLI_PARAM_MODE]: zlib.constants.BROTLI_MODE_FONT,
    [zlib.constants.BROTLI_PARAM_QUALITY]: 11,
    [zlib.constants.BROTLI_PARAM_LGWIN]: 24,
    [zlib.constants.BROTLI_PARAM_SIZE_HINT]: data.length
  }
});

const totalSfntSize = 12 + 16 * numTables + tables.reduce((s, t) => s + ((t.length + 3) & ~3), 0);
const body = 48 + dir.length + comp.length;
const length = body + ((4 - (body % 4)) % 4); // decoders expect the compressed block padded to 4 bytes
const out = Buffer.alloc(length);
out.writeUInt32BE(0x774f4632, 0); // 'wOF2'
out.writeUInt32BE(flavor, 4);
out.writeUInt32BE(length, 8);
out.writeUInt16BE(numTables, 12);
out.writeUInt16BE(0, 14);
out.writeUInt32BE(totalSfntSize, 16);
out.writeUInt32BE(comp.length, 20);
out.writeUInt16BE(1, 24); out.writeUInt16BE(0, 26); // version 1.0; meta and private blocks stay zero
Buffer.from(dir).copy(out, 48);
comp.copy(out, 48 + dir.length);
fs.writeFileSync(outPath, out);
console.log(`${inPath} (${src.length} bytes) -> ${outPath} (${out.length} bytes), ${numTables} tables`);
