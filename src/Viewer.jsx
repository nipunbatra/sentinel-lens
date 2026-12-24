import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  ArrowsLeftRight,
  Plus,
  Minus,
  CornersOut,
  CornersIn,
  Scan,
  CaretDown,
  CaretLeft,
  CaretRight,
  StackSimple,
  GridFour,
  Crosshair,
} from '@phosphor-icons/react'
import { ModelOptions, names } from './ModelPicker'
import { W, H, S } from './pixels'

const clamp = (v, l, h) => Math.min(h, Math.max(l, v))
const origin = { z: 1, x: 0, y: 0 }
export function raster(pixels, w, h) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  canvas.getContext('2d').putImageData(new ImageData(pixels, w, h), 0, 0)
  return canvas
}
export function Raster({ pixels, scale, style }) {
  const ref = useRef(null)
  useLayoutEffect(() => {
    const ctx = ref.current.getContext('2d')
    ctx.putImageData(new ImageData(pixels, W * scale, H * scale), 0, 0)
  }, [pixels, scale])
  return <canvas width={W * scale} height={H * scale} style={style} ref={ref} />
}
function Icon({ name, onClick, children, disabled }) {
  return (
    <button disabled={disabled} aria-label={name} title={name} onClick={onClick}>
      {children}
    </button>
  )
}
export default function Viewer({
  frame,
  site,
  model,
  comparison,
  left,
  setAgainst,
  openImagery,
  setModel,
  mode,
  prediction,
  reference,
  marking,
  onMark,
  onRetry,
  focus,
}) {
  const wrap = useRef(null),
    drag = useRef(null),
    touches = useRef(new Map())
  const [size, measure] = useState({ w: 1, h: 1 })
  const [view, set] = useState(origin)
  const [pos, split] = useState(48)
  const [full, expand] = useState(false)
  const [refState, setRef] = useState('loading')
  const active = prediction.pixels && left ? comparison : prediction
  const ready =
    !!prediction.pixels && (!left || !!comparison.pixels) && (!reference || refState === 'ready')
  const { w, h } = size
  const base = Math.max(w / W, h / H)
  const width = base * W * view.z,
    height = base * H * view.z
  const imageStyle = {
    width,
    height,
    transform:
      'translate3d(' + ((w - width) / 2 + view.x) + 'px,' + ((h - height) / 2 + view.y) + 'px,0)',
  }
  const bar =
    [500, 250, 100, 50, 20, 10].find((x) => (x * width) / (W * 10) < Math.min(122, w * 0.21)) || 10
  function confine(z, x, y) {
    const a = Math.max(0, (base * W * z - w) / 2),
      b = Math.max(0, (base * H * z - h) / 2)
    return { z, x: clamp(x, -a, a), y: clamp(y, -b, b) }
  }
  useLayoutEffect(() => {
    if (!focus) set(origin)
    if (focus && w > 1) {
      const { z, x, y } = focus
      set(confine(z, (0.5 - x) * W * base * z, (0.5 - y) * H * base * z))
      split(64)
    }
  }, [focus, w, h])
  function zoom(by, x = 0, y = 0) {
    const z = clamp(view.z * by, 1, 6)
    set(confine(z, x + ((view.x - x) * z) / view.z, y + ((view.y - y) * z) / view.z))
  }
  useLayoutEffect(() => {
    const el = wrap.current
    const update = () => {
      measure({ w: el.clientWidth, h: el.clientHeight })
    }
    const r = new ResizeObserver(update)
    r.observe(el)
    update()
    return () => r.disconnect()
  }, [])
  useEffect(() => {
    const key = (e) => {
      if (e.key === 'Escape') expand(false)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])
  useEffect(() => {
    if (!full) return
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = ''
    }
  }, [full])
  function point(e) {
    const rect = wrap.current.getBoundingClientRect()
    return [e.clientX - rect.left, e.clientY - rect.top]
  }
  function gap() {
    const [a, b] = touches.current.values()
    return Math.hypot(a[0] - b[0], a[1] - b[1])
  }
  function down(e) {
    if (e.target.closest('button,select,.mix') || e.button !== 0) return
    const [x, y] = point(e)
    if (marking && !ready) return
    if (marking) {
      onMark({ x: (x - w / 2 - view.x) / width + 0.5, y: (y - h / 2 - view.y) / height + 0.5 })
      return
    }
    e.currentTarget.setPointerCapture(e.pointerId)
    touches.current.set(e.pointerId, [x, y])
    if (touches.current.size > 1) {
      drag.current = { gap: gap(), view }
      return
    }
    const slide =
      ready && mode === 'split' && (Math.abs(x - (pos * w) / 100) < 28 || (view.z === 1 && !e.shiftKey))
    drag.current = { x, y, slide, view }
    if (slide) split(clamp((x * 100) / w, 0, 100))
  }
  function move(e) {
    const d = drag.current
    if (!d || !touches.current.has(e.pointerId)) return
    const [x, y] = point(e)
    touches.current.set(e.pointerId, [x, y])
    if (d.gap && touches.current.size >= 2) {
      set(confine(clamp((d.view.z * gap()) / d.gap, 1, 6), d.view.x, d.view.y))
    } else if (d.slide) split(clamp((x * 100) / w, 0, 100))
    else if (!d.gap) set(confine(view.z, d.view.x + x - d.x, d.view.y + y - d.y))
  }
  function up(e) {
    touches.current.delete(e.pointerId)
    drag.current = null
  }
  const short = (id) => (id === 'quick' ? 'QuickSRNet' : id === 'plus' ? 'ESRGAN x4+' : names[id])
  const label = comparison.pixels ? short(left) : 'Sentinel-2'
  return (
    <div
      ref={wrap}
      className={
        'viewer ' +
        (full ? 'expanded ' : '') +
        (marking ? 'marking' : view.z > 1 || mode !== 'split' ? 'pan' : 'slide')
      }
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onDoubleClick={(e) => {
        if (!e.target.closest('button,input,select') && !marking) {
          const [x, y] = point(e)
          zoom(view.z >= 3 ? 0.25 : 2, x - w / 2, y - h / 2)
        }
      }}
    >
      <div className={'layers ' + (ready ? mode : '')}>
        {prediction.pixels && <Raster pixels={prediction.pixels} scale={S} style={imageStyle} />}
        <div
          className="source"
          style={
            !ready
              ? {}
              : mode === 'split'
                ? { clipPath: 'inset(0 ' + (100 - pos) + '% 0 0)' }
                : mode === 'blend'
                  ? { opacity: pos / 100 }
                  : {}
          }
        >
          {left && comparison.pixels && (
            <Raster pixels={comparison.pixels} scale={S} style={imageStyle} />
          )}
          {frame && (!left || !comparison.pixels) && (!reference || refState !== 'ready') && (
            <Raster
              pixels={frame.pixels}
              scale={1}
              style={{ ...imageStyle, imageRendering: 'pixelated' }}
            />
          )}
          {reference && (
            <img
              src={'./reference/' + site.id + '.webp'}
              alt="2018 DigitalGlobe archive"
              onLoad={() => setRef('ready')}
              onError={() => setRef('error')}
              style={{ ...imageStyle, visibility: refState === 'ready' ? 'visible' : 'hidden' }}
            />
          )}
        </div>
      </div>
      {frame && (
        <div className="layer-tags">
          {reference ? (
            <span>
              <GridFour size={16} />
              {refState === 'ready' ? '2018 reference' : 'Sentinel-2'}
              <b>{refState === 'ready' ? '1 m' : '10 m'}</b>
            </span>
          ) : (
            <span className="tag-menu" title="Compare with Sentinel-2 or a second model">
              <GridFour size={16} />
              {label}
              <b>{comparison.pixels ? '4×' : '10 m'}</b>
              <CaretDown className="chevron" size={13} />
              <select
                aria-label="Compare against"
                value={left}
                onChange={(e) =>
                  ['open', 'world', 'xyz'].includes(e.target.value)
                    ? openImagery(e.target.value)
                    : setAgainst(e.target.value)
                }
              >
                <option value="">Sentinel-2 · 10 m</option>
                <optgroup label="Independent imagery">
                  <option value="world">World Imagery · Esri embed</option>
                  <option value="open">OpenAerialMap · XYZ</option>
                  <option value="xyz">Custom XYZ…</option>
                </optgroup>
                <ModelOptions exclude={model} />
              </select>
            </span>
          )}
          {ready && (
            <span className="sr-tag tag-menu" title="Change the prediction model">
              <StackSimple size={17} weight="bold" />
              {short(model)}
              <b>{mode === 'difference' ? '6× gain' : '4×'}</b>
              <CaretDown className="chevron" size={13} />
              <select
                aria-label="Right layer model"
                value={model}
                onChange={(e) => setModel(e.target.value)}
              >
                <ModelOptions />
              </select>
            </span>
          )}
        </div>
      )}
      {ready && mode === 'split' && (
        <div className="splitter" style={{ left: pos + '%' }}>
          <div
            className="knob"
            style={{
              transform:
                'translateX(' + clamp(0, 23 - (w * pos) / 100, (w * (100 - pos)) / 100 - 23) + 'px)',
            }}
          >
            <CaretLeft weight="bold" />
            <CaretRight weight="bold" />
          </div>
          <input
            aria-label="Comparison divider"
            type="range"
            min="0"
            max="100"
            value={Math.round(pos)}
            onChange={(e) => split(+e.target.value)}
          />
        </div>
      )}
      {ready && mode === 'blend' && (
        <label className="mix">
          <ArrowsLeftRight size={17} />
          Blend
          <input
            aria-label="Source opacity"
            type="range"
            value={Math.round(pos)}
            onChange={(e) => split(+e.target.value)}
          />
          {Math.round(pos)}%
        </label>
      )}
      <div className="tools">
        <Icon name="Zoom in" disabled={view.z >= 6} onClick={() => zoom(1.5)}>
          <Plus />
        </Icon>
        <Icon name="Zoom out" disabled={view.z <= 1} onClick={() => zoom(1 / 1.5)}>
          <Minus />
        </Icon>
        <Icon
          name="Reset view"
          onClick={() => {
            set(origin)
            split(50)
          }}
        >
          <Scan />
        </Icon>
      </div>
      <div className="expand">
        <Icon name={full ? 'Exit full screen' : 'Full screen'} onClick={() => expand(!full)}>
          {full ? <CornersIn /> : <CornersOut />}
        </Icon>
      </div>
      <div className="scalebar">
        <span style={{ width: (bar * width) / (W * 10) }} />
        {bar} m
      </div>
      {marking && (
        <div className="overlay-status">
          <Crosshair />
          Select a point on the image
        </div>
      )}
      {!marking && !ready && (
        <div className="overlay-status" role="status">
          {active.error ? (
            <button onClick={onRetry}>Inference failed · Retry</button>
          ) : reference && refState === 'error' ? (
            'Reference unavailable'
          ) : (
            <>
              <i />
              {left && prediction.pixels && short(left) + ' · '}
              {active.stage || (frame ? 'Opening image' : 'Loading scene')}…
            </>
          )}
        </div>
      )}
      <div className="attribution">{reference ? '© DigitalGlobe · OIN' : 'Copernicus Sentinel-2'}</div>
    </div>
  )
}
