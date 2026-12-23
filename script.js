{
  const cv = document.getElementById('knn');
  const box = document.getElementById('field');
  const out = document.getElementById('readout');
  const K = 11;
  let seed = 20261211;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const gauss = () => { let u = 0, v = 0; while (!u) u = rnd(); v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const clamp = (x) => Math.min(.97, Math.max(.03, x));
  // Illustrative teams: x = conference win %, y = regional win %. c = 0 automatic bid, 1 at-large bid.
  const pts = [];
  for (let i = 0; i < 44; i++) pts.push({ x: clamp(.74 + gauss() * .14), y: clamp(.4 + gauss() * .16), c: 0 });
  for (let i = 0; i < 40; i++) pts.push({ x: clamp(.6 + gauss() * .14), y: clamp(.72 + gauss() * .13), c: 1 });
  const vote = (x, y) => {
    const d = pts.map((p, i) => [(p.x - x) ** 2 + (p.y - y) ** 2, i]).sort((a, b) => a[0] - b[0]).slice(0, K);
    const n = d.reduce((s, [, i]) => s + pts[i].c, 0);
    return { near: d.map(([, i]) => pts[i]), atLarge: n };
  };
  let W = 0, H = 0, probe = { x: .66, y: .58 }, grid = [];
  const pad = () => ({ l: Math.max(16, W * .05), r: Math.max(16, W * .05), t: 22, b: 22 });
  const toPx = (p) => { const m = pad(); return [m.l + p.x * (W - m.l - m.r), H - m.b - p.y * (H - m.t - m.b)]; };
  const toData = (px, py) => { const m = pad(); return { x: clamp((px - m.l) / (W - m.l - m.r)), y: clamp((H - m.b - py) / (H - m.t - m.b)) }; };
  const ctx = cv.getContext('2d');
  const shade = () => {
    grid = [];
    const step = W < 520 ? 14 : 16;
    for (let gx = step / 2; gx < W; gx += step) for (let gy = step / 2; gy < H; gy += step) {
      const p = toData(gx, gy);
      grid.push([gx, gy, vote(p.x, p.y).atLarge > K / 2 ? 1 : 0]);
    }
  };
  const draw = () => {
    ctx.clearRect(0, 0, W, H);
    for (const [gx, gy, c] of grid) {
      ctx.fillStyle = c ? 'rgba(255,210,63,.55)' : 'rgba(255,255,255,.26)';
      ctx.beginPath(); ctx.arc(gx, gy, c ? 2.4 : 2, 0, 7); ctx.fill();
    }
    const v = vote(probe.x, probe.y);
    const [qx, qy] = toPx(probe);
    ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 1.5;
    for (const p of v.near) { const [x, y] = toPx(p); ctx.beginPath(); ctx.moveTo(qx, qy); ctx.lineTo(x, y); ctx.stroke(); }
    const r = W < 520 ? 4.5 : 6;
    for (const p of pts) {
      const [x, y] = toPx(p);
      ctx.beginPath(); ctx.arc(x, y, r, 0, 7);
      ctx.fillStyle = p.c ? '#ffd23f' : '#ffffff'; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = '#1240e0'; ctx.stroke();
    }
    const win = v.atLarge > K / 2;
    ctx.beginPath(); ctx.arc(qx, qy, 13, 0, 7); ctx.fillStyle = win ? '#ffd23f' : '#ffffff'; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = '#0c1a66'; ctx.stroke();
    ctx.beginPath(); ctx.arc(qx, qy, 20, 0, 7); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.stroke();
    const n = win ? v.atLarge : K - v.atLarge;
    out.innerHTML = 'Predicted <strong>' + (win ? 'at-large' : 'automatic') + '</strong>: ' + n + ' of its ' + K + ' nearest neighbours got that bid.';
  };
  const size = () => {
    W = box.clientWidth; H = box.clientHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    shade(); draw();
  };
  const ro = new ResizeObserver(size); ro.observe(box);
  const move = (e) => { const b = cv.getBoundingClientRect(); probe = toData(e.clientX - b.left, e.clientY - b.top); draw(); };
  cv.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') move(e); });
  cv.addEventListener('pointerdown', move);
  cv.addEventListener('keydown', (e) => {
    const s = .03, k = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, s], ArrowDown: [0, -s] }[e.key];
    if (!k) return; e.preventDefault();
    probe = { x: clamp(probe.x + k[0]), y: clamp(probe.y + k[1]) }; draw();
  });
  const sh = document.getElementById('shots');
  if (sh) {
    const step = (d) => { const f = sh.querySelector('figure'); const w = f ? f.getBoundingClientRect().width + 16 : 260; sh.scrollBy({ left: d * w, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
    document.getElementById('prev').addEventListener('click', () => step(-1));
    document.getElementById('next').addEventListener('click', () => step(1));
    sh.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); } if (e.key === 'ArrowRight') { e.preventDefault(); step(1); } });
  }
}
