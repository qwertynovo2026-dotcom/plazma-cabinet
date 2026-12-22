import { useState } from 'react'
import { IconChevronDown, IconArrowRight, IconEye, IconFileTypePdf } from '@tabler/icons-react'
import { money } from '../model.mjs'
import { positions } from '../positions.mjs'
import { matches, Filters, Info, Nothing, Payment, paidState } from '../components/ListControls'
export function Invoices({ app }) {
  const { invoices, filters, setFilters } = app
  const [expanded, setExpanded] = useState(invoices[0]?.id)
  const visible = invoices.filter(
    (doc) =>
      matches(filters.billSearch, doc.id, doc.orderId, doc.title) &&
      (!filters.billStatus || paidState(doc) === filters.billStatus),
  )
  return (
    <>
      <Info>Все счета учебные. Оплачивать их нельзя.</Info>
      <Filters
        app={app}
        label="Номер счёта или заявки"
        query="billSearch"
        status="billStatus"
        choices={invoices.map(paidState)}
      />
      <div className="bp-bills">
        <div className="bp-bill-grid bp-table-head">
          <span>Счёт</span>
          <span>Заявка</span>
          <span>Сумма</span>
          <span>Оплата</span>
        </div>
        {visible.map((doc) => {
          const open = expanded === doc.id
          const go = () => app.go('orders/' + doc.orderId)
          const owner = app.orders.find((o) => o.id === doc.orderId)
          const missing = owner?.items.filter((it) => !it.supplierName && !it.excluded)
          return (
            <section className="bp-bill" key={doc.id}>
              <div className={'bp-bill-grid bp-bill-row' + (open ? ' is-open' : '')}>
                <button
                  className="bp-title-cell"
                  aria-expanded={open}
                  onClick={() => setExpanded(open ? null : doc.id)}
                >
                  <IconFileTypePdf />
                  <span>
                    <strong>{doc.id}</strong>
                    <small>{doc.title}</small>
                  </span>
                  <IconChevronDown className="bp-expand" />
                </button>
                <button className="bp-link" onClick={go}>
                  № {doc.orderId}
                </button>
                <span className="bp-price">{money(doc.total)}</span>
                <Payment doc={doc} />
                {!open && (
                  <button
                    className="bp-icon"
                    aria-label={'Открыть счёт ' + doc.id}
                    title="Предпросмотр счёта"
                    onClick={() => app.openInvoice(doc)}
                  >
                    <IconEye />
                  </button>
                )}
              </div>
              {open && (
                <div className="bp-bill-info">
                  <IconFileTypePdf />
                  <div>
                    <strong>
                      {positions(doc.count)} · {doc.qty} {doc.items[0].unit}
                    </strong>
                    <p>
                      <span>Плательщик</span>
                      {app.payer.name}
                    </p>
                    {doc.archived ? (
                      <p>Документ заменён. Доступен для просмотра.</p>
                    ) : (
                      missing?.length === 1 && <p>{missing[0].clientName} в счёт не входит.</p>
                    )}
                  </div>
                  <div className="bp-bill-actions">
                    <button className="btn primary" onClick={() => app.openInvoice(doc)}>
                      <IconEye />
                      Открыть счёт
                    </button>
                    <button className="bp-link" onClick={go}>
                      Открыть заявку <IconArrowRight />
                    </button>
                  </div>
                </div>
              )}
            </section>
          )
        })}
        {!visible.length && <Nothing reset={() => setFilters({ billSearch: '', billStatus: '' })} />}
      </div>
    </>
  )
}
