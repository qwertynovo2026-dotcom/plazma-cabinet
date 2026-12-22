import { IconChevronRight } from '@tabler/icons-react'
import { money } from '../model.mjs'
import { matches, Filters, Info, Nothing, Payment } from '../components/ListControls'
const isDone = (order) => /выполнена|отменена|закрыта|отгружена/i.test(order.status)
export function Registry({ app }) {
  const { orders, filters, prefs, setFilters } = app
  const { orderSearch, orderStatus, orderGroup = 0 } = filters
  const filtered = orders.filter(
    (o) =>
      (!orderStatus || o.status === orderStatus) &&
      matches(
        orderSearch,
        o.id,
        o.title,
        ...o.items.flatMap((it) => [it.clientName, it.supplierName, it.sku, it.short]),
      ),
  )
  const groups = [filtered, filtered.filter((o) => !isDone(o)), filtered.filter(isDone)]
  return (
    <>
      <Filters
        app={app}
        label="Номер заявки или товар"
        query="orderSearch"
        status="orderStatus"
        choices={orders.map((o) => o.status)}
      />
      <div className="bp-tabs">
        {['Все', 'В работе', 'Завершённые'].map((name, i) => (
          <button key={i} aria-pressed={i === orderGroup} onClick={() => setFilters({ orderGroup: i })}>
            {name} <span>{groups[i].length}</span>
          </button>
        ))}
      </div>
      <div className={'bp-orders' + (prefs.compact ? ' is-compact' : '')}>
        <div className="bp-cols bp-table-head">
          <span>Заявка</span>
          <span>Обработка</span>
          <span>Сумма</span>
          <span>Счёт</span>
        </div>
        {groups[orderGroup].map((o) => {
          const partial = o.matched > 0 && o.matched < o.items.length
          const dot = isDone(o) ? 'green' : partial ? 'amber' : o.matched ? 'blue' : ''
          return (
            <button
              key={o.id}
              className={'bp-cols bp-order' + (o.id === '853933' ? ' is-main' : '')}
              onClick={() => app.go('orders/' + o.id)}
            >
              <span className="bp-title-cell">
                {prefs.photos && <img src={o.image} alt="" />}
                <span>
                  <strong>{o.title}</strong>
                  <small>№ {o.id}</small>
                </span>
              </span>
              <span className="bp-progress">
                <span className={'bp-dot ' + dot}>{o.status}</span>
                {partial && (
                  <>
                    <progress aria-label="Подобрано" value={o.matched} max={o.items.length} />
                    <small>
                      {o.matched} из {o.items.length}
                    </small>
                  </>
                )}
              </span>
              <span className="bp-price">
                {o.matched ? money(o.total) : '—'}
                {o.changed && <small>Черновик</small>}
              </span>
              <Payment doc={o.invoice} />
              <IconChevronRight aria-hidden="true" />
            </button>
          )
        })}
        {!groups[orderGroup].length && (
          <Nothing reset={() => setFilters({ orderSearch: '', orderGroup: 0, orderStatus: '' })} />
        )}
      </div>
      <Info plain>Для заявок в подборе указана сумма оценённых позиций.</Info>
    </>
  )
}
