import { useEffect, useState, useRef } from 'react'
import {
  IconX,
  IconArrowLeft,
  IconArrowUpRight,
  IconChecks,
  IconCube,
  IconExternalLink,
  IconSend,
} from '@tabler/icons-react'
import { money } from '../model.mjs'
import { matches, Search, Info, Nothing } from '../components/ListControls'
import { assetUrl } from '../assets.mjs'
const manager = assetUrl('img/manager.png')
function Threads({ app, active, threads }) {
  const search = app.filters.threadSearch
  const results = threads.filter((o) =>
    matches(search, o.id, o.title, ...app.messages[o.id].map((m) => m.text)),
  )
  return (
    <section className="bp-threads">
      <h1>Сообщения</h1>
      <Search
        value={search}
        label="Найти заявку"
        onChange={(v) => app.setFilters({ threadSearch: v })}
      />
      <div>
        {results.map((o) => {
          const last = app.messages[o.id].at(-1)
          const count = app.unread[o.id]
          return (
            <button
              key={o.id}
              aria-current={active === o.id ? 'true' : undefined}
              onClick={() => app.go('messages/' + o.id)}
            >
              {app.prefs.photos && <img src={o.image} alt="" />}
              <span className="bp-thread-main">
                <strong>Заявка № {o.id}</strong>
                <span>{o.title}</span>
                <small>{last.text}</small>
              </span>
              <span className="bp-thread-time">
                {last.time}
                {!!count && <b aria-label={'Непрочитанных сообщений ' + count}>{count}</b>}
              </span>
            </button>
          )
        })}
      </div>
      {!results.length &&
        (threads.length ? (
          <Nothing reset={() => app.setFilters({ threadSearch: '' })} />
        ) : (
          <p className="bp-empty">Начните переписку из карточки заявки.</p>
        ))}
    </section>
  )
}

function Attached({ item, quantity, onClick, remove }) {
  return (
    <button
      type="button"
      className="bp-attach"
      onClick={onClick}
      aria-label={(remove ? 'Открепить ' : 'Перейти к позиции ') + item.short}
    >
      <img src={item.image} alt="" />
      <span>
        <strong>{item.short}</strong>
        <small>
          {quantity ?? item.quantity} {item.unit}
        </small>
      </span>
      {remove ? <IconX /> : <IconExternalLink />}
    </button>
  )
}

function MessageForm({ app, order }) {
  const [choosing, setChoosing] = useState(false)
  const [query, setQuery] = useState('')
  const input = useRef(null)
  const id = order.id
  const draft = app.drafts[id] || {}
  const text = draft.text || ''
  const item = order.items.find((it) => it.id === draft.itemId)
  const results = order.items.filter((it) =>
    matches(query, it.short, it.clientName, it.supplierName, it.sku),
  )
  const update = (patch) => app.setDraft(id, { ...draft, ...patch })
  const choose = (itemId) => {
    update({ itemId })
    setQuery('')
    setChoosing(false)
    input.current?.focus()
  }
  const submit = (e) => {
    e.preventDefault()
    if (!text.trim() || choosing) return
    app.send(id, text.trim(), item?.id)
    app.setDraft(id, { text: '', itemId: null })
    input.current?.focus()
  }
  return (
    <form className="bp-compose" onSubmit={submit}>
      {choosing && (
        <section
          className="bp-choose"
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.stopPropagation()
              setChoosing(false)
              input.current?.focus()
            }
          }}
        >
          <div>
            <Search value={query} label="Найти товар" onChange={setQuery} />
            <button
              type="button"
              className="icon-btn"
              onClick={() => setChoosing(false)}
              aria-label="Закрыть список"
            >
              <IconX />
            </button>
          </div>
          <div className="bp-pick-list">
            {results.map((it) => (
              <button key={it.id} type="button" onClick={() => choose(it.id)}>
                <img src={it.image} alt="" />
                <span>{it.short}</span>
                <small>
                  {it.quantity} {it.unit}
                </small>
              </button>
            ))}
            {!results.length && <span>Товар не найден</span>}
          </div>
        </section>
      )}
      {item ? (
        <Attached item={item} remove onClick={() => choose(null)} />
      ) : (
        <button
          className="bp-link"
          type="button"
          aria-expanded={choosing}
          onClick={() => setChoosing(!choosing)}
        >
          <IconCube />
          Прикрепить товар
        </button>
      )}
      <div className="bp-input">
        <textarea
          rows="1"
          maxLength="2000"
          ref={input}
          value={text}
          placeholder="Сообщение менеджеру"
          aria-label="Сообщение менеджеру"
          onChange={(e) => update({ text: e.target.value })}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) submit(e)
          }}
        />
        <button className="bp-icon" aria-label="Отправить сообщение" disabled={!text.trim() || choosing}>
          <IconSend />
        </button>
      </div>
      <small>Демо-чат · Ответы имитируются</small>
    </form>
  )
}

