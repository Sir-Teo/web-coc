import buttons from '../../reference/hud/buttons-19.json';

function actionFrames(samples: typeof buttons.motion.Down) {
  // The duplicate at offset 1 holds the final pose for its frame. It has
  // no duration of its own in the source timeline.
  const frames = [...samples, samples[samples.length - 1]].map(({ x, y, light }, i) => {
    // CSS contrast about mid-grey followed by brightness adds the same
    // constant to all three channels without changing the alpha channel.
    const gain = 1 + (2 * light) / 255;
    return {
      offset: i / samples.length,
      easing: 'steps(1, end)',
      scale: `${x} ${y}`,
      filter: `contrast(${1 / gain}) brightness(${gain})`,
    };
  });
  return { frames, duration: (samples.length * 1000) / buttons.motion.fps };
}

const down = actionFrames(buttons.motion.Down);
const clicked = actionFrames(buttons.motion.Clicked);

/** One delegated player for the live HUD, including controls replaced by a render. */
export function installButtonMotion() {
  const playing = new WeakMap<HTMLButtonElement, Animation>();
  const held = new Map<number, Animation>();
  const target = (event: Event) =>
    event.target instanceof Element
      // Deployment slots animate their artwork with unit_slot_anim. Scaling
      // the button as well moves the touch boundary during a fast switch.
      ? event.target.closest<HTMLButtonElement>('button:enabled:not(#deployment-cards .troop-card)')
      : null;
  function play(button: HTMLButtonElement, { frames, duration }: typeof down, hold = false) {
    playing.get(button)?.cancel();
    if (!document.documentElement.classList.contains('full-motion') || !button.animate) return;
    const animation = button.animate(frames, {
      duration,
      fill: hold ? 'forwards' : 'none',
      composite: 'add',
    });
    playing.set(button, animation);
    return animation;
  }
  function release(event: PointerEvent) {
    held.get(event.pointerId)?.cancel();
    held.delete(event.pointerId);
  }
  document.addEventListener(
    'pointerdown',
    (event) => {
      if (event.button !== 0) return;
      const button = target(event);
      if (!button) return;
      release(event);
      const animation = play(button, down, true);
      if (animation) held.set(event.pointerId, animation);
    },
    true,
  );
  window.addEventListener('pointerup', release, true);
  window.addEventListener('pointercancel', release, true);
  function cancelHeld() {
    for (const animation of held.values()) animation.cancel();
    held.clear();
  }
  window.addEventListener('blur', cancelHeld);
  window.addEventListener('resize', cancelHeld);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) cancelHeld();
  });
  // Click covers touch, mouse, keyboard and assistive activation. A cancelled
  // scroll gesture releases the press without playing the confirmation.
  document.addEventListener(
    'click',
    (event) => {
      const button = target(event);
      if (button) play(button, clicked);
    },
    true,
  );
}
