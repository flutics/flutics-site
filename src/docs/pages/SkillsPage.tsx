import { Link } from 'react-router-dom';
import { CORE_REPO_URL, SKILLS_URL } from '../../config';
import { CodeBlock } from '../CodeBlock';
import { DocPager } from '../DocPager';
import { usePageMeta } from '../usePageMeta';

export function SkillsPage() {
  usePageMeta(
    'Agent skills — Flutics docs',
    'Official Flutics agent skills for Claude Code, Cursor, Codex, and OpenCode, plus MCP for automated publish loops.',
    '/docs/skills',
  );

  return (
    <article className="docs-prose">
      <h1>Agent skills</h1>
      <p className="docs-lead">
        Four Agent Skills ship in the core repo. Clone the repository first — install commands assume a checkout of{' '}
        <code>skills/</code> on disk.
      </p>

      <CodeBlock label="terminal">{`git clone https://github.com/flutics/flutics`}</CodeBlock>

      <h2 id="skills">The four skills</h2>
      <div className="docs-table-wrap">
        <table className="docs-table">
          <thead>
            <tr>
              <th>Skill</th>
              <th>Use when</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <a href={`${CORE_REPO_URL}/tree/main/skills/flutics-app-builder`} rel="noopener noreferrer">
                  flutics-app-builder
                </a>
              </td>
              <td>
                <code>flutics.yaml</code>, tables/RLS, queries/actions, <code>share_with</code> exports/imports/events,
                SDK UI, CLI validate &amp; publish
              </td>
            </tr>
            <tr>
              <td>
                <a href={`${CORE_REPO_URL}/tree/main/skills/flutics-testing-and-review`} rel="noopener noreferrer">
                  flutics-testing-and-review
                </a>
              </td>
              <td>Go/web/Playwright tests, security checklist, lean PR hygiene</td>
            </tr>
            <tr>
              <td>
                <a href={`${CORE_REPO_URL}/tree/main/skills/flutics-mcp-operator`} rel="noopener noreferrer">
                  flutics-mcp-operator
                </a>
              </td>
              <td>Workspace MCP operations, read/write confirmations, audit logging</td>
            </tr>
            <tr>
              <td>
                <a href={`${CORE_REPO_URL}/tree/main/skills/flutics-dolibarr-migration`} rel="noopener noreferrer">
                  flutics-dolibarr-migration
                </a>
              </td>
              <td>
                Dolibarr CSV prep, <code>erp-import</code> run tracking, load order, idempotent upserts, verification
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        Full index:{' '}
        <a href={SKILLS_URL} rel="noopener noreferrer">
          {SKILLS_URL}
        </a>
      </p>

      <h2 id="install">Install per tool</h2>
      <ul>
        <li>
          <strong>Claude Code:</strong> <code>cp -r skills/flutics-* ~/.claude/skills/</code> (or project{' '}
          <code>.claude/skills/</code>).
        </li>
        <li>
          <strong>Cursor:</strong> copy each <code>skills/flutics-*/</code> folder into <code>.cursor/skills/</code>, or
          reference the paths from <code>.cursor/rules/</code> / <code>AGENTS.md</code>.
        </li>
        <li>
          <strong>Codex:</strong> point <code>AGENTS.md</code> at the <code>skills/flutics-*/SKILL.md</code> paths (Codex reads{' '}
          <code>AGENTS.md</code>), or copy the folders into your Codex skills directory.
        </li>
        <li>
          <strong>OpenCode:</strong> point <code>AGENTS.md</code> at the same paths (OpenCode reads <code>AGENTS.md</code>), or
          copy the folders into its skills directory.
        </li>
      </ul>
      <p>No separate packaging — plain Markdown with YAML frontmatter (<code>name</code>, <code>description</code>).</p>

      <h2 id="mcp">MCP for agents</h2>
      <p>
        Run <code>flutics mcp</code> for stdio, or call <code>https://&lt;host&gt;/mcp</code> with a Bearer token. The publish
        loop is <code>get_manifest_schema</code> → <code>scaffold_app</code> → <code>validate_manifest</code> →{' '}
        <code>publish_app</code> (<code>dry_run</code> first) → <code>run_query</code> / <code>run_action</code>. For workspace
        MCP guardrails and confirmations, use the <code>flutics-mcp-operator</code> skill. Details are in{' '}
        <Link to="/docs/cli#mcp">CLI &amp; publishing — MCP</Link>.
      </p>

      <DocPager />
    </article>
  );
}