function ReplaceForm({ app, order, item }) {
  const [reason, setReason] = useState(item.reason || '')
  const deduction = item.excluded || item.reason ? 0 : item.lineTotalKopecks
  return (
    <form
      className="bp-replace"
      onSubmit={(e) => {
        e.preventDefault()
        if (reason.trim()) app.replaceItem(order.id, item.id, reason.trim())
      }}
    >
      <h3>Запросить замену</h3>
      <div className="bp-repl-item">
        <img src={item.image} alt="" />
        <span>
          <strong>{item.short}</strong>
          <small>{item.supplierName}</small>
          <small>
            {item.quantity} {item.unit} · {money(item.quantity * item.unitPriceKopecks)}
          </small>
        </span>
      </div>
      <label>
        Что нужно изменить?
        <textarea
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          maxLength="1000"
          rows="3"
          placeholder="Например, укажите нужную марку или размеры"
          required
        />
      </label>
      <div>
        <p>
          Без этой позиции{' '}
          <strong>{money(order.total > deduction ? order.total - deduction : null)}</strong>
        </p>
        <small>
          {deduction > 0 && 'Сумма черновика уменьшится на ' + money(deduction) + '. '}
          {order.invoice && 'Выставленный счёт не изменится.'}
        </small>
      </div>
      <Info plain>Менеджер получит запрос после подтверждения правок.</Info>
      <div className="bp-repl-actions">
        <button className="btn primary" disabled={!reason.trim()}>
          Внести в черновик
        </button>
        <button type="button" onClick={app.closeChat}>
          Отмена
        </button>
      </div>
    </form>
  )
}

function Conversation({ app, order, inbox, narrow }) {
  const id = order.id
  const messages = app.messages[id] || []
  const count = app.unread[id]
  const log = useRef(null)
  const replace =
    !inbox && app.chatMode === 'replace' && order.items.find((it) => it.id === app.chatItem)
  useEffect(() => {
    if (count) app.markRead(id)
  }, [count, id])
  useEffect(() => {
    log.current.scrollTop = log.current.scrollHeight
  }, [messages.length, replace?.id])
  return (
    <section className="bp-conversation" aria-label={'Чат по заявке ' + id}>
      <header>
        <div className="bp-chatbar">
          {inbox && narrow && (
            <button className="icon-btn" onClick={() => app.go('messages')} aria-label="К сообщениям">
              <IconArrowLeft />
            </button>
          )}
          <h2>Заявка № {id}</h2>
          {inbox ? (
            <button
              className="bp-link"
              onClick={() => app.go('orders/' + id)}
              aria-label="Открыть заявку"
            >
              <span>Открыть заявку</span>
              <IconArrowUpRight />
            </button>
          ) : (
            <button className="icon-btn" onClick={app.closeChat} aria-label="Закрыть чат">
              <IconX />
            </button>
          )}
        </div>
        <div className="bp-manager">
          <img src={manager} alt="" />
          <span>
            <strong>Алексей Смирнов</strong>
            <small>Менеджер</small>
          </span>
          <b>Демо</b>
        </div>
      </header>
      <div ref={log} className="bp-log" role="log" aria-label="Переписка">
        {!messages.length && <p className="bp-empty">Задайте вопрос менеджеру по этой заявке.</p>}
        {messages.map((m) => {
          const buyer = m.from === 'buyer'
          const attached = order.items.find((it) => it.id === m.itemId)
          return (
            <div key={m.id} className={'bp-message' + (buyer ? ' is-own' : '')}>
              {!buyer && <img src={manager} alt="Алексей Смирнов" />}
              <div>
                {attached && (
                  <Attached
                    item={attached}
                    quantity={m.quantity}
                    onClick={() => app.focusItem(id, m.itemId)}
                  />
                )}
                <p>{m.text}</p>
                <small>
                  {m.time}
                  {buyer && <IconChecks size={17} aria-label="Отправлено" />}
                </small>
              </div>
            </div>
          )
        })}
      </div>
      {replace ? (
        <ReplaceForm key={replace.id} app={app} order={order} item={replace} />
      ) : (
        <MessageForm app={app} order={order} />
      )}
    </section>
  )
}

export function Chat({ app, inbox = false }) {
  const [narrow, setNarrow] = useState(() => window.innerWidth <= 960)
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 960px)')
    const resize = () => setNarrow(mq.matches)
    mq.addEventListener('change', resize)
    return () => mq.removeEventListener('change', resize)
  }, [])
  const threads = app.orders.filter((o) => app.messages[o.id]?.length)
  const selected =
    app.orders.find((o) => o.id === app.chatId) || (inbox ? !narrow && threads[0] : app.order)
  return (
    <div className={'bp-chat' + (inbox ? ' is-inbox' : '')}>
      {inbox && (!narrow || !selected) && <Threads app={app} active={selected?.id} threads={threads} />}
      {selected && (
        <Conversation key={selected.id} app={app} order={selected} inbox={inbox} narrow={narrow} />
      )}
    </div>
  )
}
