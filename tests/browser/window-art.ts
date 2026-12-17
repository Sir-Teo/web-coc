/** Runs in the page, including images on scrollable rows and CSS-only button faces. */
export function windowArt(root: HTMLElement | SVGElement) {
  const paths = new Set<string>();
  const issues = new Set<string>();
  const text: Record<string, number> = {};
  const collect = (url: string) => {
    if (!url || url.startsWith('data:')) return;
    const { pathname } = new URL(url, document.baseURI);
    if (pathname.startsWith('/assets/')) paths.add(pathname.slice(1));
  };
  const backgrounds = (style: CSSStyleDeclaration) => {
    for (const property of [style.backgroundImage, style.borderImageSource, style.maskImage]) {
      if (!property || !property.includes('url(')) continue;
      for (const match of property.matchAll(/url\(["']?([^"')]+)["']?\)/g)) collect(match[1]);
    }
  };
  for (const el of [root, ...root.querySelectorAll<HTMLElement>('*')]) {
    if (!(el instanceof HTMLElement) || !el.checkVisibility({ checkVisibilityCSS: true })) continue;
    if (el instanceof HTMLImageElement) {
      collect(el.currentSrc || el.src);
      if (el.complete && el.src && !el.naturalWidth) issues.add('broken image ' + el.src);
    }
    const style = getComputedStyle(el);
    backgrounds(style);
    for (const pseudo of ['::before', '::after']) {
      const layer = getComputedStyle(el, pseudo);
      if (layer.content !== 'none' && layer.content !== 'normal') backgrounds(layer);
    }
    const hasText = Array.from(el.childNodes).some(
      (node) => node.nodeType === Node.TEXT_NODE && /[a-z0-9]/i.test(node.textContent ?? ''),
    );
    if (!hasText && !el.matches('input,textarea,select')) continue;
    const family = style.fontFamily.split(',')[0].replace(/['"]/g, '').trim();
    text[family] = (text[family] ?? 0) + 1;
    if (!['Clash Headline', 'Clash Text'].includes(family)) {
      issues.add(`${el.localName}.${el.className} uses ${family}`);
    }
  }
  return { paths: [...paths].sort(), text, issues: [...issues] };
}
