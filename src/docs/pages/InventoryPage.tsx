import { Link } from 'react-router-dom';
import { DocPager } from '../DocPager';
import { usePageMeta } from '../usePageMeta';

export function InventoryPage() {
  usePageMeta(
    'Inventory — Flutics docs',
    'Items, locations, stock, purchase drafts, and receipts in the Flutics Inventory app.',
    '/docs/suite/inventory',
  );

  return (
    <article className="docs-prose">
      <h1>Inventory</h1>
      <p className="docs-lead">
        The <strong>Inventory</strong> app holds items, locations, balances, purchase drafts, and receipts. Badge counts on{' '}
        <strong>Alerts</strong> and <strong>Purchase drafts</strong> show open work.
      </p>

      <h2 id="nav">Sidebar</h2>
      <div className="docs-table-wrap">
        <table className="docs-table">
          <thead>
            <tr>
              <th>Section</th>
              <th>Item</th>
              <th>Use</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Operations</td>
              <td>Stock</td>
              <td>On hand, reserved, available, incoming</td>
            </tr>
            <tr>
              <td>Operations</td>
              <td>Movements</td>
              <td>Receipts, issues, transfers, adjustments</td>
            </tr>
            <tr>
              <td>Operations</td>
              <td>Assembly</td>
              <td>Assembly consume and output</td>
            </tr>
            <tr>
              <td>Purchasing</td>
              <td>Alerts / Purchase drafts / Suppliers</td>
              <td>Shortages, PO drafts, supplier master</td>
            </tr>
            <tr>
              <td>System</td>
              <td>Automations</td>
              <td>Event subscriptions for this app</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2 id="stock">Items and locations</h2>
      <ol>
        <li>
          Open <strong>Stock</strong> and search by SKU or name.
        </li>
        <li>
          Review <strong>On hand</strong>, <strong>Reserved</strong>, <strong>Available</strong>, and{' '}
          <strong>Incoming</strong>; export CSV when the control is shown.
        </li>
        <li>
          Item detail shows balances per <strong>location</strong> (warehouse, WIP, shipping, and other kinds in data).
        </li>
      </ol>
      <p>
        Sales sends <code>sales.reservation_requested.v1</code>; Inventory runs <code>replace_reservation_v1</code> and
        publishes <code>inventory.order_reserved.v1</code>. Deliveries from Sales trigger{' '}
        <code>issue_for_delivery_v1</code>.
      </p>

      <h2 id="purchasing">Purchase drafts and receipts</h2>
      <ol>
        <li>
          <strong>Alerts</strong> and <strong>Generate drafts</strong> create <strong>Purchase drafts</strong>.
        </li>
        <li>
          Approve and <strong>Send</strong> a draft to the supplier contact on file.
        </li>
        <li>
          On arrival, <strong>Receive</strong> on a line posts stock and emits <code>inventory.po_received.v1</code>. Billing
          opens the matching <strong>Payable</strong> automatically (<Link to="/docs/suite/billing">Billing</Link>).
        </li>
        <li>Reversing a receipt emits <code>inventory.receipt_reversed.v1</code> to void or flag the payable.</li>
      </ol>

      <h2 id="related">Related</h2>
      <ul>
        <li>
          <Link to="/docs/suite/sales">Sales</Link> — reservations and deliveries
        </li>
        <li>
          <Link to="/docs/suite/production">Production</Link> — consumes components from stock
        </li>
        <li>
          <Link to="/docs/suite/import-export">CSV import and export</Link>
        </li>
      </ul>

      <DocPager />
    </article>
  );
}