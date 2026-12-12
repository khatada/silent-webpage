import './style.css';
import { initialScene, sceneLabels, type SceneChoice } from './scene-choice';
import { Soundscape, type SoundMode } from './audio';
import { parsePreferences } from './preferences';
import { setupFullscreen } from './fullscreen';

const storageKey = 'tokyo-after-hours:preferences';
const sceneStorageKey = 'tokyo-after-hours:scene';
let stored: string | null = null;
try { stored = localStorage.getItem(storageKey); } catch { /* Storage may be unavailable. */ }
const preferences = parsePreferences(stored);
const systemMotion = matchMedia('(prefers-reduced-motion: reduce)');
const dialog = document.querySelector<HTMLDialogElement>('#settings')!;
const opener = document.querySelector<HTMLButtonElement>('#settings-open')!;
const disposeFullscreen = setupFullscreen(dialog, opener);
const volume = document.querySelector<HTMLInputElement>('#volume')!;
const motion = document.querySelector<HTMLInputElement>('#reduce-motion')!;
const motionDescription = document.querySelector<HTMLElement>('#motion-description')!;
const sceneStatus = document.querySelector<HTMLElement>('#scene-status')!;
const status = document.querySelector<HTMLParagraphElement>('#status')!;
const sceneRetry = document.querySelector<HTMLButtonElement>('#scene-retry')!;
const sceneHost = document.querySelector<HTMLElement>('#scene')!;
const sceneChoiceStatus = document.querySelector<HTMLElement>('#scene-choice-status')!;
const sceneChoices = [...document.querySelectorAll<HTMLButtonElement>('[data-scene-choice]')];
sceneRetry.addEventListener('click', () => window.location.reload());
const audioStatus = document.querySelector<HTMLParagraphElement>('#audio-status')!;
const audio = new Soundscape();
let desiredSound: SoundMode = 'off';
let appliedSound: SoundMode = 'off';
let audioRequest = 0;
interface SceneController { setMotion(enabled: boolean): void; destroy(): void }
let scene: SceneController | undefined;
let activeLayer: HTMLElement | undefined;
let activeChoice: SceneChoice | undefined;
let loading = false;
let disposed = false;
function save() {
  try { localStorage.setItem(storageKey, JSON.stringify(preferences)); } catch { /* Settings still work without storage. */ }
}
function updateMotion() {
  motion.checked = preferences.reduceMotion || systemMotion.matches;
  motion.disabled = systemMotion.matches;
  motionDescription.textContent = systemMotion.matches
    ? '端末の設定に合わせて動きを抑えています'
    : '風景の動きを静かにします';
  scene?.setMotion(!motion.checked);
}
volume.value = String(Math.round(preferences.volume * 100));
updateMotion();
audio.setVolume(preferences.volume);
const volumeOutput = document.querySelector<HTMLOutputElement>('#volume-value')!;
volumeOutput.value = `${volume.value}%`;
volume.addEventListener('input', () => {
  preferences.volume = Number(volume.value) / 100;
  volumeOutput.value = `${volume.value}%`;
  audio.setVolume(preferences.volume);
  save();
});
motion.addEventListener('change', () => { preferences.reduceMotion = motion.checked; updateMotion(); save(); });
systemMotion.addEventListener('change', updateMotion);
opener.addEventListener('click', () => dialog.showModal());
document.querySelector('#settings-close')!.addEventListener('click', () => dialog.close());
dialog.addEventListener('close', () => opener.focus());
dialog.addEventListener('click', event => { if (event.target === dialog) {
  const rect = dialog.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
} });
function notify(message: string) { status.textContent = message; sceneStatus.hidden = false; }
document.querySelectorAll<HTMLInputElement>('input[name="sound"]').forEach(input => {
  input.addEventListener('change', () => {
    const requestedSound = input.value as SoundMode;
    const request = ++audioRequest;
    desiredSound = requestedSound;
    void audio.setMode(requestedSound).then(() => {
      if (request !== audioRequest) return;
      appliedSound = requestedSound;
      audioStatus.textContent = '';
    }).catch(() => {
      if (request !== audioRequest) return;
      desiredSound = appliedSound;
      document.querySelector<HTMLInputElement>(`input[name="sound"][value="${appliedSound}"]`)!.checked = true;
      audioStatus.textContent = '音を再生できませんでした。もう一度お試しください。';
    });
  });
});
document.addEventListener('visibilitychange', () => {
  const operation = document.hidden ? audio.suspend() : desiredSound !== 'off' ? audio.resume() : Promise.resolve();
  void operation.catch(() => {
    if (scene) notify('音を再開するには、音の風景を選び直してください。');
  });
});
function markSelected(choice: SceneChoice) {
  for (const button of sceneChoices) button.setAttribute('aria-pressed', String(button.dataset.sceneChoice === choice));
}

async function selectScene(choice: SceneChoice, interactive: boolean) {
  if (loading || disposed || activeChoice === choice) return;
  loading = true;
  for (const button of sceneChoices) button.setAttribute('aria-disabled', 'true');
  if (interactive) sceneChoiceStatus.textContent = `${sceneLabels[choice].title}を読み込んでいます…`;
  const layer = document.createElement('div');
  layer.className = 'scene-layer';
  layer.dataset.loading = '';
  sceneHost.append(layer);
  try {
    const next = choice === 'tokyo'
      ? await (await import('./scene')).createScene(layer)
      : await (await import('./harbor-scene')).createHarborScene(layer, !motion.checked);
    if (disposed) { next.destroy(); layer.remove(); return; }
    scene?.destroy();
    activeLayer?.remove();
    scene = next;
    activeLayer = layer;
    activeChoice = choice;
    delete layer.dataset.loading;
    sceneHost.dataset.activeScene = choice;
    document.title = choice === 'tokyo' ? 'TOKYO AFTER HOURS' : 'HARBOR AFTER HOURS';
    sceneHost.setAttribute('aria-label', sceneLabels[choice].description);
    markSelected(choice);
    updateMotion();
    sceneRetry.hidden = true;
    sceneStatus.hidden = true;
    sceneChoiceStatus.textContent = '';
    document.documentElement.dataset.ready = 'true';
    if (interactive) {
      try { localStorage.setItem(sceneStorageKey, choice); } catch { /* The scene still works. */ }
      const url = new URL(location.href);
      url.searchParams.set('scene', choice);
      try { history.replaceState(history.state, '', url.href); } catch { /* The scene still works. */ }
      if (dialog.open) dialog.close();
    }
  } catch {
    layer.remove();
    if (disposed) return;
    if (interactive) sceneChoiceStatus.textContent = '風景を読み込めませんでした。もう一度お試しください。';
    if (!scene) {
      notify('夜景を表示できませんでした。');
      sceneRetry.hidden = false;
    }
  } finally {
    loading = false;
    for (const button of sceneChoices) button.removeAttribute('aria-disabled');
  }
}

for (const button of sceneChoices) {
  button.addEventListener('click', () => {
    const choice = button.dataset.sceneChoice;
    if (choice === 'tokyo' || choice === 'harbor') void selectScene(choice, true);
  });
}
let savedScene: string | null = null;
try { savedScene = localStorage.getItem(sceneStorageKey); } catch { /* Storage may be unavailable. */ }
const startScene = initialScene(location.search, savedScene);
markSelected(startScene);
void selectScene(startScene, false);
window.addEventListener('pagehide', event => {
  if (event.persisted) return;
  disposed = true;
  scene?.destroy();
  audio.destroy();
  disposeFullscreen();
});
