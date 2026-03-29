import './style.css'
import { prepareWithSegments, layoutWithLines } from '@chenglou/pretext'
import { mountVList, unmountVList } from './vlist'
import { mountJsonNodes, unmountJsonNodes } from './jsonNodes'

const app = document.querySelector<HTMLDivElement>('#app')!

let cleanupHome: (() => void) | null = null

function router() {
  cleanupHome?.()
  cleanupHome = null
  unmountVList()
  unmountJsonNodes()

  if (location.hash === '#vlist') {
    mountVList(app)
  } else if (location.hash === '#json-nodes') {
    cleanupHome = mountJsonNodes(app)
  } else {
    cleanupHome = mountHome()
  }
}

window.addEventListener('hashchange', router)
router()

export function renderNav(active: string): string {
  return `
  <nav class="site-nav">
    <a href="#" class="nav-brand">@chenglou/pretext</a>
    <div class="nav-links">
      <a href="#"${active === 'home' ? ' class="nav-active"' : ''}>Demo</a>
      <a href="#vlist"${active === 'vlist' ? ' class="nav-active"' : ''}>Virtualized List</a>
      <a href="#json-nodes"${active === 'json-nodes' ? ' class="nav-active"' : ''}>JSON Explorer</a>
    </div>
  </nav>`
}

function setupCanvas(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, w: number, h: number) {
  const dpr = window.devicePixelRatio || 1
  canvas.style.width = w + 'px'
  canvas.style.height = h + 'px'
  canvas.width = w * dpr
  canvas.height = h * dpr
  ctx.scale(dpr, dpr)
}

