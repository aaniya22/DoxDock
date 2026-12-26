import { PDFDocument } from 'pdf-lib'

/** Returns 0-based page indices with the chosen range (1-based, inclusive) reversed. */
export function reversedOrder(total, { from = '', to = '' } = {}) {
  const start = String(from).trim() === '' ? 1 : Number(from)
  const end = String(to).trim() === '' ? total : Number(to)
  const valid = (n) => Number.isInteger(n) && n >= 1 && n <= total
  if (!valid(start) || !valid(end) || start > end) {
    throw new Error(`Enter a page range between 1 and ${total}.`)
  }

  const order = Array.from({ length: total }, (_, i) => i)
  const reversed = order.slice(start - 1, end).reverse()
  order.splice(start - 1, reversed.length, ...reversed)
  return order
}

export async function reversePdf(file, opts = {}, onProgress) {
  let source
  try {
    source = await PDFDocument.load(await file.arrayBuffer())
  } catch {
    throw new Error('Could not read this PDF. Encrypted PDFs are not supported.')
  }
  onProgress?.(0.3, 'Reversing pages…')

  const order = reversedOrder(source.getPageCount(), opts)
  const output = await PDFDocument.create()
  const pages = await output.copyPages(source, order)
  pages.forEach((page) => output.addPage(page))

  onProgress?.(0.8, 'Saving…')
  const bytes = await output.save()
  onProgress?.(1, 'Done')
  return new Blob([bytes], { type: 'application/pdf' })
}
