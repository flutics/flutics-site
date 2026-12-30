import { Link } from 'react-router-dom';
import { DocPager } from '../DocPager';
import { usePageMeta } from '../usePageMeta';

export function AutomationsPage() {
  usePageMeta(
    'Automations — Flutics docs',
    'Cross-app event automations in the Business Suite: subscriptions, deliveries, and PO receipt to payable.',
    '/docs/suite/automations',
  );

  return (
    <article className="docs-prose">
      <h1>Automations</h1>
      <p className="docs-lead">
        Suite apps react to each other through versioned business events (for example <code>sales.order_confirmed.v1</code>).
        Publishers declare <code>emits:</code> on actions; consumers declare <code>subscribes:</code> in each app manifest.
        Delivery is at least once—handlers must be idempotent.
      </p>

      <h2 id="ui">Automações tab in an app</h2>
      <p>
        In Sales, Billing, Inventory, Production, and Shipping, open <strong>Automações</strong> (under <strong>Sistema</strong>{' '}
        or the top tab bar). The panel loads live data from the workspace event API:
      </p>
      <ul>
        <li>
          <strong>Inscrições neste app</strong> — subscriptions where this app is the consumer (event, action, active/paused,
          counters, last run).
        </li>
        <li>
          <strong>Entregas recentes</strong> — recent delivery rows with status tags such as <strong>Concluída</strong>,{' '}
          <strong>Tentando de novo</strong>, or <strong>Falhou</strong>.
        </li>
        <li>
          <strong>Publicados por este app</strong> — event types this app has emitted recently.
        </li>
      </ul>
      <p>
        Friendly event names in the UI (for example <strong>Pedido confirmado</strong>, <strong>Compra recebida</strong>) map to
        the <code>*.v1</code> contract names below. You need permission to read the app; otherwise the tab shows{' '}
        <strong>Sem permissão</strong>.
      </p>
      <p>
        Workspace admins can pause subscriptions and retry dead deliveries from the platform <strong>Events</strong> admin page
        (outside the suite apps).
      </p>

      <h2 id="flows">Order-to-cash and procure-to-pay</h2>
      <div className="docs-table-wrap">
        <table className="docs-table">
          <thead>
            <tr>
              <th>When (trigger)</th>
              <th>Event</th>
              <th>Consumer action</th>
              <th>Result</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Sales confirms an order</td>
              <td>
                <code>sales.order_confirmed.v1</code>
              </td>
              <td>
                <code>billing.invoice_order_v1</code>
              </td>
              <td>Create the order invoice with agreed installments</td>
            </tr>
            <tr>
              <td>Same confirm</td>
              <td>
                <code>sales.reservation_requested.v1</code>
              </td>
              <td>
                <code>inventory.replace_reservation_v1</code>
              </td>
              <td>Replace reservations for current lines</td>
            </tr>
            <tr>
              <td>Inventory finishes reserving</td>
              <td>
                <code>inventory.order_reserved.v1</code>
              </td>
              <td>
                <code>sales.apply_reservation_v1</code>
              </td>
              <td>Update reservation chip (full, partial, or short)</td>
            </tr>
            <tr>
              <td>Produced line on confirm</td>
              <td>
                <code>sales.work_order_requested.v1</code>
              </td>
              <td>
                <code>production.create_for_line_v1</code>
              </td>
              <td>Open a work order for the line</td>
            </tr>
            <tr>
              <td>Payment gate changes</td>
              <td>
                <code>sales.order_gate_changed.v1</code>
              </td>
              <td>
                <code>production.apply_order_gate_v1</code>, <code>shipping.apply_order_gate_v1</code>
              </td>
              <td>Hold or release production and shipping</td>
            </tr>
            <tr>
              <td>Sales records a delivery</td>
              <td>
                <code>sales.delivery_recorded.v1</code>
              </td>
              <td>
                <code>inventory.issue_for_delivery_v1</code>
              </td>
              <td>Issue stock and consume reservations</td>
            </tr>
            <tr>
              <td>Shipment dispatches</td>
              <td>
                <code>shipping.shipment_dispatched.v1</code>
              </td>
              <td>
                <code>sales.apply_shipment_v1</code>
              </td>
              <td>Move order toward shipped / in fulfillment</td>
            </tr>
            <tr>
              <td>Shipment delivers</td>
              <td>
                <code>shipping.shipment_delivered.v1</code>
              </td>
              <td>
                <code>sales.apply_shipment_v1</code>
              </td>
              <td>Record delivered quantities on the order</td>
            </tr>
            <tr>
              <td>Customer payment posted</td>
              <td>
                <code>billing.order_payment_changed.v1</code>
              </td>
              <td>
                <code>sales.set_order_payment_v1</code>
              </td>
              <td>Store paid total on the Sales order</td>
            </tr>
            <tr>
              <td>Inventory receives a PO line</td>
              <td>
                <code>inventory.po_received.v1</code>
              </td>
              <td>
                <code>billing.bill_receipt_v1</code>
              </td>
              <td>Open supplier payable for the receipt (one per movement)</td>
            </tr>
            <tr>
              <td>Receipt reversed</td>
              <td>
                <code>inventory.receipt_reversed.v1</code>
              </td>
              <td>
                <code>billing.void_receipt_bill_v1</code>
              </td>
              <td>Void or flag the linked payable</td>
            </tr>
            <tr>
              <td>Order cancelled</td>
              <td>
                <code>sales.order_cancelled.v1</code>
              </td>
              <td>
                <code>inventory.release_order_v1</code>, <code>production.cancel_for_order_v1</code>,{' '}
                <code>billing.cancel_for_order_v1</code>
              </td>
              <td>Release stock, cancel work, void open invoices</td>
            </tr>
            <tr>
              <td>Product missing Inventory item</td>
              <td>
                <code>sales.product_needs_item.v1</code>
              </td>
              <td>
                <code>inventory.ensure_item_v1</code>
              </td>
              <td>Create item so sync can link SKU</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2 id="example">Example: PO received → supplier bill</h2>
      <ol>
        <li>
          In <Link to="/docs/suite/inventory">Inventory</Link>, open a purchase draft and <strong>Receber</strong> a line.
        </li>
        <li>
          Inventory posts the receipt movement and emits <code>inventory.po_received.v1</code> in the same transaction.
        </li>
        <li>
          Billing subscribes with <code>bill_receipt_v1</code>, creating an open <strong>Conta a pagar</strong> keyed to the
          movement (repeats do not duplicate).
        </li>
        <li>
          On <Link to="/docs/suite/billing">Contas a pagar</Link>, match the bill to the PO in the three-way view; approve and
          pay when ready.
        </li>
      </ol>

      <h2 id="related">Related</h2>
      <ul>
        <li>
          <Link to="/docs/cross-app">Cross-app sharing</Link> — exports, imports, and event naming
        </li>
        <li>
          <Link to="/docs/app-events">App events</Link> — platform dispatcher, jobs, and schedules (developer reference)
        </li>
      </ul>

      <DocPager />
    </article>
  );
}