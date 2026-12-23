import { Link } from 'react-router-dom';
import { CORE_REPO_URL, SKILLS_URL } from '../../config';
import { CodeBlock } from '../CodeBlock';
import { DocPager } from '../DocPager';
import { usePageMeta } from '../usePageMeta';

export function SkillsPage() {
  usePageMeta(
    'Agent skills — Flutics docs',
    'Official Flutics agent skills for Claude Code, Cursor, and Codex, plus MCP for automated publish loops.',
    '/docs/skills',
  );

  return (
    <article className="docs-prose">
      <h1>Agent skills</h1>
      <p className="docs-lead">
        Three Markdown skills in the core repo replace a monolithic apps guide. Clone the repository first — install commands
        assume a checkout of <code>skills/</code> on disk.
      </p>

      <CodeBlock label="terminal">{`git clone https://github.com/flutics/flutics`}</CodeBlock>

      <h2 id="skills">The three skills</h2>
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
                <code>flutics.yaml</code>, tables/RLS, queries/actions, SDK UI
              </td>
            </tr>
            <tr>
              <td>
                <a href={`${CORE_REPO_URL}/tree/main/skills/flutics-cross-app`} rel="noopener noreferrer">
                  flutics-cross-app
                </a>
              </td>
              <td>Exports, imports, grants, app events</td>
            </tr>
            <tr>
              <td>
                <a href={`${CORE_REPO_URL}/tree/main/skills/flutics-cli-publish`} rel="noopener noreferrer">
                  flutics-cli-publish
                </a>
              </td>
              <td>
                <code>flutics</code> CLI, publish, MCP, bundles, CI tokens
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
          <strong>Cursor:</strong> copy each <code>SKILL.md</code> into <code>.cursor/rules/</code>, or <code>@</code>-reference
          these paths from <code>AGENTS.md</code>.
        </li>
        <li>
          <strong>Codex / OpenCode:</strong> point <code>AGENTS.md</code> at the <code>skills/flutics-*/SKILL.md</code> paths.
        </li>
      </ul>
      <p>No separate packaging — plain Markdown with YAML frontmatter (<code>name</code>, <code>description</code>).</p>

      <h2 id="mcp">MCP for agents</h2>
      <p>
        Run <code>flutics mcp</code> for stdio, or call <code>https://&lt;host&gt;/mcp</code> with a Bearer token. The publish
        loop is <code>get_manifest_schema</code> → <code>scaffold_app</code> → <code>validate_manifest</code> →{' '}
        <code>publish_app</code> (<code>dry_run</code> first) → <code>run_query</code> / <code>run_action</code>. Details are in{' '}
        <Link to="/docs/cli#mcp">CLI &amp; publishing — MCP</Link>.
      </p>

      <DocPager />
    </article>
  );
}