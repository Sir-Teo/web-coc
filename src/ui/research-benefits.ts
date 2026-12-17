import { troopStatsAt, isSpellKind, type ResearchKind } from '../game/data';
import type { GameModel } from '../game/model';
import { combatUnitStats } from '../game/native-units';
import {
  HEAL_PULSES,
  freezeSeconds,
  jumpSeconds,
  cloneHousing,
  recallHousing,
  reviveFraction,
} from '../game/spell-progression';
import { troopCombatGuide, troopSummonsOnly } from './troop-combat-guide';
import { spellCombatGuide } from './spell-combat-guide';
import { damageNumber, n, html } from './menu-controls';
import { icon } from './icons';

type Benefit = [glyph: string, label: string, current: string, next: string];

// Only level changes affect village research stats. Keep one comparison per unit,
// so changing balances or another project's timer doesn't rebuild all the guides.
const cache = new Map<ResearchKind, { level: number; nextLevel: number; rows: Benefit[]; summary: string }>();
export function researchBenefits(
  m: GameModel,
  kind: ResearchKind,
  level: number,
  nextLevel: number,
) {
  const old = cache.get(kind);
  if (old?.level === level && old.nextLevel === nextLevel) return old;
  let rows: Benefit[];
  if (isSpellKind(kind)) {
    const d = m.spellStats(kind, level),
      next = m.spellStats(kind, nextLevel);
    rows =
      kind === 'lightning'
        ? [
            ['Zap', 'Damage', damageNumber(d.damage), damageNumber(next.damage)],
            ['Scan', 'Radius', `${d.radius}`, `${next.radius}`],
          ]
        : kind === 'heal'
          ? [
              ['Heart', 'Healing', n(d.heal * HEAL_PULSES), n(next.heal * HEAL_PULSES)],
              ['Scan', 'Radius', `${d.radius}`, `${next.radius}`],
            ]
          : kind === 'rage'
            ? [
                ['Swords', 'Damage', `+${d.damageBoost}%`, `+${next.damageBoost}%`],
                ['Wind', 'Speed', `+${d.speedBoost / 8}`, `+${next.speedBoost / 8}`],
              ]
            : kind === 'freeze'
              ? [
                  [
                    'Clock3',
                    'Freeze duration',
                    `${freezeSeconds(level)} s`,
                    `${freezeSeconds(nextLevel)} s`,
                  ],
                ]
              : kind === 'jump'
                ? [
                    [
                      'Clock3',
                      'Jump duration',
                      `${jumpSeconds(level)} s`,
                      `${jumpSeconds(nextLevel)} s`,
                    ],
                  ]
                : kind === 'clone'
                  ? [
                      [
                        'Users',
                        'Cloned housing',
                        n(cloneHousing(level)),
                        n(cloneHousing(nextLevel)),
                      ],
                    ]
                  : kind === 'recall'
                    ? [
                        [
                          'Users',
                          'Recall capacity',
                          n(recallHousing(level)),
                          n(recallHousing(nextLevel)),
                        ],
                      ]
                    : kind === 'revive'
                      ? [
                          [
                            'HeartPulse',
                            'Restored health',
                            `${damageNumber(reviveFraction(level) * 100)}%`,
                            `${damageNumber(reviveFraction(nextLevel) * 100)}%`,
                          ],
                        ]
                      : [['Sparkles', 'Effect', d.effect, next.effect]];
    const currentFacts = spellCombatGuide(kind, level)?.facts ?? [];
    const nextFacts = new Map(spellCombatGuide(kind, nextLevel)?.facts ?? []);
    const changes: [string, string, string, string][] = currentFacts
      .filter(
        ([label, value]) =>
          nextFacts.has(label) &&
          nextFacts.get(label) !== value &&
          !rows.some((row) => row[1] === label),
      )
      .map(([label, value]) => ['Sparkles', label, value, nextFacts.get(label)!]);
    if (changes.length && rows[0]?.[1] === 'Effect' && kind !== 'poison') rows = changes;
    else rows.push(...changes);
  } else {
    const d = troopStatsAt(kind, level),
      next = troopStatsAt(kind, nextLevel);
    // Damage scaled by a rate can carry float noise (209.00000000000003): print it rounded,
    // or a narrow phone card overflows.
    const source = combatUnitStats(kind, level);
    rows = [
      ['Heart', 'Health', `${d.hp}`, `${next.hp}`],
      troopSummonsOnly(source)
        ? ['Swords', 'Direct attack', 'None', 'None']
        : d.healer
          ? [
              'HeartPulse',
              'Healing/s',
              damageNumber(d.heal! / d.rate),
              damageNumber(next.heal! / next.rate),
            ]
          : ['Swords', 'Damage', damageNumber(d.damage), damageNumber(next.damage)],
    ];
    const currentFacts = troopCombatGuide(kind, source).facts;
    const nextFacts = new Map(troopCombatGuide(kind, combatUnitStats(kind, nextLevel)).facts);
    rows.push(
      ...currentFacts
        .filter(([label, value]) => nextFacts.has(label) && nextFacts.get(label) !== value)
        .map(([label, value]): [string, string, string, string] => [
          'Sparkles',
          label,
          value,
          nextFacts.get(label)!,
        ]),
    );
  }

  const summary = rows
    .map(([, label, value, next]) => `${label} ${value}${value === next ? '' : ' → ' + next}`)
    .join(' · ');
  const benefits = { level, nextLevel, rows, summary };
  cache.set(kind, benefits);
  return benefits;
}

export function benefitRows(rows: Benefit[]) {
  return rows
    .map(
      ([glyph, label, value, next]) =>
        `<span>${icon(glyph, 16)} ${html(label)} <b>${html(value)}${value === next ? '' : ` <em>→ ${html(next)}</em>`}</b></span>`,
    )
    .join('');
}