function mountHome(): () => void {
  const chatMessages = [
    { from: 'alice', text: 'Hey! Have you tried the new pretext library?' },
    { from: 'bob', text: 'Not yet — what does it do?' },
    { from: 'alice', text: 'It measures and lays out multiline text without triggering DOM reflows. Pure arithmetic after the initial prepare() call!' },
    { from: 'bob', text: 'Wait, so you can measure text height without actually rendering it to the DOM? That sounds incredibly useful for virtualized lists.' },
    { from: 'alice', text: 'Exactly! And it supports all languages, emoji \u{1F680}\u{1F30D}\u{1F389}, and even mixed bidirectional text like English with \u{0645}\u{0631}\u{062D}\u{0628}\u{0627} Arabic.' },
    { from: 'bob', text: 'How fast is it?' },
    { from: 'alice', text: 'prepare() takes ~19ms for 500 texts. But layout() after that is ~0.09ms for the same batch. So once you prepare, re-layouts at different widths are essentially free.' },
    { from: 'bob', text: "That's wild. And it works with Canvas rendering too?" },
    { from: 'alice', text: "Yes! layoutWithLines() gives you individual line objects with text content and pixel widths. You can render them to Canvas, SVG, WebGL — whatever you want. No DOM needed at all." },
  ]

  const ALICE_BG = '#6c63ff'
  const ALICE_TEXT = '#ffffff'
  const BOB_BG = '#24243a'
  const BOB_TEXT = '#e8e6f0'
  const CANVAS_BG = '#13131b'
  const FONT_FAMILY = 'Inter'

  app.innerHTML = `
  ${renderNav('home')}

  <header>
    <span class="tag">@chenglou/pretext</span>
    <h1>Pretext Demo</h1>
    <p>DOM-free text measurement and layout. Measure heights, count lines, and render text to Canvas — all without a single reflow.</p>
  </header>

  <div class="section">
    <h2><span class="dot" style="background:var(--accent)"></span> Canvas Chat Bubbles</h2>
    <p style="color:var(--text-dim);margin-bottom:16px;font-size:0.92rem">
      Every bubble below is measured with <code class="hl">prepareWithSegments</code> + <code class="hl">layoutWithLines</code>, then drawn directly to a <code class="hl">&lt;canvas&gt;</code>. No DOM text elements exist.
    </p>
    <div class="controls">
      <div class="control-group">
        <label>Bubble Max Width</label>
        <input type="range" id="bubbleWidth" min="160" max="500" value="300">
        <span class="value-display" id="bubbleWidthVal">300px</span>
      </div>
      <div class="control-group">
        <label>Font Size</label>
        <input type="range" id="fontSize" min="12" max="28" value="15">
        <span class="value-display" id="fontSizeVal">15px</span>
      </div>
    </div>
    <div class="canvas-wrap">
      <canvas id="chatCanvas"></canvas>
    </div>
  </div>

  <div class="section">
    <h2><span class="dot" style="background:var(--green)"></span> Live Text Measurement</h2>
    <p style="color:var(--text-dim);margin-bottom:16px;font-size:0.92rem">
      Type anything below. Pretext instantly measures height and line count via <code class="hl">prepare</code> + <code class="hl">layout</code> — no hidden DOM element needed.
    </p>
    <div class="controls">
      <div class="control-group">
        <label>Container Width</label>
        <input type="range" id="containerWidth" min="100" max="800" value="400">
        <span class="value-display" id="containerWidthVal">400px</span>
      </div>
      <div class="control-group">
        <label>Line Height</label>
        <input type="range" id="lineHeight" min="16" max="48" value="24">
        <span class="value-display" id="lineHeightVal">24px</span>
      </div>
    </div>
    <textarea id="textInput">Pretext measures text without the DOM. It supports multiple languages, emoji 🎉🚀, and even very long words like supercalifragilisticexpialidocious that need to wrap gracefully.

Try resizing the container width slider above — the measurements update instantly because layout() is pure arithmetic after the initial prepare() call.</textarea>
    <div class="stats" id="stats">
      <div class="stat"><div class="label">Height</div><div class="value green" id="statHeight">—</div></div>
      <div class="stat"><div class="label">Lines</div><div class="value blue" id="statLines">—</div></div>
      <div class="stat"><div class="label">prepare() time</div><div class="value pink" id="statPrepare">—</div></div>
      <div class="stat"><div class="label">layout() time</div><div class="value orange" id="statLayout">—</div></div>
    </div>
    <div class="canvas-wrap" style="margin-top:16px">
      <canvas id="measureCanvas"></canvas>
    </div>
  </div>

  <div class="section">
    <h2><span class="dot" style="background:var(--pink)"></span> How Pretext Works</h2>
    <div class="how-it-works">
      <div class="how-card">
        <h3>1. prepare()</h3>
        <p>Analyzes text once — segments it by script, measures character widths using a hidden canvas probe, and caches the results. This is the only step that touches the browser's font engine.</p>
      </div>
      <div class="how-card">
        <h3>2. layout()</h3>
        <p>Pure arithmetic. Given a <code class="hl">maxWidth</code> and <code class="hl">lineHeight</code>, it walks the prepared segments and calculates where lines break — returning height and line count with zero DOM interaction.</p>
      </div>
      <div class="how-card">
        <h3>3. Re-layout is free</h3>
        <p>Once text is prepared, calling <code class="hl">layout()</code> at different widths costs ~0.09ms for 500 texts. This enables smooth resize, virtualization, and animation without jank.</p>
      </div>
    </div>
  </div>

  <div class="section">
    <h2><span class="dot" style="background:var(--orange)"></span> Why It Matters</h2>
    <div class="comparison">
      <div class="comparison-card">
        <h3 style="color:var(--text-dim)">DOM Measurement</h3>
        <div class="time" style="color:var(--pink)">~50ms+</div>
        <div class="detail">Create element, set text, read offsetHeight, remove. Triggers reflow each time. Blocks main thread.</div>
      </div>
      <div class="comparison-card">
        <h3 style="color:var(--text-dim)">Pretext layout()</h3>
        <div class="time" style="color:var(--green)">~0.09ms</div>
        <div class="detail">Pure math from cached measurements. No DOM, no reflow, no layout thrashing. 500x+ faster.</div>
      </div>
    </div>
  </div>
  `

  const chatCanvas = document.getElementById('chatCanvas') as HTMLCanvasElement
  const chatCtx = chatCanvas.getContext('2d')!
  const bubbleWidthSlider = document.getElementById('bubbleWidth') as HTMLInputElement
  const fontSizeSlider = document.getElementById('fontSize') as HTMLInputElement
  const bubbleWidthVal = document.getElementById('bubbleWidthVal')!
  const fontSizeVal = document.getElementById('fontSizeVal')!

  // Cache prepared chat data keyed on font string to avoid re-preparing when only width changes
  let cachedFont = ''
  let cachedPrepared: ReturnType<typeof prepareWithSegments>[] = []

  function renderChat() {
    const maxBubbleWidth = parseInt(bubbleWidthSlider.value)
    const fontSize = parseInt(fontSizeSlider.value)
    const lineHeight = Math.round(fontSize * 1.5)
    const font = `${fontSize}px ${FONT_FAMILY}`
    const padding = 14
    const bubbleGap = 10
    const canvasDisplayWidth = chatCanvas.parentElement!.clientWidth - 48

    if (font !== cachedFont) {
      cachedFont = font
      cachedPrepared = chatMessages.map(msg => prepareWithSegments(msg.text, font))
    }

    type BubbleInfo = {
      msg: typeof chatMessages[0]
      lines: { text: string; width: number }[]
      bubbleW: number
      bubbleH: number
    }
    const bubbles: BubbleInfo[] = []
    let totalHeight = padding

    for (let i = 0; i < chatMessages.length; i++) {
      const result = layoutWithLines(cachedPrepared[i], maxBubbleWidth - padding * 2, lineHeight)
      const lines = result.lines
      const textWidth = Math.max(...lines.map(l => l.width))
      const bubbleW = Math.min(maxBubbleWidth, textWidth + padding * 2 + 4)
      const bubbleH = result.height + padding * 2
      bubbles.push({ msg: chatMessages[i], lines, bubbleW, bubbleH })
      totalHeight += bubbleH + bubbleGap
    }

    setupCanvas(chatCanvas, chatCtx, canvasDisplayWidth, totalHeight)

    chatCtx.fillStyle = CANVAS_BG
    chatCtx.fillRect(0, 0, canvasDisplayWidth, totalHeight)

    let y = padding
    for (const { msg, lines, bubbleW, bubbleH } of bubbles) {
      const isAlice = msg.from === 'alice'
      const x = isAlice ? canvasDisplayWidth - bubbleW - padding : padding
      const bg = isAlice ? ALICE_BG : BOB_BG
      const textColor = isAlice ? ALICE_TEXT : BOB_TEXT

      chatCtx.fillStyle = bg
      chatCtx.beginPath()
      chatCtx.roundRect(x, y, bubbleW, bubbleH, 12)
      chatCtx.fill()

      chatCtx.fillStyle = isAlice ? 'rgba(255,255,255,0.5)' : 'rgba(255,255,255,0.25)'
      chatCtx.font = `600 ${fontSize - 3}px ${FONT_FAMILY}`
      chatCtx.fillText(isAlice ? 'Alice' : 'Bob', x + padding, y + padding + fontSize - 5)

      chatCtx.fillStyle = textColor
      chatCtx.font = font
      let lineY = y + padding + fontSize + lineHeight - 4
      for (const line of lines) {
        chatCtx.fillText(line.text, x + padding, lineY)
        lineY += lineHeight
      }

      y += bubbleH + bubbleGap
    }
  }

  bubbleWidthSlider.addEventListener('input', () => {
    bubbleWidthVal.textContent = bubbleWidthSlider.value + 'px'
    renderChat()
  })

  fontSizeSlider.addEventListener('input', () => {
    fontSizeVal.textContent = fontSizeSlider.value + 'px'
    renderChat()
  })

  const textInput = document.getElementById('textInput') as HTMLTextAreaElement
  const containerWidthSlider = document.getElementById('containerWidth') as HTMLInputElement
  const lineHeightSlider = document.getElementById('lineHeight') as HTMLInputElement
  const containerWidthVal = document.getElementById('containerWidthVal')!
  const lineHeightVal = document.getElementById('lineHeightVal')!
  const statHeight = document.getElementById('statHeight')!
  const statLines = document.getElementById('statLines')!
  const statPrepare = document.getElementById('statPrepare')!
  const statLayout = document.getElementById('statLayout')!
  const measureCanvas = document.getElementById('measureCanvas') as HTMLCanvasElement
  const measureCtx = measureCanvas.getContext('2d')!

  function renderMeasurement() {
    const containerWidth = parseInt(containerWidthSlider.value)
    const lineH = parseInt(lineHeightSlider.value)
    const text = textInput.value || ' '
    const font = `15px ${FONT_FAMILY}`

    const t0 = performance.now()
    const prepared = prepareWithSegments(text, font)
    const prepareTime = performance.now() - t0

    const t1 = performance.now()
    const result = layoutWithLines(prepared, containerWidth, lineH)
    const layoutTime = performance.now() - t1

    statHeight.textContent = Math.round(result.height) + 'px'
    statLines.textContent = String(result.lines.length)
    statPrepare.textContent = prepareTime.toFixed(2) + 'ms'
    statLayout.textContent = layoutTime.toFixed(3) + 'ms'

    const lines = result.lines
    const canvasDisplayWidth = measureCanvas.parentElement!.clientWidth - 48
    const canvasH = Math.max(result.height + 40, 60)

    setupCanvas(measureCanvas, measureCtx, canvasDisplayWidth, canvasH)

    measureCtx.fillStyle = CANVAS_BG
    measureCtx.fillRect(0, 0, canvasDisplayWidth, canvasH)

    measureCtx.strokeStyle = 'rgba(108, 99, 255, 0.3)'
    measureCtx.lineWidth = 1
    measureCtx.setLineDash([4, 4])
    measureCtx.strokeRect(16, 12, containerWidth, result.height + 16)
    measureCtx.setLineDash([])

    measureCtx.fillStyle = 'rgba(108, 99, 255, 0.6)'
    measureCtx.font = `11px ${FONT_FAMILY}`
    measureCtx.fillText(`${containerWidth}px`, 16 + containerWidth + 8, 24)

    measureCtx.fillStyle = '#e8e6f0'
    measureCtx.font = font
    let y = 20 + lineH * 0.7
    for (const line of lines) {
      measureCtx.fillText(line.text, 24, y)
      y += lineH
    }
  }

  containerWidthSlider.addEventListener('input', () => {
    containerWidthVal.textContent = containerWidthSlider.value + 'px'
    renderMeasurement()
  })

  lineHeightSlider.addEventListener('input', () => {
    lineHeightVal.textContent = lineHeightSlider.value + 'px'
    renderMeasurement()
  })

  textInput.addEventListener('input', renderMeasurement)

  document.fonts.ready.then(() => {
    renderChat()
    renderMeasurement()
  })

  let resizeRaf = 0
  const onResize = () => {
    cancelAnimationFrame(resizeRaf)
    resizeRaf = requestAnimationFrame(() => {
      renderChat()
      renderMeasurement()
    })
  }
  window.addEventListener('resize', onResize)

  return () => {
    window.removeEventListener('resize', onResize)
    cancelAnimationFrame(resizeRaf)
  }
}
