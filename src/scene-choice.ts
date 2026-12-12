export const sceneLabels = {
  tokyo: { title: '東京の屋上', description: '屋上から眺める東京の夜景' },
  harbor: { title: '月明かりの港町', description: '灯台と小舟を眺める月明かりの港町' },
} as const;
export type SceneChoice = keyof typeof sceneLabels;

const known = (value: string | null): value is SceneChoice => value === 'tokyo' || value === 'harbor';

export function initialScene(search: string, saved: string | null): SceneChoice {
  const explicit = new URLSearchParams(search).get('scene');
  return known(explicit) ? explicit : known(saved) ? saved : 'tokyo';
}
