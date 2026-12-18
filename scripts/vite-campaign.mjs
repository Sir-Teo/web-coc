import { recordEncoder } from './pack-records.mjs';

/**
 * Place the four columns next to their peers so repeated wall IDs, levels and
 * coordinates compress well. Keep each list independent for synchronous offline
 * access to a single board. Negative scenery coordinates use a one-tile bias.
 */
export function packCampaign(campaign) {
  const indices = new Map();
  const states = recordEncoder();
  const stages = campaign.stages.map((stage) => {
    const packed = { ...stage };
    for (const key of ['buildings', 'traps', 'obstacles', 'decos']) {
      const rows = stage[key];
      const size = rows.length;
      if (!size) continue;
      const bytes = Buffer.alloc(4 * size);
      for (let i = 0; i < size; i++) {
        const [id, x, y, level] = rows[i];
        if (!indices.has(id)) indices.set(id, indices.size);
        const index = indices.get(id);
        if (
          rows[i].length !== 4 ||
          !rows[i].every(Number.isSafeInteger) ||
          index > 255 ||
          x < -1 ||
          x > 254 ||
          y < -1 ||
          y > 254 ||
          level < 1 ||
          level > 255
        )
          throw Error(`Unsupported campaign placement at stage ${stage.stage} ${key}[${i}]`);
        bytes[i] = index;
        bytes[size + i] = x + 1;
        bytes[2 * size + i] = y + 1;
        bytes[3 * size + i] = level;
      }
      packed[key] = bytes.toString('base64');
    }
    for (const key of ['activeModes', 'infernoStates', 'lateStates']) {
      if (stage[key]?.length) packed[key] = stage[key].map(states.encode);
    }
    return packed;
  });
  return {
    ...campaign,
    stages,
    stateDictionary: states.dictionary(),
    placementIds: [...indices.keys()],
  };
}

export function campaignTables() {
  return {
    name: 'campaign-tables',
    enforce: 'pre',
    transform(code, id) {
      if (!/\/reference\/campaign\/(runtime|generated)\.json$/.test(id)) return;
      return { code: JSON.stringify(packCampaign(JSON.parse(code))), map: null };
    },
  };
}
