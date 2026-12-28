# Method, proofs and limits

## What decides the score

All eight gunas depend on one thing per person: the Moon's sidereal longitude at birth (geocentric, Lahiri ayanamsa). The scoring rules only change at 27 star edges, 12 sign edges, and the midpoints of Sagittarius and Capricorn (255° and 285°). Some of those coincide, which leaves **38 stretches** of the zodiac. Inside a stretch every score is constant. So the whole problem is 38 × 38 = 1,444 pairs, plus a list of the moments when the Moon crossed each edge.

`data/moon.json` holds 33,064 of those moments, from December 1955 to December 2020, to the second.

## Points

Tables read bride down, groom across. The order below is the order in `points()` in `js/core.js`.

| Guna | Max | Rule |
|---|---|---|
| Varna | 1 | 1 if the groom's sign ranks level with or above the bride's (Brahmin, Kshatriya, Vaishya, Shudra, by Moon sign) |
| Vashya | 2 | 5 × 5 table of sign groups |
| Tara | 3 | Count stars each way, inclusive. Each count scores 1.5 unless its remainder by 9 is 3, 5 or 7 |
| Yoni | 4 | 14 × 14 table of animals, symmetric |
| Maitri | 5 | Friendship of the two Moon-sign rulers, both ways: 5, 4, 3, 1, 0.5 or 0 |
| Gana | 6 | Deva, Manushya, Rakshasa table |
| Bhakoot | 7 | 0 for 2/12, 5/9 and 6/8 sign pairs, otherwise 7 |
| Nadi | 8 | 0 if both share a nadi, otherwise 8 |

**Waivers** are kept apart from the strict total. Bhakoot's 7 can be added back when both Moon signs have the same ruler, or rulers that are friends both ways. Nadi's 8 can be added back when the couple share a star but not a sign, or a sign but not a star.

**Outside the 36:** Rajju, Vedha, and Manglik (Mars in house 1, 4, 7, 8 or 12 from the rising sign, whole-sign houses). Only Manglik needs a birthplace.

**Bands** follow the Jyotirnibandha: excellent from 31, good from 21, moderate from 17. The source calls anything below 17 unsuitable. The app says "low".

## How the numbers are checked

1. **Two engines.** `tools/engine_a.py` and `tools/engine_b.py` agree on all 1,444 pairs. On random births their Moon positions stay within about 3 arcseconds, which is about 5 seconds of birth time.
2. **Published times.** 43 star-quarter start times printed by an unrelated site fall in the printed minute.
3. **In the app.** Every time a birth is chosen the app checks a fingerprint of the Moon data and of all 1,444 pairs, checks that the hours shown are covered once with no gap, and works out every crossing again from a different lunar theory (Meeus, *Astronomical Algorithms*, chapter 47).
4. **In the browser.** 200 random couples, scored by both engines, are typed into the real app and compared guna by guna. Thousands of drawn pixels are read back from the total map and each guna map and compared with the answer key.
5. **On purpose.** 36 deliberate mistakes are put into the code and data one at a time. The one that cannot matter (turning a symmetric table round) passes. The other 35 are caught.

`python tools/verify.py` repeats 1 and 2. The others are in `tests/`.

## Limits

- **Birth time matters near an edge.** The app warns when a birth is within 45 minutes of one. An edge itself is good to a few seconds, but hospital records are often rounded to 5 or 15 minutes.
- **Other ayanamsas move every edge.** The app uses Lahiri only. Raman's shifts every edge by nearly three hours, KP's by about ten minutes.
- **Tables vary.** Varna, Vashya, Yoni and Gana have regional variants. The app uses one common North Indian set throughout.
- **Dates.** People born from 1961 on, who are adults today. Partners from 1956 on, who are adults today. The Moon data ends in 2020.
- **Births abroad** use the phone's time zone history. If a clock reading happened twice, at an autumn clock change, the first is used.
- **The third check is coarser.** The on-device theory is good to about 18 arcseconds, about 30 seconds of birth time. It is there to catch damage, not to improve precision.

## Rebuilding the data

```
pip install pyswisseph jplephem==2.24 de421
python tools/engine_b.py moon range_moon.csv moon.csv     # two lines: start and end, as year,month,day,hour,minute,second
python tools/engine_b.py mars range_mars.csv mars.csv
python tools/engine_b.py pairs - pairs.csv
python tools/build_data.py moon.csv mars.csv pairs.csv
python tools/make_cases.py && python tools/verify.py
npm run stamp
```

The two fingerprints in `js/check.js` must be updated by hand if the data changes. `npm test` prints a failure until they are.
