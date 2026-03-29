import { prepare, layout } from '@chenglou/pretext'
import { renderNav } from './main'

const ITEM_COUNT = 5_000
const FONT = '15px Inter'
const LINE_HEIGHT = 22
const ITEM_PADDING = 16 // 8px top + 8px bottom
const OVERSCAN = 4
const VIEWPORT_H = 600

const WORDS = [
  'pretext', 'measures', 'text', 'without', 'DOM', 'reflows', 'virtualized',
  'scroll', 'variable', 'height', 'layout', 'arithmetic', 'canvas', 'performance',
  'cached', 'font', 'metrics', 'unicode', 'emoji', 'bidirectional', 'efficient',
  'pure', 'math', 'segments', 'prepare', 'instant', 'resize', 'animation', 'jank',
  'thread', 'blocking', 'smooth', 'offscreen', 'batch', 'measure', 'reflow',
]
const NAMES = ['Alice', 'Bob', 'Carol', 'Dave', 'Eve', 'Frank', 'Grace', 'Hank']

function genText(i: number): string {
  const wordCount = 8 + ((i * 7 + 13) % 50)
  return Array.from({ length: wordCount }, (_, j) =>
    WORDS[(i * 1234 + j * 567) % WORDS.length]
  ).join(' ')
}

const items = Array.from({ length: ITEM_COUNT }, (_, i) => ({
  author: NAMES[i % NAMES.length],
  text: `Item ${i + 1}: ${genText(i)}`,
}))

let resizeObserver: ResizeObserver | null = null
let scrollAbort: AbortController | null = null

export function unmountVList() {
  resizeObserver?.disconnect()
  resizeObserver = null
  scrollAbort?.abort()
  scrollAbort = null
}

export function mountVList(container: HTMLElement) {
  unmountVList()

  container.innerHTML = `
    ${renderNav('vlist')}
    <header>
      <span class="tag">Virtualized List</span>
      <h1>Variable-Height Virtual Scroll</h1>
      <p>${ITEM_COUNT.toLocaleString()} items with different text lengths — heights pre-measured by pretext, zero DOM reflows during scroll.</p>
    </header>
    <div class="section">
      <div class="stats">
        <div class="stat"><div class="label">Total items</div><div class="value green">${ITEM_COUNT.toLocaleString()}</div></div>
        <div class="stat"><div class="label">prepare() time</div><div class="value pink" id="vl-prepare">—</div></div>
        <div class="stat"><div class="label">layout() time</div><div class="value orange" id="vl-layout">—</div></div>
        <div class="stat"><div class="label">DOM nodes now</div><div class="value blue" id="vl-visible">—</div></div>
      </div>
      <p style="color:var(--text-dim);font-size:0.82rem;margin-top:12px">
        All ${ITEM_COUNT.toLocaleString()} item heights are computed once via <code class="hl">prepare()</code> +
        <code class="hl">layout()</code> before the list renders.
        Scroll positions are derived from cached offsets — no DOM measurement on scroll.
      </p>
      <div id="vl-viewport" style="
        margin-top:16px;
        height:${VIEWPORT_H}px;
        overflow-y:scroll;
        background:var(--surface);
        border:1px solid var(--surface-2);
        border-radius:12px;
        position:relative;
      ">
        <div id="vl-scroller" style="position:relative;width:100%">
          <div id="vl-status" style="
            display:flex;align-items:center;justify-content:center;
            height:${VIEWPORT_H}px;color:var(--text-dim);font-size:0.9rem;
          ">Measuring ${ITEM_COUNT.toLocaleString()} items…</div>
        </div>
      </div>
    </div>
  `

  const viewport = document.getElementById('vl-viewport')!
  const scroller = document.getElementById('vl-scroller')!
  const vlPrepare = document.getElementById('vl-prepare')!
  const vlLayout = document.getElementById('vl-layout')!
  const vlVisible = document.getElementById('vl-visible')!

  let offsets: number[] = [] // offsets[i] = top of item i, offsets[n] = totalHeight
  let preparedItems: ReturnType<typeof prepare>[] = []
  let containerWidth = 0

  function computeOffsets(w: number) {
    const t0 = performance.now()
    offsets = new Array(items.length + 1)
    offsets[0] = 0
    for (let i = 0; i < items.length; i++) {
      const { height } = layout(preparedItems[i], w, LINE_HEIGHT)
      offsets[i + 1] = offsets[i] + height + ITEM_PADDING
    }
    vlLayout.textContent = (performance.now() - t0).toFixed(1) + 'ms'
    scroller.style.height = offsets[items.length] + 'px'
  }

  function findFirst(scrollTop: number): number {
    let lo = 0, hi = items.length - 1
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (offsets[mid + 1] <= scrollTop) lo = mid + 1
      else hi = mid
    }
    return lo
  }

  function render() {
    if (!offsets.length) return
    const scrollTop = viewport.scrollTop
    const first = Math.max(0, findFirst(scrollTop) - OVERSCAN)
    const last = Math.min(items.length - 1, findFirst(scrollTop + VIEWPORT_H) + OVERSCAN)

    const fragment = document.createDocumentFragment()
    for (let i = first; i <= last; i++) {
      const top = offsets[i]
      const height = offsets[i + 1] - offsets[i]
      const el = document.createElement('div')
      el.className = 'vl-item'
      el.style.cssText = `position:absolute;top:${top}px;left:0;right:0;height:${height}px;padding:8px 16px;border-bottom:1px solid var(--surface-2);box-sizing:border-box;`
      el.innerHTML = `
        <div style="font-size:0.72rem;color:var(--text-dim);font-weight:600;margin-bottom:4px;text-transform:uppercase;letter-spacing:0.04em">${items[i].author} · #${i + 1}</div>
        <div style="font-size:0.9rem;line-height:${LINE_HEIGHT}px;color:var(--text)">${items[i].text}</div>
      `
      fragment.appendChild(el)
    }

    // Preserve scroller height (set via style attribute) while replacing items
    scroller.querySelectorAll('.vl-item').forEach(el => el.remove())
    scroller.appendChild(fragment)

    vlVisible.textContent = String(last - first + 1)
  }

  scrollAbort = new AbortController()
  viewport.addEventListener('scroll', render, { passive: true, signal: scrollAbort.signal })

  resizeObserver = new ResizeObserver(() => {
    const w = viewport.clientWidth - 32
    if (preparedItems.length === items.length && w !== containerWidth) {
      containerWidth = w
      computeOffsets(w)
      render()
    }
  })
  resizeObserver.observe(viewport)

  document.fonts.ready.then(() => {
    containerWidth = viewport.clientWidth - 32

    const t0 = performance.now()
    preparedItems = items.map(item => prepare(item.text, FONT))
    vlPrepare.textContent = (performance.now() - t0).toFixed(0) + 'ms'

    computeOffsets(containerWidth)
    document.getElementById('vl-status')?.remove()
    render()
  })
}
