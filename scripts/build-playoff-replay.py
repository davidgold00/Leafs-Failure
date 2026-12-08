"""Generate a compact, sourced non-commercial NHL playoff review packet."""
import argparse
import csv
import hashlib
import io
import json
import pathlib
import urllib.request
import zipfile

MONEYPUCK = "https://peter-tanner.com/moneypuck/downloads/"
NHL = "https://api-web.nhle.com/v1/gamecenter"
TOPICS = ("finishing", "five", "power")
FLOOR, MARGIN = 0.15, 0.10


def get_file(url, path):
    if not path.exists():
        with urllib.request.urlopen(url, timeout=45) as response:
            path.write_bytes(response.read())
    return path


def state(row):
    if row['awayEmptyNet'] != '0' or row['homeEmptyNet'] != '0':
        return 'other'
    own, against = int(row['homeSkatersOnIce']), int(row['awaySkatersOnIce'])
    if row['homeTeamCode'] != row['teamCode']:
        own, against = against, own
    if own == against == 5:
        return 'five'
    return 'power' if own > against else 'other'


def totals(rows):
    return {k: dict(shots=len(group), goals=sum(int(r['goal']) for r in group),
                    xg=round(sum(float(r['xGoal']) for r in group), 6))
            for k in ('five', 'power', 'other')
            for group in [[r for r in rows if state(r) == k]]}


def compare(regular, season_games, games):
    def sums(side, field):
        return sum(g['offense'][side][field] for g in games)

    def decline(side):
        return regular[side]['xg']/season_games - sums(side, 'xg')/len(games)

    def regular_residual():
        return sum(regular[s]['goals'] - regular[s]['xg'] for s in ('power', 'five')) / season_games

    def playoff_residual():
        return sum(sums(s, 'goals') - sums(s, 'xg') for s in ('power', 'five')) / len(games)

    return dict(finishing=round(regular_residual()-playoff_residual(), 6),
                five=round(decline('five'), 6), power=round(decline('power'), 6))


def rank(loss):
    priority = sorted(TOPICS, key=lambda k: -loss[k])
    a, b = priority[:2]
    return a if loss[a] >= FLOOR and loss[a]-loss[b] >= MARGIN else None


def official_match(rows, plays, team_id):
    """Use period, time, player and event kind; don't invent links for ambiguous shots."""
    keys = {}
    mp_kinds = {'SHOT': 'shot-on-goal', 'MISS': 'missed-shot', 'GOAL': 'goal'}
    for e in plays:
        d = e.get('details', {})
        if d.get('eventOwnerTeamId') != team_id:
            continue
        player = d.get('shootingPlayerId') or d.get('scoringPlayerId')
        m, s = map(int, e['timeInPeriod'].split(':'))
        p = e['periodDescriptor']['number']
        key = (p, 1200*(p-1) + m*60+s, player, e['typeDescKey'])
        keys.setdefault(key, []).append(e)
    key_counts = {}
    for r in rows:
        key = (int(r['period']), int(r['time']), int(float(r['shooterPlayerId'])), mp_kinds.get(r['event']))
        key_counts[key] = key_counts.get(key, 0) + 1
        r['_official_key'] = key
    for r in rows:
        key = r['_official_key']
        hit = keys.get(key, [])
        if len(hit) == key_counts[key] == 1:
            yield r, hit[0]


def build(cache, team, series_code, season=2023):
    stem = f'shots_{season}'
    zip_path = get_file(f'{MONEYPUCK}{stem}.zip', cache / f'{stem}.zip')
    regular = []
    grouped = {}
    with zipfile.ZipFile(zip_path) as z:
        shots = csv.DictReader(io.TextIOWrapper(z.open(f'{stem}.csv')))
        for row in shots:
            if row['teamCode'] != team or float(row['xGoal']) < 0:
                continue
            assert 0.0 <= float(row['xGoal']) <= 1.0
            gid = int(row['game_id'])
            if row['isPlayoffGame'] == '0' and int(row['period']) <= 4:
                regular.append(row)
            elif gid//10 == series_code:
                grouped.setdefault(gid, []).append(row)
    n = len({r['game_id'] for r in regular})
    if n < 60 or len(grouped) not in range(4, 8):
        raise ValueError('Incomplete season or playoff series for requested team')
    baselines = totals(regular)
    games = []
    candidates = []
    for number, (gid, rows) in enumerate(sorted(grouped.items()), start=1):
        nhl_id = season * 1_000_000 + gid
        path = get_file(f'{NHL}/{nhl_id}/play-by-play', cache / f'{nhl_id}-play-by-play.json')
        d = json.loads(path.read_text())
        assert d['id'] == nhl_id and d['gameType'] == 3
        own, opp = d['homeTeam'], d['awayTeam']
        if own['abbrev'] != team:
            own, opp = opp, own
        assert own['abbrev'] == team
        offense = totals(rows)
        assert sum(x['goals'] for x in offense.values()) == own['score'], f'{nhl_id}: goal mismatch'
        games.append(dict(number=number, id=nhl_id, date=d['gameDate'], opponent=opp['abbrev'],
                          goals=own['score'], against=opp['score'], offense=offense))
        matches = list(official_match(rows, d['plays'], own['id']))
        if len(matches) < 0.8*len(rows):
            raise ValueError(f'{nhl_id}: too few unambiguous NHL shot matches')
        for r, e in matches:
            if state(r) not in ('five', 'power') or int(r['goal']):
                continue
            candidates.append(dict(id=f"g{number}-{e['eventId']}", game=number, gameId=nhl_id,
                eventId=e['eventId'], period=int(r['period']), time=e['timeInPeriod'],
                shooter=r['shooterName'], xg=round(float(r['xGoal']), 4),
                state=state(r), outcome='Saved' if r['event']=='SHOT' else 'Missed',
                source=f'{NHL}/{nhl_id}/play-by-play'))
    result = compare(baselines, n, games)
    loo = [rank(compare(baselines, n, games[:i]+games[i+1:])) for i in range(len(games))]
    # Spread replay moments across games. A rebound flurry should not fill every slot.
    best = sorted(candidates, key=lambda e: (-e['xg'], e['game'], e['eventId']))
    pool = []
    for topic in ('five', 'power'):
        seen = set()
        for event in best:
            if event['state'] == topic and event['game'] not in seen:
                pool.append(event)
                seen.add(event['game'])
    decision = rank(result)
    return dict(
        team=team, opponent=games[0]['opponent'], season=f'{season}–{(season+1) % 100:02}',
        games=games, regular=dict(games=n, offense=baselines),
        losses=result, omitOne=loo, rulesTopic=decision if decision and loo.count(decision)>=5/7*len(games)-1e-8 else None,
        moments=sorted(pool,key=lambda e:(-e['xg'],e['game'],e['eventId'])),
        provenance=dict(shots='https://moneypuck.com/data.htm',
                        zipSha256=hashlib.sha256(zip_path.read_bytes()).hexdigest()),
    )


if __name__ == '__main__':
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--input', type=pathlib.Path, default=pathlib.Path('/tmp/leafs-replay-data'))
    ap.add_argument('--team', default='TOR')
    ap.add_argument('--season', type=int, default=2023, help='First year in the NHL season')
    ap.add_argument('--series', type=int, default=3012)
    ap.add_argument('--output', type=pathlib.Path, default=pathlib.Path('src/data/boston2024Replay.json'))
    args = ap.parse_args()
    args.input.mkdir(parents=True, exist_ok=True)
    result = build(args.input, args.team, args.series, args.season)
    args.output.write_text(json.dumps(result, indent=2, ensure_ascii=False)+'\n')
