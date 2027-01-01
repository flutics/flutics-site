import { Link } from 'react-router-dom';
import { SUITE_DEMO_URL } from '../config';
import { usePageMeta } from '../docs/usePageMeta';
import { SiteFooter, SuiteHeader, useHashScroll } from './siteChrome';

const SUITE_MODULES = [
  { name: 'Command Center', text: 'Orders, stock, cash and alerts in one dashboard, with a getting-started checklist.' },
  {
    name: 'Sales & CRM',
    text: 'Companies, contacts, leads and pipeline; quotes convert to sales orders. Export lists to Excel-safe CSV.',
  },
  {
    name: 'Billing & Finance',
    text: 'Invoices, recurring billing and credit notes, receivables and aging, overdue reminders. Supplier bills match against purchase orders and receipts (3-way match), and bank statements reconcile from CSV or OFX. Printable A4 PDF and Excel-safe CSV.',
  },
  {
    name: 'Inventory & Purchasing',
    text: 'Catalog with SKU CSV import and export, lots and expiry, manual and low-stock reorder POs, partial receiving with receipt history, and physical stocktake.',
  },
  { name: 'Shipping', text: 'Shipments and delivery status on the order.' },
  { name: 'Production', text: 'Build and assembly work tied to orders and stock.' },
  { name: 'Inbox', text: 'Customer conversations next to the record they belong to.' },
  {
    name: 'Import',
    text: 'Migrate from Dolibarr with CSV import across nine entities: companies, contacts, products, suppliers, quotes, sales orders, invoices, payments and supplier bills, plus opening stock.',
    link: { to: '/docs/dolibarr-migration', label: 'Dolibarr migration guide' },
  },
];

const APPS = [
  {
    name: 'Command Center',
    title: 'The morning numbers and the setup that follows.',
    text: 'Pipeline, receivables, open orders and stock alerts share one view, with a getting-started checklist that tracks work across the suite.',
    points: ['Open pipeline, receivables and open orders', 'Stock alerts from on-hand and reserved stock', 'Getting-started checklist for the team'],
    image: '/screens/command-center.png',
    alt: 'Command Center showing pipeline, receivables, open orders, stock alerts and a getting started checklist',
  },
  {
    name: 'Sales',
    title: 'From first contact to a delivered order.',
    text: 'Keep companies, contacts and the pipeline together, then turn a sent quote into a sales order and follow it through to invoice.',
    points: ['Deals by stage, amount and owner', 'Quotes that convert to sales orders', 'Order status that follows the real work'],
    image: '/screens/pipeline.png',
    alt: 'Sales app showing deals, quotes and orders tabs',
  },
  {
    name: 'Billing',
    title: 'Invoices that know the order behind them.',
    text: 'Invoices, installments, credit notes and receivables share one ledger, and bank statements reconcile from CSV or OFX files.',
    points: ['Invoice all or part of an order', 'Installments, credit notes and recorded payments', 'CSV or OFX bank reconciliation'],
    image: '/screens/billing.png',
    alt: 'Billing app showing invoices, credit notes and CSV or OFX bank reconciliation',
  },
  {
    name: 'Inventory',
    title: 'Know what is short before it stops an order.',
    text: 'See what you can really promise from on-hand stock and open purchase orders, receive goods, and match supplier bills against orders and receipts.',
    points: ['Stock on hand minus what is already reserved', 'Purchase orders and partial receiving', '3-way match across PO, receipt and supplier bill'],
    image: '/screens/inventory.png',
    alt: 'Inventory app showing a three-way match between purchase order, receipt and supplier bill',
  },
  {
    name: 'Import',
    title: 'Bring nine entities over from Dolibarr.',
    text: 'Preview CSV mappings for customers, contacts, products, suppliers, quotes, orders, invoices, payments and supplier bills before writing rows.',
    points: ['Dry-run preview with existing records counted', 'Opening stock and idempotent re-imports', 'Row messages by file line'],
    image: '/screens/import.png',
    alt: 'Import app showing the nine entity mappings and a dry-run preview',
  },
  {
    name: 'Shipping',
    title: 'Shipments and delivery on the order.',
    text: 'Track posted, in-transit and delivered milestones with carrier notes tied to sales orders.',
    points: ['Shipment list and status timeline', 'Links back to the sales order'],
  },
  {
    name: 'Production',
    title: 'Build work tied to demand.',
    text: 'Work orders, stations and downtime notes follow orders from the Command Center pipeline.',
    points: ['Work orders with progress', 'Station and downtime visibility'],
  },
  {
    name: 'Inbox',
    title: 'Conversations next to the record.',
    text: 'Channels, participants and SLA-aware threads sit beside the customer or deal they reference.',
    points: ['Instagram-style demo channel', 'Open, pending and closed conversations'],
  },
];

