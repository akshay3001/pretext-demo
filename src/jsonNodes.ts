import { renderNav } from './main'

// ─── Constants ───────────────────────────────────────────────────────────────

const NODE_W = 184
const NODE_H = 74
const FONT = 'Inter, system-ui, sans-serif'
const CANVAS_H = 520

// ─── Types ───────────────────────────────────────────────────────────────────

type NodeType = 'object' | 'array' | 'string' | 'number' | 'boolean'

interface GraphNode {
  id: string
  label: string   // JSON key
  type: NodeType
  value: string   // display value
  x: number
  y: number
  parentId: string | null
}

// ─── Colors ──────────────────────────────────────────────────────────────────

const COLORS: Record<NodeType, { bg: string; border: string; accent: string; text: string }> = {
  object:  { bg: '#18153a', border: '#6c63ff', accent: '#8b83ff', text: '#c4bfff' },
  array:   { bg: '#2a1228', border: '#f472b6', accent: '#f9a8d4', text: '#fbb6d4' },
  string:  { bg: '#0a2218', border: '#34d399', accent: '#6ee7b7', text: '#6ee7b7' },
  number:  { bg: '#0a1a2e', border: '#60a5fa', accent: '#93c5fd', text: '#93c5fd' },
  boolean: { bg: '#2a1608', border: '#fb923c', accent: '#fdba74', text: '#fdba74' },
}

// ─── Presets ─────────────────────────────────────────────────────────────────

const PRESET_1: GraphNode[] = [
  { id: 'root',      label: 'response',  type: 'object',  value: '{ status, user, settings }', x: 50,  y: 210, parentId: null     },
  { id: 'status',    label: 'status',    type: 'string',  value: '"active"',                   x: 310, y: 80,  parentId: 'root'   },
  { id: 'user',      label: 'user',      type: 'object',  value: '{ name, email, role }',      x: 310, y: 200, parentId: 'root'   },
  { id: 'settings',  label: 'settings',  type: 'object',  value: '{ theme, lang }',            x: 310, y: 360, parentId: 'root'   },
  { id: 'uname',     label: 'name',      type: 'string',  value: '"Alice Chen"',               x: 570, y: 120, parentId: 'user'   },
  { id: 'email',     label: 'email',     type: 'string',  value: '"alice@dev.io"',             x: 570, y: 220, parentId: 'user'   },
  { id: 'role',      label: 'role',      type: 'string',  value: '"admin"',                    x: 570, y: 320, parentId: 'user'   },
]

const PRESET_2: GraphNode[] = [
  { id: 'order',     label: 'order',     type: 'object',  value: '{ 5 keys }',                 x: 50,  y: 210, parentId: null      },
  { id: 'orderId',   label: 'orderId',   type: 'string',  value: '"ORD-2024-07"',              x: 310, y: 50,  parentId: 'order'   },
  { id: 'total',     label: 'total',     type: 'number',  value: '149.99',                     x: 310, y: 160, parentId: 'order'   },
  { id: 'customer',  label: 'customer',  type: 'object',  value: '{ name, address }',          x: 310, y: 280, parentId: 'order'   },
  { id: 'items',     label: 'items',     type: 'array',   value: '[ 2 products ]',             x: 310, y: 400, parentId: 'order'   },
  { id: 'cname',     label: 'name',      type: 'string',  value: '"Bob Smith"',                x: 570, y: 230, parentId: 'customer'},
  { id: 'caddr',     label: 'address',   type: 'string',  value: '"123 Main St, NY"',          x: 570, y: 340, parentId: 'customer'},
]

const PRESETS = [
  { name: 'User Profile API',   nodes: PRESET_1 },
  { name: 'E-Commerce Order',   nodes: PRESET_2 },
]

// ─── Module state ─────────────────────────────────────────────────────────────

let _cleanup: (() => void) | null = null

// ─── Public API ──────────────────────────────────────────────────────────────

