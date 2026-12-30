// Lallan, from Jugaadganj, carries the ledger from topic to topic as the page scrolls, and it rarely goes smoothly.
import sheet from './art/lallan.webp';

type Point = { x: number; y: number };
/** One drawn frame. dx and dy are measured from the landing spot; x and y, when given, are page positions. */
type Frame = Partial<Point> & { pose: string; dx?: number; dy?: number; rot?: number; low?: number; face?: number; arm?: number; jet?: boolean; feet?: boolean; dust?: number; stars?: number };
/** `f` takes 0…1 through the move; `on` runs as it starts. */
type Move = { ms: number; f: (u: number) => Frame; on?: () => void };
/** `at` is where the first jump ends, `lean` how far forward he is tipped by then. */
type Scene = { at?: [number, number]; lean?: number; go: Move[] };
type Ctx = { el: HTMLElement; to: Point; d: number; plate: HTMLElement | null; x: number; half: number };
type Spot = [selector: string, across: number, offset: number | 'end', screens: 'big' | 'small' | '', act: string];

const PI = Math.PI;
const q = (s: string) => document.querySelector<HTMLElement>(s)!;
const small = matchMedia('(max-width: 1020px)'), still = matchMedia('(prefers-reduced-motion: reduce)');

/* Where he can stand: element, how far across, offset from its top (or 'end' for its bottom), which screens, what happens there. */
const SPOTS: Spot[] = [
  ['.khata', .84, 0, 'big', 'teeter'], ['.scene', .77, 'end', 'small', 'teeter'],
  ['.ad:nth-child(3)', .74, 0, 'big', 'sway'], ['.wall .shelf', .5, 0, 'small', 'slip'],
  ['#work .shelf', .5, 0, '', 'bonk'], ['.shop:nth-of-type(1)', .74, 0, '', 'trip'],
  ['.shop:nth-of-type(2) .awning', .55, 0, 'big', 'bounce'], ['.shop:nth-of-type(2)', .62, 0, 'small', 'bounce'],
  ['#real .shelf', .5, 0, '', 'hang'], ['.awards div:last-child', .9, 'end', 'big', 'slip'], ['.gate', .7, 34, '', 'spring'],
  ['#skills .shelf', .5, 0, '', 'tilt'], ['#playground .shelf', .5, 0, '', 'smack'], ['#track', .62, 8, 'big', 'sway'],
  ['#journey .shelf', .5, 0, '', 'spring'], ['.stop:nth-child(5) .sboard', .5, -3, 'big', 'run'],
  ['#person .shelf', .5, 0, '', 'slip'], ['.letter', .5, 0, '', 'trip'],
];

/* Frames in the game's sprite sheet as [x, y, w, h, left of feet, top above feet], then where the arms and the jet attach. */
const FRAMES: Record<string, number[]> = {
  idle: [391, 0, 104, 317, -55, -312], fly: [208, 0, 181, 319, -126, -314], fall: [0, 0, 206, 321, -137, -316], crouch: [220, 323, 147, 286, -65, -281],
  run0: [497, 0, 182, 314, -127, -309], run1: [865, 0, 206, 302, -127, -297], run2: [369, 323, 257, 279, -128, -274], run3: [1263, 0, 235, 295, -127, -290],
  run4: [681, 0, 182, 314, -127, -309], run5: [1073, 0, 188, 302, -127, -297], run6: [628, 323, 240, 279, -128, -274], run7: [0, 323, 218, 295, -127, -290],
};
const ARM: Record<string, number[]> = { idle: [-6, -232, .42], fly: [1, -234, -.35], fall: [-7, -234, -.85], crouch: [8, -201, .3] };
for (let i = 0; i < 8; i++) ARM['run' + i] = [1, FRAMES['run' + i][5] + 80, .1];
const JET: Record<string, [number, number]> = { idle: [-32, -145], fly: [-36, -154], fall: [-31, -147], crouch: [-40, -129] };
const FLAME: [number, number, string, string][] = [
  [30, 126, 'rgba(255,120,30,.9)', 'rgba(255,60,10,0)'], [20, 88, 'rgba(255,190,80,1)', 'rgba(255,120,30,0)'], [11, 55, 'rgba(255,250,220,1)', 'rgba(255,220,120,0)'],
];
const W = 560, H = 520, FX = 280, FY = 420;   // drawing area and where his feet are, in artwork pixels
const BACK = 90, FACE = 104;                  // how far the body drops when he lies on his back or his face

