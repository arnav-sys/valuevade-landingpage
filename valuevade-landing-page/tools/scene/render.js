// Renders the hero scenery with tools/scene/scene.html in headless Chrome and saves it.
// node tools/scene/render.js w=960 h=600 ss=1 layer=all moss=0.55 expo=1 out=qa/scene-preview.png [webp=0.84]
// With webp=<quality> it also writes a .webp next to the .png (alpha kept for the front layer).
// Needs `node serve.js` running.
const { launch } = require('../../qa/_pw');
const fs = require('fs'), path = require('path');
const arg = (k, d) => { const a = process.argv.find(x => x.startsWith(k + '=')); return a ? a.slice(k.length + 1) : d; };
const q = ['w', 'h', 'ss', 'layer', 'moss', 'expo', 'dbg'].filter(k => arg(k)).map(k => k + '=' + arg(k)).join('&');
const out = path.resolve(arg('out', 'qa/scene-preview.png'));
const webp = arg('webp');

(async () => {
  const browser = await launch();
  const page = await browser.newPage({ viewport: { width: 400, height: 300 } });
  await page.goto('http://127.0.0.1:5191/tools/scene/scene.html?' + q);
  const t0 = Date.now();
  await page.waitForFunction(() => window.result || window.error, null, { timeout: 30 * 60 * 1000, polling: 500 });
  const err = await page.evaluate(() => window.error);
  if (err) { console.error('shader error:\n' + err); process.exit(1); }
  const png = await page.evaluate(() => window.result);
  fs.writeFileSync(out, Buffer.from(png.split(',')[1], 'base64'));
  console.log('saved', path.relative(process.cwd(), out), 'in', ((Date.now() - t0) / 1000).toFixed(1) + 's');
  if (webp) {
    const data = await page.evaluate(async ({ src, quality }) => {
      const img = new Image(); img.src = src; await img.decode();
      const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
      c.getContext('2d').drawImage(img, 0, 0);
      return c.toDataURL('image/webp', quality);
    }, { src: png, quality: Number(webp) });
    const wout = out.replace(/\.png$/, '.webp');
    fs.writeFileSync(wout, Buffer.from(data.split(',')[1], 'base64'));
    console.log('saved', path.relative(process.cwd(), wout), (fs.statSync(wout).size / 1024).toFixed(0) + ' KB');
  }
  await browser.close();
})();
