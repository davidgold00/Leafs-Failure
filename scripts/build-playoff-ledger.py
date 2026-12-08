"""Build the audited Toronto postseason score ledger from NHL club schedules."""
import argparse
import json
from pathlib import Path
from urllib.request import urlopen

NHL_SCHEDULE = 'https://api-web.nhle.com/v1/club-schedule-season/TOR'


def build(cache):
    out = []
    for year in range(2016, 2025):
        key = f'{year}{year+1}'
        url = f'{NHL_SCHEDULE}/{key}'
        file = cache / f'tor-{key}.json'
        if not file.exists():
            with urlopen(url, timeout=45) as response:
                file.write_bytes(response.read())
        grouped = {}
        for g in json.loads(file.read_text())['games']:
            if g['gameType'] != 3 or g['gameState'] not in ('OFF','FINAL'):
                continue
            home, away = g['homeTeam'], g['awayTeam']
            assert 'TOR' in (home['abbrev'], away['abbrev'])
            own, opponent = (home, away) if home['abbrev']=='TOR' else (away, home)
            series_key = g['id']//10
            round_no = g.get('seriesStatus',{}).get('round')
            assert round_no in (0,1,2), (g['id'], round_no)
            series = grouped.setdefault(series_key, dict(
                season=f'{year}–{(year+1)%100:02}', year=year+1, round=round_no,
                team=opponent['abbrev'], source=url, games=[]))
            assert series['team']==opponent['abbrev'] and series['round']==round_no
            series['games'].append(dict(id=g['id'], date=g['gameDate'],
                                        goals=own['score'], against=opponent['score']))
        for key, s in sorted(grouped.items()):
            s['games'].sort(key=lambda g: g['id'])
            assert all(g['id'] == key*10+i for i,g in enumerate(s['games'],1))
            assert not any(g['goals'] == g['against'] for g in s['games'])
            s['wins'] = sum(g['goals'] > g['against'] for g in s['games'])
            s['losses'] = len(s['games']) - s['wins']
            s['goals'] = sum(g['goals'] for g in s['games'])
            s['against'] = sum(g['against'] for g in s['games'])
            assert max(s['wins'], s['losses']) == (3 if s['round']==0 else 4)
            out.append(s)
    assert sum(len(s['games']) for s in out)==70 and len(out)==11
    return out


if __name__ == '__main__':
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--input', type=Path, default=Path('/tmp/leafs-replay-data'))
    ap.add_argument('--output', type=Path, default=Path('src/data/officialPlayoffLedger.json'))
    args=ap.parse_args()
    args.input.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(build(args.input),indent=2,ensure_ascii=False)+'\n')
