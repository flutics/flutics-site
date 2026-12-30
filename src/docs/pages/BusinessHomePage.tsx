import { Link } from 'react-router-dom';
import { DocPager } from '../DocPager';
import { usePageMeta } from '../usePageMeta';

export function BusinessHomePage() {
  usePageMeta(
    'Business home — Flutics docs',
    'Workspace Home KPIs, folders, Shared with me, and how the Business Suite apps fit together.',
    '/docs/suite',
  );

  return (
    <article className="docs-prose">
      <h1>Business home</h1>
      <p className="docs-lead">
        After sign-in, open a workspace and choose <strong>Home</strong> in the sidebar. The page summarizes the workspace,
        what changed recently, folders, shares from other teams, and pinned apps.
      </p>
      <img
        className="docs-shot"
        src="/screens/docs/business-home.jpg"
        alt="Business home for the Alder Light Co. workspace: KPI strip, recent changes, folders and Shared with me"
        width="1280"
        height="800"
        loading="lazy"
      />

      <h2 id="suite">What is in the Business Suite</h2>
      <p>Order-to-cash and procure-to-pay apps in flutics-apps include:</p>
      <ul>
        <li>
          <strong>Sales</strong> (<code>sales</code>) — pipeline, quotes, orders, customers, products
        </li>
        <li>
          <strong>Billing</strong> (<code>billing</code>) — receivables, payables, invoices, recurring templates, cash flow
        </li>
        <li>
          <strong>Inventory</strong> (<code>inventory</code>) — stock, purchase drafts, suppliers, receipts
        </li>
        <li>
          <strong>Production</strong> (<code>production</code>) — work orders, BOMs, shop floor
        </li>
        <li>
          <strong>Shipping</strong> (<code>shipping</code>) — shipments, deliveries, carriers
        </li>
        <li>
          <strong>Command Center</strong> (<code>command-center</code>) — company health, order funnel, stations, rules
        </li>
        <li>
          <strong>Import</strong> (<code>import</code>) — Dolibarr CSV loader into Sales, Billing, and Inventory
        </li>
      </ul>
      <p>
        The same repo also ships <strong>Inbox</strong>, <strong>People</strong>, <strong>Legal</strong>,{' '}
        <strong>Marketing</strong>, and <strong>Roadmap</strong>. Suite guides start at{' '}
        <Link to="/docs/suite/sales">Sales</Link>.
      </p>

      <h2 id="kpis">KPI strip</h2>
      <p>The top row on Home shows four counts:</p>
      <ul>
        <li>
          <strong>Apps</strong> — published apps in this workspace
        </li>
        <li>
          <strong>Shared with me</strong> — apps another workspace shared into your org
        </li>
        <li>
          <strong>Published this week</strong> — app versions published in the last seven days
        </li>
        <li>
          <strong>Folders</strong> — top-level folders (open one to browse apps in the catalog)
        </li>
      </ul>
      <p>
        Operating metrics (pipeline, receivables, stock alerts) live inside suite apps—especially{' '}
        <strong>Command Center</strong> on <strong>Visão geral</strong>, which reads health exports from Sales, Billing,
        Inventory, Production, and Shipping.
      </p>

      <h2 id="activity">What changed</h2>
      <p>
        The <strong>What changed</strong> panel lists recent workspace audit events for admins (app publish, shares, folder
        shares, user and role changes). Members without audit access see recently published apps instead.
      </p>

      <h2 id="folders">Folders</h2>
      <ol>
        <li>Scroll to <strong>Folders</strong> on Home, or open <strong>Catalog</strong> and use breadcrumbs.</li>
        <li>Click a folder card to filter the catalog to apps inside it.</li>
        <li>
          Workspace admins and builders can choose <strong>New folder</strong>, drag apps onto a folder, or use{' '}
          <strong>Move to folder</strong> on an app card.
        </li>
      </ol>
      <p>Folders organize shortcuts only; they do not replace workspace roles or row-level security.</p>

      <h2 id="shared">Shared with me</h2>
      <p>
        Home and the sidebar page <strong>Shared with me</strong> list apps shared from another workspace in the same
        organization. Cards show the app name, source workspace, who shared it, and <strong>Viewer</strong> (read-only
        queries) or another level. When the share allows opted-in actions, the card notes{' '}
        <em>Read-only queries plus opted-in actions</em> (manifest <code>allow_shared: true</code> on specific actions).
      </p>
      <p>
        Shares can target a user, workspace, workspace group, org <strong>team</strong>, or link. Recipients cannot publish,
        delete, move, or manage shares. To grant shares from your workspace, open <strong>Share</strong> on an app or folder in
        the catalog; enable cross-workspace sharing under workspace settings first if it is off.
      </p>

      <h2 id="pinned">Pinned apps</h2>
      <p>
        Pin apps from the catalog to keep them in the sidebar and on Home under <strong>Pinned</strong>. Open any suite app
        from a pin, a folder, or <strong>Jump to…</strong> in the header.
      </p>

      <DocPager />
    </article>
  );
}