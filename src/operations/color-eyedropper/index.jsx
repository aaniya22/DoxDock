import { useEffect, useRef, useState } from 'react'
import Dropzone from '../../components/Dropzone.jsx'
import Note from '../../components/Note.jsx'
import Icon from '../../components/Icon.jsx'
import { decode, dimsOf, IMAGE_FORMATS_HINT } from '../../lib/imageCanvas.js'
import { addSwatch, describeColor, moveByKey, toPixel } from './helpers.js'

const ZOOM_PIXELS = 11
const LOUPE_SIZE = 110

function readPixel(canvas, x, y) {
  const [r, g, b] = canvas.getContext('2d').getImageData(x, y, 1, 1).data
  const left = (x / canvas.width) * 100
  const top = (y / canvas.height) * 100
  return { x, y, left, top, color: describeColor(r, g, b) }
}

export default function ColorEyedropper() {
  const [file, setFile] = useState(null)
  const [cursor, setCursor] = useState(null)
  const [picked, setPicked] = useState(null)
  const [swatches, setSwatches] = useState([])
  const [copied, setCopied] = useState(null)
  const [error, setError] = useState(null)
  const canvasRef = useRef(null)
  const loupeRef = useRef(null)

  useEffect(() => {
    if (!file) return
    let cancelled = false

    decode(file)
      .then((bitmap) => {
        const canvas = canvasRef.current
        if (!cancelled && canvas) {
          const { width, height } = dimsOf(bitmap)
          canvas.width = width
          canvas.height = height
          canvas.getContext('2d', { willReadFrequently: true }).drawImage(bitmap, 0, 0)
          const start = readPixel(canvas, Math.floor(width / 2), Math.floor(height / 2))
          setCursor(start)
          setPicked(start.color)
        }
        bitmap.close?.()
      })
      .catch(() => {
        if (!cancelled) setError('Could not read this image.')
      })

    return () => {
      cancelled = true
    }
  }, [file])

  useEffect(() => {
    if (!cursor) return
    const ctx = loupeRef.current.getContext('2d')
    const half = Math.floor(ZOOM_PIXELS / 2)
    const cell = LOUPE_SIZE / ZOOM_PIXELS
    ctx.imageSmoothingEnabled = false
    ctx.clearRect(0, 0, LOUPE_SIZE, LOUPE_SIZE)
    ctx.drawImage(canvasRef.current, cursor.x - half, cursor.y - half, ZOOM_PIXELS, ZOOM_PIXELS, 0, 0, LOUPE_SIZE, LOUPE_SIZE)
    ctx.strokeStyle = '#000'
    ctx.strokeRect(half * cell, half * cell, cell, cell)
    ctx.strokeStyle = '#fff'
    ctx.strokeRect(half * cell + 1, half * cell + 1, cell - 2, cell - 2)
  }, [cursor])

  const pickFile = (files) => {
    setFile(files[0] || null)
    setCursor(null)
    setPicked(null)
    setCopied(null)
    setError(null)
  }

  const pixelAt = (e) => {
    const canvas = canvasRef.current
    const { x, y } = toPixel(e.clientX, e.clientY, canvas.getBoundingClientRect(), canvas.width, canvas.height)
    return readPixel(canvas, x, y)
  }

  const save = (color) => {
    setPicked(color)
    setSwatches((list) => addSwatch(list, color))
    setCopied(null)
  }

  const onPointerMove = (e) => {
    if (cursor) setCursor(pixelAt(e))
  }

  const onClick = (e) => {
    if (!cursor) return
    const next = pixelAt(e)
    setCursor(next)
    save(next.color)
  }

  const onKeyDown = (e) => {
    if (!cursor) return
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      save(cursor.color)
      return
    }
    const canvas = canvasRef.current
    const point = moveByKey(cursor, e.key, e.shiftKey, canvas.width, canvas.height)
    if (!point) return
    e.preventDefault()
    const next = readPixel(canvas, point.x, point.y)
    setCursor(next)
    setPicked(next.color)
    setCopied(null)
  }

  const copy = async (value) => {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(value)
    } catch {
      setCopied(null)
    }
  }

  const loupeStyle = () => {
    const { left, top } = cursor
    return {
      left: `${left}%`,
      top: `${top}%`,
      transform: `translate(${left > 50 ? 'calc(-100% - 12px)' : '12px'}, ${top > 50 ? 'calc(-100% - 12px)' : '12px'})`,
    }
  }

  return (
    <div className="space-y-6">
      <Dropzone
        onFiles={pickFile}
        accept="image/*"
        multiple={false}
        label="Drop an image here or click to browse"
        hint={IMAGE_FORMATS_HINT}
        icon="image"
      />

      {error && <Note type="error" title="Could not open image">{error}</Note>}

      {file && !error && (
        <div className="card space-y-2 p-4">
          <p className="text-xs text-slate-400">
            Click to pick a colour. Keyboard: arrow keys move (Shift for 10px), Enter saves.
          </p>
          <div className="relative inline-block max-w-full">
            <canvas
              ref={canvasRef}
              tabIndex={0}
              role="application"
              aria-label="Image colour picker. Use arrow keys to move and Enter to save."
              className="block h-auto max-w-full cursor-crosshair focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
              onPointerMove={onPointerMove}
              onClick={onClick}
              onKeyDown={onKeyDown}
            />
            {cursor && (
              <div className="pointer-events-none absolute z-10" style={loupeStyle()}>
                <canvas ref={loupeRef} width={LOUPE_SIZE} height={LOUPE_SIZE} className="rounded border-2 border-white shadow-lg" />
                <p className="mt-1 rounded bg-slate-900 text-center text-xs text-white">{cursor.color.hex}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {picked && (
        <div className="card flex flex-wrap items-center gap-3 p-4" aria-live="polite">
          <div className="h-16 w-16 rounded border border-slate-300" style={{ backgroundColor: picked.hex }} />
          {[picked.hex, picked.rgb, picked.hsl].map((value) => (
            <button key={value} type="button" className="btn-secondary" onClick={() => copy(value)}>
              <Icon name="copy" className="h-4 w-4" />
              {copied === value ? 'Copied!' : value}
            </button>
          ))}
        </div>
      )}

      {swatches.length > 0 && (
        <div className="space-y-2">
          <h2 className="text-sm font-semibold">Saved swatches</h2>
          <div className="flex flex-wrap gap-2">
            {swatches.map((color) => (
              <button
                key={color.hex}
                type="button"
                title={color.hex}
                aria-label={`Show ${color.hex}`}
                className="h-10 w-10 rounded border border-slate-300 focus-visible:ring-2 focus-visible:ring-brand-500"
                style={{ backgroundColor: color.hex }}
                onClick={() => {
                  setPicked(color)
                  setCopied(null)
                }}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
