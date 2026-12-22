import data from './order.json' with { type: 'json' }
import { assetUrl } from './assets.mjs'

export const mainId = data.number
export const payer = data.payer
const format = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 })
export const money = (n) => (n == null ? '—' : format.format(n / 100) + ' ₽')
export const now = () => new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
export const dateTime = (date = new Date()) =>
  date.toLocaleDateString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }) +
  ' ' +
  date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
export const scenarios = {
  original: '9 из 10 · счёт выставлен',
  received: 'Заявка получена',
  picking: 'В подборе · 5 из 10',
  ready: 'Все 10 на согласовании',
  paid: '9 оплачены · 1 в подборе',
  done: 'Все 10 · выполнена',
}
const specs = [
  [
    ['Марка', 'Sinikon'],
    ['Номинальный диаметр', 'DN110'],
    ['Толщина стенки', '3,2 мм'],
    ['Длина', '3 000 мм'],
    ['Класс жёсткости', 'SN4'],
  ],
  [
    ['Диаметр', 'DN110'],
    ['Длина', '2 000 мм'],
    ['Класс жёсткости', 'SN4'],
  ],
  [
    ['Диаметр', 'DN110'],
    ['Угол', '45°'],
  ],
  [
    ['Диаметр', 'DN110'],
    ['Угол', '87°'],
  ],
  [
    ['Диаметр', 'DN110'],
    ['Угол', '45°'],
  ],
  [['Диаметр', 'DN110']],
  [['Диаметр', 'DN110']],
  [
    ['Диаметр', 'DN160'],
    ['Длина', '3 000 мм'],
    ['Класс жёсткости', 'SN4'],
  ],
  [
    ['Диаметр', 'DN110'],
    ['Тип', 'Обратный клапан'],
  ],
  [
    ['Диаметр', 'DN160/110'],
    ['Угол', '45°'],
  ],
]
const img = (key) => assetUrl('img/' + key + '.png')
const short = ['Труба НПВХ SN4 Ду110, 3 м', 'Труба НПВХ SN4 Ду110, 2 м']
const noOffer = {
  supplierName: null,
  supplierSku: null,
  unitPriceKopecks: null,
  lineTotalKopecks: null,
  shippingEta: null,
  status: 'pending',
}
const extraOffer = {
  supplierName: 'Тройник ПВХ DN160/110, 45°',
  supplierSku: 'DEMO-010',
  unitPriceKopecks: 154000,
  shippingEta: '5-7 рабочих дней после оплаты',
  status: 'matched',
}
const references = [
  [
    '853920',
    'Запорная арматура',
    'valve',
    'На согласовании',
    'Кран шаровой Ду25',
    'Кран шаровой латунный DN25, ВР/ВР',
    20,
    2430,
  ],
  ['853904', 'Крепёж', 'bolts', 'Получена', 'Болт М10×60 с гайкой', null, 100, null],
  [
    '853891',
    'Радиаторы',
    'radiator',
    'Выполнена',
    'Радиатор, 10 секций',
    'Радиатор алюминиевый, 10 секций',
    8,
    9550,
  ],
  [
    '853862',
    'Фильтры',
    'filter',
    'Выполнена',
    'Фильтр магистральный',
    'Фильтр для холодной воды, 10 дюймов',
    3,
    4300,
  ],
]
export function initialState(scenario = 'original') {
  const messages = {
    853920: [
      {
        id: 'm4',
        from: 'manager',
        text: 'Предложили замену. Посмотрите, подходит ли кран с внутренней резьбой.',
        time: '13:15',
        itemId: 1,
      },
    ],
    853891: [{ id: 'm5', from: 'manager', text: 'Спасибо за заказ!', time: 'Вчера' }],
    [mainId]:
      scenario === 'original'
        ? [
            {
              id: 'm1',
              from: 'manager',
              text: 'Добрый день! Счёт на 9 позиций готов. По тройникам ещё жду ответ поставщика.',
              time: '14:25',
            },
            {
              id: 'm2',
              from: 'buyer',
              itemId: 10,
              quantity: 4,
              text: 'Когда будет известен срок отгрузки?',
              time: '14:28',
            },
            {
              id: 'm3',
              from: 'manager',
              text: 'Уточню у поставщика и напишу сюда, как только получу ответ.',
              time: '14:30',
            },
          ]
        : [
            {
              id: 'm1',
              from: 'manager',
              text: 'Здравствуйте! Здесь можно задать вопрос по заявке.',
              time: '14:25',
            },
          ],
  }
  return {
    edits: {},
    confirmed: {},
    revisions: [],
    approved: {},
    events: {},
    waiting: false,
    messages,
    drafts: {},
    unread: { 853920: 1 },
    pendingReplies: [],
  }
}
function decorate(item) {
  return {
    ...item,
    sku: item.supplierSku,
    baseQty: item.quantity,
    short: item.short || item.clientName,
    changed: false,
    reason: '',
    excluded: false,
    lineTotalKopecks: item.unitPriceKopecks == null ? null : item.unitPriceKopecks * item.quantity,
  }
}
export const priced = (i) => !i.excluded && !i.reason && i.unitPriceKopecks != null
function totals(items) {
  const rows = items.filter(priced)
  return {
    matched: rows.length,
    qty: rows.reduce((n, r) => n + r.quantity, 0),
    total: rows.length ? rows.reduce((n, r) => n + r.lineTotalKopecks, 0) : null,
  }
}
function documentFor(id, title, items, paid = false, time = '', version = 0) {
  const rows = items.filter(priced)
  const { total, qty, matched } = totals(rows)
  return {
    orderId: id,
    title,
    items: rows,
    paid,
    archived: false,
    qty,
    total,
    count: matched,
    time,
    id: 'DEMO-' + id + (version ? '-R' + version : ''),
  }
}
function editLine(base, patch = {}) {
  const { quantity = base.quantity, excluded = base.excluded, reason = base.reason } = patch
  const q = Number.isInteger(quantity) && quantity > 0 && quantity <= 9999 ? quantity : base.quantity
  const current = {
    ...base,
    baseQty: base.quantity,
    baseLineTotalKopecks: base.lineTotalKopecks,
    quantity: q,
    excluded,
    reason: excluded ? '' : reason,
  }
  current.changed = q !== base.quantity || excluded !== base.excluded || current.reason !== base.reason
  current.lineTotalKopecks = priced(current) ? q * current.unitPriceKopecks : null
  return current
}
// The supplied records have no status dates. These are sample dates for the demo.
const historyDates = {
  853933: ['22.12.2026'],
  853920: ['21.12.2026'],
  853904: ['22.12.2026'],
  853891: ['17.12.2026', '18.12.2026', '21.12.2026'],
  853862: ['14.12.2026', '15.12.2026', '17.12.2026'],
}
function timeline(order, state) {
  const [created, paid = created, shipped = paid] = historyDates[order.id]
  const events = [{ title: 'Заявка получена', detail: 'Список товаров зарегистрирован.', time: '10:00' }]
  if (order.status !== 'Получена')
    events.push({ title: 'Начат подбор', detail: 'Уточняем цены и сроки у поставщиков.', time: '10:15' })
  if (order.matched && order.status !== 'Получена')
    events.push({
      title: 'Подготовлено предложение',
      detail: 'Подобрано позиций: ' + order.matched + ' из ' + order.items.length + '.',
      time: '14:10',
    })
  if (order.invoice && !order.invoice.time)
    events.push({
      title: 'Выставлен счёт',
      detail: order.invoice.id + ' · ' + money(order.invoice.total),
      time: '14:25',
    })
  for (const event of events) event.time = created + ' ' + event.time
  if (order.invoice?.paid)
    events.push({ title: 'Оплата подтверждена', detail: order.invoice.id, time: paid + ' 15:10' })
  if (order.status === 'Выполнена')
    events.push({
      title: 'Заказ отгружен',
      detail: 'Все позиции переданы покупателю.',
      time: shipped + ' 16:00',
    })
  return events.concat(state.events[order.id] || []).reverse()
}
const guides = {
  Получена: 'Заявка зарегистрирована. Менеджер приступит к подбору, пока от вас ничего не требуется.',
  'На согласовании': 'Проверьте состав и подтвердите предложение для выставления счёта.',
  Выполнена: 'Все товары отгружены. Документы доступны для скачивания.',
  Согласована: 'Состав подтверждён. Счёт можно проверить и распечатать.',
  'Ожидаем подбор':
    'Вы решили дождаться полного предложения. Как только подбор завершится, можно будет сверить все позиции.',
}
export function catalog(scenario, state) {
  const count = { received: 0, picking: 5, ready: 10, done: 10 }[scenario] ?? 9
  const initial = data.items.map((row, index) =>
    decorate({
      ...row,
      short: short[index],
      specs: specs[index],
      image: img(row.id),
      ...(index >= count ? noOffer : index === 9 ? extraOffer : {}),
    }),
  )
  const base = initial.map((i) => ({ ...editLine(i, state.confirmed[i.id]), changed: false }))
  const items = base.map((i) => editLine(i, state.edits[i.id]))
  const title = 'Трубы и фитинги'
  const original = ['original', 'done', 'paid'].includes(scenario)
    ? {
        ...documentFor(mainId, title, initial, scenario !== 'original'),
        ...(scenario === 'original'
          ? { url: assetUrl(data.invoice.url) }
          : { id: scenario === 'done' ? 'DEMO-853933-F' : 'DEMO-853933-P' }),
      }
    : null
  const revisions = [...state.revisions].reverse()
  if (original) revisions.push(original)
  const invoice = revisions[0] || null
  const changed = items.some((i) => i.changed)
  const confirmed = state.approved[mainId]
  const editable = ['original', 'ready', 'picking'].includes(scenario)
  let status =
    { received: 'Получена', ready: 'На согласовании', done: 'Выполнена' }[scenario] || 'В подборе'
  if (confirmed) status = base.some((i) => !i.excluded && !priced(i)) ? 'В подборе' : 'Согласована'
  if (state.waiting) status = 'Ожидаем подбор'
  let next =
    guides[status] || 'Подбор продолжается. Итог может измениться. Можно дождаться остальных позиций.'
  if (scenario === 'paid') next = 'Счёт на 9 позиций оплачен. Подбор тройников продолжается.'
  if (changed) next = 'Проверьте изменения. До согласования действующий счёт останется прежним.'
  const summary = totals(items)
  const main = {
    id: mainId,
    title,
    status,
    next,
    items,
    image: img('pipes'),
    ...summary,
    invoice,
    editable,
    changed,
    originalTotal: totals(base).total,
    waiting: state.waiting,
    submitted: !!confirmed,
    canConfirm:
      editable &&
      (changed || status === 'На согласовании') &&
      !!(summary.matched || items.some((i) => i.reason && i.reason !== state.confirmed[i.id]?.reason)),
  }
  main.willIssueInvoice = main.canConfirm && needsInvoice(items, invoice)
  main.events = timeline({ ...main, ...totals(initial), invoice: original }, state)
  const others = references.map(
    ([id, title, image, status, clientName, supplierName, quantity, price]) => {
      const done = status === 'Выполнена'
      if (state.approved[id]) status = 'Согласована'
      const rows = [
        decorate({
          id: 1,
          clientName,
          supplierName,
          quantity,
          unit: 'шт.',
          specs: [],
          image: img(image),
          ...(price
            ? {
                unitPriceKopecks: price * 100,
                supplierSku: 'DEMO-' + id,
                shippingEta: '2-3 рабочих дня после оплаты',
                status: 'matched',
              }
            : noOffer),
        }),
      ]
      const invoice =
        done || state.approved[id] ? documentFor(id, title, rows, done, state.approved[id] || '') : null
      const order = {
        id,
        title,
        status,
        image: img(image),
        next: guides[status],
        items: rows,
        ...totals(rows),
        editable: false,
        canConfirm: status === 'На согласовании',
        willIssueInvoice: status === 'На согласовании' && needsInvoice(rows, invoice),
        invoice,
        originalTotal: totals(rows).total,
        changed: false,
        submitted: !!state.approved[id],
      }
      return { ...order, events: timeline(order, state) }
    },
  )
  return {
    orders: [main, ...others],
    invoices: [
      ...revisions.map((i, n) => ({ ...i, archived: n > 0 })),
      ...others.map((o) => o.invoice).filter(Boolean),
    ],
  }
}
export function record(state, id, title, detail, time = dateTime()) {
  return {
    ...state,
    events: { ...state.events, [id]: [...(state.events[id] || []), { title, detail, time }] },
  }
}
const signature = (items) =>
  JSON.stringify(items.filter(priced).map((i) => [i.id, i.quantity, i.unitPriceKopecks]))
