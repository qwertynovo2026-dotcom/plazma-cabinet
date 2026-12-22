import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import {
  catalog,
  initialState,
  mainId,
  scenarios,
  approve,
  enqueue,
  dateTime,
  record,
} from '../src/model.mjs'
import { renderPDF } from '../src/pdf.js'

const view = (s, mode = 'original') => catalog(mode, s).orders[0]
const draft = (patch) => ({ ...initialState(), edits: { 1: patch } })
test('История каждой заявки содержит день, месяц, год и время', () => {
  assert.equal(dateTime(new Date(2026, 1, 3, 7, 5)), '03.02.2026 07:05')
  const timestamp = /^\d{2}\.\d{2}\.\d{4} \d{2}:\d{2}$/
  for (const scenario in scenarios) {
    for (const order of catalog(scenario, initialState(scenario)).orders) {
      assert.ok(order.events.length)
      for (const event of order.events) assert.match(event.time, timestamp)
      if (order.id === '853891')
        assert.equal(new Set(order.events.map((e) => e.time.slice(0, 10))).size, 3)
    }
  }
  const s = draft({ quantity: 6 })
  const approved = view(approve(s, view(s)))
  assert.match(approved.events[0].time, timestamp)
  assert.equal(approved.events[0].time, approved.invoice.time)
  assert.match(view(record(s, mainId, 'Ожидаем полный подбор', '')).events[0].time, timestamp)
})
test('Предпросмотр исходного PDF и редакции показывает разные составы и итоги', async () => {
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs')
  const font = await readFile(
    new URL('../node_modules/dejavu-fonts-ttf/ttf/DejaVuSans.ttf', import.meta.url),
    'base64',
  )
  const s = draft({ quantity: 6 })
  const [revision, original] = catalog('original', approve(s, view(s))).invoices
  for (const doc of [original, revision]) {
    const data = doc.url
      ? await readFile(new URL('../public' + doc.url, import.meta.url))
      : await renderPDF(doc, font).arrayBuffer()
    const task = getDocument({ data: new Uint8Array(data), useSystemFonts: true })
    try {
      const pdf = await task.promise
      assert.equal(pdf.numPages, 1)
      const content = await (await pdf.getPage(1)).getTextContent()
      const text = content.items
        .map((i) => i.str)
        .join('')
        .replace(/\s/g, '')
      assert.ok(text.includes(doc.id))
      assert.ok(text.includes(String(doc.total / 100)))
      assert.ok(text.includes(String(doc.items[0].lineTotalKopecks / 100)))
    } finally {
      await task.destroy()
    }
  }
})
test('Счёт охватывает только 9 из 10 строк', () => {
  const o = view(initialState())
  assert.equal(o.total, 13178600)
  assert.equal(o.qty, 102)
  assert.equal(o.items.at(-1).lineTotalKopecks, null)
  assert.equal(o.items.at(-1).quantity, 4)
  assert.equal(o.invoice.count, 9)
  assert.equal(o.invoice.url, '/materials/invoice-demo.pdf')
  assert.equal(o.canConfirm, false)
})
test('Черновик и замена сохраняют исходный PDF и его состав', () => {
  const s = draft({ quantity: 6 })
  const o = view(s)
  assert.equal(o.total, 12771000)
  assert.equal(o.items[0].lineTotalKopecks, 1222800)
  assert.equal(o.invoice.total, 13178600)
  assert.equal(o.invoice.items[0].quantity, 8)
  const next = approve(s, o)
  const after = view(next)
  assert.equal(after.invoice.count, 9)
  assert.equal(after.invoice.total, 12771000)
  assert.equal(after.invoice.url, undefined)
  assert.equal(after.changed, false)
  assert.equal(catalog('original', next).invoices[1].archived, true)
  assert.equal(approve(next, after), next)
})
test('Повторная правка сравнивается с последней версией', () => {
  const s = draft({ quantity: 6 })
  const next = approve(s, view(s))
  next.edits = { 1: { quantity: 5 } }
  assert.equal(view(next).items[0].baseQty, 6)
  assert.equal(view(next).originalTotal, 12771000)
  const reissued = approve(next, view(next))
  assert.equal(reissued.revisions.length, 2)
  assert.equal(view(reissued).total, 12567200)
})
test('Замена исключает только стоимость конкретной строки и после подтверждения создаёт сообщение', () => {
  const s = draft({ quantity: 6, reason: 'Другой производитель' })
  const o = view(s)
  assert.equal(o.total, 11548200)
  assert.equal(o.matched, 8)
  assert.equal(s.pendingReplies.length, 0)
  const next = approve(s, o)
  assert.equal(next.pendingReplies.length, 1)
  assert.equal(next.messages[mainId].at(-1).quantity, 6)
  assert.equal(view(next).invoice.count, 8)
  s.edits[1].reason = ''
  assert.equal(view(s).total, 12771000)
})
test('Вопрос по позиции не меняет предложение и документ', () => {
  const s = initialState()
  const next = enqueue(s, mainId, 'Срок?', view(s).items[9])
  assert.deepEqual(view(s), view(next))
  assert.equal(next.messages[mainId].at(-1).itemId, 10)
  assert.equal(next.pendingReplies.length, 1)
})
test('Неизвестная цена не становится нулевой, исключение и возврат не меняют количество', () => {
  const s = draft({ quantity: 7, excluded: true })
  assert.equal(view(s).total, 11548200)
  s.edits[1].excluded = false
  assert.equal(view(s).total, 12974800)
  s.edits[10] = { quantity: 8 }
  assert.equal(view(s).total, 12974800)
  assert.equal(view(s).items[9].lineTotalKopecks, null)
  for (const qty of [-1, 0, 1.2, 10000]) assert.equal(view(draft({ quantity: qty })).total, 13178600)
})
test('Получение, подбор, оплата и завершение различаются', () => {
  const show = (mode) => view(initialState(mode), mode)
  assert.equal(show('received').total, null)
  assert.equal(show('picking').matched, 5)
  assert.equal(show('picking').invoice, null)
  assert.equal(show('paid').matched, 9)
  assert.equal(show('paid').invoice.paid, true)
  assert.equal(show('paid').status, 'В подборе')
  assert.equal(show('ready').canConfirm, true)
  assert.equal(show('done').matched, 10)
  assert.equal(show('done').invoice.paid, true)
  for (const scenario in scenarios) {
    const c = catalog(scenario, initialState(scenario))
    for (const doc of c.invoices)
      assert.equal(
        doc.total,
        doc.items.reduce((sum, row) => sum + row.unitPriceKopecks * row.quantity, 0),
      )
  }
})
test('Согласование полного предложения, независимость учебных закупок', () => {
  const s = initialState('ready')
  const next = approve(s, view(s, 'ready'))
  assert.equal(view(next, 'ready').invoice.total, 13794600)
  const alt = approve(next, catalog('ready', next).orders[1])
  assert.equal(catalog('ready', alt).orders[1].invoice.total, 4860000)
  assert.equal(view(alt, 'ready').invoice.total, 13794600)
})
test('Отдельные PDF для каждой редакции и демонстрационных счетов', async () => {
  const font = await readFile(
    new URL('../node_modules/dejavu-fonts-ttf/ttf/DejaVuSans.ttf', import.meta.url),
    'base64',
  )
  const s = draft({ quantity: 6 })
  const c = catalog('original', approve(s, view(s)))
  for (const doc of c.invoices.filter((d) => !d.url)) {
    const blob = renderPDF(doc, font)
    const raw = Buffer.from(await blob.arrayBuffer()).toString('latin1')
    assert.ok(raw.startsWith('%PDF-'))
    assert.match(raw, /\/FontFile2/)
    assert.equal(raw.match(/\/Type \/Page\b/g).length, 1)
  }
})
