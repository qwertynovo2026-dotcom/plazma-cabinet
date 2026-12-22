import { useEffect, useRef } from 'react'
import { IconX, IconMessageCircle } from '@tabler/icons-react'

export function Details({ item, onClose, app }) {
  const ref = useRef(null)
  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])
  const proposed = !!item.supplierName
  return (
    <dialog
      ref={ref}
      className="od-details"
      aria-labelledby="od-dialog-title"
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div>
        <header>
          <h2 id="od-dialog-title">Характеристики товара</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Закрыть карточку">
            <IconX />
          </button>
        </header>
        <div className="od-product">
          <img src={item.image} alt="" />
          <div>
            <span>{proposed ? 'Предложено поставщиком' : 'Ваш запрос'}</span>
            <h3>{item.supplierName || item.clientName}</h3>
            {proposed && (item.sku || item.supplierSku) && (
              <span>Артикул {item.sku || item.supplierSku}</span>
            )}
          </div>
        </div>
        {proposed ? (
          <div className="od-request">
            <strong>Ваш запрос</strong>
            {item.clientName}
          </div>
        ) : (
          <p className="od-request">Предложения пока нет. Уточните детали у менеджера.</p>
        )}
        {proposed && item.specs?.length > 0 && (
          <>
            <h3>По данным поставщика</h3>
            <dl>
              {item.specs.map(([name, value]) => (
                <div key={name}>
                  <dt>{name}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            <small>Характеристики указаны по наименованию товара.</small>
          </>
        )}
        <footer>
          <button type="button" onClick={onClose}>
            Закрыть
          </button>
          <button
            type="button"
            className="btn primary"
            onClick={() => {
              onClose()
              app.openChat(app.order.id, item.id)
            }}
          >
            <IconMessageCircle size={20} />
            Спросить о товаре
          </button>
        </footer>
      </div>
    </dialog>
  )
}
