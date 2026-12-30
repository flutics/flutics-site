import { Link } from 'react-router-dom';
import { DocPager } from '../DocPager';
import { usePageMeta } from '../usePageMeta';

export function ShippingPage() {
  usePageMeta(
    'Shipping — Flutics docs',
    'Shipments, deliveries, and carriers in the Flutics Shipping app (Expedição).',
    '/docs/suite/shipping',
  );

  return (
    <article className="docs-prose">
      <h1>Shipping</h1>
      <p className="docs-lead">
        The <strong>Expedição</strong> app plans outbound logistics: shipment boards, carrier tracking, dock departures, and
        delivery confirmation. Sales order status updates when shipments dispatch or deliver.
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
              <td>Dock board, KPIs, carrier on-time charts</td>
            </tr>
            <tr>
              <td>Remessas</td>
              <td>Shipment board and list; create and stage moves</td>
            </tr>
            <tr>
              <td>Entregas</td>
              <td>Delivery confirmation and exceptions</td>
            </tr>
            <tr>
              <td>Análises</td>
              <td>Flow, freight, and carrier performance</td>
            </tr>
            <tr>
              <td>Personalizar</td>
              <td>Board stages and layout</td>
            </tr>
            <tr>
              <td>Automações</td>
              <td>Published shipment events and subscriptions</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2 id="shipments">Create and stage a shipment</h2>
      <ol>
        <li>
          Open <strong>Remessas</strong> and create a <strong>Nova remessa</strong> (or use intake flows wired to your
          process).
        </li>
        <li>
          Move the card across stages on the board (packing, ready for pickup, in transit, and so on—labels depend on your
          workspace configuration).
        </li>
        <li>
          Assign a carrier and tracking on the shipment detail when you hand off to a partner carrier (own-fleet lanes use
          separate driver tooling).
        </li>
        <li>
          Mark dispatch: the app emits <code>shipping.shipment_dispatched.v1</code>. Sales runs{' '}
          <code>apply_shipment_v1</code> to set <strong>shipped</strong> or partial fulfillment.
        </li>
        <li>
          Confirm delivery: <code>shipping.shipment_delivered.v1</code> records line quantities on the Sales order.
        </li>
      </ol>

      <h2 id="gates">Payment gates</h2>
      <p>
        When Sales holds an order for payment, <code>sales.order_gate_changed.v1</code> sets shipping to{' '}
        <strong>held</strong> or <strong>open</strong> through <code>apply_order_gate_v1</code> so remessas do not advance
        until finance releases them.
      </p>

      <h2 id="overview">Overview widgets</h2>
      <p>
        <strong>Painel de saídas</strong> shows upcoming dock pickups. <strong>Indicadores</strong> summarize dispatches in
        transit, on-time rate, and freight. Open <strong>Ocorrências abertas</strong> from the overview when a shipment needs
        action.
      </p>

      <h2 id="related">Related</h2>
      <ul>
        <li>
          <Link to="/docs/suite/sales">Sales</Link> — order lines and delivered quantities
        </li>
        <li>
          <Link to="/docs/suite/inventory">Inventory</Link> — finished-goods stock
        </li>
        <li>
          <Link to="/docs/suite/automations">Automations</Link> — shipment event wiring
        </li>
      </ul>

      <DocPager />
    </article>
  );
}