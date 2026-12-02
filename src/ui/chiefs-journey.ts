import source from '../../reference/hud/chiefs-journey.json';
import { html } from './html';

export function chiefsJourney(current: number) {
  const groups = source.tiers.map((tier, index) => {
    const level = index + 1, locked = level > current;
    const cards = tier.map(card => {
      const face = card.category === 'townhall' ? 'hall' : card.category === 'feature' ? 'feature' : 'item';
      return `<article class="cj-card cj-${face}">
        <img class="cj-portrait" loading="lazy" src="/${card.image}" alt="">
        <img class="cj-category" src="/assets/hud-native/chiefs-journey/category-${card.category}.webp" alt="${html(card.category.replace('_', ' '))}">
        ${locked ? '<img class="cj-lock" src="/assets/hud-native/chiefs-journey/lock.webp" alt="Locked">' : ''}
        <h3>${html(card.title)}</h3><p>${html(card.description)}</p></article>`;
    }).join('');
    return `<section class="cj-tier" data-level="${level}" aria-label="Town Hall ${level}">${cards}</section>`;
  }).join('');
  const milestones = source.tiers.map(([hall], i) => `<button type="button" data-cj-level="${i + 1}"
    aria-label="Town Hall ${i + 1}${i + 1 === current ? ', current village level' : ''}">
    <img loading="lazy" src="/${hall.image}" alt=""><b>${i + 1}</b></button>`).join('');
  return `<div class="modal-backdrop opening-form-backdrop"><section class="chiefs-window" role="dialog" aria-modal="true" aria-labelledby="modal-title">
    <h2 id="modal-title">${html(source.title)}</h2><button class="cj-close" data-action="close" aria-label="Close Chief's Journey"></button>
    <button class="cj-prev" data-cj-step="-1" aria-label="Previous Town Hall"></button><strong class="cj-level" aria-live="polite">Town Hall ${current}</strong>
    <button class="cj-next" data-cj-step="1" aria-label="Next Town Hall"></button>
    <div class="cj-road" tabindex="0" role="region" aria-label="Town Hall unlocks">${groups}</div>
    <nav class="cj-milestones" aria-label="Town Hall levels">${milestones}</nav></section></div>`;
}

/** Header arrows, milestone taps and a free horizontal swipe all follow the same road. */
export function mountChiefsJourney(root: HTMLElement, current: number) {
  const road = root.querySelector<HTMLElement>('.cj-road')!;
  const groups = Array.from(road.querySelectorAll<HTMLElement>('.cj-tier'));
  const marks = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-cj-level]'));
  const previous = root.querySelector<HTMLButtonElement>('.cj-prev')!;
  const next = root.querySelector<HTMLButtonElement>('.cj-next')!;
  const title = root.querySelector<HTMLElement>('.cj-level')!;
  let level = 0;
  function activate(value: number) {
    if (level === value) return;
    level = value;
    title.textContent = `Town Hall ${value}`;
    previous.disabled = value === 1;
    next.disabled = value === groups.length;
    for (const [i, mark] of marks.entries()) {
      if (i + 1 === value) mark.setAttribute('aria-current', 'step');
      else mark.removeAttribute('aria-current');
    }
    marks[value - 1].scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  function go(value: number) {
    value = Math.max(1, Math.min(groups.length, value));
    road.scrollLeft = groups[value - 1].offsetLeft;
    activate(value);
  }
  previous.onclick = () => go(level - 1);
  next.onclick = () => go(level + 1);
  for (const [i, mark] of marks.entries()) mark.onclick = () => go(i + 1);
  road.onscroll = () => {
    // Rounding between composited scroll offsets and layout pixels differs across engines.
    const following = groups.findIndex(group => group.offsetLeft > road.scrollLeft + 2);
    activate(following < 0 ? groups.length : Math.max(1, following));
  };
  road.onkeydown = event => {
    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      go(event.key === 'Home' ? 1 : groups.length);
    }
  };
  // A vertical mouse wheel over this horizontal catalog follows the card sequence.
  road.addEventListener('wheel', event => {
    if (Math.abs(event.deltaY) <= Math.abs(event.deltaX) || event.ctrlKey) return;
    const before = road.scrollLeft;
    road.scrollLeft += event.deltaY * (event.deltaMode === 1 ? 16 : 1);
    if (before !== road.scrollLeft) event.preventDefault();
  }, { passive: false });
  go(current);
  let width = road.clientWidth;
  const size = new ResizeObserver(() => {
    if (road.clientWidth === width) return;
    width = road.clientWidth;
    go(level);
  });
  size.observe(road);
  return () => size.disconnect();
}
