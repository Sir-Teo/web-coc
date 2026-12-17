import { PANELS } from '../../src/ui/panel-catalog';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

/** Inventory the actual dispatcher rather than maintaining a second list of commands. */
export function uiActionContract() {
  const handled = new Set<string>();
  const emitted = new Set<string>();
  const panels = new Set(Object.keys(PANELS));
  const add = (prefix: string) => {
    const verb = prefix.split(':')[0];
    if (/^[a-z][a-z0-9-]*$/.test(verb)) emitted.add(verb);
  };
  const visit = (node: ts.Node) => {
    if (ts.isMethodDeclaration(node) && node.name.getText() === 'action') {
      for (const statement of node.body?.statements ?? []) {
        if (!ts.isSwitchStatement(statement)) continue;
        for (const branch of statement.caseBlock.clauses)
          if (ts.isCaseClause(branch) && ts.isStringLiteral(branch.expression))
            handled.add(branch.expression.text);
      }
    }
    if (
      ts.isCallExpression(node) &&
      ['button', 'armyAction', 'buildingButton', 'replayShortcut'].includes(node.expression.getText())
    ) {
      const action = node.arguments[node.expression.getText() === 'buildingButton' ? 1 : 0];
      if (action && (ts.isStringLiteral(action) || ts.isNoSubstitutionTemplateLiteral(action)))
        add(action.text);
      else if (action && ts.isTemplateExpression(action)) add(action.head.text);
    }
    if (ts.isTemplateExpression(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      for (const match of node.getText().matchAll(/data-(?:action|add)="([^"\s]*?)(?:\$\{|"|$)/g))
        add(match[1]);
    }
    ts.forEachChild(node, visit);
  };
  for (const file of [
    'hud.ts',
    'upgrade-window.ts',
    'battle-log-window.ts',
    'battle-controls.ts',
    'replay-hud.ts',
    'settings-window.ts',
    'deployment-card.ts',
    'gem-offer.ts',
    'building-speedup.ts',
    'builder-queue.ts',
    'research-queue.ts',
    'work-potions.ts',
    'building-cancellation.ts',
    'campaign-panel.ts',
    'attack-menu.ts',
    'goblin-route.ts',
    'panel-frame.ts',
    'army-navigation.ts',
    'recipe-order.ts',
    'recipe-card.ts',
    'recipe-castle.ts',
    'castle-defense.ts',
    'recipe-editor.ts',
    'menu-controls.ts',
    'village-controls.ts',
  ]) {
    const source = readFileSync(new URL(`../../src/ui/${file}`, import.meta.url), 'utf8');
    visit(ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true));
  }
  // Replay position is a native range input with its own input/change listeners,
  // not a button passed through the delegated action switch.
  return { handled, emitted, panels, inputActions: new Set(['replay-position']) };
}
