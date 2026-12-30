import { Link } from 'react-router-dom';
import { DocPager } from '../DocPager';
import { usePageMeta } from '../usePageMeta';

export function CollaborationPage() {
  usePageMeta(
    'Comments, mentions and notifications — Flutics docs',
    'Row comments, @mentions, the shell notifications inbox, and mention preferences in Flutics workspaces.',
    '/docs/suite/collaboration',
  );

  return (
    <article className="docs-prose">
      <h1>Comments, mentions and notifications</h1>
      <p className="docs-lead">
        Flutics workspaces share context through row comments on app records, an in-shell notifications inbox, and optional
        email for @mentions. The Business Suite order apps do not embed comment threads in their UIs today; other apps (for
        example <strong>Roadmap</strong> issues) and custom apps can use the SDK.
      </p>

      <h2 id="comments">Row comments (apps)</h2>
      <p>
        Apps call <code>comments.add(table, rowId, body)</code> from <code>@flutics/sdk</code>. The body can include a
        workspace member email like <code>@user@company.com</code> to notify that person. <code>comments.list</code> returns the
        thread; authors can <code>comments.edit</code> or <code>comments.remove</code> their own messages only.
      </p>
      <p>
        Comments require a row the current user may read under the app&apos;s row-level rules. Mentions never bypass RLS.
      </p>

      <h2 id="inbox">Notifications in the shell</h2>
      <ol>
        <li>
          Click the bell icon in the workspace header (<strong>Notifications</strong>).
        </li>
        <li>
          Unread items show who mentioned you and in which app (for example <em>… mentioned you in Sales</em>).
        </li>
        <li>
          Open an item to jump to the record, or choose <strong>Mark all read</strong>.
        </li>
      </ol>

      <h2 id="prefs">Mention preferences</h2>
      <ol>
        <li>
          Open <strong>Settings</strong> (your profile).
        </li>
        <li>
          Under <strong>Mention notifications</strong>, choose inbox only, inbox and email, or off.
        </li>
      </ol>
      <p>Edits to mention text in an existing comment do not re-send notifications.</p>

      <h2 id="inbox-app">Inbox app (conversations)</h2>
      <p>
        The separate <strong>Inbox</strong> app handles customer conversation threads (for example Instagram DMs through the Meta
        integration). That is messaging with external contacts, not the same as internal row comments on ERP records. See Inbox
        settings inside the app for channel connection.
      </p>

      <h2 id="shared">Shared workspace access</h2>
      <p>
        Users who open an app only through <Link to="/docs/suite">Shared with me</Link> run as a shared principal: they see the
        shared app surface and queries allowed by row-level rules, not workspace admin pages. Comments and notifications follow
        the same membership and mention rules as full members when the app exposes comment UI.
      </p>

      <DocPager />
    </article>
  );
}