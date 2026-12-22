import { useEffect, useState, useRef } from 'react'
import { IconFileDescription, IconEye, IconClock } from '@tabler/icons-react'
import { money, priced } from '../model.mjs'
import { positions } from '../positions.mjs'

const delta = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + money(Math.abs(n))
const rowChange = (i) =>
  (i.lineTotalKopecks ?? 0) -
  (i.baseLineTotalKopecks === undefined ? i.baseQty * i.unitPriceKopecks : (i.baseLineTotalKopecks ?? 0))
export function Receipt({ app, invoice, large = false }) {
  const state = invoice.archived ? 'Заменён' : invoice.paid ? 'Оплачен' : 'Не оплачен'
  return (
    <section className={'od-bill' + (large ? ' od-featured' : '')}>
      <h3>
        {!large && <IconFileDescription size={25} />}Счёт {invoice.id}
      </h3>
      <span className={'od-tag ' + (invoice.archived ? 'od-old' : invoice.paid ? 'od-ok' : '')}>
        {state}
      </span>
      <strong>{money(invoice.total)}</strong>
      {large && <span>за {positions(invoice.count, 'accusative')}</span>}
      <button
        type="button"
        className={large ? 'btn primary' : 'btn'}
        onClick={() => app.openInvoice(invoice)}
      >
        <IconEye size={20} />
        Открыть счёт
      </button>
      <small>Учебный PDF, не для оплаты</small>
    </section>
  )
}

function Review({ app, onBack, onConfirm, blocked }) {
  const { order } = app
  const ref = useRef(null)
  useEffect(() => {
    ref.current.focus({ preventScroll: true })
    ref.current.scrollIntoView({ block: 'nearest' })
  }, [])
  return (
    <section className="od-review" tabIndex="-1" ref={ref}>
      <h2>Проверьте {order.changed ? 'изменения' : 'предложение'}</h2>
      {order.items
        .filter((item) => item.changed)
        .map((item) => (
          <div key={item.id} className="od-diff">
            <div>
              <strong>{item.clientName}</strong>
              <p>
                {item.excluded
                  ? 'Исключено'
                  : item.reason
                    ? 'Нужна замена · ' + item.reason
                    : item.baseQty === item.quantity
                      ? 'Возвращено в предложение'
                      : item.baseQty + ' → ' + item.quantity + ' ' + item.unit}
              </p>
            </div>
            {item.unitPriceKopecks != null && <b>{delta(rowChange(item))}</b>}
          </div>
        ))}
      {order.matched > 0 && (
        <p>
          Итого по предложению · <strong>{money(order.total)}</strong>
        </p>
      )}
      <p>
        {order.willIssueInvoice
          ? 'После подтверждения откроется новый учебный счёт.'
          : order.invoice
            ? 'Изменения сохранятся в заявке. Действующий счёт останется прежним.'
            : 'Изменения сохранятся в заявке без выставления счёта.'}
      </p>
      <div className="od-review-actions">
        <button type="button" onClick={onBack}>
          {order.editable ? 'Вернуться к правкам' : 'Назад'}
        </button>
        <button
          type="button"
          className="btn primary"
          disabled={blocked || !order.canConfirm}
          onClick={onConfirm}
        >
          {order.willIssueInvoice
            ? 'Подтвердить и сформировать счёт'
            : order.matched
              ? 'Подтвердить изменения'
              : 'Запросить замену'}
        </button>
      </div>
    </section>
  )
}

export function Summary({ app, blocked, onReset }) {
  const { order } = app
  const [review, setReview] = useState(false)
  const pending = order.items.filter((item) => !item.excluded && !priced(item))
  const count = order.items.filter((i) => !i.excluded).length
  const originalBill = order.invoice && !order.changed && order.invoice.total === order.total
  const proposed = order.matched !== 0
  const difference = order.total - order.originalTotal
  const reviewAllowed = order.changed || order.canConfirm
  const back = () => {
    setReview(false)
    const target = order.items.find((i) => i.changed) ?? order.items[0]
    document.getElementById('item-' + target?.id)?.scrollIntoView({ block: 'center' })
  }
  return (
    <div className="od-summary" id="od-summary">
      <div className="od-summary-grid">
        <section>
          <h2>{count ? 'Подобрано ' + order.matched + ' из ' + count : 'Все позиции исключены'}</h2>
          <progress value={order.matched} max={count || 1} aria-label="Подобрано позиций" />
          {pending.length === 1 && (
            <button
              type="button"
              className="od-wait"
              onClick={() =>
                document.getElementById('item-' + pending[0].id)?.scrollIntoView({ block: 'center' })
              }
            >
              {app.prefs.photos && originalBill && <img src={pending[0].image} alt="" />}
              <span>
                <b>
                  <IconClock size={20} />
                  {pending[0].clientName} · {pending[0].quantity} {pending[0].unit}
                </b>
                {pending[0].reason ? 'Нужна замена' : 'В подборе'}, в сумму не входит
              </span>
            </button>
          )}
          {pending.length > 1 && (
            <p>Ожидают подбора · {positions(pending.length)}. Стоимость уточняется.</p>
          )}
          {order.next && !order.changed && <p>{order.next}</p>}
          {order.editable && !order.changed && pending.length > 0 && originalBill && app.waitForAll && (
            <button type="button" className="od-clear" onClick={app.waitForAll}>
              {order.waiting ? 'Вернуться к текущему предложению' : 'Дождаться подбора'}
            </button>
          )}
        </section>
        <section className="od-summary-right" aria-live="polite">
          {originalBill ? (
            <Receipt app={app} invoice={order.invoice} large />
          ) : (
            <>
              <h3>{proposed ? 'Итого по ' + positions(order.matched, 'dative') : 'Итого'}</h3>
              <strong>{proposed ? money(order.total) : '—'}</strong>
              {order.changed && proposed && (
                <p>
                  {difference ? (
                    <>
                      Изменение <b>{delta(difference)}</b>
                    </>
                  ) : (
                    'Сумма не изменилась'
                  )}
                </p>
              )}
            </>
          )}
          {blocked && <p role="alert">Проверьте количество в таблице.</p>}
          {reviewAllowed && !review && (
            <button
              type="button"
              className="btn primary"
              disabled={blocked || !order.canConfirm}
              onClick={() => setReview(true)}
            >
              {order.changed ? 'Проверить изменения' : 'Проверить предложение'}
            </button>
          )}
          {order.changed && !order.canConfirm && (
            <p>Для подтверждения оставьте хотя бы одну позицию с ценой.</p>
          )}
          {(order.changed || blocked) && (
            <button
              type="button"
              className="od-clear"
              onClick={() => {
                setReview(false)
                onReset()
              }}
            >
              Отменить все правки
            </button>
          )}
        </section>
      </div>
      {reviewAllowed && review && (
        <Review
          app={app}
          onBack={back}
          blocked={blocked}
          onConfirm={() => {
            setReview(false)
            app.confirm()
          }}
        />
      )}
      {!originalBill && order.invoice && (
        <>
          <p className="od-current-note">
            {order.changed
              ? 'До согласования правок счёт не изменится.'
              : 'Ожидаем предложение на замену. Счёт относится к прежнему составу.'}
          </p>
          <Receipt app={app} invoice={order.invoice} />
        </>
      )}
    </div>
  )
}
