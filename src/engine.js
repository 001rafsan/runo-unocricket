// RUNO Cricket Cards: a colour-or-number card game where every card is a ball. Pure rules: no screen, no network.
// Cards: r g b y in runs 0 1 2 3 4 6, W (wicket for the next batter), X (wide: +1 and bat again), B (bouncer: next draws 2, misses a turn),
// F (free hit, any colour: your next run card counts double). Match the colour or the value on the pile.
export const COLORS = ['r', 'g', 'b', 'y'];
export const RUNS = { 0: 0, 1: 1, 2: 2, 3: 3, 4: 4, 6: 6 };
const SET = [['0', 1], ['1', 2], ['2', 2], ['3', 2], ['4', 2], ['6', 2], ['W', 1], ['X', 1], ['B', 1]];
export function seeded(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function shuffle(a, rnd) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const HIDDEN = id => ({ id, c: 'x', v: 'back' });

export class Game {
  constructor({ n = 2, rnd = Math.random, rules = 'classic' } = {}) {
    n = Math.max(2, Math.min(4, n | 0 || 2));
    const quick = rules === 'quick', cards = [];
    for (const c of COLORS) for (const [v, k] of SET) for (let i = 0; i < k; i++) cards.push({ c, v });
    for (let i = 0; i < 4; i++) cards.push({ c: 'k', v: 'F' });
    shuffle(cards, rnd).forEach((c, i) => { c.id = i + 1; });
    Object.assign(this, { n, rnd, rules, target: quick ? 30 : 50, wickets: quick ? 2 : 3, size: quick ? 5 : 7, round: 1, over: false, winner: -1, winners: [], gained: 0, prize: 0,
      phase: 'play', turn: Math.floor(rnd() * n), deck: cards, pile: [], color: 'r', drawn: 0, runs: Array(n).fill(0), wk: Array(n).fill(0), out: Array(n).fill(false), free: Array(n).fill(false), balls: 0, last: null });
    this.hands = Array.from({ length: n }, () => this.deck.splice(0, this.size));
    let first; do { first = this.deck.shift(); if (first.v === 'F' || first.v === 'W' || first.v === 'B') { this.deck.push(first); first = null; } } while (!first);
    this.pile.push(first); this.color = first.c; this.deckN = this.deck.length;
  }
  get top() { return this.pile[this.pile.length - 1]; }
  fits(card) { const t = this.top; return card.v === 'F' || card.c === this.color || (t && card.v === t.v && t.v !== 'F'); }
  playable(p) { return this.hands[p].filter(c => this.fits(c)); }
  next(p) { let q = p; for (let i = 0; i < this.n; i++) { q = (q + 1) % this.n; if (!this.out[q]) return q; } return p; }
  live() { return this.out.reduce((a, o, i) => o ? a : [...a, i], []); }
  take(p, k = 1) { // draw k cards; an empty deck gets the pile again (all but the top)
    const got = [];
    for (let i = 0; i < k; i++) {
      if (!this.deck.length && this.pile.length > 1) { this.deck = shuffle(this.pile.splice(0, this.pile.length - 1), this.rnd); }
      if (!this.deck.length) break; const c = this.deck.shift(); this.hands[p].push(c); got.push(c);
    }
    this.deckN = this.deck.length; return got;
  }
  finish(ws) {
    this.phase = 'over'; this.over = true; this.winners = ws; this.winner = ws[0] ?? -1; this.turn = this.winner >= 0 ? this.winner : this.turn;
    this.gained = ws.length ? this.runs[ws[0]] : 0; this.prize = Math.max(20, this.gained * 2);
  }
  best() { const m = Math.max(...this.runs); return this.runs.map((r, i) => r === m ? i : -1).filter(i => i >= 0); }
  pass(p) { this.drawn = 0; this.phase = 'play'; this.turn = this.next(p); this.balls++; if (this.turn <= p) this.round++; if (this.balls > 500) this.finish(this.best()); }
  play(p, k, color) {
    if (p !== this.turn || this.over) return false;
    const h = this.hands[p], i = h.findIndex(c => c.id === k); if (i < 0) return false;
    const card = h[i]; if (!this.fits(card)) return false;
    if (this.phase === 'drawn' && k !== this.drawn) return false;
    if (this.phase !== 'play' && this.phase !== 'drawn') return false;
    h.splice(i, 1); card.by = p; this.pile.push(card); if (this.pile.length > 30) this.deck.push(...this.pile.splice(0, 10)), this.deckN = this.deck.length;
    this.color = card.v === 'F' ? (COLORS.includes(color) ? color : this.bestColor(p)) : card.c;
    const res = { card, color: this.color, runs: 0, wk: -1, out: false, skip: -1, again: false, refill: 0 };
    const nx = this.next(p);
    if (RUNS[card.v] !== undefined) { res.runs = RUNS[card.v] * (this.free[p] ? 2 : 1); res.double = this.free[p] && RUNS[card.v] > 0; if (RUNS[card.v] > 0) this.free[p] = false; }
    else if (card.v === 'X') { res.runs = 1; res.again = true; }
    else if (card.v === 'F') { this.free[p] = true; }
    else if (card.v === 'W' && nx !== p) { res.wk = nx; this.wk[nx]++; if (this.wk[nx] >= this.wickets) { this.out[nx] = true; res.out = true; } }
    else if (card.v === 'B' && nx !== p) { res.skip = nx; res.drew = this.take(nx, 2).length; }
    this.runs[p] += res.runs;
    if (!h.length) { res.refill = this.take(p, this.size).length; this.runs[p] += 4; res.runs += 4; res.over4 = true; } // a clean over: four bonus runs and a new hand
    this.last = { p, ...res };
    if (this.runs[p] >= this.target) { this.finish([p]); res.win = true; return res; }
    const alive = this.live(); if (alive.length === 1) { this.finish(alive); res.win = true; return res; }
    if (res.again) { this.phase = 'play'; this.drawn = 0; return res; }
    this.pass(p); if (res.skip >= 0 && this.turn === res.skip && !this.over) this.pass(res.skip);
    return res;
  }
  draw(p) {
    if (p !== this.turn || this.phase !== 'play') return false;
    const [card] = this.take(p, 1); if (!card) { this.last = { p, drew: 0 }; this.pass(p); return { card: null, playable: false }; }
    const ok = this.fits(card); this.last = { p, drew: 1 };
    if (ok) { this.phase = 'drawn'; this.drawn = card.id; } else this.pass(p);
    return { card, playable: ok };
  }
  keep(p) { if (p !== this.turn || this.phase !== 'drawn') return false; this.last = { p, kept: 1 }; this.pass(p); return { kept: true }; }
  bestColor(p) { const k = { r: 0, g: 0, b: 0, y: 0 }; for (const c of this.hands[p]) if (k[c.c] !== undefined) k[c.c] += 1 + (RUNS[c.v] || 0) / 3; return COLORS.reduce((a, c) => k[c] > k[a] ? c : a, 'r'); }
  snapshot() { const { rnd, ...s } = this; return JSON.parse(JSON.stringify(s)); }
  static fromSnapshot(s, rnd = Math.random) { const g = Object.create(Game.prototype); Object.assign(g, JSON.parse(JSON.stringify(s)), { rnd }); return g; }
}

// every device sees its own hand; the others and the deck are backs
export function viewFor(g, me) { const s = g.snapshot(); s.hands = s.hands.map((h, q) => q === me ? h : h.map(c => HIDDEN(c.id))); s.deck = []; return s; }
export const adopt = s => Game.fromSnapshot(s);
export const publicResult = (g, x, me, p) => x && x.card && me !== p && g.last?.drew !== undefined ? { ...x, card: null } : x;

export function legal(g, p) {
  if (g.over || p !== g.turn) return [];
  if (g.phase === 'drawn') { const c = g.hands[p].find(c => c.id === g.drawn); return [...(c && g.fits(c) ? [{ t: 'play', k: c.id }] : []), { t: 'keep' }]; }
  return [...g.playable(p).map(c => ({ t: 'play', k: c.id })), { t: 'draw' }];
}
// bots: big runs, a wicket when the next batter is close to winning, a bouncer to slow a leader
export function think(g, rnd = Math.random) {
  const p = g.turn; if (g.over) return null;
  if (g.phase === 'drawn') { const c = g.hands[p].find(c => c.id === g.drawn); return c && g.fits(c) ? { t: 'play', k: c.id, c: c.v === 'F' ? g.bestColor(p) : undefined } : { t: 'keep' }; }
  const opts = g.playable(p); if (!opts.length) return { t: 'draw' };
  const nx = g.next(p), danger = g.runs[nx] / g.target;
  let best = opts[0], score = -1e9;
  for (const c of opts) {
    let s = rnd() * 1.5;
    if (RUNS[c.v] !== undefined) s += RUNS[c.v] * (g.free[p] ? 2.4 : 1.2);
    if (c.v === 'X') s += 4.5; if (c.v === 'W') s += 3 + danger * 10 + (g.wk[nx] === g.wickets - 1 ? 6 : 0); if (c.v === 'B') s += 2 + danger * 6;
    if (c.v === 'F') s += g.hands[p].some(x => RUNS[x.v] >= 4) ? 5 : 1;
    s += g.hands[p].filter(x => x !== c && (x.c === c.c || x.v === c.v)).length * .4; // keep a follow-up
    if (s > score) { score = s; best = c; }
  }
  return { t: 'play', k: best.id, c: best.v === 'F' ? g.bestColor(p) : undefined };
}
export function applyMove(g, p, a) {
  if (!a || typeof a.t !== 'string') return false;
  if (a.t === 'play') return g.play(p, a.k, a.c);
  if (a.t === 'draw') return g.draw(p);
  if (a.t === 'keep') return g.keep(p);
  return false;
}
export function sanitize(m) {
  const t = String(m?.t || '');
  if (t === 'play') return { t, k: m.k | 0, ...(COLORS.includes(m.c) ? { c: m.c } : {}) };
  if (t === 'draw' || t === 'keep') return { t };
  return null;
}
export function waitFor(g, a, res) {
  if (a.t === 'deal') return 1500; if (a.t === 'draw') return 800; if (a.t === 'keep') return 400;
  return 900 + (res?.wk >= 0 ? 900 : 0) + (res?.runs >= 4 ? 500 : 0) + (res?.skip >= 0 ? 600 : 0);
}
export const GAME = { id: 'unocricket', min: 2, max: 4, modes: [2, 3, 4], mode: 4 };
export const VARIANTS = ['classic', 'quick'];
export const create = ({ n, rnd, rules }) => new Game({ n, rnd, rules });
