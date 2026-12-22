// The cricket ground on the table: a run track round the boundary rope, one pawn per batter, stumps that fly on a wicket,
// and a ball that sails over the rope on a four or a six. The played cards land on the pitch in the middle.
import { THREE, PI, V, INK, lights, slab, piece, clock, hop, pulse, boardRoot, inkText, star, sign } from './kit3d.js';

const SEAT = ['#e5233a', '#21a447', '#f6c915', '#1f78e0'];
const W = 6.6, D = 4.3, RX = .43, RY = .4; // the run track is an ellipse in board space (0..1)
const spot = (i, n) => { const a = PI / 2 + i / (n + 1) * PI * 2; return [.5 + Math.cos(a) * RX, .5 + Math.sin(a) * RY]; };
const bn = n => String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);

function paint(target) {
  return (g, w, h) => {
    g.fillStyle = '#1d6b34'; g.fillRect(0, 0, w, h);
    g.save(); g.beginPath(); g.ellipse(w / 2, h / 2, w * .49, h * .485, 0, 0, 7); g.clip();
    for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#3fae4f' : '#37a047'; g.fillRect(i * w / 16, 0, w / 16 + 1, h); }
    g.restore(); g.lineWidth = 8; g.strokeStyle = INK; g.beginPath(); g.ellipse(w / 2, h / 2, w * .49, h * .485, 0, 0, 7); g.stroke();
    // the pitch with its creases
    const pw = w * .12, ph = h * .36; g.fillStyle = '#d9b77a'; g.fillRect(w / 2 - pw / 2, h / 2 - ph / 2, pw, ph); g.lineWidth = 5; g.strokeRect(w / 2 - pw / 2, h / 2 - ph / 2, pw, ph);
    g.strokeStyle = '#fff'; g.lineWidth = 4; for (const y of [h / 2 - ph * .38, h / 2 + ph * .38]) { g.beginPath(); g.moveTo(w / 2 - pw * .45, y); g.lineTo(w / 2 + pw * .45, y); g.stroke(); }
    // the run squares round the rope
    for (let i = 0; i <= target; i++) {
      const [u, v] = spot(i, target), x = u * w, y = v * h, big = i % 5 === 0, s = big ? 46 : 34;
      g.save(); g.translate(x, y); g.beginPath(); g.roundRect(-s / 2, -s / 2, s, s, 8);
      g.fillStyle = i === 0 ? '#ffe14a' : i === target ? '#ffcf3a' : big ? '#fffaf0' : '#e9f6e6'; g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
      if (big) { g.fillStyle = INK; g.font = '700 24px "Rajdhani",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(bn(i), 0, 1); }
      g.restore();
    }
    const [u, v] = spot(target, target); star(g, u * w, v * h - 2, 30, '#ffe14a');
    inkText(g, 'RUNO CRICKET', w / 2, h * .2, 54, '#fff06a'); inkText(g, `লক্ষ্য ${bn(target)} রান`, w / 2, h * .8, 40, '#fff', '"Anek Bangla",sans-serif');
  };
}

export function createBoard({ scene, camera }) {
  lights(scene);
  const root = boardRoot(scene, .3), C = clock();
  let B = null, target = 0, pawns = [];
  const stumps = new THREE.Group(); root.add(stumps);
  for (let i = 0; i < 3; i++) { const s = piece('#f4e2b8', 'cyl', { scale: .5 }); s.scale.set(.32, 1.05, .32); s.position.set((i - 1) * .1, .13, 0); stumps.add(s); }
  stumps.position.set(0, 0, -.62);
  const ball = piece('#d4142f', 'ball', { scale: .55 }); ball.visible = false; root.add(ball);
  const sixSign = sign((g, w, h) => inkText(g, '6', w / 2, h / 2, h * .8, '#ffe14a'), { w: .8, h: .8 }); sixSign.visible = false; root.add(sixSign);
  function build(t) {
    if (t === target) return; target = t;
    if (B) { root.remove(B.top, B.base); B.top.material.map.dispose(); }
    B = slab(root, W, D, paint(t), { edge: '#163a20' });
    pawns.forEach(o => { o.prog = null; });
  }
  const local = (i, k, n) => { const [u, v] = spot(Math.min(i, target), target), p = B.at(u, v, 0); if (n > 1) { p.x += (k - (n - 1) / 2) * .13; p.z += (k % 2 ? .05 : -.05); } return p; };
  function place(G) { // batters sharing a square stand side by side
    const seen = new Map(); G.runs.forEach((r, p) => { const i = Math.min(r, G.target); seen.set(i, [...(seen.get(i) || []), p]); });
    G.runs.forEach((r, p) => { const i = Math.min(r, G.target), list = seen.get(i), o = pawns[p]; o.g.position.copy(local(i, list.indexOf(p), list.length)); o.g.scale.setScalar(list.length > 1 ? .7 : .85); });
  }
  async function fly(runs) {
    const a = V(0, .3, -.3), b = V((Math.random() - .5) * W * .9, .3, (Math.random() < .5 ? -1 : 1) * D * .55); ball.visible = true; ball.position.copy(a);
    await C.tween(runs === 6 ? .9 : .6, e => { ball.position.lerpVectors(a, b, e); ball.position.y = .3 + Math.sin(PI * e) * (runs === 6 ? 2.2 : .25); });
    ball.visible = false;
  }
  async function bowled() {
    const kids = stumps.children; await C.tween(.5, e => kids.forEach((s, i) => { s.rotation.z = (i - 1) * e * 1.3; s.rotation.x = -e * 1.1; s.position.y = .13 + Math.sin(PI * e) * .3; }));
    await C.wait(.4); kids.forEach((s, i) => { s.rotation.set(0, 0, 0); s.position.y = .13; });
  }
  return {
    root,
    async sync(G, me, { instant = false, res, p } = {}) {
      build(G.target);
      for (let q = 0; q < 4; q++) { if (q < G.n) { if (!pawns[q]) { const g = piece(SEAT[q], 'pawn', { scale: .85 }); root.add(g); pawns[q] = { g, prog: null }; } pawns[q].g.visible = true; } else if (pawns[q]) pawns[q].g.visible = false; }
      const jobs = [];
      if (!instant && res?.card) { if (res.runs >= 4 && !res.over4) jobs.push(fly(res.runs)); else if (res.over4 && res.runs >= 8) jobs.push(fly(6)); if (res.wk >= 0) jobs.push(bowled()); }
      G.runs.forEach((r, q) => {
        const o = pawns[q];
        const to = Math.min(r, G.target), from = o.prog; o.prog = to;
        if (instant || from === null || from === to) return;
        jobs.push((async () => { for (let s = from + 1; s <= to; s++) await hop(C, o.g, local(s, 0, 1), { dur: .13, h: .22 }); })());
      });
      await Promise.all(jobs); place(G);
      pawns.forEach((o, q) => { if (o && q < G.n) o.g.rotation.z = G.out[q] ? PI / 2.3 : 0; });
    },
    hilite(G, me, on) { pawns.forEach((o, q) => { if (o) o.g.userData.ring.visible = on && q === me; }); },
    update(dt, T) { C.update(dt); pulse(pawns.map(o => o?.g), T); },
    clear() { pawns.forEach(o => { if (o) { o.prog = null; o.g.userData.ring.visible = false; o.g.rotation.z = 0; } }); },
    screen() { return null; },
  };
}
