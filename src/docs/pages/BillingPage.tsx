import { Link } from 'react-router-dom';
import { DocPager } from '../DocPager';
import { usePageMeta } from '../usePageMeta';

export function BillingPage() {
  usePageMeta(
    'Billing — Flutics docs',
    'Receivables, payables, invoices, installments, recurring templates, and payments in Billing.',
    '/docs/suite/billing',
  );

  return (
    <article className="docs-prose">
      <h1>Billing</h1>
      <p className="docs-lead">
        The <strong>Billing</strong> app covers money in and out: customer invoices and installments, supplier{' '}
        <strong>Payables</strong>, cash-flow views, and bank reconciliation. UI labels are available in English and
        Brazilian Portuguese.
      </p>

      <h2 id="nav">Sidebar (Finance)</h2>
      <div className="docs-table-wrap">
        <table className="docs-table">
          <thead>
            <tr>
              <th>Item</th>
              <th>Use</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Receivables</td>
              <td>Customer installments by aging bucket</td>
            </tr>
            <tr>
              <td>Invoices</td>
              <td>Invoice list and detail; duplicate, print, export CSV</td>
            </tr>
            <tr>
              <td>Recurring</td>
              <td>Recurring invoice and payable templates</td>
            </tr>
            <tr>
              <td>Payables</td>
              <td>Supplier bills and three-way PO match</td>
            </tr>
            <tr>
              <td>Approvals</td>
              <td>Bills pending approval above threshold</td>
            </tr>
            <tr>
              <td>Cash flow</td>
              <td>Cash forecast and aging (receivable and payable)</td>
            </tr>
            <tr>
              <td>Payments</td>
              <td>Posted customer payments</td>
            </tr>
            <tr>
              <td>Reconciliation</td>
              <td>Bank statement CSV/OFX import and match</td>
            </tr>
            <tr>
              <td>Import</td>
              <td>Invoice open Sales order balances</td>
            </tr>
            <tr>
              <td>Automations</td>
              <td>Event subscriptions and deliveries for this app</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2 id="receivables">Receivables and invoices</h2>
      <ol>
        <li>
          <strong>Receivables</strong> shows open <strong>Installments</strong> by bucket (<strong>Open installments</strong>).
        </li>
        <li>
          On order confirm, Billing receives <code>sales.order_confirmed.v1</code> and runs <code>invoice_order_v1</code> when
          the order has agreed installments (see <Link to="/docs/suite/automations">Automations</Link>).
        </li>
        <li>
          To bill manually, open <strong>Import</strong> → <strong>Orders to invoice</strong>, pick a Sales order, and{' '}
          <strong>Invoice order</strong> with an <strong>Installments</strong> count on the issue form.
        </li>
        <li>
          Record <strong>Payment</strong> on the invoice or under <strong>Payments</strong>; payments apply oldest
          installments first and emit <code>billing.order_payment_changed.v1</code> to Sales.
        </li>
      </ol>

      <h2 id="payables">Supplier bills (payables)</h2>
      <ol>
        <li>
          Open <strong>Payables</strong> to list bills; filters include open, late, due this week, and paid.
        </li>
        <li>
          Create a bill with <strong>New bill</strong>, optionally linking a purchase order (<code>po_number</code>). The{' '}
          <strong>Matched</strong> / <strong>Partial</strong> / <strong>Variance</strong> chips compare PO, received, and
          billed totals via Inventory data.
        </li>
        <li>
          When Inventory posts a goods receipt, <code>inventory.po_received.v1</code> opens a draft payable through{' '}
          <code>bill_receipt_v1</code> (idempotent on the movement). Reversing a receipt runs{' '}
          <code>void_receipt_bill_v1</code>.
        </li>
        <li>
          Bills above the approval threshold sit in <strong>Approvals</strong> until an approver decides.
        </li>
      </ol>

      <h2 id="recurring">Recurring templates</h2>
      <p>
        Under <strong>Recurring</strong>, tabs separate <strong>Recurring invoices</strong> and{' '}
        <strong>Recurring payables</strong>. Set frequency (monthly, quarterly, yearly), next run date, and optional end date.
        Daily schedules generate due invoices and payables; pause or resume a template from its row actions.
      </p>

      <h2 id="cash">Cash flow and bank files</h2>
      <p>
        <strong>Cash flow</strong> compares forecast vs realized cash and exports CSV summaries.{' '}
        <strong>Reconciliation</strong> imports statement <strong>CSV</strong> or <strong>OFX</strong> and matches lines to
        open invoices or payables.
      </p>

      <h2 id="related">Related</h2>
      <ul>
        <li>
          <Link to="/docs/suite/sales">Sales</Link> — order source and payment totals
        </li>
        <li>
          <Link to="/docs/suite/inventory">Inventory</Link> — PO receipts that spawn payables
        </li>
        <li>
          <Link to="/docs/dolibarr-migration">Dolibarr migration</Link> — bulk historical CSV load
        </li>
        <li>
          <Link to="/docs/suite/import-export">CSV import and export</Link> — list exports and migration path
        </li>
      </ul>

      <DocPager />
    </article>
  );
}