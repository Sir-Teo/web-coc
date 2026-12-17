import { html, n } from './menu-controls';

export const deployedUnit = (
  name: string,
  image: string | undefined,
  count: number,
  level?: number,
) => {
  const label = html(`${count} × ${name}${level ? `, level ${level}` : ''}`);
  return `<span class="result-unit" role="img" aria-label="${label}" title="${label}">
      ${image ? `<img alt="" src="${image}">` : ''}<b>×${n(count)}</b>${level ? `<small>${level}</small>` : ''}</span>`;
};
