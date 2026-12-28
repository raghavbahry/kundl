# Kundl match map

Enter any birth. See the 36-point kundli score (Ashtakoota, or guna milan) of every possible partner birth time within five years either side, as a heat map you can drag.

- **Dates run across, hours run down.** Dark green is the best match, yellow is average, red is poor. Colours change at the exact minute the score does.
- **The breakup is always on screen.** Eight tiles show Nadi, Bhakoot, Gana, Maitri, Yoni, Tara, Vashya and Varna for the birth under the crosshair. "Why this score" explains each one.
- **Each guna has its own heat map.** Tap a tile to map it alone. Tap the total to go back.
- **Jump to the best.** The arrows step through every best window. The colour key filters the map.
- **Unsure of the time?** Set how exact it is, and the app shows a range instead of a false exact score.
- **Private.** Births stay on the device. The page is not allowed to contact any other site.

It opens on a made-up sample: a groom born on 2 January 1999 at 12:01 pm in New Delhi.

## Put it online

This is a plain static site with no build step. On GitHub, open **Settings → Pages**, choose **Deploy from a branch**, then **main** and **/ (root)**. A minute later it is at `https://raghavbahry.github.io/kundl/`. Open that on a phone and choose **Add to Home Screen** to use it offline.

To run it on a computer: `python3 -m http.server 8123`, then open `http://localhost:8123`.

## Why the numbers can be trusted

Two engines were written separately and share no code, tables, sky data or search method. [docs/METHOD.md](docs/METHOD.md) has the full method and its limits.

| | Engine A | Engine B |
|---|---|---|
| Moon position | Swiss Ephemeris | NASA JPL DE421 |
| Ayanamsa (Lahiri) | from the library | rebuilt from its 1956 definition |
| Points | lookup tables | rules |
| Finding the change times | bisection | secant |

The app uses engine B's times, then works out the Moon a third way on your device each time it opens. If any of its five self-checks fails, it hides the scores.

| Test | Command |
|---|---|
| Maths, dates, storage, colours | `npm test` |
| 36 deliberate mistakes, to prove the tests notice | `node tests/sabotage.mjs` |
| Engine A against engine B, the shipped data and published times | `python tools/verify.py` |
| The real app in a browser: typed births, drawn pixels, taps, offline, accessibility | `npm install && npm run test:browser` |

After changing any app file, run `npm run stamp`. It tells phones that there is a new version.

## What it does not do

It adds up points from two Moon positions by a fixed set of rules. It cannot say whether two people will be happy. Points tables differ a little between astrologers. The varna names are labels for Moon signs, not anyone's caste. The map never shows partners who are under 18 today.

## Credits

Moon data computed from NASA JPL's DE421. City coordinates from [GeoNames](https://www.geonames.org/) (CC BY 4.0). Type: [Anek Latin](https://github.com/EkType/Anek) by Ek Type (SIL Open Font License, see `assets/anek-LICENSE.txt`). Engine A needs [pyswisseph](https://github.com/astrorigin/pyswisseph) (AGPL). It is a testing tool and is not part of the app.
