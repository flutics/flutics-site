import { Link } from 'react-router-dom';
import { DocPager } from '../DocPager';
import { usePageMeta } from '../usePageMeta';

export function ProductionPage() {
  usePageMeta(
    'Production — Flutics docs',
    'Work orders, BOMs, and shop-floor boards in the Flutics Production app (Produção).',
    '/docs/suite/production',
  );

  return (
    <article className="docs-prose">
      <h1>Production</h1>
      <p className="docs-lead">
        The <strong>Produção</strong> app plans and tracks manufacturing: registered BOMs, work orders on a board, shop-floor
        stations, and cost snapshots. Sales creates work orders through events when lines are make-to-order.
      </p>

      <h2 id="nav">Tabs</h2>
      <div className="docs-table-wrap">
        <table className="docs-table">
          <thead>
            <tr>
              <th>Tab</th>
              <th>Use</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Visão geral</td>
              <td>Floor view, KPIs, risk orders (widgets configurable)</td>
            </tr>
            <tr>
              <td>Estações</td>
              <td>Station status and throughput (Command Center also reads stations)</td>
            </tr>
            <tr>
              <td>Ordens</td>
              <td>Work order board and list</td>
            </tr>
            <tr>
              <td>Análises</td>
              <td>Scrap, downtime, output charts</td>
            </tr>
            <tr>
              <td>Personalizar</td>
              <td>Board stages, fields, and widgets</td>
            </tr>
            <tr>
              <td>Automações</td>
              <td>Event subscriptions for Production</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2 id="bom">Lists of materials (BOM)</h2>
      <p>
        Production maintains <strong>listas de materiais</strong> (BOMs) with a product, batch yield, and components. Sales
        products can still carry a sales-side BOM for quoting; Production BOMs drive shop-floor material lists and costing.
      </p>
      <ol>
        <li>Open a BOM from the orders area or setup flows in the app.</li>
        <li>
          Attach a BOM to a work order; materials copy onto the order for consumption against Inventory.
        </li>
      </ol>

      <h2 id="orders">Work orders</h2>
      <ol>
        <li>
          Confirmed Sales lines that are produced trigger <code>sales.work_order_requested.v1</code> →{' '}
          <code>create_for_line_v1</code> (see <Link to="/docs/suite/automations">Automations</Link>).
        </li>
        <li>
          On <strong>Ordens</strong>, move cards across board stages (for example production and inspection). Complete with the
          app&apos;s complete action to freeze cost.
        </li>
        <li>
          Payment or credit gates on the Sales order publish <code>sales.order_gate_changed.v1</code>; Production runs{' '}
          <code>apply_order_gate_v1</code> to hold or release work.
        </li>
        <li>Cancelled Sales orders run <code>cancel_for_order_v1</code> on open work orders.</li>
      </ol>

      <h2 id="floor">Shop floor</h2>
      <p>
        <strong>Chão de fábrica</strong> on <strong>Visão geral</strong> shows stations and orders in progress.{' '}
        <strong>Estações</strong> lists each station&apos;s running or stopped state for supervisors.
      </p>

      <h2 id="related">Related</h2>
      <ul>
        <li>
          <Link to="/docs/suite/sales">Sales</Link> — order lines and gates
        </li>
        <li>
          <Link to="/docs/suite/inventory">Inventory</Link> — component availability and issues
        </li>
        <li>
          <Link to="/docs/suite/shipping">Shipping</Link> — shipments after finished goods are ready
        </li>
      </ul>

      <DocPager />
    </article>
  );
}