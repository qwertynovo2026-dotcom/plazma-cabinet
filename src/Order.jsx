import { useState } from 'react'
import { IconArrowLeft, IconCheck, IconEye, IconArrowDown } from '@tabler/icons-react'
import { money } from './model.mjs'
import './order.css'
import { Item } from './order/Item'
import { Summary, Receipt } from './order/Summary'
function Positions({ app }) {
  const { order, prefs, chatOpen } = app
  const [invalid, setInvalid] = useState({})
  const onError = (id, value) => setInvalid((old) => ({ ...old, [id]: value }))
  const blocked = order.items.some((item) => !item.excluded && invalid[item.id] != null)
  return (
    <>
      <table className={'od-table' + (prefs.compact ? ' od-dense' : '')} aria-label="Состав заявки">
        <thead>
          <tr>
            <th>{chatOpen ? 'Позиция' : 'Запрошено'}</th>
            <th className="od-supplier">Предложено поставщиком</th>
            <th className="od-count">Кол-во</th>
            <th className="od-price">Цена</th>
            <th className="od-sum">Сумма</th>
            <th className="od-eta">Отгрузка после оплаты</th>
            <th className="od-options">
              <span className="sr-only">Действия</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {order.items.map((item) => (
            <Item key={item.id} app={app} item={item} onError={onError} invalid={invalid[item.id]} />
          ))}
        </tbody>
      </table>
      {chatOpen ? (
        <div className="od-mini-summary">
          <b>
            Подобрано {order.matched} из {order.items.filter((i) => !i.excluded).length}
          </b>
          <strong>{money(order.total)}</strong>
          {order.invoice && !order.changed && order.invoice.total === order.total && (
            <button type="button" className="btn primary" onClick={() => app.openInvoice(order.invoice)}>
              <IconEye size={18} />
              Открыть счёт
            </button>
          )}
        </div>
      ) : (
        <Summary
          app={app}
          blocked={blocked}
          onReset={() => {
            setInvalid({})
            app.resetEdits()
          }}
        />
      )}
    </>
  )
}

function Documents({ app }) {
  const docs = app.invoices.filter((i) => i.orderId === app.order.id)
  return (
    <section className="od-docs">
      <h2>Счета по заявке</h2>
      {docs.map((doc) => (
        <Receipt key={doc.id} app={app} invoice={doc} />
      ))}
      {!docs.length && <p>Счёт пока не выставлен. {app.order.next}</p>}
      <h2>Покупатель и плательщик</h2>
      <p>{app.payer.name}</p>
      <p>
        ИНН {app.payer.inn} · КПП {app.payer.kpp}
      </p>
      <p>{app.payer.address}</p>
      <p>{app.payer.email}</p>
      <button type="button" className="od-clear" onClick={() => app.go('company')}>
        Все реквизиты
      </button>
    </section>
  )
}

function History({ order }) {
  return (
    <section className="od-history">
      <h2>История заявки</h2>
      <p>Демонстрационные события</p>
      <ol>
        {order.events.map((event, index) => (
          <li key={index}>
            <IconCheck size={18} />
            <div>
              <strong>{event.title}</strong>
              <p>{event.detail}</p>
            </div>
            <span>{event.time}</span>
          </li>
        ))}
      </ol>
      <strong>{order.status}</strong>
      <p>{order.next}</p>
    </section>
  )
}

export default function Order({ app }) {
  const { order, tab, chatOpen } = app
  const path = 'orders/' + order.id
  return (
    <div className={'page od' + (chatOpen ? ' od-split' : '')}>
      <div className="od-top">
        <button type="button" className="od-back" onClick={() => app.go('orders')}>
          <IconArrowLeft size={20} />К заявкам
        </button>
        {!chatOpen && app.demoControl}
      </div>
      <div className="od-heading">
        <h1>Заявка № {order.id}</h1>
        {!chatOpen && <span className="od-status">{order.status}</span>}
      </div>
      {!chatOpen && tab === 'positions' && (
        <div className="od-mobile-state">
          <span>{order.status}</span>
          <button
            onClick={() => document.getElementById('od-summary')?.scrollIntoView({ block: 'start' })}
          >
            К итогу <IconArrowDown size={16} />
          </button>
        </div>
      )}
      <nav className="od-tabs" aria-label="Разделы заявки">
        {[
          ['positions', 'Позиции'],
          ['history', 'История'],
          ['documents', 'Документы'],
        ].map(([key, text]) => (
          <button
            key={key}
            type="button"
            aria-current={tab === key ? 'page' : undefined}
            onClick={() => app.go(key === 'positions' ? path : path + '/' + key)}
          >
            {text}
            {key === 'positions' && <span> {order.items.length}</span>}
          </button>
        ))}
        {!chatOpen && tab === 'positions' && (
          <button
            type="button"
            className="od-jump"
            onClick={() => document.getElementById('od-summary')?.scrollIntoView({ block: 'nearest' })}
          >
            К итогу <IconArrowDown size={16} />
          </button>
        )}
      </nav>
      {tab === 'history' ? (
        <History order={order} />
      ) : tab === 'documents' ? (
        <Documents app={app} />
      ) : (
        <Positions key={order.id} app={app} />
      )}
    </div>
  )
}
