// What RUNO Cricket Cards shows around the table: run badges, the buttons, your hand and the pile
import { legal, RUNS } from './engine.js';
const SEAT = ['#e5233a', '#21a447', '#f6c915', '#1f78e0'];
const CN = { r: 'লাল', g: 'সবুজ', b: 'নীল', y: 'হলুদ' }, CC = { r: '#ff5a6e', g: '#4fd97a', b: '#5aa8ff', y: '#ffe14a' };
const bn = n => String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);

export default {
  badge: (G, p) => bn(G.runs[p]),
  made: (G, p) => G.runs[p] >= G.target * .8,
  color: (G, p) => SEAT[p],
  status(G, p, me, on) { if (G.out[p]) return 'আউট'; if (on) return 'ব্যাট করছে'; return `${bn(G.wickets - G.wk[p])} উইকেট বাকি`; },
  score(G, name, me) {
    return `<b>লক্ষ্য ${bn(G.target)} রান</b> · ${bn(G.wickets)} উইকেট<br>মাঝের রঙ: <b style="color:${CC[G.color]}">● ${CN[G.color]}</b>` +
      (G.free[me] ? '<br><b>ফ্রি হিট চালু</b>: পরের রান দ্বিগুণ' : '') + `<br>ডেকে ${bn(G.deckN)}টা কার্ড`;
  },
  buttons(G, me, mine) {
    if (G.over || G.turn !== me) return [];
    if (G.phase === 'drawn') return [{ label: 'রেখে দাও', a: { t: 'keep' }, cls: 'alt' }];
    return [{ label: 'কার্ড তোলো', a: { t: 'draw' }, cls: G.playable(me).length ? 'alt' : '' }];
  },
  cards(G, me) { return { hands: G.hands.map((h, q) => q === me ? h : h.map(c => ({ id: c.id, c: 'x', v: 'back' }))), trick: G.pile.slice(-4).map(card => ({ p: card.by ?? -1, card })) }; },
  cardAct(G, me, i) {
    const c = G.hands[me]?.[i]; if (!c || G.turn !== me || G.over) return null;
    if (G.phase === 'drawn' && c.id !== G.drawn) return null; if (!G.fits(c)) return null;
    return { t: 'play', k: c.id, ...(c.v === 'F' ? { c: G.bestColor(me) } : {}) };
  },
  why(G, a) { if (G.phase === 'drawn') return 'শুধু তোলা কার্ডটা দিতে পারো, নয়তো রেখে দাও'; return 'রঙ বা সংখ্যা মেলেনি'; },
  auto(G, me) { const l = legal(G, me); return l.length === 1 && l[0].t !== 'play' ? l[0] : null; },
  botWait: () => 650,
  async show(ctx, p, a, res) {
    const { sfx } = ctx;
    if (a.t === 'draw') { sfx.card(); if (res?.card === null && p === ctx.me) ctx.toast('ডেকে আর কার্ড নেই'); return; }
    if (a.t === 'keep') return;
    const c = res.card; sfx.play();
    if (res.runs >= 6 && c.v === '6') { ctx.burst('ছক্কা!', '#ffe14a'); ctx.act(p, 'joy', 1.2); sfx.uno(); }
    else if (c.v === '4') { ctx.burst('চার!', '#7fe0ff'); ctx.act(p, 'joy', .8); sfx.special(); }
    if (res.double) ctx.say(p, `ফ্রি হিট! ${bn(res.runs)} রান`, 'joy');
    if (c.v === 'W' && res.wk >= 0) { sfx.hit(3); ctx.burst(res.out ? 'আউট!' : 'উইকেট!', '#ff5a6e'); ctx.act(res.wk, 'cry', 1.4); ctx.say(res.wk, res.out ? 'আমি আউট!' : 'উইকেট পড়ল!', 'cry'); }
    if (c.v === 'X') ctx.say(p, 'ওয়াইড! আবার আমি');
    if (c.v === 'B' && res.skip >= 0) { sfx.whoosh(); ctx.say(res.skip, 'বাউন্সার! ২টা কার্ড', 'cry'); }
    if (c.v === 'F') { sfx.special(); ctx.say(p, `ফ্রি হিট · ${CN[res.color]}`); }
    if (c.v === '0') ctx.say(p, 'ডট বল');
    if (res.over4) { ctx.toast(`${ctx.name(p)}: ওভার শেষ, ৪ রান বোনাস`); }
    await ctx.sleep(250);
  },
  end(G, me, name) {
    const rows = [...Array(G.n).keys()].sort((a, b) => G.runs[b] - G.runs[a]).map(p => [p, `${bn(G.runs[p])} রান`, G.out[p] ? 'আউট' : `${bn(G.wk[p])} উইকেট`]);
    return { rows, goal: `লক্ষ্য ছিল ${bn(G.target)} রান` };
  },
};
