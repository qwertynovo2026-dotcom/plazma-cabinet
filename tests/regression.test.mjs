import test from 'node:test'
import { assetUrl } from '../src/assets.mjs'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { approve, catalog, enqueue, initialState, mainId, messageId } from '../src/model.mjs'
import { renderPDF } from '../src/pdf.js'
import { positions } from '../src/positions.mjs'

const view = (state) => catalog('original', state).orders[0]

test('Только количество тройников изменилось — счёт остаётся действующим', () => {
  let state = initialState()
  for (const quantity of [7, 2]) {
    state.edits = { 10: { quantity } }
    const before = view(state)
    assert.equal(before.canConfirm, true)
    assert.equal(before.willIssueInvoice, false)
    state = approve(state, before)
    const after = view(state)
    assert.equal(after.invoice.id, 'DEMO-853933')
    assert.equal(after.invoice.total, 13178600)
    assert.equal(after.items[9].quantity, quantity)
    assert.equal(after.items[9].lineTotalKopecks, null)
    assert.equal(state.revisions.length, 0)
    assert.match(after.events[0].detail, /Новый счёт не выставлен/)
  }
})
test('Совместная правка выпускает один счёт, дальнейшие изменения без цены сохраняют R1', () => {
  const state = initialState()
  state.edits = { 1: { quantity: 6 }, 10: { quantity: 7 } }
  const order = view(state)
  assert.equal(order.willIssueInvoice, true)
  const approved = approve(state, order)
  assert.equal(view(approved).invoice.total, 12771000)
  approved.edits = { 10: { excluded: true } }
  const changes = view(approved)
  assert.equal(changes.willIssueInvoice, false)
  const next = approve(approved, changes)
  assert.equal(view(next).invoice.id, 'DEMO-853933-R1')
  assert.equal(next.revisions.length, 1)
  assert.equal(view(next).status, 'Согласована')
})
test('Разный состав при равной сумме требует новой редакции', () => {
  const state = initialState()
  // 91 × 410 = 82 × 455. Сначала увеличиваем запас для второй правки.
  state.edits = { 4: { quantity: 92 } }
  const first = approve(state, view(state))
  first.edits = { 3: { quantity: 103 }, 4: { quantity: 10 } }
  const order = view(first)
  assert.equal(order.total, order.invoice.total)
  assert.equal(order.willIssueInvoice, true)
  assert.equal(view(approve(first, order)).invoice.id, 'DEMO-853933-R2')
})
test('Склонение позиций в сводке, составе счёта и подписях', () => {
  for (const [n, word] of [
    [0, 'позиций'],
    [1, 'позиция'],
    [4, 'позиции'],
    [11, 'позиций'],
    [14, 'позиций'],
    [21, 'позиция'],
    [22, 'позиции'],
    [24, 'позиции'],
    [111, 'позиций'],
  ]) {
    assert.equal(positions(n), n + ' ' + word)
  }
  assert.equal(positions(21, 'accusative'), '21 позицию')
  assert.equal(positions(21, 'dative'), '21 позиции')
  assert.equal(positions(22, 'dative'), '22 позициям')
})
test('Без randomUUID обычное сообщение и запрос замены получают разные ключи', () => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'crypto')
  Object.defineProperty(globalThis, 'crypto', {
    configurable: true,
    value: { getRandomValues: globalThis.crypto.getRandomValues.bind(globalThis.crypto) },
  })
  try {
    const s = enqueue(initialState(), mainId, 'Уточните срок')
    s.edits = { 1: { reason: 'Другой производитель' } }
    const result = approve(s, view(s))
    const [a, b] = result.pendingReplies
    assert.notEqual(a.key, b.key)
    assert.equal(a.key, result.messages[mainId].at(-2).id)
    assert.equal(b.key, result.messages[mainId].at(-1).id)
    assert.notEqual(messageId(null), messageId(null))
  } finally {
    Object.defineProperty(globalThis, 'crypto', descriptor)
  }
})

async function pdfPages(names) {
  const font = await readFile(
    new URL('../node_modules/dejavu-fonts-ttf/ttf/DejaVuSans.ttf', import.meta.url),
    'base64',
  )
  const invoice = view(initialState()).invoice
  const items = names.map((supplierName) => ({ ...invoice.items[0], supplierName }))
  const doc = {
    ...invoice,
    items,
    count: items.length,
    qty: 8 * items.length,
    total: 1630400 * items.length,
  }
  const data = await renderPDF(doc, font).arrayBuffer()
  const task = getDocument({ data: new Uint8Array(data), useSystemFonts: true })
  const pages = []
  try {
    const pdf = await task.promise
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i)
      const content = await page.getTextContent()
      const text = content.items
        .map((item) => item.str)
        .join('')
        .replace(/\s/g, '')
      assert.ok(text.includes('НаименованиеКол-воЦенаСумма'))
      assert.ok(text.includes('Стр.' + i + 'из' + pdf.numPages))
      assert.equal(text.includes('Итого:'), i === pdf.numPages)
      for (const item of content.items.filter((item) => item.str.trim())) {
        const top = page.view[3] - item.transform[5]
        assert.ok(
          top < (266 * 72) / 25.4 || Math.abs(top - (280 * 72) / 25.4) < 1,
          'Текст попал в поле подвала',
        )
      }
      pages.push(text)
    }
  } finally {
    await task.destroy()
  }
  return pages
}

test('Счёт на 65 позиций сохраняет строки, шапки и единственный итог', async () => {
  const names = Array.from(
    { length: 65 },
    (_, i) => 'Товар[' + i + '] для наружной канализации с дополнительной муфтой, 3 м',
  )
  const pages = await pdfPages(names)
  assert.ok(pages.length >= 4)
  assert.deepEqual(
    pages.join('').match(/Товар\[\d+\]/g),
    names.map((_, i) => 'Товар[' + i + ']'),
  )
  assert.match(pages.at(-1), /Итого:1059760₽/)
})
test('Название длиннее страницы переносится без дублирования цены и количества', async () => {
  const pages = await pdfPages(['Начало ' + 'секция '.repeat(1200) + ' конец'])
  assert.ok(pages.length > 2)
  const all = pages.join('')
  assert.equal(all.match(/секция/g).length, 1200)
  assert.equal(all.match(/8шт\./g).length, 1)
  assert.equal(all.match(/2038₽/g).length, 1)
  assert.ok(pages.at(-1).includes('конец'))
})
test('Пути к PDF и иллюстрациям учитывают каталог проекта на GitHub Pages', () => {
  for (const base of ['/', '/plazma-cabinet/']) {
    assert.equal(assetUrl('/materials/invoice-demo.pdf', base), base + 'materials/invoice-demo.pdf')
    assert.equal(assetUrl('img/1.png', base), base + 'img/1.png')
  }
})
