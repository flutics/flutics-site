import { useEffect } from 'react';
import { SITE_URL } from '../config';

const attr = (sel: string, name: string, value: string) => {
  const el = document.querySelector(sel);
  const prev = el?.getAttribute(name) ?? null;
  if (el) el.setAttribute(name, value);
  return () => {
    if (el && prev !== null) el.setAttribute(name, prev);
  };
};

// Sets per-page head tags and restores the landing defaults on unmount (SPA navigation back to `/`).
export function usePageMeta(title: string, description: string, path: string) {
  useEffect(() => {
    const url = `${SITE_URL}${path}`;
    const prevTitle = document.title;
    document.title = title;
    const restore = [
      attr('meta[name="description"]', 'content', description),
      attr('link[rel="canonical"]', 'href', url),
      attr('meta[property="og:url"]', 'content', url),
      attr('meta[property="og:title"]', 'content', title),
      attr('meta[property="og:description"]', 'content', description),
      attr('meta[name="twitter:title"]', 'content', title),
      attr('meta[name="twitter:description"]', 'content', description),
    ];
    return () => {
      document.title = prevTitle;
      restore.forEach((r) => r());
    };
  }, [title, description, path]);
}