// Unpriced lines belong to the request only. Equal totals can hide different sets of items.
function needsInvoice(items, invoice) {
  return items.some(priced) && signature(items) !== signature(invoice?.items || [])
}
export function approve(state, order) {
  if (!order.canConfirm) return state
  const time = dateTime()
  const { id, title, items, willIssueInvoice } = order
  let next = { ...state, approved: { ...state.approved, [id]: time } }
  if (id === mainId) {
    const confirmed = Object.fromEntries(
      items.map(({ id, quantity, excluded, reason }) => [id, { quantity, excluded, reason }]),
    )
    next = { ...next, confirmed, edits: {}, waiting: false }
    if (willIssueInvoice) {
      const doc = documentFor(id, title, items, false, time, state.revisions.length + 1)
      next.revisions = [...state.revisions, doc]
    }
    for (const row of items.filter((i) => i.reason && i.reason !== state.confirmed[i.id]?.reason)) {
      next = enqueue(next, id, 'Запрос замены: ' + row.reason, row, true)
    }
  }
  return record(
    next,
    id,
    'Изменения согласованы',
    willIssueInvoice
      ? 'Сформирован учебный счёт на ' + money(order.total) + '.'
      : 'Состав обновлён. Новый счёт не выставлен.',
    time,
  )
}
// These keys only connect local messages to their simulated replies.
export function messageId(source = globalThis.crypto) {
  if (source?.randomUUID) return source.randomUUID()
  if (source?.getRandomValues) return 'msg-' + source.getRandomValues(new Uint32Array(4)).join('-')
  return 'msg-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2)
}
export function enqueue(state, id, text, item, replacement = false) {
  if (!text.trim()) return state
  const key = messageId()
  const message = {
    id: key,
    from: 'buyer',
    itemId: item?.id,
    quantity: item?.quantity,
    text: text.trim(),
    time: now(),
  }
  const reply = replacement
    ? 'Принял запрос на замену. Уточню варианты у поставщика.'
    : item?.status === 'pending'
      ? 'Уточню у поставщика и напишу сюда, как только получу ответ.'
      : /сч[её]т|документ/i.test(text)
        ? 'Проверю документы по заявке и вернусь с ответом.'
        : item
          ? 'Спасибо за вопрос. Уточню информацию по этой позиции.'
          : 'Сообщение получил. Проверю детали заявки и отвечу здесь.'
  return {
    ...state,
    messages: { ...state.messages, [id]: [...(state.messages[id] || []), message] },
    pendingReplies: [...state.pendingReplies, { id, key, reply, at: Date.now() + 1400 }],
  }
}
