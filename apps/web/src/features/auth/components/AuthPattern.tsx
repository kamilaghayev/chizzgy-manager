import chizzgyPatternRaw from '@/features/auth/assets/chizzgy-pattern.svg?raw'

type PathPiece = {
  d: string
  cx: number
  cy: number
  minX: number
  maxX: number
  minY: number
  maxY: number
}

/** Computes an approximate bounding box & centroid for an SVG path using its M/L/H/V/C/S/Q/T commands. */
function measurePath(d: string): PathPiece {
  const tokens = d.match(/[a-zA-Z]|[-+]?(?:\d*\.\d+|\d+)(?:[eE][-+]?\d+)?/g) ?? []
  let x = 0
  let y = 0
  let startX = 0
  let startY = 0
  let cmd = ''
  let i = 0
  let minX = Infinity
  let maxX = -Infinity
  let minY = Infinity
  let maxY = -Infinity

  const track = (px: number, py: number) => {
    if (px < minX) minX = px
    if (px > maxX) maxX = px
    if (py < minY) minY = py
    if (py > maxY) maxY = py
  }

  const nextNum = () => Number(tokens[i++])

  while (i < tokens.length) {
    if (/^[a-zA-Z]$/.test(tokens[i])) {
      cmd = tokens[i++]
      if (cmd === 'Z' || cmd === 'z') {
        x = startX
        y = startY
      }
      continue
    }
    switch (cmd) {
      case 'M':
        x = nextNum()
        y = nextNum()
        startX = x
        startY = y
        track(x, y)
        cmd = 'L'
        break
      case 'm':
        x += nextNum()
        y += nextNum()
        startX = x
        startY = y
        track(x, y)
        cmd = 'l'
        break
      case 'L':
      case 'T':
        x = nextNum()
        y = nextNum()
        track(x, y)
        break
      case 'l':
      case 't':
        x += nextNum()
        y += nextNum()
        track(x, y)
        break
      case 'H':
        x = nextNum()
        track(x, y)
        break
      case 'h':
        x += nextNum()
        track(x, y)
        break
      case 'V':
        y = nextNum()
        track(x, y)
        break
      case 'v':
        y += nextNum()
        track(x, y)
        break
      case 'C': {
        const x1 = nextNum(), y1 = nextNum(), x2 = nextNum(), y2 = nextNum()
        x = nextNum()
        y = nextNum()
        track(x1, y1)
        track(x2, y2)
        track(x, y)
        break
      }
      case 'c': {
        const dx1 = nextNum(), dy1 = nextNum(), dx2 = nextNum(), dy2 = nextNum()
        const dx = nextNum(), dy = nextNum()
        track(x + dx1, y + dy1)
        track(x + dx2, y + dy2)
        x += dx
        y += dy
        track(x, y)
        break
      }
      case 'S':
      case 'Q': {
        const x1 = nextNum(), y1 = nextNum()
        x = nextNum()
        y = nextNum()
        track(x1, y1)
        track(x, y)
        break
      }
      case 's':
      case 'q': {
        const dx1 = nextNum(), dy1 = nextNum(), dx = nextNum(), dy = nextNum()
        track(x + dx1, y + dy1)
        x += dx
        y += dy
        track(x, y)
        break
      }
      default:
        i++
        break
    }
  }

  if (!Number.isFinite(minX)) return { d, cx: 0, cy: 0, minX: 0, maxX: 0, minY: 0, maxY: 0 }
  return { d, cx: (minX + maxX) / 2, cy: (minY + maxY) / 2, minX, maxX, minY, maxY }
}

/** Deterministic PRNG (Mulberry32) so coloring looks organic yet stays consistent and flicker-free. */
function mulberry32(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Assigns one of 5 Chizzgy colors to each path so no two spatially adjacent pieces share a color. */
function buildColoredPieces(svgRaw: string): Array<{ d: string; colorIndex: number }> {
  const pieces = Array.from(svgRaw.matchAll(/\bd="([^"]+)"/g), (match) => measurePath(match[1]))
  const n = pieces.length
  const neighbors: number[][] = Array.from({ length: n }, () => [])
  const margin = 55

  for (let i = 0; i < n; i++) {
    const a = pieces[i]
    for (let j = i + 1; j < n; j++) {
      const b = pieces[j]
      const boxesClose =
        a.minX - margin <= b.maxX &&
        a.maxX + margin >= b.minX &&
        a.minY - margin <= b.maxY &&
        a.maxY + margin >= b.minY
      if (boxesClose) {
        neighbors[i].push(j)
        neighbors[j].push(i)
      }
    }
  }

  // Color higher-degree (most surrounded) pieces first for optimal non-clashing assignment.
  const rand = mulberry32(0x4348495a)
  const order = Array.from({ length: n }, (_, i) => i).sort(
    (a, b) => neighbors[b].length - neighbors[a].length || rand() - 0.5,
  )

  const colors = new Int8Array(n).fill(-1)
  const palette = [0, 1, 2, 3, 4]

  for (const idx of order) {
    const used = new Set<number>()
    for (const nb of neighbors[idx]) {
      if (colors[nb] !== -1) used.add(colors[nb])
    }
    const available = palette.filter((c) => !used.has(c))
    if (available.length > 0) {
      colors[idx] = available[Math.floor(rand() * available.length)]
    } else {
      // Fallback if a piece touches all 5 colors: pick the color whose nearest neighbor is farthest away.
      let bestColor = 0
      let bestDist = -1
      for (const c of palette) {
        let minDist = Infinity
        for (const nb of neighbors[idx]) {
          if (colors[nb] !== c) continue
          const dist = Math.hypot(pieces[idx].cx - pieces[nb].cx, pieces[idx].cy - pieces[nb].cy)
          if (dist < minDist) minDist = dist
        }
        if (minDist > bestDist) {
          bestDist = minDist
          bestColor = c
        }
      }
      colors[idx] = bestColor
    }
  }

  return pieces.map((piece, i) => ({ d: piece.d, colorIndex: colors[i] }))
}

const COLORED_PIECES = buildColoredPieces(chizzgyPatternRaw)

/** Chizzgy bottom background pattern feathered smoothly upward, with per-piece Chizzgy color hover glow. */
export function AuthPattern({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={className ? `auth-pattern-wrap ${className}` : 'auth-pattern-wrap'}>
      <svg
        viewBox="0 0 2299.43 1266.29"
        preserveAspectRatio="xMidYMax slice"
        className="auth-pattern-img"
      >
        {COLORED_PIECES.map((piece, index) => (
          <path
            key={index}
            d={piece.d}
            className={`auth-pattern-piece auth-pattern-piece--${piece.colorIndex}`}
          />
        ))}
      </svg>
    </div>
  )
}
