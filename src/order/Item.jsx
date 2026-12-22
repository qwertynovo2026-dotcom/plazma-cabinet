import { useEffect, useState, useRef } from 'react'
import {
  IconX,
  IconArrowBackUp,
  IconArrowsExchange,
  IconDots,
  IconMessageCircle,
  IconMinus,
  IconPlus,
} from '@tabler/icons-react'
import { money, priced } from '../model.mjs'

function Actions({ app, item }) {
  const box = useRef(null)
  const trigger = useRef(null)
  const [open, setOpen] = useState(false)
  const [above, setAbove] = useState(false)
  useEffect(() => {
    if (!open) return
    const dismiss = (e) => {
      if (!box.current?.contains(e.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('focusin', dismiss)
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('focusin', dismiss)
    }
  }, [open])
  const close = () => {
    setOpen(false)
    trigger.current?.focus({ preventScroll: true })
  }
  const { order } = app
  const actions = [[IconMessageCircle, 'Спросить о товаре', () => app.openChat(order.id, item.id)]]
  if (order.editable) {
    if (!item.excluded && item.reason) {
      actions.push([IconArrowBackUp, 'Отменить замену', () => app.edit(item.id, { reason: '' })])
    } else if (!item.excluded && item.supplierName) {
      actions.push([
        IconArrowsExchange,
        'Запросить замену',
        () => app.openChat(order.id, item.id, 'replace'),
      ])
    }
    actions.push([
      item.excluded ? IconArrowBackUp : IconX,
      item.excluded ? 'Вернуть' : 'Исключить из предложения',
      () => app.edit(item.id, { excluded: !item.excluded }),
    ])
  }
  return (
    <div
      className="od-more"
      ref={box}
      onKeyDown={(e) => {
        if (e.key === 'Escape') close()
      }}
    >
      <button
        type="button"
        ref={trigger}
        aria-expanded={open}
        aria-label={'Действия · ' + item.clientName}
        onClick={() => {
          setAbove(trigger.current.getBoundingClientRect().bottom + 180 > window.innerHeight)
          setOpen(!open)
        }}
      >
        <IconDots size={21} />
      </button>
      {open && (
        <div className={'od-actions' + (above ? ' od-above' : '')}>
          {actions.map(([Icon, text, action]) => (
            <button
              type="button"
              key={text}
              onClick={() => {
                close()
                action()
              }}
            >
              <Icon size={18} />
              {text}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function Quantity({ app, item, invalid, onError }) {
  const { id, quantity, baseQty } = item
  const title = item.clientName
  const change = (value) => {
    if (!/^\d+$/.test(value) || Number(value) < 1 || Number(value) > 9999) {
      onError(id, value)
      return
    }
    onError(id, null)
    app.edit(id, { quantity: Number(value) })
  }
  return (
    <div className="od-qty">
      <div className="od-stepper">
        <button
          type="button"
          aria-label={'Уменьшить количество · ' + title}
          disabled={quantity <= 1}
          onClick={() => change(quantity - 1)}
        >
          <IconMinus size={16} />
        </button>
        <input
          aria-label={'Количество, ' + item.unit + ' · ' + title}
          type="text"
          inputMode="numeric"
          value={invalid ?? quantity}
          onChange={(e) => change(e.target.value)}
          onFocus={(e) => e.currentTarget.select()}
          aria-invalid={invalid != null}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              onError(id, null)
              e.currentTarget.blur()
            }
            if (e.key === 'Enter' && invalid == null) e.currentTarget.blur()
          }}
        />
        <span className="od-unit" aria-hidden="true">
          {item.unit}
        </span>
        <button
          type="button"
          aria-label={'Увеличить количество · ' + title}
          disabled={quantity >= 9999}
          onClick={() => change(quantity + 1)}
        >
          <IconPlus size={16} />
        </button>
      </div>
      {invalid != null && <small role="alert">От 1 до 9 999</small>}
      {(quantity !== baseQty || invalid != null) && (
        <button
          className="od-undo"
          type="button"
          title="Вернуть исходное количество"
          onClick={() => change(baseQty)}
        >
          Было {baseQty}
          <IconArrowBackUp size={15} />
        </button>
      )}
    </div>
  )
}

export function Item({ app, item, invalid, onError }) {
  const { order, chatOpen, prefs } = app
  const units = item.unit || 'шт.'
  const state = item.excluded
    ? 'Исключено'
    : item.reason
      ? 'Нужна замена'
      : !item.supplierName
        ? 'В подборе'
        : ''
  const eta =
    priced(item) && item.shippingEta
      ? item.shippingEta
          .replace(/ после оплаты/i, '')
          .replace(/(\d)-(\d)/, '$1–$2')
          .replace(/рабочих/g, 'раб.')
      : null
  const active = app.highlight === item.id || (chatOpen && app.chatItem === item.id)
  return (
    <tr
      id={'item-' + item.id}
      className={[active && 'od-active', item.changed && 'od-changed', item.excluded && 'od-out']
        .filter(Boolean)
        .join(' ')}
    >
      <th scope="row">
        <button
          type="button"
          className="od-name"
          title={item.clientName}
          onClick={() => app.openDetails(item)}
        >
          {prefs.photos && <img src={item.image} alt="" />}
          <span>{item.clientName}</span>
        </button>
      </th>
      <td className="od-supplier">
        {state ? (
          <strong className="od-state">{state}</strong>
        ) : (
          <>
            <span className="od-mob">Предложено</span>
            {item.supplierName}
          </>
        )}
        {item.reason && !item.excluded && <small>{item.reason}</small>}
      </td>
      <td className="od-count">
        {order.editable && !chatOpen && !item.excluded ? (
          <Quantity app={app} item={item} invalid={invalid} onError={onError} />
        ) : (
          <span>
            {item.quantity} {units}
          </span>
        )}
      </td>
      <td className="od-price">
        {priced(item) && <span className="od-mob">× </span>}
        {priced(item) ? money(item.unitPriceKopecks) : <span className="od-dash">—</span>}
      </td>
      <td className={'od-sum' + (item.lineTotalKopecks >= 100000000 ? ' od-wide' : '')}>
        {chatOpen && state ? (
          <strong className="od-state">{state}</strong>
        ) : priced(item) ? (
          money(item.lineTotalKopecks)
        ) : (
          <span className="od-dash">—</span>
        )}
      </td>
      <td className="od-eta">
        {eta ? (
          <>
            <span className="od-mob">Отгрузка через </span>
            {eta}
            <span className="od-mob"> после оплаты</span>
          </>
        ) : item.excluded ? (
          '—'
        ) : (
          <>
            <span className="od-mob">Цена и срок уточняются</span>
            <span className="od-dash">Уточняется</span>
          </>
        )}
      </td>
      <td className="od-options">
        {item.excluded && order.editable ? (
          <button
            className="od-restore"
            type="button"
            title="Вернуть в предложение"
            onClick={() => app.edit(item.id, { excluded: false })}
          >
            <IconArrowBackUp size={20} />
            <span className="sr-only">Вернуть {item.clientName}</span>
          </button>
        ) : (
          <Actions app={app} item={item} />
        )}
      </td>
    </tr>
  )
}
