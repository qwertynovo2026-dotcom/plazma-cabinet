import { useEffect, useState, useRef, useMemo, useCallback } from 'react'
import {
  mainId,
  scenarios,
  payer,
  now,
  initialState,
  catalog,
  approve,
  record,
  enqueue,
} from './model.mjs'
import { Sidebar, Demo, navigation } from './components/Navigation'
import Order from './Order'
import { Details } from './order/Details'
import Pages from './Pages'
import { Chat } from './pages/Chat'
import InvoicePreview from './InvoicePreview'
const key = 'supply.demo.1'
function restore() {
  const initial = {
    scenario: 'original',
    sessions: { original: initialState() },
    prefs: { compact: false, photos: true, status: true, chat: true, invoices: true, collapsed: false },
  }
  try {
    const saved = JSON.parse(localStorage.getItem(key))
    return saved?.sessions?.[saved.scenario]?.edits && saved.prefs ? saved : initial
  } catch {
    return initial
  }
}
const getPath = () => location.hash.replace(/^#\/?/, '') || 'orders/' + mainId
export function App() {
  const [store, setStore] = useState(restore)
  const { prefs, scenario, sessions } = store
  const state = sessions[scenario]
  const [route, setRoute] = useState(getPath)
  const [mobile, setMobile] = useState(false)
  const [filters, setFilter] = useState({})
  const [panel, setPanel] = useState(null)
  const [highlight, setHighlight] = useState(null)
  const [details, openDetails] = useState(null)
  const [preview, openInvoice] = useState(null)
  const [toast, setToast] = useState('')
  const [storageError, setStorageError] = useState(false)
  const timer = useRef()
  const chatScroll = useRef(0)
  const notify = useCallback((msg) => {
    setToast(msg)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setToast(''), 3600)
  }, [])
  const update = useCallback(
    (fn) =>
      setStore((old) => ({
        ...old,
        sessions: { ...old.sessions, [scenario]: fn(old.sessions[scenario]) },
      })),
    [scenario],
  )
  const { orders, invoices } = useMemo(() => catalog(scenario, state), [state, scenario])
  const [section, id, tab = 'positions'] = route.split('/')
  const page =
    section === 'orders' && id ? 'detail' : navigation.some((x) => x[0] === section) ? section : 'orders'
  const order = orders.find((o) => o.id === id) || orders[0]
  const chatId = page === 'messages' ? orders.find((o) => o.id === id)?.id || '' : panel?.id || ''
  const chatOpen = page === 'detail' && !!panel
  const visibleChat = useRef()
  visibleChat.current = chatId
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(store))
      setStorageError(false)
    } catch {
      setStorageError(true)
    }
  }, [store])
  const clearPanels = () => {
    setPanel(null)
    setMobile(false)
    setHighlight(null)
    openDetails(null)
    openInvoice(null)
  }
  useEffect(() => {
    const sync = () => {
      clearPanels()
      setRoute(getPath())
      if (!jump.current) window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])
  useEffect(() => {
    document.title =
      (page === 'detail' ? 'Заявка № ' + order.id : navigation.find((n) => n[0] === page)?.[1]) +
      ' · Контур поставки'
  }, [page, order.id])
  function go(path) {
    clearPanels()
    location.hash = '/' + path.replace(/^\//, '')
  }
  const markRead = useCallback(
    (id) => update((s) => (s.unread[id] ? { ...s, unread: { ...s.unread, [id]: 0 } } : s)),
    [update],
  )
  useEffect(() => {
    if (chatId) markRead(chatId)
  }, [chatId, markRead])
  const reply = state.pendingReplies[0]
  useEffect(() => {
    if (!reply) return
    const t = setTimeout(
      () => {
        const reading = visibleChat.current === reply.id
        update((s) => {
          if (s.pendingReplies[0]?.key !== reply.key) return s
          return {
            ...s,
            pendingReplies: s.pendingReplies.slice(1),
            messages: {
              ...s.messages,
              [reply.id]: [
                ...s.messages[reply.id],
                { id: 'r' + reply.key, from: 'manager', text: reply.reply, time: now() },
              ],
            },
            unread: { ...s.unread, [reply.id]: reading ? 0 : (s.unread[reply.id] || 0) + 1 },
          }
        })
        if (!reading && prefs.chat) notify('Ответ менеджера по заявке № ' + reply.id)
      },
      Math.max(0, reply.at - Date.now()),
    )
    return () => clearTimeout(t)
  }, [reply, update, prefs.chat, notify])
  function closeChat() {
    setPanel(null)
    if (page === 'messages') go('messages')
    else requestAnimationFrame(() => window.scrollTo(0, chatScroll.current))
  }
  useEffect(() => {
    const escape = (e) => {
      if (e.key === 'Escape' && !document.querySelector('dialog[open]') && chatOpen && !mobile)
        closeChat()
    }
    document.addEventListener('keydown', escape)
    return () => document.removeEventListener('keydown', escape)
  }, [chatOpen, mobile])
  const edit = (id, change) =>
    update((s) => ({ ...s, edits: { ...s.edits, [id]: { ...s.edits[id], ...change } } }))
  const setDraft = useCallback(
    (id, draft) => update((s) => ({ ...s, drafts: { ...s.drafts, [id]: draft } })),
    [update],
  )
  function openChat(id, itemId, mode = 'message') {
    openDetails(null)
    if (mode === 'message' && itemId)
      setDraft(id, { ...state.drafts[id], text: state.drafts[id]?.text || '', itemId })
    if (page === 'messages') {
      go('messages/' + id)
      return
    }
    if (!chatOpen) chatScroll.current = window.scrollY
    setPanel({ id, itemId, mode })
    if (itemId)
      requestAnimationFrame(() =>
        document.getElementById('item-' + itemId)?.scrollIntoView({ block: 'nearest' }),
      )
  }
  const jump = useRef(null)
  function focusItem(id, itemId) {
    jump.current = itemId
    go('orders/' + id)
    setHighlight(itemId)
  }
  useEffect(() => {
    if (page !== 'detail' || tab !== 'positions' || panel || !jump.current) return
    const target = jump.current
    if (route !== getPath()) return
    jump.current = null
    setHighlight(target)
    requestAnimationFrame(() => {
      setHighlight(target)
      document.getElementById('item-' + target)?.scrollIntoView({ block: 'center' })
    })
  }, [route, page, tab, panel, highlight])
  function select(id, reset) {
    setStore((o) => ({
      ...o,
      scenario: id,
      sessions: { ...o.sessions, [id]: (!reset && o.sessions[id]) || initialState(id) },
    }))
    setFilter({})
    go('orders/' + mainId)
    window.scrollTo(0, 0)
    notify(reset ? 'Исходное состояние сценария восстановлено' : scenarios[id])
  }
  function confirm() {
    const next = approve(state, order)
    if (next === state) return
    update(() => next)
    const issued = catalog(scenario, next).orders.find((o) => o.id === order.id).invoice
    if (issued && issued.id !== order.invoice?.id) {
      openInvoice(issued)
      if (prefs.invoices) notify('Новый счёт сохранён в документах')
    } else if (prefs.status) notify('Изменения подтверждены в деморежиме')
  }
  const app = {
    page,
    tab,
    go,
    order,
    orders,
    invoices,
    payer,
    prefs,
    notify,
    openInvoice,
    openDetails,
    edit,
    confirm,
    setPrefs: (partial) => setStore((o) => ({ ...o, prefs: { ...o.prefs, ...partial } })),
    resetEdits: () => update((s) => ({ ...s, edits: {} })),
    waitForAll: () =>
      update((s) =>
        record(
          { ...s, waiting: !s.waiting },
          mainId,
          s.waiting ? 'Ожидание отменено' : 'Ожидаем полный подбор',
          'Выставленный счёт не изменился.',
        ),
      ),
    openChat,
    closeChat,
    chatOpen,
    chatId,
    chatMode: panel?.mode || 'message',
    chatItem: panel?.itemId || null,
    messages: state.messages,
    unread: state.unread,
    markRead,
    drafts: state.drafts,
    setDraft,
    highlight,
    focusItem,
    send: (id, text, itemId) =>
      update((s) =>
        enqueue(
          s,
          id,
          text,
          orders.find((o) => o.id === id)?.items.find((i) => i.id === itemId),
        ),
      ),
    replaceItem: (id, itemId, reason) => {
      if (order.id === id && order.editable && reason.trim()) {
        edit(itemId, { reason: reason.trim() })
        closeChat()
        notify('Запрос замены добавлен в черновик')
      }
    },
    filters,
    setFilters: (partial) => setFilter((old) => ({ ...old, ...partial })),
    demoControl: <Demo scenario={scenario} select={select} />,
  }
  return (
    <div className={'shell' + (prefs.collapsed ? ' narrow' : '') + (chatOpen ? ' chatting' : '')}>
      <Sidebar app={app} mobile={mobile} setMobile={setMobile} />
      <main className="workspace" inert={mobile}>
        {page === 'detail' ? (
          <Order app={app} key={order.id + scenario} />
        ) : page === 'messages' ? (
          <Chat app={app} inbox />
        ) : (
          <Pages app={app} />
        )}
        {chatOpen && (
          <section aria-label="Переписка по заявке" className="chat-pane">
            <Chat app={app} />
          </section>
        )}
      </main>
      {details && <Details item={details} onClose={() => openDetails(null)} app={app} />}
      {preview && <InvoicePreview invoice={preview} onClose={() => openInvoice(null)} />}
      {(toast || storageError) && (
        <div className="toast" role="status">
          {toast || 'Хранилище недоступно. Правки сохранятся только до перезагрузки.'}
        </div>
      )}
    </div>
  )
}
