import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import zlib from 'node:zlib'
import fs from 'node:fs'
import path from 'node:path'

// Generates PWA PNG icons into dist at build time (keeps repo text-only).
function crc32(buf) {
  let table = crc32.t
  if (!table) { table = crc32.t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; table[n] = c } }
  let c = 0xffffffff
  for (const b of buf) c = table[(c ^ b) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length)
  const body = Buffer.concat([Buffer.from(type), data])
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body))
  return Buffer.concat([len, body, crc])
}
function iconPng(size) {
  const bg = [10, 20, 12], fg = [163, 230, 53], c = size / 2, u = size / 512
  const raw = Buffer.alloc(size * (size * 3 + 1))
  const bars = [[-190, 44, 190], [-135, 44, 260], [91, 44, 260], [146, 44, 190]]
  for (let y = 0; y < size; y++) {
    let o = y * (size * 3 + 1)
    for (let x = 0; x < size; x++) {
      const dx = (x - c) / u, dy = (y - c) / u
      let col = bg
      if (Math.abs(dy) < 28 && Math.abs(dx) < 170) col = fg
      for (const [bx, bw, bh] of bars) if (dx >= bx && dx < bx + bw && Math.abs(dy) < bh / 2) col = fg
      raw[o + 1 + x * 3] = col[0]; raw[o + 2 + x * 3] = col[1]; raw[o + 3 + x * 3] = col[2]
    }
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 2
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0)),
  ])
}
const pwaIcons = {
  name: 'stackfit-pwa-icons',
  closeBundle() {
    const dist = path.resolve('dist')
    for (const s of [192, 512]) {
      fs.writeFileSync(path.join(dist, `icon-${s}.png`), iconPng(s))
      fs.writeFileSync(path.join(dist, `icon-maskable-${s}.png`), iconPng(s))
    }
  },
}
export default defineConfig({ plugins: [react(), pwaIcons] })
