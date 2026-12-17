import layout from '../../reference/hud/building-items-19.json';
import { isCollector } from '../game/collector-production';
import { boostItem, MAGIC_ITEMS } from '../game/magic-items';
import type { Building, GameModel } from '../game/model';
import { buildingButton } from './building-menu';
import { magicRuneNote } from './inventory-window';
import { inventoryIcon } from './magic-inventory';
import { html, n } from './menu-controls';

type Role = keyof typeof layout.actions;
const builderPotion = boostItem('builders');
const resourcePotion = boostItem('resources');

// SC6 bounds are relative to the center of each square. Resolve the slot
// geometry once, and let the same media query as the face select the variant.
function slots(face: typeof layout.actions.fill.standard, prefix: string) {
  const pct = (v: number) => (100 * v) / face.size;
  const inset = ([l, t, r, b]: number[]) =>
    `${50 + pct(t)}% ${50 - pct(r)}% ${50 - pct(b)}% ${50 + pct(l)}%`;
  return `--${prefix}icon:${inset(face.icon)};--${prefix}count:${inset(face.amount)};--${prefix}caption:${inset(face.caption)};--${prefix}amount-size:${pct(face.countSize)}cqw;--${prefix}label-size:${pct(face.labelSize)}cqw;`;
}
const styles = Object.fromEntries(
  Object.entries(layout.actions).map(([key, { standard, phone }]) => [
    key,
    slots(standard, '') + slots(phone, 'phone-'),
  ]),
);

function consumable(b: Building) {
  if (b.upgradeEnd) return builderPotion;
  if (b.constructing) return;
  if (isCollector(b.kind)) return resourcePotion;
  if (Object.hasOwn(layout.storage, b.kind))
    return layout.storage[b.kind as keyof typeof layout.storage].item;
}

export function selectedItemBuilding(m: GameModel, kind: string, id: number) {
  if (m.selected !== id || m.battle) return;
  const b = m.state.buildings.find((entry) => entry.id === id);
  return b && consumable(b) === kind ? b : undefined;
}

export function buildingItemActions(m: GameModel, b: Building, blocked: boolean) {
  const controls: string[] = [];
  function add(role: Role, kind: string, action: string, label: string, issue?: string) {
    const held = m.magicItemCount(kind);
    const hint = issue ?? MAGIC_ITEMS[kind].name;
    controls.push(
      buildingButton(
        'magic_item_upgrade',
        action,
        `<span class="item-slots" style="${styles[role]}">${inventoryIcon(kind)}<b>${n(held)}</b><span>${html(layout.actions[role].label)}</span></span>`,
        'game-btn building-item',
        `data-building-item="${kind}" data-item-building="${b.id}" data-item-role="${role}" aria-label="${html(label)}" aria-description="${html(issue ?? n(held) + ' held')}" title="${html(hint)}" ${issue ? 'disabled' : ''}`,
      ),
    );
  }
  if (b.upgradeEnd) {
    const book = m.booksFor({ building: b.id })[0];
    if (book)
      add('finish', book, `book-building:${b.id}`, `Finish with the ${MAGIC_ITEMS[book].name}`);
  } else if (!b.constructing && !blocked && m.magicItemCount('hammer-of-building')) {
    const issue = m.upgradeIssue(b);
    add(
      'upgrade',
      'hammer-of-building',
      `hammer-building:${b.id}`,
      'Upgrade instantly with the Hammer of Building',
      issue?.kind === 'resources' ? undefined : issue?.reason,
    );
  }
  const kind = consumable(b);
  if (kind && m.magicItemCount(kind)) {
    const name = MAGIC_ITEMS[kind].name;
    if (kind === builderPotion || kind === resourcePotion) {
      const role = kind === builderPotion ? 'builders' : 'resources';
      const action = role === 'builders' ? 'work-potion:builders' : `item-potion:${kind}`;
      add(role, kind, action, `${layout.actions[role].label} with ${name}`, m.potionUseIssue(kind));
    } else {
      const rune = m.runeFill(kind);
      if (rune)
        add(
          'fill',
          kind,
          `item-rune:${kind}`,
          `Fill with ${name}`,
          rune.added ? undefined : magicRuneNote(rune),
        );
    }
  }
  if (b.kind === 'townhall')
    controls.push(
      buildingButton(
        'utility',
        'magic-items',
        '<img src="/assets/hud-native/v19/items.png" alt=""><span>Items</span>',
        'game-btn',
        'aria-label="Magic items"',
      ),
    );
  return controls.join('');
}
