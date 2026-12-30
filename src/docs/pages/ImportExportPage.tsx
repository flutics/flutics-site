import { Link } from 'react-router-dom';
import { DocPager } from '../DocPager';
import { usePageMeta } from '../usePageMeta';

export function ImportExportPage() {
  usePageMeta(
    'CSV import and export — Flutics docs',
    'CSV import and export in the Business Suite, Dolibarr migration, and bank statement files.',
    '/docs/suite/import-export',
  );

  return (
    <article className="docs-prose">
      <h1>CSV import and export</h1>
      <p className="docs-lead">
        Day-to-day suite work uses in-app CSV buttons (Brazilian spreadsheet format: UTF-8 BOM, <code>;</code> separator).
        Historical ERP loads use the <strong>Importação</strong> app or the Dolibarr migration guide.
      </p>

      <h2 id="sales">Sales</h2>
      <ul>
        <li>
          <strong>Empresas</strong> — <strong>Importar CSV</strong> opens a file picker and preview; <strong>Exportar CSV</strong>{' '}
          on the list.
        </li>
        <li>
          <strong>Contatos</strong>, <strong>Pedidos</strong>, <strong>Pipeline</strong> — <strong>Exportar CSV</strong> where
          shown on the toolbar.
        </li>
      </ul>

      <h2 id="inventory">Inventory</h2>
      <ul>
        <li>
          <strong>Estoque</strong> — export the grid to CSV from the list action.
        </li>
        <li>
          <strong>Minutas</strong> — <strong>CSV</strong> exports open draft lines for review.
        </li>
      </ul>

      <h2 id="billing">Billing</h2>
      <ul>
        <li>
          <strong>Faturas</strong> and <strong>Pagamentos</strong> — <strong>Exportar CSV</strong> on the list.
        </li>
        <li>
          <strong>Fluxo de caixa</strong> — export summary and open-item CSVs from the page actions.
        </li>
        <li>
          <strong>Conciliação</strong> — import bank <strong>CSV</strong> or <strong>OFX</strong> (not a master-data export;
          statement lines for matching).
        </li>
      </ul>
      <p>Saved files use the browser download API; formula-like cells are neutralized on export.</p>

      <h2 id="dolibarr">Dolibarr migration (bulk load)</h2>
      <p>
        For a full legacy cutover, prepare Dolibarr exports and follow{' '}
        <Link to="/docs/dolibarr-migration">Migrate from Dolibarr</Link>. That path covers customers, products, orders,
        invoices, payments, suppliers, and payables in load order with idempotent upserts.
      </p>
      <p>
        In the workspace, open the <strong>Importação</strong> app (<code>import</code>) to map Dolibarr CSV columns to Sales,
        Billing, and Inventory import actions (accounts, contacts, products, stock, orders, invoices, payments, supplier bills).
        Use it after the dependent apps are published and imports are granted.
      </p>

      <h2 id="related">Related</h2>
      <ul>
        <li>
          <Link to="/docs/suite/billing">Billing</Link> — <strong>Importar de Vendas</strong> for order invoicing (not CSV)
        </li>
        <li>
          <Link to="/docs/skills">Agent skills</Link> — <code>flutics-dolibarr-migration</code> skill for CSV prep and
          verification
        </li>
      </ul>

      <DocPager />
    </article>
  );
}