export function BusinessSuitePage() {
  usePageMeta(
    'Business Suite (Pilot) · Flutics',
    'Order-to-cash and procure-to-pay sample apps you can install, customize or replace on the Flutics platform.',
    '/business-suite',
  );
  useHashScroll();

  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <SuiteHeader />
      <main id="main">
        <section className="section" id="top" aria-labelledby="suite-title">
          <div className="wrap">
            <div className="section-head">
              <p className="pilot-badge">Pilot</p>
              <h1 id="suite-title">Business Suite sample</h1>
              <p className="lead">
                Eight linked apps for order-to-cash and procure-to-pay. Install them as a starting point, then change screens,
                workflows and data model with the same manifest and publish flow as any internal app.
              </p>
              <div className="hero-cta platform-cta">
                <a className="btn primary" href={SUITE_DEMO_URL}>
                  Open in the browser demo
                </a>
                <Link className="btn ghost" to="/docs/suite">
                  Read the suite docs
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section className="section alt" id="apps" aria-labelledby="modules-title">
          <div className="wrap">
            <div className="section-head">
              <h2 id="modules-title">Modules that share one workspace</h2>
              <p className="lead">
                Sales, stock, billing and purchasing read the same orders and invoices. Workspace Home surfaces KPIs, process
                folders, and Viewer shares.
              </p>
            </div>
            <ul className="suite-grid">
              {SUITE_MODULES.map((m) => (
                <li key={m.name} className="suite-module">
                  <h3>{m.name}</h3>
                  <p>{m.text}</p>
                  {m.link && (
                    <Link className="module-link" to={m.link.to}>
                      {m.link.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
            <p className="demo-note">
              Screenshots below use fictional sample data and may differ from your workspace. The suite demo uses English app
              screens with Lumina Bronze sample records (company names and amounts in Brazilian Portuguese).
            </p>
          </div>
        </section>

        <section className="section" id="suite-apps" aria-labelledby="suite-apps-title">
          <div className="wrap">
            <h2 id="suite-apps-title" className="visually-hidden">
              Suite app screenshots
            </h2>
            {APPS.map((app) => (
              <article className={`app-row${'image' in app && app.image ? '' : ' text-only'}`} key={app.name} id={`app-${app.name.toLowerCase().replace(/\s+/g, '-')}`}>
                <div>
                  <p className="app-name">{app.name}</p>
                  <h3>{app.title}</h3>
                  <p>{app.text}</p>
                  <ul>
                    {app.points.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ul>
                </div>
                {'image' in app && app.image && (
                  <img src={app.image} width={1600} height={1000} alt={app.alt} loading="lazy" />
                )}
              </article>
            ))}
          </div>
        </section>

        <section className="section alt" id="dolibarr" aria-labelledby="dolibarr-title">
          <div className="wrap">
            <div className="section-head">
              <h2 id="dolibarr-title">Migrating from Dolibarr</h2>
              <p className="lead">
                The Import module maps nine CSV entities with a dry-run preview, opening stock, and idempotent re-imports. See the
                full guide for file formats, error messages and verification steps.
              </p>
              <div className="hero-cta platform-cta">
                <Link className="btn primary" to="/docs/dolibarr-migration">
                  Dolibarr migration guide
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}