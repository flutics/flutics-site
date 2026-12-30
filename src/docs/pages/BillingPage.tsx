import { Link } from 'react-router-dom';
import { DocPager } from '../DocPager';
import { usePageMeta } from '../usePageMeta';

export function BillingPage() {
  usePageMeta(
    'Billing — Flutics docs',
    'Receivables, payables, invoices, installments, recurring templates, and payments in Billing (Faturamento).',
    '/docs/suite/billing',
  );

  return (
    <article className="docs-prose">
      <h1>Billing</h1>
      <p className="docs-lead">
        The <strong>Faturamento</strong> app covers money in and out: customer invoices and installments, supplier{' '}
        <strong>Contas a pagar</strong>, cash-flow views, and bank reconciliation. Labels are Brazilian Portuguese.
      </p>

      <h2 id="nav">Sidebar (Financeiro)</h2>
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
              <td>Recebíveis</td>
              <td>Customer installments by aging bucket</td>
            </tr>
            <tr>
              <td>Faturas</td>
              <td>Invoice list and detail; duplicate, print, export CSV</td>
            </tr>
            <tr>
              <td>Recorrentes</td>
              <td>Recurring invoice and payable templates</td>
            </tr>
            <tr>
              <td>Contas a pagar</td>
              <td>Supplier bills and three-way PO match</td>
            </tr>
            <tr>
              <td>Aprovações</td>
              <td>Bills pending approval above threshold</td>
            </tr>
            <tr>
              <td>Fluxo de caixa</td>
              <td>Cash forecast and aging (receivable and payable)</td>
            </tr>
            <tr>
              <td>Pagamentos</td>
              <td>Posted customer payments</td>
            </tr>
            <tr>
              <td>Conciliação</td>
              <td>Bank statement CSV/OFX import and match</td>
            </tr>
            <tr>
              <td>Importar</td>
              <td>Invoice open Sales order balances</td>
            </tr>
            <tr>
              <td>Automações</td>
              <td>Event subscriptions and deliveries for this app</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2 id="receivables">Receivables and invoices</h2>
      <ol>
        <li>
          <strong>Recebíveis</strong> shows open <strong>Parcelas</strong> by bucket (<strong>Parcelas em aberto</strong>).
        </li>
        <li>
          On order confirm, Billing receives <code>sales.order_confirmed.v1</code> and runs <code>invoice_order_v1</code> when
          the order has agreed installments (see <Link to="/docs/suite/automations">Automations</Link>).
        </li>
        <li>
          To bill manually, open <strong>Importar</strong> → <strong>Pedidos a faturar</strong>, pick a Sales order, and{' '}
          <strong>Faturar pedido</strong> with a <strong>Parcelas</strong> count on the issue form.
        </li>
        <li>
          Record <strong>Pagamento</strong> on the invoice or under <strong>Pagamentos</strong>; payments apply oldest
          installments first and emit <code>billing.order_payment_changed.v1</code> to Sales.
        </li>
      </ol>

      <h2 id="payables">Supplier bills (contas a pagar)</h2>
      <ol>
        <li>
          Open <strong>Contas a pagar</strong> to list bills; filters include open, late, due this week, and paid.
        </li>
        <li>
          Create a bill with <strong>Nova conta</strong>, optionally linking a purchase order (<code>po_number</code>). The{' '}
          <strong>Conferido</strong> / <strong>Parcial</strong> / <strong>Divergência</strong> chips compare PO, received, and
          billed totals via Inventory data.
        </li>
        <li>
          When Inventory posts a goods receipt, <code>inventory.po_received.v1</code> opens a draft payable through{' '}
          <code>bill_receipt_v1</code> (idempotent on the movement). Reversing a receipt runs{' '}
          <code>void_receipt_bill_v1</code>.
        </li>
        <li>
          Bills above the approval threshold sit in <strong>Aprovações</strong> until an approver decides.
        </li>
      </ol>

      <h2 id="recurring">Recurring templates</h2>
      <p>
        Under <strong>Recorrentes</strong>, tabs separate <strong>Faturas recorrentes</strong> and{' '}
        <strong>Contas a pagar recorrentes</strong>. Set frequency (monthly, quarterly, yearly), next run date, and optional end
        date. Daily schedules generate due invoices and payables; pause or resume a template from its row actions.
      </p>

      <h2 id="cash">Cash flow and bank files</h2>
      <p>
        <strong>Fluxo de caixa</strong> compares forecast vs realized cash and exports CSV summaries.{' '}
        <strong>Conciliação</strong> imports statement <strong>CSV</strong> or <strong>OFX</strong> and matches lines to open
        invoices or payables.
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