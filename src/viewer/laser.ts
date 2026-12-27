/** C キーで切り替える順 */
const COLORS = [
  ['red', '255, 30, 30'],
  ['green', '0, 200, 70'],
  ['blue', '30, 110, 255'],
  ['pink', '255, 40, 190'],
] as const;

/** 軌跡が消えるまでの時間（ミリ秒） */
const TRAIL_MS = 450;
const STORAGE_KEY = 'zoomd.laser';

export interface Laser {
  toggle(): void;
  nextColor(): void;
  destroy(): void;
}

/** マウスの位置に光の点を出す。発表の操作を邪魔しないよう、上に重ねた面に描くだけにする */
export function createLaser(viewport: HTMLElement): Laser {
  const canvas = document.createElement('canvas');
  canvas.className = 'laser';
  viewport.append(canvas);
  const context = canvas.getContext('2d');

  let on = false;
  let color = Math.max(
    0,
    COLORS.findIndex(([name]) => name === load()),
  );
  let pointer: { x: number; y: number } | undefined;
  let trail: { x: number; y: number; time: number }[] = [];
  let frame = 0;

  function update(): void {
    if (on) viewport.dataset.laser = COLORS[color]?.[0] ?? '';
    else delete viewport.dataset.laser;
    schedule();
  }

  function schedule(): void {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(draw);
  }

  function draw(now: number): void {
    if (!context) return;
    const ratio = devicePixelRatio;
    const [w, h] = [viewport.clientWidth, viewport.clientHeight];
    // 大きさを入れると、前の絵も消える
    canvas.width = w * ratio;
    canvas.height = h * ratio;
    if (!on || !pointer) return;
    context.scale(ratio, ratio);

    const rgb = COLORS[color]?.[1];
    // 大きな画面では、遠くからも見えるように大きくする
    const radius = Math.max(8, Math.min(w, h) * 0.011);
    trail = trail.filter((point) => now - point.time < TRAIL_MS);
    context.lineCap = 'round';
    for (const [i, from] of trail.entries()) {
      const to = trail[i + 1] ?? pointer;
      const strength = Math.max(0, 1 - (now - from.time) / TRAIL_MS);
      context.strokeStyle = `rgba(${rgb}, ${0.6 * strength})`;
      context.lineWidth = radius * 1.4 * strength;
      context.beginPath();
      context.moveTo(from.x, from.y);
      context.lineTo(to.x, to.y);
      // 前の線と重なる所を消してから描き、つなぎ目が濃くならないようにする
      context.globalCompositeOperation = 'destination-out';
      const faded = context.strokeStyle;
      context.strokeStyle = '#000';
      context.stroke();
      context.globalCompositeOperation = 'source-over';
      context.strokeStyle = faded;
      context.stroke();
    }

    const { x, y } = pointer;
    const glow = context.createRadialGradient(x, y, 0, x, y, radius * 2.2);
    glow.addColorStop(0.06, '#fff');
    glow.addColorStop(0.22, `rgba(${rgb}, 1)`);
    glow.addColorStop(0.45, `rgba(${rgb}, 0.9)`);
    glow.addColorStop(1, `rgba(${rgb}, 0)`);
    context.fillStyle = glow;
    context.beginPath();
    context.arc(x, y, radius * 2.2, 0, Math.PI * 2);
    context.fill();
    if (trail.length) schedule();
  }

  function onMove(event: PointerEvent): void {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (on && pointer && !still) trail.push({ ...pointer, time: performance.now() });
    pointer = { x: event.clientX, y: event.clientY };
    if (on) schedule();
  }

  function onLeave(): void {
    pointer = undefined;
    trail = [];
    if (on) schedule();
  }

  const resize = new ResizeObserver(schedule);
  resize.observe(viewport);
  viewport.addEventListener('pointermove', onMove);
  viewport.addEventListener('pointerleave', onLeave);

  return {
    toggle() {
      on = !on;
      trail = [];
      update();
    },
    nextColor() {
      if (!on) return;
      color = (color + 1) % COLORS.length;
      save(COLORS[color]?.[0] ?? '');
      update();
    },
    destroy() {
      cancelAnimationFrame(frame);
      resize.disconnect();
    },
  };
}

// 保存を許さない設定のブラウザでも、色を覚えないだけで使えるようにする
function load(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function save(name: string): void {
  try {
    localStorage.setItem(STORAGE_KEY, name);
  } catch {}
}
