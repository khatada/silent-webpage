import { Application, Assets, ColorMatrixFilter, Rectangle, Sprite, Texture } from 'pixi.js';
import { harborArt, harborBoatState, harborLayout, harborReflectionShade } from './harbor-layout';
import { pixelViewport } from './pixel-viewport';

type Strip = readonly [x: number, y: number, width: number, height: number];
const strips: readonly Strip[] = [
  [168, 139, 8, 2], [167, 143, 10, 2], [164, 149, 11, 1], [170, 153, 5, 2],
  [231, 137, 12, 2], [231, 142, 13, 2], [233, 151, 14, 1], [240, 155, 8, 1],
  [168, 203, 8, 1], [166, 212, 9, 1], [236, 204, 12, 1], [237, 211, 8, 1],
];

export async function createHarborScene(host: HTMLElement, initialMotion: boolean) {
  const base = new URL('.', document.baseURI);
  const [background, boatSource] = await Promise.all([
    Assets.load<Texture>(new URL(harborArt.background, base).href),
    Assets.load<Texture>(new URL(harborArt.boat, base).href),
  ]);
  background.source.scaleMode = boatSource.source.scaleMode = 'nearest';
  const app = new Application();
  await app.init({ width: 384, height: 256, antialias: false, resolution: 1,
    background: '#062234', preference: 'webgl', autoStart: false });
  const canvas = app.canvas;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', '月明かりの港町。灯台と家々の灯りが水面に揺れ、小舟がゆっくり横切ります。');
  const sprite = (texture: Texture) => {
    const item = new Sprite(texture);
    item.roundPixels = true;
    app.stage.addChild(item);
    return item;
  };
  const left = sprite(background), right = sprite(background), center = sprite(background);
  const reflectionTextures = strips.map(rect => new Texture({ source: background.source, frame: new Rectangle(...rect) }));
  const reflections = reflectionTextures.map(texture => {
    const item = sprite(texture);
    item.tint = 0x456375;
    return item;
  });
  const boatTexture = new Texture({ source: boatSource.source, frame: new Rectangle(3, 6, harborArt.boatWidth, harborArt.boatHeight) });
  const boat = sprite(boatTexture);
  const boatLight = new ColorMatrixFilter({ antialias: 'off' });
  boatLight.brightness(1.6, false);
  boat.filters = [boatLight];
  let motion = initialMotion;
  let seconds = 0;
  let width = 384;
  let layout = harborLayout(384, 256);
  function drawMotion() {
    for (const [i, item] of reflections.entries()) item.alpha = harborReflectionShade(seconds, i);
    const state = harborBoatState(seconds, width, harborArt.boatWidth * layout.boatScale);
    boat.visible = state.visible;
    boat.position.set(state.x, layout.waterline - harborArt.boatHeight * layout.boatScale);
  }
  function resize() {
    const { width: w, height, cssWidth, cssHeight } = pixelViewport(host.clientWidth, host.clientHeight, devicePixelRatio);
    width = w;
    layout = harborLayout(width, height);
    const { x, y, span, scale, boatScale } = layout;
    app.renderer.resize(width, height);
    canvas.style.width = `${cssWidth}px`;
    canvas.style.height = `${cssHeight}px`;
    center.position.set(x, y);
    center.scale.set(scale);
    left.visible = right.visible = x > 0;
    left.position.set(x, y);
    left.scale.set(-scale, scale);
    right.position.set(x + 2 * span, y);
    right.scale.set(-scale, scale);
    for (const [i, item] of reflections.entries()) {
      item.position.set(x + strips[i][0] * scale, y + strips[i][1] * scale);
      item.scale.set(scale);
    }
    boat.scale.set(boatScale);
    drawMotion();
    app.renderer.render(app.stage);
  }
  function updateActivity() {
    const running = motion && !document.hidden;
    canvas.dataset.motion = running ? 'running' : 'paused';
    if (running) app.start(); else app.stop();
  }
  app.ticker.maxFPS = 20;
  app.ticker.add(ticker => { seconds += ticker.deltaMS / 1000; drawMotion(); });
  const observer = new ResizeObserver(resize);
  let density: MediaQueryList | undefined;
  function observeDensity() {
    density?.removeEventListener('change', updateDensity);
    density = matchMedia(`(resolution: ${devicePixelRatio}dppx)`);
    density.addEventListener('change', updateDensity);
  }
  function updateDensity() { observeDensity(); resize(); }
  host.append(canvas);
  resize();
  observer.observe(host);
  observeDensity();
  document.addEventListener('visibilitychange', updateActivity);
  updateActivity();
  return {
    setMotion(enabled: boolean) { motion = enabled; updateActivity(); },
    destroy() {
      observer.disconnect();
      density?.removeEventListener('change', updateDensity);
      document.removeEventListener('visibilitychange', updateActivity);
      app.destroy(true, { children: true });
      for (const texture of reflectionTextures) texture.destroy(false);
      boatLight.destroy();
      boatTexture.destroy(false);
    },
  };
}
