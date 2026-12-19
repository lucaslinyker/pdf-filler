import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist'
// O worker é empacotado pelo Vite como asset e carregado por URL (sem CDN).
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

GlobalWorkerOptions.workerSrc = workerUrl

export interface LoadedPdf {
  /** Largura/altura da página 1 em pontos (escala 1). */
  pageWidth: number
  pageHeight: number
  pageCount: number
  /** Renderiza uma página (índice a partir de 0) no canvas, na largura CSS pedida. Devolve `cancel`. */
  render: (canvas: HTMLCanvasElement, cssWidth: number, pageIndex?: number) => { promise: Promise<void>; cancel: () => void }
  destroy: () => void
}

/**
 * Abre um PDF a partir dos bytes (em memória — nenhuma URL é criada) e prepara
 * a renderização das páginas com pdf.js.
 */
export const loadPdf = async (bytes: Uint8Array): Promise<LoadedPdf> => {
  // pdf.js transfere o buffer ao worker; passamos uma cópia para preservar o original.
  const task = getDocument({ data: bytes.slice() })
  const doc = await task.promise
  const pages = await Promise.all(Array.from({ length: doc.numPages }, (_, i) => doc.getPage(i + 1)))
  const first = pages[0].getViewport({ scale: 1 })

  return {
    pageWidth: first.width,
    pageHeight: first.height,
    pageCount: pages.length,
    render: (canvas, cssWidth, pageIndex = 0) => {
      const page = pages[pageIndex]
      const base = page.getViewport({ scale: 1 })
      const scale = cssWidth / base.width
      const dpr = Math.min(window.devicePixelRatio || 1, 3)
      const viewport = page.getViewport({ scale: scale * dpr })
      canvas.width = Math.floor(viewport.width)
      canvas.height = Math.floor(viewport.height)
      canvas.style.width = `${cssWidth}px`
      canvas.style.height = `${(cssWidth * base.height) / base.width}px`
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('Canvas 2D indisponível')
      // `canvas` é exigido pelo pdf.js ≥ 5 e `canvasContext` pelo 4.x; passamos ambos.
      const params = { canvasContext: ctx, canvas, viewport } as unknown as Parameters<typeof page.render>[0]
      const renderTask = page.render(params)
      return { promise: renderTask.promise, cancel: () => renderTask.cancel() }
    },
    destroy: () => {
      void doc.destroy()
    },
  }
}
