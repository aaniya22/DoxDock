import { useState } from 'react'
import Dropzone from '../../components/Dropzone.jsx'
import Progress from '../../components/Progress.jsx'
import Note from '../../components/Note.jsx'
import DownloadButton from '../../components/DownloadButton.jsx'
import { useJob } from '../../hooks/useJob.js'
import { usePdfPageCount } from '../../hooks/usePdfPageCount.js'
import { baseName } from '../../lib/format.js'
import { reversePdf } from './helpers.js'

export default function ReversePdf() {
  const [file, setFile] = useState(null)
  const [range, setRange] = useState({ from: '', to: '' })
  const { running, progress, error, result, run, reset } = useJob()
  const { pageCount } = usePdfPageCount(file)

  const set = (key) => (e) => {
    setRange({ ...range, [key]: e.target.value })
    reset()
  }

  const go = () =>
    run((onProgress) =>
      reversePdf(file, range, onProgress).then((blob) => ({
        blob,
        filename: `${baseName(file.name)}-reversed.pdf`,
      })),
    )

  return (
    <div className="space-y-6">
      <Dropzone
        onFiles={(files) => { setFile(files[0]); setRange({ from: '', to: '' }); reset() }}
        accept="application/pdf,.pdf"
        multiple={false}
        label="Drop a PDF here or click to browse"
      />

      {file && (
        <>
          <p className="truncate text-sm font-medium">
            {file.name}
            {pageCount != null && ` · ${pageCount} page${pageCount === 1 ? '' : 's'}`}
          </p>
          <div className="card grid gap-4 p-4 sm:grid-cols-2">
            <label className="space-y-1">
              <span className="field-label">From page (optional)</span>
              <input className="field-input" type="number" min="1" max={pageCount ?? undefined} placeholder="First" value={range.from} onChange={set('from')} />
            </label>
            <label className="space-y-1">
              <span className="field-label">To page (optional)</span>
              <input className="field-input" type="number" min="1" max={pageCount ?? undefined} placeholder="Last" value={range.to} onChange={set('to')} />
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" className="btn-primary" onClick={go} disabled={running}>
              Reverse pages
            </button>
            {result && <DownloadButton result={result} />}
          </div>
        </>
      )}

      {running && progress && <Progress value={progress.value} message={progress.message} />}
      {error && <Note type="error" title="Could not reverse pages">{error}</Note>}
    </div>
  )
}
