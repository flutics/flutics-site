import { useState } from 'react';
import { CONTACT_EMAIL } from '../config';

export const TOPICS = ['Product demo', 'Self-hosting', 'SDK and custom apps', 'AI assistants (MCP)', 'Something else'];

type Status = 'idle' | 'sending' | 'sent' | 'failed';

export function Contact({ topic, onTopic }: { topic: string; onTopic: (t: string) => void }) {
  const [status, setStatus] = useState<Status>('idle');
  // What to fix, when the server rejects the input.
  const [reason, setReason] = useState('');

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    setStatus('sending');
    setReason('');
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        signal: AbortSignal.timeout(20_000),
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (res.status === 400 || res.status === 429) setReason(data.error ?? '');
      // Only the function answers { ok: true }; a static host can return 200 with the page.
      if (!res.ok || !data.ok) throw new Error();
      form.reset();
      setStatus('sent');
    } catch {
      setStatus('failed');
    }
  };

  return (
    <section className="section" id="contact" aria-labelledby="contact-title">
      <div className="wrap split">
        <div>
          <h2 id="contact-title">Talk to us about your company.</h2>
          <p className="lead">
            Ask for a walkthrough, help with self-hosting or technical details. Tell us what your team does today and
            we’ll reply by email.
          </p>
          <p className="contact-mail">
            Prefer your own email? Write to <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
          </p>
        </div>
        <form className="card contact-form" onSubmit={submit}>
          <label>
            Name
            <input name="name" autoComplete="name" maxLength={100} required />
          </label>
          <label>
            Work email
            <input name="email" type="email" autoComplete="email" maxLength={200} pattern="[^@\s<>,;]+@[^@\s<>,;]+\.[^@\s<>,;]+" title="An address like name@company.com" required />
          </label>
          <label>
            Company <span>(optional)</span>
            <input name="company" autoComplete="organization" maxLength={150} />
          </label>
          <label>
            Topic
            <select name="topic" value={topic} onChange={(e) => onTopic(e.target.value)}>
              {TOPICS.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <label className="full">
            Message
            <textarea name="message" rows={4} maxLength={4000} required />
          </label>
          {/* Honeypot: hidden from people, filled by bots. */}
          <input className="hp" name="hp_check" tabIndex={-1} autoComplete="off" aria-hidden="true" />
          <div className="full">
            <button className="btn primary" type="submit" disabled={status === 'sending'}>
              {status === 'sending' ? 'Sending…' : 'Send message'}
            </button>
            <p className="form-note">We use these details only to reply to you.</p>
            <p role="status" className={`form-status ${status}`}>
              {status === 'sent' && 'Message sent. We’ll reply by email.'}
              {status === 'failed' && (
                <>
                  Your message wasn’t sent. {reason ? `${reason}. Or write to` : 'Try again, or write to'} <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
                </>
              )}
            </p>
          </div>
        </form>
      </div>
    </section>
  );
}
