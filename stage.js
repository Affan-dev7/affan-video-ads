// The opening of the home page: the logo A holds one still picture from the ad, scrolling opens the A
// into the full ad, then scrolling plays the ad shot by shot.
(() => {
  const ad = document.querySelector(".ad");
  if (!ad || !document.documentElement.classList.contains("js")) return;

  const FRAME_COUNT = 120;            // 12 seconds at 10 frames a second, in assets/frames
  const FPS = 10;
  const SHOT_STARTS = [0, 2, 4.2, 6.4, 8.4, 12]; // seconds where each shot begins, plus the end
  const HERO_FRAME = 72;              // the one still picture inside the A until someone scrolls
  const INK = "#0b1b28";
  const CORAL = "#ff6242";

  // The two slabs of the A, in the logo's own coordinates, and where their corners go when it opens
  const LOGO = { x: 252, y: 270, w: 520, h: 484 };
  const LEFT = [[452, 270], [572, 270], [372, 754], [252, 754]];
  const RIGHT = [[530, 459], [590, 314], [772, 754], [652, 754]];
  const LEFT_OPEN = [[0, 0], [.62, 0], [.38, 1], [0, 1]];
  const RIGHT_OPEN = [[.62, 0], [1, 0], [1, 1], [.38, 1]];

  const pin = ad.querySelector(".pin");
  const canvas = ad.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  const hero = ad.querySelector(".hero");
  const shots = [...ad.querySelectorAll(".shots li")];
  const clock = ad.querySelector(".clock");
  const scrim = ad.querySelector(".scrim");

  const clamp = (v) => Math.min(1, Math.max(0, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const easeInOut = (t) => (t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
  const easeOut = (t) => 1 - (1 - t) ** 4;

  /* ---------- frames: a few first, then fill the gaps ---------- */
  const frames = new Array(FRAME_COUNT);
  const saveData = navigator.connection && navigator.connection.saveData;
  const order = [];
  const queue = (from, to, step) => { for (let i = from; i < to; i += step) if (!order.includes(i)) order.push(i); };
  order.push(HERO_FRAME);
  queue(0, FRAME_COUNT, 8);
  queue(0, FRAME_COUNT, 4);
  if (!saveData) queue(0, FRAME_COUNT, 1);

  let next = 0, heroMissing = false;
  const loadNext = () => {
    if (next >= order.length) return;
    const index = order[next++];
    const image = new Image();
    image.onload = () => { frames[index] = image; dirty = true; loadNext(); };
    image.onerror = () => { heroMissing ||= index === HERO_FRAME; loadNext(); }; // a missing frame is covered by its neighbour
    image.src = `assets/frames/${String(index).padStart(3, "0")}.webp`;
  };

  const nearestFrame = (index) => {
    for (let d = 0; d < FRAME_COUNT; d++) {
      if (frames[index - d]) return frames[index - d];
      if (frames[index + d]) return frames[index + d];
    }
    return null;
  };
  // Inside the A only the right picture is shown, never a neighbour while it is still loading
  const heroPicture = () => frames[HERO_FRAME] || (heroMissing ? nearestFrame(HERO_FRAME) : null);

  /* ---------- sizes ---------- */
  let W, H, view, mark, dirty = true, last = null;
  const measure = () => {
    W = pin.clientWidth;
    H = pin.clientHeight;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    const width = Math.round(W * ratio), height = Math.round(H * ratio);
    // Setting the size wipes the canvas, so only do it when the size really changed
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const aspect = LOGO.w / LOGO.h;
    const narrow = matchMedia("(max-width: 819px)").matches;
    const sideways = matchMedia("(orientation: landscape) and (max-height: 480px)").matches; // a phone on its side
    if (narrow && !sideways) {
      const w = Math.max(W, H * 9 / 16);
      view = { x: (W - w) / 2, y: (H - w * 16 / 9) / 2, w, h: w * 16 / 9 };
      const top = hero.offsetTop + hero.offsetHeight + 24;
      const h = Math.max(90, Math.min(H - top - 26, W * .88 / aspect));
      mark = { x: (W - h * aspect) / 2, y: top + (H - top - 26 - h) / 2, w: h * aspect, h };
    } else {
      const w = H * 9 / 16;
      view = { x: Math.min(W * .56, W - w - W * .05), y: 0, w, h: H };
      const h = Math.min(H * .8, W * (narrow ? .36 : .45) / aspect);
      mark = { x: W - W * .045 - h * aspect, y: (H - h) * .46, w: h * aspect, h };
    }
    if (last) draw(...last); // straight away, so a wiped canvas is never seen
    dirty = true;
  };

  /* ---------- drawing ---------- */
  const slab = (from, to, open, dy) => {
    ctx.beginPath();
    from.forEach(([lx, ly], i) => {
      const x = mix(mark.x + (lx - LOGO.x) / LOGO.w * mark.w, view.x + to[i][0] * view.w, open);
      const y = mix(mark.y + (ly - LOGO.y) / LOGO.h * mark.h, view.y + to[i][1] * view.h, open) + dy;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    });
    ctx.closePath();
  };

  const draw = (image, open, intro) => {
    last = [image, open, intro];
    ctx.clearRect(0, 0, W, H);
    // Inside the A the pendant hangs in the middle of the left slab (31% across the mark)
    const w = mix(mark.w * 1.36, view.w, open);
    const h = w * 16 / 9;
    const cx = mix(mark.x + mark.w * .31, view.x + view.w / 2, open);
    const top = mix(mark.y + mark.h * .5 - h * .555, view.y, open);

    if (open >= 1 && image) { ctx.drawImage(image, cx - w / 2, top, w, h); return; }

    const slide = 1 - easeOut(clamp(intro / 1000));
    const picture = clamp((intro - pictureFrom) / 700);
    [[LEFT, LEFT_OPEN, INK, 1, 1], [RIGHT, RIGHT_OPEN, CORAL, -1, clamp(open * 2.4)]].forEach(([from, to, colour, dir, shown]) => {
      ctx.save();
      slab(from, to, open, slide * H * dir);
      if (!image || picture * shown < 1) { ctx.fillStyle = colour; ctx.fill(); }
      if (image) {
        ctx.clip();
        ctx.globalAlpha = picture * shown;
        ctx.drawImage(image, cx - w / 2, top, w, h);
      }
      ctx.restore();
    });
  };

  /* ---------- the loop, only while the ad is on screen ---------- */
  let startedAt = 0, pictureFrom = 850, time = 0, lastKey = "", running = false;

  const setShot = (current) => {
    shots.forEach((li, i) => li.classList.toggle("on", i === current));
    clock.classList.toggle("on", current >= 0);
    scrim.classList.toggle("on", current >= 0);
  };

  const tick = (now) => {
    if (!running) return;
    startedAt ||= now;
    const scrolled = pin.getBoundingClientRect().top - ad.getBoundingClientRect().top;
    const openLength = H * .85;
    const playLength = ad.offsetHeight - pin.offsetHeight - openLength - H * .25;
    const opened = clamp(scrolled / openLength);
    const open = easeInOut(opened);
    const played = clamp((scrolled - openLength) / playLength) * shots.length;

    // Every shot gets the same amount of scrolling, even the short ones
    const shot = Math.min(shots.length - 1, Math.floor(played));
    const target = mix(SHOT_STARTS[shot], SHOT_STARTS[shot + 1], played - shot);
    const sameShot = time >= SHOT_STARTS[shot] && time < SHOT_STARTS[shot + 1];
    time = sameShot ? mix(time, target, .22) : target; // smooth inside a shot, hard cut between shots

    const inside = opened < .6;
    const index = inside ? HERO_FRAME : Math.min(FRAME_COUNT - 1, Math.floor(time * FPS));
    const image = inside ? heroPicture() : nearestFrame(index);

    const intro = now - startedAt;
    if (!image) pictureFrom = Math.max(850, intro); // on slow internet the picture fades in when it arrives
    const arriving = intro < pictureFrom + 850;
    const key = `${index}|${open.toFixed(4)}|${arriving}`;
    if (dirty || key !== lastKey || arriving) {
      draw(image, open, intro);
      lastKey = key;
      dirty = false;
    }

    hero.style.opacity = clamp(1 - opened * 2.6);
    hero.style.visibility = opened > .4 ? "hidden" : "visible";
    setShot(opened > .9 ? shot : -1);
    clock.textContent = `Second ${Math.min(12, Math.floor(time) + 1)} of 12`;
    requestAnimationFrame(tick);
  };

  new ResizeObserver(measure).observe(pin);
  document.fonts.ready.then(measure);
  measure();
  for (let i = 0; i < 6; i++) loadNext();

  new IntersectionObserver(([entry]) => {
    const was = running;
    running = entry.isIntersecting;
    if (running && !was) requestAnimationFrame(tick);
  }).observe(ad);
})();