export function mountJsonNodes(container: HTMLElement): () => void {
  let nodes: GraphNode[] = structuredClone(PRESETS[0].nodes)
  let selectedIds = new Set<string>()
  let activePreset = 0

  container.innerHTML = `
    ${renderNav('json-nodes')}
    <header>
      <span class="tag">Interactive</span>
      <h1>JSON Node Explorer</h1>
      <p>Visualize JSON object structure as interactive nodes with parent-child relationships.</p>
    </header>
    <div class="section">
      <div class="jn-toolbar">
        <div class="jn-group">
          <span class="jn-label">Preset</span>
          ${PRESETS.map((p, i) => `<button class="jn-btn${i === 0 ? ' active' : ''}" data-preset="${i}">${p.name}</button>`).join('')}
        </div>
        <div class="jn-sep"></div>
        <div class="jn-group">
          <span class="jn-label">Align</span>
          <div class="jn-icon-row">
            <button class="jn-icon-btn" data-align="left"     title="Align Left Edges">&#x25F0;&#x2190;</button>
            <button class="jn-icon-btn" data-align="center-h" title="Center Horizontally">&#x2194;</button>
            <button class="jn-icon-btn" data-align="right"    title="Align Right Edges">&#x2192;&#x25F3;</button>
            <button class="jn-icon-btn" data-align="top"      title="Align Top Edges">&#x25F0;&#x2191;</button>
            <button class="jn-icon-btn" data-align="center-v" title="Center Vertically">&#x2195;</button>
            <button class="jn-icon-btn" data-align="bottom"   title="Align Bottom Edges">&#x2193;&#x25F3;</button>
          </div>
        </div>
        <div class="jn-group">
          <span class="jn-label">Distribute</span>
          <div class="jn-icon-row">
            <button class="jn-icon-btn" data-align="dist-h" title="Distribute Horizontally">&#x21FF;</button>
            <button class="jn-icon-btn" data-align="dist-v" title="Distribute Vertically">&#x21A8;</button>
          </div>
        </div>
        <div class="jn-sep"></div>
        <button class="jn-btn" id="jn-reset">Reset Layout</button>
      </div>
      <div class="canvas-wrap" style="padding:0;overflow:hidden" id="jn-wrap">
        <canvas id="jn-canvas" style="display:block;border-radius:0 0 12px 12px"></canvas>
      </div>
      <p class="jn-hint">Click to select &nbsp;·&nbsp; Shift+click multi-select &nbsp;·&nbsp; Drag to move &nbsp;·&nbsp; Alignment applies to selection (or all)</p>
    </div>
  `

  const canvas = document.getElementById('jn-canvas') as HTMLCanvasElement
  const ctx = canvas.getContext('2d')!
  const wrap = document.getElementById('jn-wrap')!

  let dpr = 1
  let canvasW = 0

  function resize() {
    dpr = window.devicePixelRatio || 1
    canvasW = wrap.clientWidth
    canvas.style.width = canvasW + 'px'
    canvas.style.height = CANVAS_H + 'px'
    canvas.width = Math.round(canvasW * dpr)
    canvas.height = Math.round(CANVAS_H * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    render()
  }

  // ─── Render ────────────────────────────────────────────────────────────────

  function render() {
    ctx.clearRect(0, 0, canvasW, CANVAS_H)

    // Background
    ctx.fillStyle = '#0f0f13'
    ctx.fillRect(0, 0, canvasW, CANVAS_H)

    // Subtle grid
    ctx.strokeStyle = 'rgba(255,255,255,0.03)'
    ctx.lineWidth = 1
    const GRID = 32
    for (let x = 0; x < canvasW; x += GRID) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, CANVAS_H); ctx.stroke()
    }
    for (let y = 0; y < CANVAS_H; y += GRID) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvasW, y); ctx.stroke()
    }

    // Edges (behind nodes)
    for (const node of nodes) {
      if (!node.parentId) continue
      const parent = nodes.find(n => n.id === node.parentId)
      if (parent) drawEdge(ctx, parent, node)
    }

    // Nodes
    for (const node of nodes) {
      drawNode(ctx, node, selectedIds.has(node.id))
    }

    // Selection hint
    if (selectedIds.size > 0) {
      ctx.font = `500 11px ${FONT}`
      ctx.fillStyle = 'rgba(139,131,255,0.7)'
      ctx.fillText(`${selectedIds.size} node${selectedIds.size > 1 ? 's' : ''} selected`, 12, CANVAS_H - 12)
    }
  }

  // ─── Drag ──────────────────────────────────────────────────────────────────

  type DragState = { nodeIds: string[]; offsets: { dx: number; dy: number }[] }
  let drag: DragState | null = null

  function canvasXY(e: MouseEvent): { x: number; y: number } {
    const r = canvas.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }

  canvas.addEventListener('mousedown', e => {
    const { x, y } = canvasXY(e)
    const hit = nodeAt(x, y, nodes)
    if (hit) {
      if (e.shiftKey) {
        if (selectedIds.has(hit.id)) selectedIds.delete(hit.id)
        else selectedIds.add(hit.id)
      } else if (!selectedIds.has(hit.id)) {
        selectedIds = new Set([hit.id])
      }

      const ids = [...selectedIds]
      drag = {
        nodeIds: ids,
        offsets: ids.map(id => {
          const n = nodes.find(n => n.id === id)!
          return { dx: x - n.x, dy: y - n.y }
        }),
      }
      canvas.style.cursor = 'grabbing'
    } else {
      if (!e.shiftKey) selectedIds = new Set()
      drag = null
    }
    render()

  })

  canvas.addEventListener('mousemove', e => {
    const { x, y } = canvasXY(e)
    if (drag) {
      for (let i = 0; i < drag.nodeIds.length; i++) {
        const n = nodes.find(n => n.id === drag!.nodeIds[i])!
        n.x = Math.max(4, Math.min(canvasW - NODE_W - 4, x - drag.offsets[i].dx))
        n.y = Math.max(4, Math.min(CANVAS_H - NODE_H - 4, y - drag.offsets[i].dy))
      }
      render()
    } else {
      canvas.style.cursor = nodeAt(x, y, nodes) ? 'grab' : 'default'
    }
  })

  const stopDrag = () => {
    drag = null
    canvas.style.cursor = 'default'
  }
  canvas.addEventListener('mouseup', stopDrag)
  canvas.addEventListener('mouseleave', stopDrag)

  // ─── Toolbar ───────────────────────────────────────────────────────────────

  const toolbar = container.querySelector('.jn-toolbar')!
  toolbar.addEventListener('click', e => {
    const btn = (e.target as HTMLElement).closest('button') as HTMLButtonElement | null
    if (!btn) return

    if (btn.dataset.preset !== undefined) {
      activePreset = +btn.dataset.preset
      nodes = structuredClone(PRESETS[activePreset].nodes)
      selectedIds = new Set()
      toolbar.querySelectorAll<HTMLButtonElement>('[data-preset]').forEach(b => b.classList.remove('active'))
      btn.classList.add('active')
      render()
      return
    }

    if (btn.dataset.align) {
      applyAlign(btn.dataset.align)
      render()
      return
    }

    if (btn.id === 'jn-reset') {
      nodes = structuredClone(PRESETS[activePreset].nodes)
      selectedIds = new Set()
      render()
    }
  })

  function applyAlign(type: string) {
    const targets = selectedIds.size >= 2
      ? nodes.filter(n => selectedIds.has(n.id))
      : nodes
    if (targets.length < 2) return

    switch (type) {
      case 'left': {
        const v = Math.min(...targets.map(n => n.x))
        targets.forEach(n => { n.x = v })
        break
      }
      case 'right': {
        const v = Math.max(...targets.map(n => n.x + NODE_W))
        targets.forEach(n => { n.x = v - NODE_W })
        break
      }
      case 'top': {
        const v = Math.min(...targets.map(n => n.y))
        targets.forEach(n => { n.y = v })
        break
      }
      case 'bottom': {
        const v = Math.max(...targets.map(n => n.y + NODE_H))
        targets.forEach(n => { n.y = v - NODE_H })
        break
      }
      case 'center-h': {
        const avg = targets.reduce((s, n) => s + n.x + NODE_W / 2, 0) / targets.length
        targets.forEach(n => { n.x = avg - NODE_W / 2 })
        break
      }
      case 'center-v': {
        const avg = targets.reduce((s, n) => s + n.y + NODE_H / 2, 0) / targets.length
        targets.forEach(n => { n.y = avg - NODE_H / 2 })
        break
      }
      case 'dist-h': {
        const sorted = [...targets].sort((a, b) => a.x - b.x)
        const totalSpan = sorted[sorted.length - 1].x - sorted[0].x
        const step = totalSpan / (sorted.length - 1)
        sorted.forEach((n, i) => { n.x = sorted[0].x + i * step })
        break
      }
      case 'dist-v': {
        const sorted = [...targets].sort((a, b) => a.y - b.y)
        const totalSpan = sorted[sorted.length - 1].y - sorted[0].y
        const step = totalSpan / (sorted.length - 1)
        sorted.forEach((n, i) => { n.y = sorted[0].y + i * step })
        break
      }
    }
  }

  // ─── Lifecycle ─────────────────────────────────────────────────────────────

  let rafId = 0
  const onResize = () => { cancelAnimationFrame(rafId); rafId = requestAnimationFrame(resize) }
  window.addEventListener('resize', onResize)
  document.fonts.ready.then(resize)

  const cleanup = () => {
    window.removeEventListener('resize', onResize)
    cancelAnimationFrame(rafId)
  }
  _cleanup = cleanup
  return cleanup
}