/* ── Moves ── */
const mix = (a: number, b: number, u: number) => a + (b - a) * u;
const ease = (u: number) => u * u * (3 - 2 * u);
const stride = (u: number) => 'run' + Math.floor(u * 8) % 8;

type ArcOpts = { on?: () => void; pose?: string; jet?: boolean; face?: number; arm?: number; bulge?: number; r0?: number; spin?: number; l0?: number; l1?: number; stars?: boolean };
const arc = (x0: number, y0: number, x1: number, y1: number, h: number, ms: number, o: ArcOpts = {}): Move => ({
  ms, on: o.on,
  f: u => {
    const pose = o.pose ?? (y1 - y0 - h * 4 * (1 - 2 * u) < 0 ? 'fly' : 'fall');
    return {
      dx: mix(x0, x1, u) + (o.bulge ?? 0) * Math.sin(PI * u), dy: mix(y0, y1, u) - h * 4 * u * (1 - u),
      pose, jet: o.jet && pose === 'fly', face: o.face, arm: o.arm,
      rot: (o.r0 ?? 0) + (o.spin ?? 0) * u, low: mix(o.l0 ?? 0, o.l1 ?? 0, u), stars: o.stars ? u + .01 : 0,
    };
  },
});
const squat = (ms = 260, on?: () => void, give = 0): Move => ({ ms, on, f: u => ({ pose: 'crouch', dust: u, dy: give * Math.sin(PI * u) }) });
const wobble = (ms: number, a = .3): Move => ({
  ms, f: u => ({ pose: u < .65 ? stride(u * 2) : 'idle', feet: true, rot: Math.sin(u * PI * 5) * a * (1 - u), arm: .3 + Math.sin(u * PI * 7) * .9 * (1 - u) }),
});
const lying = (rot: number) => (rot > 0 ? -1.5 : -.2);   // where the arms go when he is on his face or his back
const flat = (rot: number, low: number, ms = 760): Move => ({
  ms, f: u => ({ pose: 'idle', rot, low, arm: lying(rot), dust: Math.min(1, u * 2.2), stars: u + .01, dy: -14 * Math.abs(Math.sin(PI * 3 * u)) * (1 - u) ** 3 }),
});
const rise = (rot: number, low: number): Move => ({
  ms: 420, f: u => ({ pose: u < .3 ? 'idle' : 'crouch', rot: rot * (1 - ease(u)), low: low * (1 - ease(u)), dy: -16 * Math.sin(PI * u), arm: mix(lying(rot), .3, u * u) }),
});

/* What he lands on or runs into moves too (the rx- classes in page.css). */
const calm = (el: Element) => el.classList.remove(...[...el.classList].filter(x => x.startsWith('rx-')));
const react = (el: HTMLElement | null | undefined, how: string) => () => {
  if (!el) return;
  calm(el); void el.offsetWidth; el.classList.add('rx-' + how);
  el.onanimationend = () => calm(el);
};

