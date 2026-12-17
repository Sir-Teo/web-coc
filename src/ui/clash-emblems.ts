const svgCache = new Map<string, string>();

/** Faceted Clash resource emblem SVGs (Gold Coin, Elixir Drop, Dark Elixir Drop, Emerald Gem). */
export function resourceEmblemSvg(kind: 'gold' | 'elixir' | 'dark' | 'gem'): string {
  const key = `res:${kind}`;
  const cached = svgCache.get(key);
  if (cached) return cached;
  let markup: string;
  if (kind === 'gold') {
    markup = `<svg class="resource-svg gold" viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="rcg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fff49c"/><stop offset="50%" stop-color="#f4b71a"/><stop offset="100%" stop-color="#a86204"/></linearGradient></defs><circle cx="12" cy="12" r="10" fill="url(#rcg)" stroke="#4c2903" stroke-width="1.9"/><circle cx="12" cy="12" r="6.8" fill="none" stroke="#fff4a8" stroke-width="1.3" opacity="0.82"/><path d="M12,7.2 L13.4,10.6 L16.8,12 L13.4,13.4 L12,16.8 L10.6,13.4 L7.2,12 L10.6,10.6 Z" fill="#fff9cf"/></svg>`;
  } else if (kind === 'elixir') {
    markup = `<svg class="resource-svg elixir" viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="reg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#ffb8ff"/><stop offset="50%" stop-color="#d430e0"/><stop offset="100%" stop-color="#750c82"/></linearGradient></defs><path d="M12,2.2 C12,2.2 19.5,10.4 19.5,15.1 C19.5,19.3 16.1,22 12,22 C7.9,22 4.5,19.3 4.5,15.1 C4.5,10.4 12,2.2 12,2.2 Z" fill="url(#reg)" stroke="#3d0647" stroke-width="1.9" stroke-linejoin="round"/><ellipse cx="9.6" cy="13.8" rx="1.9" ry="3.2" transform="rotate(-18 9.6 13.8)" fill="#ffe0ff" opacity="0.72"/></svg>`;
  } else if (kind === 'dark') {
    markup = `<svg class="resource-svg dark" viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="rdg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#8b69b5"/><stop offset="48%" stop-color="#35204d"/><stop offset="100%" stop-color="#140b21"/></linearGradient></defs><path d="M12,2.2 C12,2.2 19.5,10.4 19.5,15.1 C19.5,19.3 16.1,22 12,22 C7.9,22 4.5,19.3 4.5,15.1 C4.5,10.4 12,2.2 12,2.2 Z" fill="url(#rdg)" stroke="#0d0617" stroke-width="1.9" stroke-linejoin="round"/><ellipse cx="9.5" cy="13.8" rx="1.8" ry="3.1" transform="rotate(-18 9.5 13.8)" fill="#c7a3ff" opacity="0.68"/></svg>`;
  } else {
    markup = `<svg class="resource-svg gem" viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="rgg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#a6ffbe"/><stop offset="52%" stop-color="#22bd55"/><stop offset="100%" stop-color="#0a6b28"/></linearGradient></defs><polygon points="12,2 21,9.5 17.5,21.5 6.5,21.5 3,9.5" fill="url(#rgg)" stroke="#083d17" stroke-width="1.9" stroke-linejoin="round"/><polygon points="12,4.6 17.6,9.5 12,18.8 6.4,9.5" fill="#d4ffe0" opacity="0.45"/></svg>`;
  }
  svgCache.set(key, markup);
  return markup;
}
