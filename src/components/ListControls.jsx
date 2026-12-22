import { IconChevronDown, IconInfoCircle, IconSearch } from '@tabler/icons-react'

const norm = (value) =>
  String(value ?? '')
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[\s№]+/g, '')
export const matches = (query, ...values) => values.some((v) => norm(v).includes(norm(query)))
export const paidState = (doc) =>
  !doc ? 'Не выставлен' : doc.archived ? 'Заменён' : doc.paid ? 'Оплачен' : 'Не оплачен'

export function Search({ value, label, onChange }) {
  return (
    <label className="bp-search">
      <IconSearch aria-hidden="true" />
      <input
        type="search"
        value={value || ''}
        placeholder={label}
        aria-label={label}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  )
}

export function Filters({ app, query, label, status, choices }) {
  return (
    <div className="bp-filters">
      <Search
        value={app.filters[query]}
        label={label}
        onChange={(v) => app.setFilters({ [query]: v })}
      />
      <label className="bp-select">
        <select
          aria-label="Фильтр по статусу"
          value={app.filters[status] || ''}
          onChange={(e) => app.setFilters({ [status]: e.target.value })}
        >
          <option value="">Все статусы</option>
          {[...new Set(choices)].map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
        <IconChevronDown aria-hidden="true" />
      </label>
    </div>
  )
}

export function Info({ children, plain = false }) {
  return (
    <p className={'bp-info' + (plain ? ' is-plain' : '')}>
      <IconInfoCircle />
      {children}
    </p>
  )
}

export function Nothing({ reset }) {
  return (
    <div className="bp-empty" role="status">
      Ничего не найдено
      <button className="bp-link" onClick={reset}>
        Сбросить фильтры
      </button>
    </div>
  )
}

export function Payment({ doc }) {
  return (
    <span className={'bp-badge ' + (!doc || doc.archived ? '' : doc.paid ? 'is-paid' : 'is-unpaid')}>
      {paidState(doc)}
    </span>
  )
}