export function unmountJsonNodes() {
  _cleanup?.()
  _cleanup = null
}

// ─── Drawing helpers ─────────────────────────────────────────────────────────

function nodeAt(mx: number, my: number, nodes: GraphNode[]): GraphNode | null {
  for (let i = nodes.length - 1; i >= 0; i--) {
    const n = nodes[i]
    if (mx >= n.x && mx <= n.x + NODE_W && my >= n.y && my <= n.y + NODE_H) return n
  }
  return null
}

function drawEdge(ctx: CanvasRenderingContext2D, from: GraphNode, to: GraphNode) {
  const x1 = from.x + NODE_W
  const y1 = from.y + NODE_H / 2
  const x2 = to.x
  const y2 = to.y + NODE_H / 2
  const cp = Math.max(40, Math.abs(x2 - x1) * 0.45)

  ctx.beginPath()
  ctx.moveTo(x1, y1)
  ctx.bezierCurveTo(x1 + cp, y1, x2 - cp, y2, x2, y2)
  ctx.strokeStyle = 'rgba(108,99,255,0.35)'
  ctx.lineWidth = 1.5
  ctx.setLineDash([])
  ctx.stroke()

  // Arrowhead at destination
  const angle = Math.atan2(y2 - (y1 + y2) / 2, x2 - (x1 + x2) / 2)
  const al = 9
  ctx.beginPath()
  ctx.moveTo(x2, y2)
  ctx.lineTo(x2 - al * Math.cos(angle - 0.45), y2 - al * Math.sin(angle - 0.45))
  ctx.lineTo(x2 - al * Math.cos(angle + 0.45), y2 - al * Math.sin(angle + 0.45))
  ctx.closePath()
  ctx.fillStyle = 'rgba(108,99,255,0.55)'
  ctx.fill()

  // Dot at source
  ctx.beginPath()
  ctx.arc(x1, y1, 3, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(108,99,255,0.4)'
  ctx.fill()

}

function drawNode(ctx: CanvasRenderingContext2D, node: GraphNode, selected: boolean) {
  const { x, y } = node
  const col = COLORS[node.type]
  const r = 10

  // Glow when selected
  if (selected) {
    ctx.shadowColor = col.border
    ctx.shadowBlur = 16
  }

  // Background fill
  ctx.beginPath()
  ctx.roundRect(x, y, NODE_W, NODE_H, r)
  ctx.fillStyle = col.bg
  ctx.fill()
  ctx.shadowBlur = 0

  // Border
  ctx.strokeStyle = selected ? '#ffffff' : col.border
  ctx.lineWidth = selected ? 2 : 1.5
  ctx.stroke()

  // Top accent bar
  ctx.beginPath()
  ctx.roundRect(x, y, NODE_W, 3, [r, r, 0, 0])
  ctx.fillStyle = col.border
  ctx.fill()

  // Type badge (top-right corner)
  ctx.font = `500 10px ${FONT}`
  const badgeLabel = node.type
  const bw = ctx.measureText(badgeLabel).width + 10
  ctx.fillStyle = col.border + '28'
  ctx.beginPath()
  ctx.roundRect(x + NODE_W - bw - 7, y + 9, bw, 15, 4)
  ctx.fill()
  ctx.fillStyle = col.accent
  ctx.textBaseline = 'middle'
  ctx.fillText(badgeLabel, x + NODE_W - bw - 2, y + 17)
  ctx.textBaseline = 'alphabetic'

  // Key label
  ctx.font = `600 13px ${FONT}`
  ctx.fillStyle = '#e8e6f0'
  const labelMaxW = NODE_W - bw - 22
  ctx.fillText(clip(ctx, node.label, labelMaxW), x + 12, y + 30)

  // Value
  ctx.font = `400 11px ${FONT}`
  ctx.fillStyle = col.text
  ctx.fillText(clip(ctx, node.value, NODE_W - 22), x + 12, y + 52)
}

function clip(ctx: CanvasRenderingContext2D, text: string, maxW: number): string {
  if (ctx.measureText(text).width <= maxW) return text
  let t = text
  while (t.length > 1 && ctx.measureText(t + '…').width > maxW) t = t.slice(0, -1)
  return t + '…'
}
