import { useEffect, useState, useRef } from 'react'
import {
  IconX,
  IconListDetails,
  IconFileDescription,
  IconMessage,
  IconBuildings,
  IconSettings,
  IconChevronsLeft,
  IconChevronsRight,
  IconMenu2,
  IconChevronDown,
  IconPresentation,
  IconRestore,
} from '@tabler/icons-react'
import { mainId, scenarios, payer } from '../model.mjs'
import { assetUrl } from '../assets.mjs'

export const navigation = [
  ['orders', 'Мои заявки', IconListDetails],
  ['documents', 'Счета и документы', IconFileDescription],
  ['messages', 'Сообщения', IconMessage],
  ['company', 'Реквизиты', IconBuildings],
  ['settings', 'Настройки', IconSettings],
]
export function Sidebar({ app, mobile, setMobile }) {
  const narrow = app.prefs.collapsed
  const side = useRef(null)
  const open = () => app.openChat(app.order.id)
  const close = () => setMobile(false)
  const unread = Object.values(app.unread).reduce((a, b) => a + b, 0)
  const brand = (
    <span className="brand">
      <img src={assetUrl('img/brand.png')} alt="" />
      <span>
        Контур
        <br />
        поставки
      </span>
    </span>
  )
  useEffect(() => {
    if (!mobile) return
    const prev = document.activeElement
    const root = side.current
    root.querySelector('.side-close').focus()
    const trap = (e) => {
      if (e.key === 'Escape') close()
      if (e.key !== 'Tab') return
      const btn = [...root.querySelectorAll('button,a')].filter((el) => el.offsetWidth)
      if (e.shiftKey && document.activeElement === btn[0]) {
        e.preventDefault()
        btn.at(-1).focus()
      } else if (!e.shiftKey && document.activeElement === btn.at(-1)) {
        e.preventDefault()
        btn[0].focus()
      }
    }
    document.addEventListener('keydown', trap)
    return () => {
      document.removeEventListener('keydown', trap)
      prev?.focus()
    }
  }, [mobile])
  return (
    <>
      <header className="phonebar">
        <button className="icon-btn" aria-label="Открыть меню" onClick={() => setMobile(true)}>
          <IconMenu2 />
        </button>
        {brand}
        <button
          className="icon-btn"
          aria-label="Переписка"
          onClick={() =>
            app.page === 'detail' ? (app.chatOpen ? app.closeChat() : open()) : app.go('messages')
          }
        >
          <IconMessage />
          {!!unread && <i>{unread}</i>}
        </button>
      </header>
      {mobile && <div className="veil" onClick={close} />}
      <aside ref={side} className={'side' + (mobile ? ' showing' : '')} aria-label="Кабинет покупателя">
        <div className="side-head">
          {brand}
          <button
            className="collapse"
            aria-label={narrow ? 'Развернуть меню' : 'Свернуть меню'}
            onClick={() => app.setPrefs({ collapsed: !narrow })}
          >
            {narrow ? <IconChevronsRight /> : <IconChevronsLeft />}
          </button>
          <button className="icon-btn side-close" aria-label="Закрыть меню" onClick={close}>
            <IconX />
          </button>
        </div>
        <nav aria-label="Основное меню">
          {navigation.map(([path, title, Icon]) => (
            <a
              key={path}
              href={'#/' + path}
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey) {
                  e.preventDefault()
                  app.go(path)
                }
              }}
              aria-label={title}
              title={title}
              aria-current={(app.page === 'detail' ? 'orders' : app.page) === path ? 'page' : undefined}
            >
              <Icon />
              <span>{title}</span>
              {path === 'messages' && !!unread && <i>{unread}</i>}
            </a>
          ))}
        </nav>
        <div className="drawing">
          <img src={assetUrl('img/blueprint.png')} alt="" />
        </div>
        {app.page === 'detail' && !app.chatOpen && (
          <button
            className="side-chat"
            onClick={() => {
              close()
              open()
            }}
            aria-label="Чат с менеджером"
            title="Чат с менеджером"
          >
            <img src={assetUrl('img/manager.png')} alt="" />
            <IconMessage />
            <span>Чат с менеджером</span>
          </button>
        )}
        <button
          className="organization"
          onClick={() => app.go('company')}
          title={payer.name}
          aria-label={payer.name}
        >
          <b>УП</b>
          <span>{payer.name}</span>
          <IconChevronDown size={18} />
        </button>
      </aside>
    </>
  )
}

export function Demo({ scenario, select }) {
  const ref = useRef(null)
  const [reset, setReset] = useState(false)
  return (
    <>
      <button
        className="demo-btn"
        aria-haspopup="dialog"
        title="Выбрать один из шести сценариев заявки"
        onClick={() => {
          setReset(false)
          ref.current.showModal()
        }}
      >
        <IconPresentation size={18} aria-hidden="true" />
        Демо-сценарии
        <IconChevronDown size={15} aria-hidden="true" />
      </button>
      <dialog
        className="demo-window"
        ref={ref}
        aria-label="Демонстрационные сценарии"
        onClick={(e) => {
          if (e.target === ref.current) ref.current.close()
        }}
      >
        <div>
          <button className="icon-btn" aria-label="Закрыть" onClick={() => ref.current.close()}>
            <IconX />
          </button>
          <h2>Сценарии заявки</h2>
          <p>№ {mainId} · У каждого примера свои правки и переписка. Данные хранятся в этом браузере.</p>
          {Object.entries(scenarios).map(([id, label]) => (
            <button
              key={id}
              className="option"
              aria-pressed={id === scenario}
              onClick={() => {
                ref.current.close()
                select(id, false)
              }}
            >
              {label}
            </button>
          ))}
          {reset ? (
            <>
              <p>Удалить правки и сообщения только в этом сценарии?</p>
              <button className="btn" onClick={() => setReset(false)}>
                Отмена
              </button>{' '}
              <button
                className="btn primary"
                onClick={() => {
                  ref.current.close()
                  select(scenario, true)
                }}
              >
                Сбросить
              </button>
            </>
          ) : (
            <button className="demo-reset" onClick={() => setReset(true)}>
              <IconRestore size={18} /> Сбросить текущий сценарий
            </button>
          )}
        </div>
      </dialog>
    </>
  )
}
