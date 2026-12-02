// Device display settings stay with the browser when the player changes villages.
export const deploymentSize = { min: 75, default: 100, max: 125 } as const;
export const displayKeys = {
  size: 'crown-clan-deployment-size',
  rows: 'crown-clan-deployment-rows',
  darkClouds: 'crown-clan-dark-clouds',
} as const;

export function readDisplayPreferences() {
  try {
    const value = Number(localStorage.getItem(displayKeys.size));
    const valid =
      Number.isInteger(value) && value >= deploymentSize.min && value <= deploymentSize.max;
    return {
      size: valid ? value : deploymentSize.default,
      rows: localStorage.getItem(displayKeys.rows) === 'true',
      darkClouds: localStorage.getItem(displayKeys.darkClouds) === 'true',
    };
  } catch {
    return { size: deploymentSize.default as number, rows: false, darkClouds: false };
  }
}

export function storeDisplayChoice(key: keyof typeof displayKeys, value: number | boolean) {
  try {
    localStorage.setItem(displayKeys[key], String(value));
  } catch {
    // The HUD keeps the choice for this session if storage is unavailable.
  }
}
