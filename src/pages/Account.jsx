import { useEffect, useState } from 'react'
import {
  IconMessage,
  IconArrowRight,
  IconArrowsVertical,
  IconBuilding,
  IconCheck,
  IconClipboardText,
  IconCopy,
  IconFileText,
  IconPhoto,
} from '@tabler/icons-react'
import { Info } from '../components/ListControls'
export function Company({ app }) {
  const { name, inn, kpp, address, email } = app.payer
  const fields = [
    ['ИНН', inn],
    ['КПП', kpp],
    ['Адрес', address],
    ['Электронная почта', email],
  ]
  const all = [name, ...fields.map((row) => row.join(' '))].join('\n')
  const [copied, setCopied] = useState('')
  async function copy(value) {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(value)
      app.notify('Скопировано в буфер обмена')
    } catch {
      app.notify('Браузер не разрешил копирование. Выделите текст вручную.')
    }
  }
  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(''), 1800)
    return () => clearTimeout(timer)
  }, [copied])
  return (
    <div className="bp-company">
      <p>Покупатель и плательщик</p>
      <div className="bp-company-row">
        <IconBuilding />
        <h2>{name}</h2>
        <button className="btn" onClick={() => copy(all)}>
          {copied === all ? <IconCheck /> : <IconCopy />}Скопировать реквизиты
        </button>
      </div>
      <dl>
        {fields.map(([title, value]) => (
          <div key={title}>
            <dt>{title}</dt>
            <dd>{value}</dd>
            <dd>
              <button
                className="icon-btn"
                aria-label={'Скопировать ' + title}
                onClick={() => copy(value)}
              >
                {copied === value ? <IconCheck /> : <IconCopy />}
              </button>
            </dd>
          </div>
        ))}
      </dl>
      <Info>Учебные реквизиты. Не используйте для платежей.</Info>
      <button className="bp-link" onClick={() => app.go('documents')}>
        Перейти к счетам <IconArrowRight />
      </button>
    </div>
  )
}

export function Settings({ app }) {
  const { prefs, setPrefs } = app
  const toggle = (id, Icon, title, caption) => (
    <button
      className="bp-pref"
      role="switch"
      aria-checked={prefs[id]}
      onClick={() => setPrefs({ [id]: !prefs[id] })}
    >
      <Icon />
      <span>
        <strong>{title}</strong>
        {caption && <small>{caption}</small>}
      </span>
      <span className="bp-switch" />
    </button>
  )
  return (
    <div className="bp-settings">
      <p>
        <IconCheck /> Изменения сохраняются в этом браузере
      </p>
      <h2>Уведомления в кабинете</h2>
      {toggle('chat', IconMessage, 'Ответы менеджера', 'Показывать уведомление о новом сообщении')}
      {toggle('status', IconClipboardText, 'Статус заявки', 'Сообщать о смене этапа обработки')}
      {toggle('invoices', IconFileText, 'Новые счета', 'Сообщать о выставлении и замене счёта')}
      <h2>Вид таблицы</h2>
      {toggle('photos', IconPhoto, 'Фотографии товаров')}
      <div className="bp-pref">
        <IconArrowsVertical />
        <strong>Плотность строк</strong>
        <div className="bp-density">
          {['Обычная', 'Компактная'].map((value, i) => (
            <button
              key={value}
              aria-pressed={prefs.compact === !!i}
              onClick={() => setPrefs({ compact: !!i })}
            >
              {value}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
