import { useEffect, useRef, useState } from 'react'
import { IconDownload, IconMinus, IconPlus, IconPrinter, IconX } from '@tabler/icons-react'
import { money } from './model.mjs'
import './preview.css'

async function getBlob(invoice, signal) {
  if (!invoice.url) return (await import('./pdf.js')).createPDF(invoice)
  const response = await fetch(invoice.url, { signal })
  if (!response.ok) throw Error('PDF unavailable')
  return response.blob()
}

// Use a separate print document so neither the portal nor its toolbar goes to paper.
function printPages(frame, pages, title) {
  const doc = frame.contentDocument
  doc.title = title
  const style = doc.createElement('style')
  style.textContent =
    '@page{size:A4 portrait;margin:0}body{margin:0}canvas{width:100%;height:auto;max-height:100vh;object-fit:contain;display:block;break-inside:avoid}canvas+canvas{break-before:page}'
  doc.head.replaceChildren(style)
  doc.body.replaceChildren(
    ...pages.map((page) => {
      const copy = doc.createElement('canvas')
      copy.width = page.width
      copy.height = page.height
      copy.getContext('2d').drawImage(page, 0, 0)
      return copy
    }),
  )
  frame.contentWindow.print()
}

export default function InvoicePreview({ invoice, onClose }) {
  const dialog = useRef(null)
  const paper = useRef(null)
  const printer = useRef(null)
  const [zoom, setZoom] = useState(100)
  const [file, setFile] = useState('')
  const [error, setError] = useState(false)
  const [attempt, retry] = useState(0)
  const [printError, setPrintError] = useState(false)
  const title = 'Счёт ' + invoice.id
  useEffect(() => {
    const el = dialog.current
    el.showModal()
    return () => el.close()
  }, [])
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    const container = paper.current
    let task, url
    async function prepare() {
      const [blob, pdfjs, worker] = await Promise.all([
        getBlob(invoice, signal),
        import('pdfjs-dist/build/pdf.mjs'),
        import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
      ])
      const data = await blob.arrayBuffer()
      if (signal.aborted) return
      pdfjs.GlobalWorkerOptions.workerSrc = worker.default
      task = pdfjs.getDocument({ data, isEvalSupported: false, useSystemFonts: true })
      const pdf = await task.promise
      const pages = []
      for (let n = 1; n <= pdf.numPages; n++) {
        const page = await pdf.getPage(n)
        const viewport = page.getViewport({ scale: 3 })
        const canvas = document.createElement('canvas')
        canvas.width = Math.ceil(viewport.width)
        canvas.height = Math.ceil(viewport.height)
        canvas.setAttribute('role', 'img')
        const text = await page.getTextContent()
        canvas.setAttribute('aria-label', text.items.map((i) => i.str).join(' '))
        await page.render({ canvas, viewport }).promise
        if (signal.aborted) return
        pages.push(canvas)
      }
      container.replaceChildren(...pages)
      url = URL.createObjectURL(blob)
      setFile(url)
    }
    prepare().catch((err) => {
      if (!signal.aborted) {
        console.error(err)
        setError(true)
      }
    })
    return () => {
      controller.abort()
      task?.destroy()
      container.replaceChildren()
      if (url) URL.revokeObjectURL(url)
    }
  }, [invoice, attempt])
  function print() {
    try {
      printPages(printer.current, [...paper.current.children], title)
    } catch {
      setPrintError(true)
    }
  }
  return (
    <dialog
      className="invoice-preview"
      ref={dialog}
      aria-labelledby="preview-title"
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === dialog.current) onClose()
      }}
    >
      <div className="preview-layout">
        <header>
          <div>
            <h2 id="preview-title">Предпросмотр счёта</h2>
            <p>
              {invoice.id} · {invoice.archived ? 'Заменён' : invoice.paid ? 'Оплачен' : 'Не оплачен'}
            </p>
          </div>
          <div className="preview-zoom">
            <button
              className="icon-btn"
              aria-label="Уменьшить"
              disabled={!file || zoom <= 75}
              onClick={() => setZoom(zoom - 25)}
            >
              <IconMinus size={17} />
            </button>
            <button title="По ширине окна" aria-label="По ширине окна" onClick={() => setZoom(100)}>
              {zoom}%
            </button>
            <button
              className="icon-btn"
              aria-label="Увеличить"
              disabled={!file || zoom >= 300}
              onClick={() => setZoom(zoom + 25)}
            >
              <IconPlus size={17} />
            </button>
          </div>
          <button className="icon-btn" aria-label="Закрыть предпросмотр" onClick={onClose}>
            <IconX size={21} />
          </button>
        </header>
        <section className="preview-scroll" aria-label={title} tabIndex={0}>
          {!file &&
            (error ? (
              <div role="alert">
                Не удалось открыть PDF.
                <button
                  className="btn"
                  onClick={() => {
                    setError(false)
                    retry(attempt + 1)
                  }}
                >
                  Повторить
                </button>
              </div>
            ) : (
              <p role="status">Подготавливаем документ…</p>
            ))}
          <div className="preview-paper" ref={paper} style={{ width: zoom + '%' }} />
        </section>
        <footer>
          <div>
            <strong>{money(invoice.total)}</strong>
            <p>Учебный счёт · не для оплаты</p>
          </div>
          <button className="btn" disabled={!file} onClick={print}>
            <IconPrinter size={19} />
            Печать
          </button>
          <a
            className="btn primary"
            aria-disabled={!file}
            href={file || undefined}
            download={invoice.url ? 'invoice-demo.pdf' : invoice.id + '.pdf'}
          >
            <IconDownload size={19} />
            Скачать PDF
          </a>
          {printError && (
            <p role="alert">Печать в браузере недоступна. Скачайте PDF и распечатайте его из файла.</p>
          )}
        </footer>
        <iframe ref={printer} title="Версия для печати" aria-hidden="true" tabIndex={-1} />
      </div>
    </dialog>
  )
}
