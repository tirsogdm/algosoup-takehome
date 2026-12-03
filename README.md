# nextup

Virtual queues for short-lived events in London: pop-ups, drops, signings, meet and greets, food pop-ups and talks. Customers find a Queue on the map, join with their name and email, wait anywhere, and get called when it's their turn. Hosts run the line from a secret Host link. See `GLOSSARY.md` for the vocabulary and `docs/adr/` for decisions.

## Stack

Next.js (App Router, Cache Components) + TypeScript + Tailwind on Vercel (`lhr1`, London), Neon Postgres (eu-west-2) + Drizzle, Leaflet, postcodes.io, Resend.

## Running it

```sh
vercel env pull .env.local   # DATABASE_URL, RESEND_API_KEY, EMAIL_FROM
npm install
npm run db:migrate           # apply drizzle/ migrations
npm run db:seed              # truncate + reseed the demo Queues (times relative to now)
npm run dev
```

Map tiles default to Esri World Light Gray Canvas (CARTO's keyless tiles now need an API key). Override with `NEXT_PUBLIC_MAP_TILE_URL` and `NEXT_PUBLIC_MAP_TILE_ATTRIBUTION`.

## Demo links

The seed's tokens are deterministic, so these survive re-seeding. Host links are keys: anyone with one can run that Queue.

| Queue | Queue page | Host link |
| --- | --- | --- |
| Kiln Studio sample sale | `/q/kiln-studio-sample-sale` | `/h/oWG7Ahc5Z-n9_u0XMTDiDg` |
| ↳ Ava's Ticket (front of the line) | | `/t/8fxSMShHN_ediGXQfiw3q-` |
| Margin Books signing | `/q/margin-books-signing` | `/h/2OlElz9Q-Vm_DDKQQg1j1z` |
| ↳ Sam's Ticket (Called) | | `/t/HmaBaTYU9J3KBDNrRe11Q0` |
| ↳ Priya's Ticket (front of the line) | | `/t/zfm2kLXAYXCk7Nl422bod2` |
| Loop e-bike test rides | `/q/loop-e-bike-test-rides` | `/h/m19ItgEhoRRceo9T7f-gKl` |
| ↳ Finn's Ticket (front of the line) | | `/t/GG8F_-sRtO4MrEMUMWdP3W` |
| Cities After Dark Q&A | `/q/cities-after-dark-qa` | `/h/HXJ-XgRBwBFXyI__ihLRID` |
| ↳ Jack's Ticket (front of the line) | | `/t/t1_bgL7JLyWLKWpaQ5Q-nc` |
| Juno Park meet & greet | `/q/juno-park-meet-and-greet` | `/h/w6OJl2HpL3ST80a2dz8pCJ` |
| ↳ Noah's Ticket (front of the line) | | `/t/sOAG6fwgLyxRM5WdwHzvd4` |
| Inkwell flash day | `/q/inkwell-flash-day` | `/h/8nzBj_ngVtijL8Qii3Plqj` |
| ↳ Dev's Ticket (front of the line) | | `/t/IwnRxXMXn3SechSF1ojd-x` |
| Fieldwork trainer drop | `/q/fieldwork-trainer-drop` | `/h/9cLQeCiwLZtLAz0urZ8T_t` |
| ↳ Chloe's Ticket (front of the line) | | `/t/uZCbvNUIUU9CtU4C5JvbtC` |
| Pixel Yard play-test | `/q/pixel-yard-play-test` | `/h/FcsNy7QFaHJ7rOGQ_yonIu` |
| Hot Coals rooftop | `/q/hot-coals-rooftop` | `/h/hWbzwcp2twQSTBqYu3yag2` |
| ↳ Vik's Ticket (front of the line) | | `/t/Mr5wzkvlag99Hh-D5ZLVUh` |
| Low Hum listening session | `/q/low-hum-listening-session` | `/h/mlxZ21YD5p4N4nidUEs5hY` |
| ↳ Dina's Ticket (front of the line) | | `/t/zojp4Kxb2JYmz6XtztNEuZ` |
| Brick Lane bao window | `/q/brick-lane-bao-window` | `/h/95c7wCsWKabWi0-ECq02mz` |
| Old Street print fair | `/q/old-street-print-fair` | `/h/Ny8FfZjEBV_T5y5neCdDgz` |
