"""Writes tests/cases.json: random couples scored outside the app, for the browser tests to type in and compare.
Moon and gunas come from engine B, checked against engine A before anything is written. Manglik comes from the Swiss Ephemeris.
Usage: python tools/make_cases.py [seed] [count]"""
import sys, os, json, random
from datetime import datetime, timedelta, date
from zoneinfo import ZoneInfo
sys.path.insert(0, os.path.dirname(__file__))
import swisseph as swe
import engine_a as A, engine_b as B
ROOT = os.path.join(os.path.dirname(__file__), '..'); IST = ZoneInfo('Asia/Kolkata')
seed = int(sys.argv[1]) if len(sys.argv) > 1 else 36; count = int(sys.argv[2]) if len(sys.argv) > 2 else 160
rnd = random.Random(seed); cities = {c[0]: c for c in json.load(open(f'{ROOT}/data/cities.json'))}; NAMES = 'varna vashya tara yoni maitri gana bhakoot nadi'.split()
india = [n for n, c in cities.items() if c[1] == 'India']; abroad = [n for n, c in cities.items() if c[1] != 'India']
def ist(wall, zone): return wall.replace(tzinfo=ZoneInfo(zone)).astimezone(IST).replace(tzinfo=None)
def mars_house(t, lat, lon):
    u = t - timedelta(hours=5, minutes=30); jd = swe.julday(u.year, u.month, u.day, u.hour + u.minute / 60); swe.set_sid_mode(swe.SIDM_LAHIRI)
    asc = swe.houses_ex(jd, lat, lon, b'W', swe.FLG_SIDEREAL)[1][0]; mars = swe.calc_ut(jd, swe.MARS, swe.FLG_SIDEREAL | swe.FLG_MOSEPH)[0][0]
    return (int(mars // 30) - int(asc // 30)) % 12 + 1, min(asc % 30, 30 - asc % 30, mars % 30, 30 - mars % 30)
def edge(m): return min(min(abs(m - c), B.FULL - abs(m - c)) for c in B.SEGCUT) / 3600000 / .55 * 3600       # rough seconds of time to the nearest boundary
out = []
while len(out) < count:
    k = len(out); city = rnd.choice(india if k % 4 else abroad); role = 'groom' if k % 2 else 'bride'
    d0 = date(1961, 1, 2) + timedelta(days=rnd.randrange(0, (date(2006, 12, 31) - date(1961, 1, 2)).days)); wall = datetime(d0.year, d0.month, d0.day, rnd.randrange(24), rnd.randrange(60))
    me = ist(wall, cities[city][4]); back = me.replace(tzinfo=IST).astimezone(ZoneInfo(cities[city][4])).replace(tzinfo=None)
    if back != wall or wall.replace(tzinfo=ZoneInfo(cities[city][4]), fold=1).utcoffset() != wall.replace(tzinfo=ZoneInfo(cities[city][4]), fold=0).utcoffset(): continue     # clock change hour
    lim = min(date(2008, 6, 1), date(d0.year + 5, d0.month, min(d0.day, 28))); lo = date(d0.year - 5, d0.month, min(d0.day, 28)) + timedelta(days=1); p = lo + timedelta(days=rnd.randrange((lim - lo).days))
    them = datetime(p.year, p.month, p.day, rnd.randrange(24), rnd.randrange(60)); mg, mb = (B.moon(me), B.moon(them)) if role == 'groom' else (B.moon(them), B.moon(me))
    if min(edge(mg), edge(mb)) < 12: continue
    g, tot, adj = B.rules(mg, mb); a = A.score(*[A.body(A.jd_ist(*t.timetuple()[:5])) for t in ((me, them) if role == 'groom' else (them, me))])
    assert ([x / 2 for x in g], tot / 2, adj / 2) == (list(a[0]), a[1], a[2]), ('engines disagree', me, them)
    pc = rnd.choice(india); h1, e1 = mars_house(me, *cities[city][2:4]); h2, e2 = mars_house(them, *cities[pc][2:4]); bad = {1, 4, 7, 8, 12}
    out.append({'role': role, 'born': wall.strftime('%Y-%m-%dT%H:%M'), 'city': city, 'partner': them.strftime('%Y-%m-%dT%H:%M'), 'partnerCity': pc, 'gunas': dict(zip(NAMES, [x / 2 for x in g])), 'total': tot / 2, 'adjusted': adj / 2, 'manglik': [h1 in bad, h2 in bad] if min(e1, e2) > .25 else None})
json.dump({'about': f'{count} random couples, seed {seed}. Engine B, agreed by engine A.', 'cases': out}, open(f'{ROOT}/tests/cases.json', 'w'), separators=(',', ':'))
print(count, 'cases;', sum(c['manglik'] is not None for c in out), 'with Manglik; totals', min(c['total'] for c in out), 'to', max(c['total'] for c in out))
