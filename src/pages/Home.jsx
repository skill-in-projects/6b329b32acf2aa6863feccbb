import { Link } from 'react-router-dom'

const sections = [
  {
    to: '/documents',
    title: 'Documents',
    text: 'Search the team copy of invoices, purchase orders and contracts.',
  },
  {
    to: '/runs',
    title: 'Runs',
    text: 'See each night sync: pages read, calls used and how it ended.',
  },
  {
    to: '/vendor',
    title: 'Vendor panel',
    text: 'Switch a vendor outage on or off, and edit the vendor documents.',
  },
]

export default function Home() {
  return (
    <main className="page">
      <section className="hero">
        <h1>Capture Sync Desk</h1>
        <p>
          {"Your team's own copy of supplier documents. Each night the copy is pulled from the document vendor, so you can search and report on invoices, purchase orders and contracts in one place."}
        </p>
      </section>

      <div className="grid-3">
        {sections.map(section => (
          <Link key={section.to} to={section.to} className="card card-link">
            <h2>{section.title}</h2>
            <p className="muted">{section.text}</p>
          </Link>
        ))}
      </div>
    </main>
  )
}
