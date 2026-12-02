import choices from '../../reference/scenery/home-choices.json' with { type: 'json' };

export const HOME_SCENERIES = choices;
export const CLASSIC_SCENERY = choices[0];

export function homeScenery(id: unknown) {
  return choices.find(choice => choice.id === id);
}
