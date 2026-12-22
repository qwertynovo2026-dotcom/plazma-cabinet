import { jsPDF } from 'jspdf'
import { money, payer } from './model.mjs'

let font
export async function createPDF(invoice) {
  if (!font) {
    const fontUrl = (await import('dejavu-fonts-ttf/ttf/DejaVuSans.ttf?url')).default
    const resp = await fetch(fontUrl)
    if (!resp.ok) throw Error('Не загружен шрифт')
    const bytes = new Uint8Array(await resp.arrayBuffer())
    let raw = ''
    for (let i = 0; i < bytes.length; i += 8192)
      raw += String.fromCharCode(...bytes.subarray(i, i + 8192))
    font = btoa(raw)
  }
  return renderPDF(invoice, font)
}

export function renderPDF(invoice, font) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true, putOnlyUsedFonts: true })
  doc.addFileToVFS('DejaVuSans.ttf', font)
  doc.addFont('DejaVuSans.ttf', 'DejaVu', 'normal')
  doc.setFont('DejaVu', 'normal')
  const write = (text, x, y, size = 10, align = 'left') =>
    doc.setFontSize(size).text(String(text), x, y, { align })
  doc.setFillColor(5, 28, 54).rect(0, 0, 210, 29, 'F').setTextColor(255, 255, 255)
  write('Контур поставки', 14, 17, 17)
  write('УЧЕБНЫЙ СЧЁТ · НЕ ДЛЯ ОПЛАТЫ', 196, 17, 10, 'right')
  doc.setTextColor(5, 28, 54)
  write('Счёт ' + invoice.id, 14, 43, 17)
  write('Заявка № ' + invoice.orderId + (invoice.time ? '   /   ' + invoice.time : ''), 14, 52)
  write('Плательщик: ' + payer.name, 14, 64)
  write('ИНН ' + payer.inn + '    КПП ' + payer.kpp + '    ' + payer.address, 14, 71, 9)
  const lineHeight = 4
  const rowGap = 7
  const bottom = 265
  const totalsSpace = 10
  const continuationHeader = 30
  function tableHeader(top) {
    doc.setFillColor(232, 242, 252).rect(14, top - 6, 182, 10, 'F')
    write('Наименование', 17, top, 9)
    for (const [label, x] of [
      ['Кол-во', 126],
      ['Цена', 158],
      ['Сумма', 193],
    ])
      write(label, x, top, 9, 'right')
    return top + 12
  }
  function nextPage() {
    doc.addPage()
    write('Счёт ' + invoice.id, 14, 16, 12)
    write('Заявка № ' + invoice.orderId + ' · Учебный счёт', 196, 16, 9, 'right')
    return tableHeader(continuationHeader)
  }
  let y = tableHeader(84)
  invoice.items.forEach((item, index) => {
    const lines = doc.setFontSize(9).splitTextToSize(item.supplierName, 85)
    const reserve = rowGap + (index === invoice.items.length - 1 ? totalsSpace : 0)
    // Keep an ordinary row intact. Only a name taller than a page needs splitting.
    if (
      y + lines.length * lineHeight + reserve > bottom &&
      (index > 0 || lines.length * lineHeight + reserve <= bottom - continuationHeader - 12)
    ) {
      y = nextPage()
    }
    let offset = 0
    while (offset < lines.length) {
      const capacity = Math.floor((bottom - y - reserve) / lineHeight)
      const chunk = lines.slice(offset, offset + capacity)
      for (const [n, line] of chunk.entries()) write(line, 17, y + n * lineHeight, 9)
      if (offset === 0) {
        write(item.quantity + ' ' + item.unit, 126, y, 9, 'right')
        write(money(item.unitPriceKopecks), 158, y, 9, 'right')
        write(money(item.lineTotalKopecks), 193, y, 9, 'right')
      }
      offset += chunk.length
      y += chunk.length * lineHeight
      if (offset < lines.length) y = nextPage()
    }
    doc.setDrawColor(215, 224, 234).line(14, y, 196, y)
    y += rowGap
  })
  write('Позиций: ' + invoice.count + '     Единиц: ' + invoice.qty, 14, y + 6)
  write('Итого: ' + money(invoice.total), 196, y + 6, 14, 'right')
  const pageCount = doc.getNumberOfPages()
  for (let page = 1; page <= pageCount; page++) {
    doc.setPage(page)
    write('Демонстрационные данные. Платёжные реквизиты отсутствуют.', 14, 280, 9)
    write('Стр. ' + page + ' из ' + pageCount, 196, 280, 9, 'right')
  }
  return doc.output('blob')
}
