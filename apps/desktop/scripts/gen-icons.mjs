// Rasterize the icon SVGs into the packaging master PNGs.
//
// electron-builder can't ingest an SVG, so each platform icon needs a 1024x1024
// raster master:
// - `build/icon.png` from the brand vector `src/renderer/public/icons/icon.svg`
//   (also the app favicon); the Linux png set derives from it.
// - `build/icon.ico`, the Windows icon, drawn from the same vector once per size
//   so the small ones are not a shrunk bitmap.
// - `claude-extension/icon.png`, the same mark for the desktop extension.
// - `build/icon-mac.png` from `build/icon-mac.svg`, the macOS .icns master
//   (that SVG says why macOS has its own).
// Re-run this after changing either SVG:
//
//   npm run gen:icons --workspace apps/desktop
//
// No ImageMagick/rsvg/sharp on the toolchain, but Electron's Chromium is a
// dependency and its 2D canvas is a faithful SVG rasterizer with true alpha —
// so we render the SVG into a hidden window's <canvas> and read back the PNG
// bytes via toDataURL. `show:false` is enough: canvas 2D + toDataURL run in the
// renderer regardless of visibility (only capturePage() would need a paint).
import { app, BrowserWindow } from 'electron'
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const desktop = join(here, '..')
const ICONS = [
  { svg: join(desktop, 'src', 'renderer', 'public', 'icons', 'icon.svg'), out: join(desktop, 'build', 'icon.png') },
  { svg: join(desktop, 'build', 'icon-mac.svg'), out: join(desktop, 'build', 'icon-mac.png') },
  { svg: join(desktop, 'src', 'renderer', 'public', 'icons', 'icon.svg'), out: join(desktop, 'claude-extension', 'icon.png'), size: 512 },
]
const SIZE = 1024
const ICO_SIZES = [16, 20, 24, 32, 40, 48, 64, 128, 256]

app.whenReady().then(async () => {
  const win = new BrowserWindow({ show: false, width: SIZE, height: SIZE })
  await win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent('<meta charset="utf-8">'))
  for (const { svg: svgPath, out: outPath, size = SIZE } of ICONS) {
    writePng(outPath, await rasterize(win, readFileSync(svgPath, 'utf8'), size), size)
  }
  const master = readFileSync(ICONS[0].svg, 'utf8')
  const frames = []
  for (const size of ICO_SIZES) frames.push({ size, bytes: await rasterize(win, master, size) })
  const icoPath = join(desktop, 'build', 'icon.ico')
  writeFileSync(icoPath, ico(frames))
  console.log(`gen-icons: wrote ${icoPath} (${ICO_SIZES.join(', ')})`)
  app.quit()
}).catch((err) => {
  console.error('gen-icons failed:', err)
  app.exit(1)
})

async function rasterize(win, svg, size) {
  // Force the SVG's intrinsic size to the target so Chromium rasterizes the
  // vector AT full resolution (drawImage on an under-sized intrinsic would
  // upscale a small bitmap and blur). The viewBox keeps the geometry correct.
  const dataUrl = await win.webContents.executeJavaScript(`(async () => {
    const svg = ${JSON.stringify(svg)}
      .replace(/width="\\d+"/, 'width="${size}"')
      .replace(/height="\\d+"/, 'height="${size}"');
    const img = new Image();
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    await img.decode();
    const c = document.createElement('canvas');
    c.width = ${size}; c.height = ${size};
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, ${size}, ${size});
    ctx.drawImage(img, 0, 0, ${size}, ${size});
    return c.toDataURL('image/png');
  })()`)

  return Buffer.from(dataUrl.replace(/^data:image\/png;base64,/, ''), 'base64')
}

function writePng(outPath, bytes, size) {
  writeFileSync(outPath, bytes)
  console.log(`gen-icons: wrote ${outPath} (${size}x${size}, ${bytes.length} bytes)`)
}

// An .ico is a directory of images; Windows reads PNG entries as they are.
function ico(frames) {
  const header = Buffer.alloc(6 + 16 * frames.length)
  header.writeUInt16LE(1, 2)
  header.writeUInt16LE(frames.length, 4)
  let offset = header.length
  frames.forEach(({ size, bytes }, i) => {
    const at = 6 + 16 * i
    header.writeUInt8(size % 256, at)
    header.writeUInt8(size % 256, at + 1)
    header.writeUInt16LE(1, at + 4)
    header.writeUInt16LE(32, at + 6)
    header.writeUInt32LE(bytes.length, at + 8)
    header.writeUInt32LE(offset, at + 12)
    offset += bytes.length
  })
  return Buffer.concat([header, ...frames.map((f) => f.bytes)])
}