export function startHopper() {
  document.querySelectorAll('.sec .head').forEach(h => h.insertAdjacentHTML('beforeend', '<i class="shelf" aria-hidden="true"></i>'));
  const stage = document.createElement('div'), cv = document.createElement('canvas'), c = cv.getContext('2d'), art = new Image();
  if (!c) return;
  stage.className = 'stage'; stage.setAttribute('aria-hidden', 'true'); cv.className = 'hopper'; cv.hidden = true;
  stage.append(cv); document.body.append(stage);

  let k = 1, m = 1, cur = 0, raf = 0;
  let job: { at: number; i: number; to: Point; go: Move[] } | null = null;
  const me = { x: 0, y: 0, face: -1, rot: 0, low: 0 };

  /* ── What happens at each stop ── */
  const ACTS: Record<string, (s: Ctx) => Scene> = {
    land: () => ({ go: [squat()] }),
    // Lands on the very edge and windmills until he has his balance.
    teeter: () => ({ go: [squat(), wobble(1100)] }),
    // The advert or handbill swings on its nail under his weight.
    sway: ({ el, x }) => {
      const bill = ([...el.children] as HTMLElement[]).find(b => { const r = b.getBoundingClientRect(); return r.left < x && r.right > x; });
      return { go: [squat(260, react(el.id === 'track' ? bill : el, 'sway')), wobble(900, .2)] };
    },
    // Lands running, trips and goes flat on his face.
    trip: ({ d, el }) => ({ at: [-d * 150, 0], go: [
      squat(130),
      { ms: 440, f: u => ({ dx: mix(-d * 150, -d * 40, u), pose: stride(u * 1.5), feet: true, rot: u * .3 }) },
      { ms: 230, on: react(el.querySelector<HTMLElement>('.awning, .stamp'), 'sag'), f: u => ({ dx: mix(-d * 40, 0, u), pose: 'fall', rot: mix(.3, PI / 2, u * u), low: FACE * u * u, arm: -1.2 }) },
      flat(PI / 2, FACE), rise(PI / 2, FACE),
    ] }),
    // His feet go out from under him.
    slip: () => ({ go: [squat(140), arc(0, 0, 0, 0, 24, 300, { pose: 'crouch', spin: -PI / 2, l1: BACK }), flat(-PI / 2, BACK), rise(-PI / 2, BACK)] }),
    // Misses the shelf, flies up and cracks his head on it, drops like a stone, then the jet catches him.
    bonk: ({ el, plate }) => ({ at: [-140, 235], go: [
      arc(-140, 235, 0, 146, 0, 360, { jet: true, pose: 'fly', face: 1 }),
      arc(0, 146, 24, 250, 26, 620, { on: () => { react(el, 'jolt')(); react(plate, 'swing')(); }, pose: 'fall', spin: -2 * PI, stars: true }),
      arc(24, 250, 0, 0, 150, 780, { jet: true, bulge: -150, stars: true }), squat(),
    ] }),
    // A shop awning makes a good trampoline.
    bounce: ({ el }) => {
      const sag = react(el.closest('.shop')?.querySelector<HTMLElement>('.awning'), 'sag'), phone = small.matches;
      return { go: [
        squat(150, sag), arc(0, 0, 0, 0, phone ? 58 : 125, phone ? 600 : 720, { pose: 'crouch', spin: -2 * PI }),
        squat(120, sag), arc(0, 0, 0, 0, 56, 460), squat(100, sag), arc(0, 0, 0, 0, 18, 260), squat(240, sag),
      ] };
    },
    // Slips off the end of the shelf, clings on with his legs going, then climbs back.
    hang: ({ el, half }) => {
      const x = -(half - 6);
      return { at: [x, 0], go: [
        squat(170, react(el, 'dip')), arc(x, 0, x, 138, 34, 280, { pose: 'fall', arm: -1.5, bulge: -26, face: 1 }),
        { ms: 1150, f: u => ({ dx: x, dy: 138, pose: Math.floor(u * 9) % 2 ? 'fly' : 'fall', arm: -1.52, rot: Math.sin(u * PI * 5) * .1, face: 1 }) },
        arc(x, 138, 0, 0, 120, 700, { jet: true, bulge: -70, face: 1 }), squat(),
      ] };
    },
    // The gate or shelf dips, then flings him.
    spring: ({ el }) => ({ go: [squat(230, react(el.querySelector<HTMLElement>('.boom') ?? el, 'dip'), 11), arc(0, 0, 0, 0, 150, 960, { pose: 'fall', spin: 2 * PI }), squat(), wobble(700, .22)] }),
    // One bracket gives way and he slides off.
    tilt: ({ el, half }) => ({ go: [
      squat(180, react(el, 'drop')),
      { ms: 420, f: u => ({ dx: -(half - 4) * u * u, dy: 34 * u * u, pose: 'fall', rot: -.5 * u, arm: -1, face: -1 }) },
      arc(-(half - 4), 34, -130, 225, 34, 600, { pose: 'fall', r0: -.5, spin: .5 - 2 * PI, stars: true }),
      arc(-130, 225, 0, 0, 150, 760, { jet: true, bulge: -40, face: 1, stars: true }), squat(),
    ] }),
    // Flies head first into the topic's nameplate and is thrown back on to the shelf.
    smack: ({ plate, to }) => {
      const r = plate!.getBoundingClientRect(), end = -2 * PI - PI / 2;
      const x = (r.right + scrollX + 60 * m - to.x) / m, y = (r.top + r.height / 2 + scrollY + 62 * m - to.y) / m;
      return { at: [x, y], lean: 1.15, go: [
        arc(x, y, 0, 0, 74, 760, { on: react(plate, 'swing'), pose: 'fall', face: -1, r0: 1.15, spin: end - 1.15, l1: BACK, stars: true }),
        flat(-PI / 2, BACK, 900), rise(-PI / 2, BACK),
      ] };
    },
    // Sprints along the station boards, hopping the gaps.
    run: ({ el }) => {
      const p = el.closest<HTMLElement>('.stop')!.offsetWidth + 18, go: Move[] = [];
      for (let i = -3; i < 0; i++) go.push(
        { ms: 260, f: u => ({ dx: p * mix(i, i + .55, u), pose: stride(u), face: 1 }) },
        arc(p * (i + .55), 0, p * (i + 1), 0, 26, 250, { pose: 'run2', face: 1 }),
      );
      return { at: [-3 * p, 0], go: [...go, squat(), wobble(600, .2)] };
    },
  };

  const size = () => {
    const tall = small.matches ? 88 : 132, d = Math.min(devicePixelRatio || 1, 2);
    k = tall / 316; m = tall / 132;
    cv.width = W * k * d; cv.height = H * k * d; cv.style.width = W * k + 'px'; cv.style.height = H * k + 'px';
    cv.style.transformOrigin = `50% ${FY / H * 100}%`;
  };
  const list = () => SPOTS.filter(s => !s[3] || (s[3] === 'small') === small.matches);
  const where = ([s, across, off]: Spot): Point => {
    const r = q(s).getBoundingClientRect();
    return { x: r.left + scrollX + r.width * across, y: scrollY + (off === 'end' ? r.bottom - (s === '.scene' ? 74 : 0) : r.top + off) };
  };

  /* ── Drawing one frame ── */
  const draw = (s: Frame) => {
    const z = cv.width / W, rot = s.rot ?? 0, low = s.low ?? 0, pivot = s.feet ? 0 : 150;
    c.setTransform(z, 0, 0, z, 0, 0); c.clearRect(0, 0, W, H); c.translate(FX, FY);
    if (s.dust && s.dust < 1) for (const i of [-1, -.45, .45, 1]) {
      c.fillStyle = `rgba(226, 200, 160, ${.55 * (1 - s.dust)})`; c.beginPath();
      c.ellipse(i * (40 + s.dust * 130), -6 - s.dust * 20, 14 + s.dust * 24, 8 + s.dust * 13, 0, 0, 7); c.fill();
    }
    c.scale(me.face, 1); c.save(); c.translate(0, low - pivot); c.rotate(rot); c.translate(0, pivot);
    if (s.jet) {
      c.save(); c.translate(...JET[s.pose]); c.rotate(.18);
      const n = .8 + Math.random() * .4;
      for (const [w, h, from, to] of FLAME) {
        const g = c.createLinearGradient(0, 0, 0, h * n); g.addColorStop(0, from); g.addColorStop(1, to); c.fillStyle = g;
        c.beginPath(); c.moveTo(-w * .45, 0); c.bezierCurveTo(-w, h * n * .35, -w * .3, h * n * .8, 0, h * n); c.bezierCurveTo(w * .3, h * n * .8, w, h * n * .35, w * .45, 0); c.fill();
      }
      c.restore();
    }
    const [fx, fy, fw, fh, left, top] = FRAMES[s.pose], [ax, ay, arm] = ARM[s.pose];
    c.drawImage(art, fx, fy, fw, fh, left, top, fw, fh);
    c.translate(ax, ay); c.rotate(s.arm ?? arm); c.drawImage(art, 1290, 323, 145, 60, -17.1, -16.9, 145, 60);
    // The ledger in his hands: red cloth, cream pages, yellow string.
    c.fillStyle = '#5d100c'; c.fillRect(41, -22, 92, 45); c.fillStyle = '#f5e7c9'; c.fillRect(44, 14, 87, 6); c.fillStyle = '#a3231b'; c.fillRect(43, -20, 88, 34);
    c.fillStyle = '#f5b22e'; c.fillRect(82, -20, 6, 34); c.fillRect(43, -6, 88, 4);
    c.restore();
    if (s.stars) for (let i = 0; i < 4; i++) {   // seeing stars, circling his head
      const t = s.stars * 9 + i * PI / 2, hx = Math.sin(rot) * 140 + Math.cos(t) * 58, hy = low - 150 - Math.cos(rot) * 140 + Math.sin(t) * 20;
      c.beginPath();
      for (let j = 0; j < 10; j++) { const r = j % 2 ? 6 : 14, w = j * PI / 5 + t; c.lineTo(hx + Math.sin(w) * r, hy - Math.cos(w) * r); }
      c.closePath(); c.fillStyle = '#ffd45c'; c.strokeStyle = '#5d100c'; c.lineWidth = 3; c.stroke(); c.fill();
    }
  };
  const show = (s: Frame, to: Point) => {
    if (s.face) me.face = s.face;
    me.x = s.x ?? to.x + (s.dx ?? 0) * m; me.y = s.y ?? to.y + (s.dy ?? 0) * m; me.rot = s.rot ?? 0; me.low = s.low ?? 0;
    cv.style.translate = `${me.x - FX * k}px ${me.y - FY * k}px`; draw(s);
  };
  const rest = () => {
    const spot = list()[cur]; if (!spot) return;
    const p = where(spot); job = null;
    show({ pose: 'idle', face: p.x > innerWidth / 2 ? -1 : 1 }, p); cv.classList.add('is-idle');
  };

  /* ── Setting off ── */
  const leap = (to: Point, at: [number, number], lean = 0): Move => {
    const a = { ...me, y: Math.max(scrollY - 40, Math.min(scrollY + innerHeight + 160, me.y)) };   // if he was left far behind, start just off screen
    a.rot = Math.atan2(Math.sin(a.rot), Math.cos(a.rot));
    const bx = to.x + at[0] * m, by = to.y + at[1] * m, far = Math.hypot(bx - a.x, by - a.y), h = lean ? 30 : 80 + far * .14, drop = by - a.y;
    return { ms: Math.max(620, Math.min(1150, 460 + far * .5)), f: u => {
      const up = drop - h * 4 * (1 - 2 * u) < 0, was = Math.max(0, 1 - u * 4), fly = up || !!lean;
      return {
        x: mix(a.x, bx, ease(u)), y: a.y + drop * u - h * 4 * u * (1 - u), pose: fly ? 'fly' : 'fall',
        jet: fly || (drop > 420 && u > .72), rot: a.rot * was + lean * ease(u), low: a.low * was,
      };
    } };
  };
  const step = (now: number) => {
    raf = 0; if (!job) return;
    let s = job.go[job.i];
    while (now - job.at >= s.ms) {
      job.at += s.ms; s = job.go[++job.i];
      if (!s) { setTimeout(look, 300); return rest(); }
      s.on?.();
    }
    show(s.f(Math.max(0, (now - job.at) / s.ms)), job.to);
    raf = requestAnimationFrame(step);
  };
  const go = (n: number) => {
    const from = cur; cur = n; if (still.matches) return rest();
    const spot = list()[n], el = q(spot[0]); calm(el);
    const to = where(spot), start: Frame = { x: me.x, y: me.y, rot: me.rot, low: me.low, pose: 'crouch' };
    const act = ACTS[n >= from ? spot[4] : 'land'];   // plain jumps on the way back up
    const plan = act({ el, to, d: to.x > me.x ? 1 : -1, plate: el.closest('.sec')?.querySelector<HTMLElement>('.plate') ?? null, x: to.x - scrollX, half: el.offsetWidth / 2 / m });
    const at = plan.at ?? [0, 0], bx = to.x + at[0] * m;
    if (Math.abs(bx - me.x) > 12) me.face = bx > me.x ? 1 : -1;
    job = { at: performance.now(), i: 0, to, go: [{ ms: 110, f: () => start }, leap(to, at, plan.lean), ...plan.go] };
    cv.classList.remove('is-idle'); if (!raf) raf = requestAnimationFrame(step);
  };
  // He sets off once the next landing place is well inside the window, taking them in order, and goes back when his own leaves it.
  // A scene that is still on screen is allowed to finish first.
  const look = () => {
    const all = list().map(where), head = scrollY + 130, last = (f: number) => all.reduce((a, p, i) => (p.y <= scrollY + innerHeight * f ? i : a), 0);
    const down = last(.74), back = last(.86);
    if (back < cur) return go(back);
    if (down <= cur || (job && all[cur].y > head)) return;
    const next = all.findIndex((p, i) => i > cur && p.y > head);
    go(still.matches || next < 0 || next > down ? down : next);
  };

  art.onload = () => {
    size(); cv.hidden = false;
    const p = where(list()[0]); me.x = innerWidth + 60; me.y = p.y - 160;
    if (still.matches) rest(); else go(0);
    look();
    addEventListener('scroll', look, { passive: true });
    new ResizeObserver(() => { size(); cur = Math.min(cur, list().length - 1); if (!job) rest(); look(); }).observe(document.body);
  };
  art.src = sheet;
}
