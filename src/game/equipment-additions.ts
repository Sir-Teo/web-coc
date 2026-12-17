import axe from '../../reference/equipment/blizzard-axe-19.json' with { type: 'json' };
import pendant from '../../reference/equipment/portal-pendant-19.json' with { type: 'json' };
import brooch from '../../reference/equipment/shield-brooch-19.json' with { type: 'json' };

/** Keep the table name distinct from its translated label and share-code index. */
export const addedEquipment = [pendant, brooch, axe].map((record) => ({
  ...record,
  name: Object.keys(record.items)[0],
}));

export function addedRows(table: 'items' | 'abilities' | 'spells') {
  return Object.fromEntries(
    addedEquipment.flatMap((entry) =>
      Object.entries(table === 'spells' ? ('spells' in entry ? entry.spells : {}) : entry[table]),
    ),
  );
}
