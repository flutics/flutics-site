import { Link } from 'react-router-dom';
import { DocPager } from '../DocPager';
import { usePageMeta } from '../usePageMeta';

export function SalesPage() {
  usePageMeta(
    'Sales — Flutics docs',
    'Quotes, orders, customers, and pipeline in the Flutics Sales app.',
    '/docs/suite/sales',
  );

  return (
    <article className="docs-prose">
      <h1>Sales</h1>
      <p className="docs-lead">
        The <strong>Sales</strong> app is the CRM and order desk. UI labels are available in English and Brazilian
        Portuguese. Cross-app steps run through <Link to="/docs/suite/automations">event automations</Link> (for example
        Billing invoices on confirm and Inventory reserves stock).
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
              <td>Sales</td>
              <td>Pipeline</td>
              <td>Deal stages from lead to won or lost</td>
            </tr>
            <tr>
              <td>Sales</td>
              <td>Orders</td>
              <td>Sales orders and fulfillment status</td>
            </tr>
            <tr>
              <td>Sales</td>
              <td>Quotes</td>
              <td>Quotes before they become orders</td>
            </tr>
            <tr>
              <td>Sales</td>
              <td>Activities</td>
              <td>Tasks and follow-ups</td>
            </tr>
            <tr>
              <td>Records</td>
              <td>Companies, Contacts, Products</td>
              <td>Accounts, people, catalog (product BOM for costing)</td>
            </tr>
            <tr>
              <td>System</td>
              <td>Automations</td>
              <td>Events this app publishes and consumes</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2 id="quotes">Quotes</h2>
      <ol>
        <li>
          Open <strong>Quotes</strong> → <strong>New quote</strong>.
        </li>
        <li>Add lines and validity; send to the customer when ready.</li>
        <li>Convert an accepted quote into an <strong>Order</strong>.</li>
      </ol>
      <p>
        Use <strong>Export CSV</strong> on list pages that offer it. Bill the order from{' '}
        <Link to="/docs/suite/billing">Billing</Link> after confirmation.
      </p>

      <h2 id="orders">Orders</h2>
      <ol>
        <li>Open <strong>Orders</strong> and select an order.</li>
        <li>
          In <strong>draft</strong>, use <strong>Edit</strong> for lines and the customer.
        </li>
        <li>
          Choose <strong>Confirm order</strong>. The app publishes <code>sales.order_confirmed.v1</code> so Billing can
          create the invoice, emits <code>sales.reservation_requested.v1</code> for Inventory, and requests production work
          orders for made-to-order lines when applicable.
        </li>
        <li>
          Watch the reservation chip and line timeline. Inventory answers with <code>inventory.order_reserved.v1</code>; use{' '}
          <strong>Reserve</strong> again after line changes if needed.
        </li>
        <li>
          Record deliveries on the order; each posts <code>sales.delivery_recorded.v1</code> so Inventory issues stock. Cancel
          with the cancel action (<code>sales.order_cancelled.v1</code>).
        </li>
      </ol>
      <p>
        Payment totals on the order update when Billing posts <code>billing.order_payment_changed.v1</code>. Shipping
        dispatch and delivery events move order status through <code>apply_shipment_v1</code>.
      </p>

      <h2 id="customers">Customers and products</h2>
      <ul>
        <li>
          <strong>Companies</strong> — <strong>Import CSV</strong> / <strong>Export CSV</strong> on the list.
        </li>
        <li>
          <strong>Products</strong> — <strong>Bill of materials</strong> on the product for sales-side BOM lines.
        </li>
      </ul>

      <h2 id="related">Related</h2>
      <ul>
        <li>
          <Link to="/docs/suite/billing">Billing</Link> — invoices and installments
        </li>
        <li>
          <Link to="/docs/suite/inventory">Inventory</Link> — reservations and issues
        </li>
        <li>
          <Link to="/docs/suite/production">Production</Link> — work orders from confirmed lines
        </li>
        <li>
          <Link to="/docs/suite/shipping">Shipping</Link> — shipments tied to orders
        </li>
      </ul>

      <DocPager />
    </article>
  );
}