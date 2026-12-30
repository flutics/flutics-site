import { Link } from 'react-router-dom';
import { DocPager } from '../DocPager';
import { usePageMeta } from '../usePageMeta';

export function InventoryPage() {
  usePageMeta(
    'Inventory — Flutics docs',
    'Items, locations, stock, purchase drafts, and receipts in the Flutics Inventory app (Estoque).',
    '/docs/suite/inventory',
  );

  return (
    <article className="docs-prose">
      <h1>Inventory</h1>
      <p className="docs-lead">
        The <strong>Estoque</strong> app holds items, locations, balances, purchase drafts (<strong>Minutas</strong>), and
        receipts. Badge counts on <strong>Alertas</strong> and <strong>Minutas</strong> show open work.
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
              <td>Operação</td>
              <td>Estoque</td>
              <td>On hand, reserved, available, incoming</td>
            </tr>
            <tr>
              <td>Operação</td>
              <td>Movimentar</td>
              <td>Receipts, issues, transfers, adjustments</td>
            </tr>
            <tr>
              <td>Operação</td>
              <td>Montagem</td>
              <td>Assembly consume and output</td>
            </tr>
            <tr>
              <td>Compras</td>
              <td>Alertas / Minutas / Fornecedores</td>
              <td>Shortages, PO drafts, supplier master</td>
            </tr>
            <tr>
              <td>Sistema</td>
              <td>Automações</td>
              <td>Event subscriptions for this app</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2 id="stock">Items and locations</h2>
      <ol>
        <li>
          Open <strong>Estoque</strong> and search by SKU or name.
        </li>
        <li>
          Review <strong>Em estoque</strong>, <strong>Reservado</strong>, <strong>Disponível</strong>, and{' '}
          <strong>A receber</strong>; export CSV when the control is shown.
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
          <strong>Alertas</strong> and <strong>Gerar minutas</strong> create <strong>Minutas de compra</strong>.
        </li>
        <li>
          Approve and <strong>Enviar</strong> a draft to the supplier contact on file.
        </li>
        <li>
          On arrival, <strong>Receber</strong> on a line posts stock and emits <code>inventory.po_received.v1</code>. Billing
          opens the matching <strong>Conta a pagar</strong> automatically (<Link to="/docs/suite/billing">Billing</Link>).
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