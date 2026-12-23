import { useState } from 'react';

type Props = {
  label: string;
  children: string;
};

export function CodeBlock({ label, children }: Props) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(children);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="code code-block">
      <div className="code-h">
        <span>{label}</span>
        <button type="button" className="code-copy" onClick={() => void copy()} aria-label={copied ? 'Copied' : 'Copy code'}>
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre>
        <code>{children}</code>
      </pre>
    </div>
  );
}