# RUNO Cricket Cards (ক্রিকেট কার্ড)

A colour-or-number card game where every card is a ball, played on the RUNO table with the RUNO characters.
2 to 4 players: against bots on this device, or online in rooms (Cloudflare Worker + Durable Object).

- Match the colour or the value on the pile. Run cards (0 1 2 3 4 6) add runs and move your pawn round the boundary.
- OUT takes a wicket from the next batter, WD gives 1 run and another card, +2 (bouncer) makes the next player draw 2 and miss a turn,
  FREE (free hit) changes the colour and doubles your next run card.
- Empty hand: over complete, 4 bonus runs and a new hand.
- Classic: 7 cards, 3 wickets, first to 50 runs. Quick: 5 cards, 2 wickets, first to 30.

Play: https://001rafsan.github.io/runo-unocricket/

```
npm install
npm run dev      # local
npm test         # rules and online rooms
npm run deploy   # Cloudflare game server + site
```

## Pictures and lettering

The room and the table top (`public/home`) are made from CC0 panoramas and surfaces of [Poly Haven](https://polyhaven.com).
The title lettering (`public/fonts/title.woff2`) is under the SIL Open Font License, see `public/fonts/title-LICENSE.txt`.
