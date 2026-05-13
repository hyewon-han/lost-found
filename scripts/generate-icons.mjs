import sharp from 'sharp'
import { readFileSync, mkdirSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

const __dir = dirname(fileURLToPath(import.meta.url))
const publicDir = join(__dir, '../public')

// 흰 배경 + 파란 돋보기 SVG
const makeSvg = (size) => {
  const pad = size * 0.18
  const cx = size * 0.44
  const cy = size * 0.44
  const r = size * 0.24
  const strokeW = size * 0.075
  const handleLen = size * 0.15
  const handleAngle = 45
  const rad = (handleAngle * Math.PI) / 180
  const x1 = cx + r * Math.cos(rad)
  const y1 = cy + r * Math.sin(rad)
  const x2 = x1 + handleLen * Math.cos(rad)
  const y2 = y1 + handleLen * Math.sin(rad)

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <rect width="${size}" height="${size}" rx="${size * 0.22}" fill="white"/>
  <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#2563eb" stroke-width="${strokeW}" stroke-linecap="round"/>
  <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#2563eb" stroke-width="${strokeW}" stroke-linecap="round"/>
</svg>`
}

for (const size of [192, 512]) {
  const svg = Buffer.from(makeSvg(size))
  await sharp(svg)
    .png()
    .toFile(join(publicDir, `icon-${size}.png`))
  console.log(`icon-${size}.png 생성 완료`)
}

// apple-touch-icon (180x180)
const svg180 = Buffer.from(makeSvg(180))
await sharp(svg180)
  .png()
  .toFile(join(publicDir, 'apple-touch-icon.png'))
console.log('apple-touch-icon.png 생성 완료')
