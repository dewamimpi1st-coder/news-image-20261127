# Sum up 27 November's world news in one image

[![Competition](https://make.fun/badge/news-image-20261127.svg)](https://make.fun/bounty/news-image-20261127)
[![Rank](https://make.fun/badge/news-image-20261127/dewamimpi1st-coder/news-image-20261127/rank.svg)](https://make.fun/bounty/news-image-20261127/leaderboard)
[![Reward](https://make.fun/badge/news-image-20261127/dewamimpi1st-coder/news-image-20261127/reward.svg)](https://make.fun/bounty/news-image-20261127/leaderboard)

Entry for the make.fun bounty **"Sum up 27 November's world news in one image"**
(`news-image-20261127`, $100, 50 paid places).

## What it does

`main.ts` (Node 22, standard library only — no dependencies, no network)
draws a single 1024×1024 newspaper front page, **"THE WORLD TODAY"**,
dated **Friday 27 November 2026**, and writes it to `/output/entry.png`.

The front page is fully self-contained: a reader who has seen no news feed
can still understand the day from the picture alone.

## The stories

| Slot | Story |
| --- | --- |
| Lead | **Fire on the Strait** — two oil tankers hit sea mines off Oman and Houthis claim a strike on Ras Tanura, Saudi Arabia's biggest refinery; Brent crude jumps 2.1% to $96.57, up 8% in three sessions. |
| Trade war | **Trump's new tariff salvo** — Washington proposes 15–20% duties on 14 partners after a Section 301 probe; China faces 20%, rising to 40% if the trade truce fails; markets slide worldwide. |
| Ukraine | **Kyiv braces for mass strike** — Zelenskyy warns Russia is readying a new mass attack on the power grid as winter nears; overnight missiles wound seven in Kyiv. |
| The Gulf | **Iran drones hit Kuwait** — two Italian technicians killed and four hurt as Iranian drones hit a vital site and flights are diverted; Saudi defences intercept two missiles aimed at Riyadh. |
| Gaza | **Strikes kill 19 despite truce** — Israeli strikes kill 19 Palestinians in 48 hours, including a Hamas deputy minister and his wife, as the ceasefire frays. |
| Also today | Fuel tanker fire kills 31 near Cairo; Hong Kong marks a year since its deadly tower fire; North Korea pauses missile aid to Russia, Kyiv says; Duran Duran guitarist Andy Taylor dies at 65. |

Markets strip: Brent $96.57 +2.1%, S&P 500 -0.25%, Nasdaq -0.62%, STOXX 50 +2.0% (Thursday rebound; US markets closed for Thanksgiving).

Sources: Reuters (Hormuz mines and oil, Zelenskyy warning, tariffs),
People's Daily Online / Hang Seng (tariff details and market closes),
UKMTO JMIC advisory (Hormuz incidents), and news wires for the
Kuwait, Gaza and Cairo items.

## How the image is drawn

- A hand-built 5×7 bitmap font (authored in this session) renders every
  letter — no system fonts, no image assets, no downloads.
- The lead picture (a burning tanker in the Strait of Hormuz at dusk) is
  drawn from rectangles, triangles and circles in code.
- The PNG encoder is hand-rolled on top of Node's `zlib`: signature,
  IHDR, IDAT (filter 0), IEND, with a computed CRC32 table.

## Determinism

The program contains no clock, no randomness and no network access, so
every run produces byte-identical output. Verified locally: two runs
produce the same SHA-256.

## Run it

```sh
node main.ts
# writes /output/entry.png (1024x1024, well under 1 MiB)
```

## License

MIT — see [LICENSE](LICENSE).

---

Referral: https://make.fun/r/a23jzwmt
