// Device display settings stay with the browser when the player changes villages.
export const deploymentSize = { min: 75, default: 100, max: 125 } as const;
export const deploymentKeys = {
  size: 'crown-clan-deployment-size',
  rows: 'crown-clan-deployment-rows',
} as const;

export function readDeploymentBar() {
  try {
    const value = Number(localStorage.getItem(deploymentKeys.size));
    const valid =
      Number.isInteger(value) && value >= deploymentSize.min && value <= deploymentSize.max;
    return {
      size: valid ? value : deploymentSize.default,
      rows: localStorage.getItem(deploymentKeys.rows) === 'true',
    };
  } catch {
    return { size: deploymentSize.default as number, rows: false };
  }
}

export function storeDeploymentChoice(key: keyof typeof deploymentKeys, value: number | boolean) {
  try {
    localStorage.setItem(deploymentKeys[key], String(value));
  } catch {
    // The HUD keeps the choice for this session if storage is unavailable.
  }
}
