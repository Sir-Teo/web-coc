type Panels = typeof import('./panels');

/** The panel module, unset until `loadPanels` resolves. */
export let panels: Panels;
let loading: Promise<void> | undefined;

/** Loads the panel module once. A failed attempt rejects, and the next call tries again. */
export function loadPanels() {
  loading ??= import('./panels').then(
    (module) => {
      panels = module;
    },
    (error) => {
      loading = undefined;
      throw error;
    },
  );
  return loading;
}
