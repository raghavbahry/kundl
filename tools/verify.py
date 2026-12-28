"""Reconciles the two engines, the shipped data and the published times. Any gap ends the run with an error.
Usage: python tools/verify.py [births] [seed]      Needs: pip install pyswisseph jplephem==2.24 de421"""
import csv, json, os, random, subprocess, sys, tempfile
from datetime import datetime, timedelta
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); TMP = tempfile.mkdtemp()
N = int(sys.argv[1]) if len(sys.argv) > 1 else 3000; rnd = random.Random(int(sys.argv[2]) if len(sys.argv) > 2 else 11)
def run(eng, mode, rows):
    a, b = f'{TMP}/{eng}_{mode}_in.csv', f'{TMP}/{eng}_{mode}.csv'; csv.writer(open(a, 'w', newline='')).writerows(rows); subprocess.run([sys.executable, f'{HERE}/engine_{eng}.py', mode, a, b], check=True); return list(csv.reader(open(b)))[1:]
def need(ok, name, detail): print(('ok    ' if ok else 'FAIL  ') + f'{name}: {detail}'); need.bad += not ok
need.bad = 0; J1970 = 2440587.5; unix = lambda jd: (float(jd) - J1970) * 86400
# 1. every pair of Moon positions, eight gunas, total and waivers
a, b = run('a', 'pairs', []), run('b', 'pairs', []); gold = json.load(open(f'{ROOT}/tests/pairs.json'))['pairs']; f = lambda r: [float(x) for x in r]
need(len(a) == 1444 and all(f(x) == f(y) for x, y in zip(a, b)), 'pairs, A against B', f'{len(a)} pairs, {len(a[0]) - 2} values each')
need(all(f(x)[2:10] + [f(x)[11]] == g for x, g in zip(b, gold)), 'pairs, B against the shipped answer key', f'{len(gold)} pairs')
# 2. random births across the whole range, Moon position from two unrelated ephemerides
t0 = datetime(1956, 1, 1); days = (datetime(2020, 12, 30) - t0).days; births = [t0 + timedelta(days=rnd.randrange(days), minutes=rnd.randrange(1440)) for _ in range(N)]
rows = [[i, *t.timetuple()[:6]] for i, t in enumerate(births)]; ma, mb = ([float(r[1]) for r in run(e, 'births', rows)] for e in 'ab'); gap = max(abs((x - y + 180) % 360 - 180) for x, y in zip(ma, mb)) * 3600
need(gap < 5, 'Moon positions, A against B', f'{N} births, largest gap {gap:.2f} arcseconds, about {gap / .55:.0f} s of birth time')
# 3. the shipped Moon timeline against engine A, in random stretches
moon = json.load(open(f'{ROOT}/data/moon.json')); t = [moon['start']]
for g in moon['gaps']: t.append(t[-1] + g)
seen = 0; worst = 0
for _ in range(6):
    s = t0 + timedelta(days=rnd.randrange(days - 200)); e = s + timedelta(days=180)
    for jd, cut, d in run('a', 'moon', [s.timetuple()[:6], e.timetuple()[:6]]):
        u = unix(jd); near = min((i for i in range(len(moon['gaps'])) if (moon['first'] + i) % 38 == int(cut)), key=lambda i: abs(t[i] - u)); seen += 1; worst = max(worst, abs(t[near] - u))
need(seen > 1000 and worst < 8, 'shipped Moon timeline against A', f'{seen} crossings, largest gap {worst:.1f} s')
# 4. published times, which neither engine has seen
pub = json.load(open(f'{ROOT}/tests/published.json'))['times']; offs = []
for u, name in pub:
    want = 180 if name.startswith('Chitra') else 186 + 2 / 3; s = datetime(1970, 1, 1, 5, 30) + timedelta(seconds=u - 7200)
    offs.append(min((unix(r[0]) - u for r in run('b', 'moon', [s.timetuple()[:6], (s + timedelta(hours=4)).timetuple()[:6]])), key=abs))
need(all(-62 < o < 2 for o in offs), 'published pada times', f'{len(pub)} times, all in the printed minute')
sys.exit(f'{need.bad} check(s) failed' if need.bad else print('Everything reconciles.'))
