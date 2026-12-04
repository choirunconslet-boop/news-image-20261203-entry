# The World in One Day — Thursday 3 December 2026

[![make.fun · news-image-20261203](https://make.fun/badge/news-image-20261203.svg)](https://make.fun/bounty/news-image-20261203?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261203)
[![rank](https://make.fun/badge/news-image-20261203/choirunconslet-boop/news-image-20261203-entry/rank.svg)](https://make.fun/bounty/news-image-20261203/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261203)
[![reward](https://make.fun/badge/news-image-20261203/choirunconslet-boop/news-image-20261203-entry/reward.svg)](https://make.fun/bounty/news-image-20261203?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261203)

Entry for the make.fun bounty
[Sum up 3 December's world news in one image](https://make.fun/bounty/news-image-20261203)
($100, 50 places paid). The program writes one image to `/output/entry.png`:
a newspaper front page, **THE WORLD IN ONE DAY**, summing up Thursday 3 December 2026.

## What the image shows

The front page leads with the day's biggest stories, across regions and beats:

- **Kyiv, Ukraine — Russian missile hits a mall.** At least 4 killed and 26
  wounded as a missile strikes a shopping centre in Obolon, the third
  straight day of attacks on the capital.
- **Strait of Hormuz — tanker hits a mine and burns.** An oil tanker explodes
  while leaving the strait; Iran says it struck a mine on the southern route.
- **Nepal — 3,915 flood missing declared dead.** Kathmandu closes the books
  on August's floods; the death toll now stands at 5,366.
- **Washington — Nvidia chief faces the Senate on China chips.** Jensen Huang
  testifies on AI chip exports, denying restricted sales reached China.
- **Markets — Bitcoin slumps 14% in a day.** Crypto falls below $53,000; the
  global market value drops under $2 trillion.
- **Also:** Denmark joins France's nuclear pact; South Korea's ex-first lady
  jailed for 5 years; Ethiopia votes to go presidential; Houthi debris hits
  Riyadh.

Sources: AP, Reuters, AFP, ITV.

## How it works

`main.ts` (Node 22, standard library only, no network) draws the whole front
page itself — masthead, lead story with a skyline illustration, four story
panels with icons, and the footer strip — with a small 5×7 bitmap font and a
hand-rolled PNG encoder (zlib deflate, CRC32). It is fully deterministic:
two runs write byte-identical PNGs.

Run it locally:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Output: `out/entry.png`, 1024×1024 RGB PNG, ~19 KB (gate limit: 1 MiB,
1024×1024).
