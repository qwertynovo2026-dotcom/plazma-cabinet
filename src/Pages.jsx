import './pages.css'
import { Registry } from './pages/Registry'
import { Invoices } from './pages/Invoices'
import { Settings, Company } from './pages/Account'
const pages = {
  orders: ['Мои заявки', Registry],
  documents: ['Счета и документы', Invoices],
  company: ['Реквизиты организации', Company],
  settings: ['Настройки профиля', Settings],
}

export default function Pages({ app }) {
  const [title, Page] = pages[app.page]
  return (
    <div className="page bp">
      <div className="bp-head">
        <h1>{title}</h1>
        {app.page === 'orders' ? app.demoControl : <span>Демо</span>}
      </div>
      <Page app={app} />
    </div>
  )
}
