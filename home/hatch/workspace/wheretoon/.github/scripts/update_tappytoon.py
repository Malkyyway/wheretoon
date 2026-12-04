#!/usr/bin/env python3
"""WhereToon Tappytoon catalog updater (weekly, via GitHub Actions).

Re-pulls the Tappytoon EN comic catalog from the public list API, detects
new series, refreshes episodes/updatedAt for the Tappytoon titles already in
src/data/titles.ts, and appends new entries (with their poster covers in
public/covers/).

Sources (all public; the list API needs the site's own guest Bearer token,
minted fresh per run from any book page's __NEXT_DATA__ - never stored):
  Token:     https://www.tappytoon.com/en/book/<any-slug>  (__NEXT_DATA__
             -> props.initialState.axios.headers: Authorization + X-Device-Uuid)
  Completed: GET https://api-global.tappytoon.com/comics?locale=en&category=comic&filter=completed
             (returns the ENTIRE completed catalog in one call, ~1,082 items)
  Recent:    GET https://api-global.tappytoon.com/comics?locale=en&category=comic
             (returns the 100 most-recent titles - catches new ongoing series)

Known quirks (verified 2026-11-29):
  - Every other list query is CAPPED at 100 (per-genre, sort variants,
    pagination params are all ignored). Completed + recent is the full
    weekly diff source; older ongoing titles beyond the top-100 slices are
    a small residual gap, caught when they surface in recent/completed.
  - Each title has exactly ONE genre (romance/action/fantasy/drama/gl/bl).
    BL rule (Mal, 2026-11-25): exclude genre alias 'bl'. GL kept (-> Romance).
  - Cover: posterThumbnailUrl is the 294x427 portrait poster; coverImageUrl is
    a 500x264 LANDSCAPE banner and thumbnailUrl is 250x250 square - both wrong
    for 3/4 cards. CDN does not check Referer.
  - averageScore/scoreUserCount are placeholders on many titles (10 / 0) - ignored.
  - Synopsis lives in the 'synopsis' field (longDescription appends a copyright
    tail). It may contain newlines - the TS string collapses whitespace.

Usage:
  python3 update_tappytoon.py --check      # dry run: print what would change
  python3 update_tappytoon.py --apply      # write changes into src/data/titles.ts + public/covers/
"""
import argparse, json, os, re, subprocess, sys, time, unicodedata
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
TITLES_TS = os.path.join(ROOT, "src", "data", "titles.ts")
COVERS_DIR = os.path.join(ROOT, "public", "covers")
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
BOOK_URL = "https://www.tappytoon.com/en/book/sidekick"
API_BASE = "https://api-global.tappytoon.com"

TRANS = str.maketrans({'ä': 'a', 'ö': 'o', 'ü': 'u', 'é': 'e', 'è': 'e', 'ê': 'e',
                       'á': 'a', 'à': 'a', 'â': 'a', 'í': 'i', 'ó': 'o', 'ô': 'o',
                       'ú': 'u', 'ñ': 'n', 'ç': 'c', 'ß': 'ss', '○': 'o', '×': 'x', '☆': '-', '★': '-'})
GENRE_MAP = {'romance': ['Romance'], 'action': ['Action'], 'fantasy': ['Fantasy'],
             'gl': ['Romance'], 'drama': ['Drama']}

def norm(t):
    t = unicodedata.normalize('NFKD', t or '')
    t = ''.join(c for c in t if not unicodedata.combining(c))
    t = t.lower()
    t = re.sub(r'[^a-z0-9]+', ' ', t)
    return re.sub(r'\s+', ' ', t).strip()

def slugify(title):
    s = title.translate(TRANS)
    s = s.replace('&', ' and ')
    s = s.replace("'", '').replace('’', '').replace('.', '')
    s = re.sub(r'[^a-z0-9]+', '-', s.lower())
    return s.strip('-')

def ts_str(s):
    # Collapse all whitespace runs: a raw newline inside a TS string literal
    # breaks the file (TS1005, 2026-11-29 Manta lesson).
    # Site style rule: no long dashes anywhere (em/en dash, horizontal bar -> "-").
    s = re.sub(r'\s+', ' ', (s or '').replace('\u2014', '-').replace('\u2013', '-').replace('\u2015', '-')).strip()
    return '"' + s.replace('\\', '\\\\').replace('"', '\\"') + '"'

# ---------------- API ----------------
def mint_token():
    """Guest Bearer token + device UUID from a book page's __NEXT_DATA__.
    Extracted fresh every run; never written to disk."""
    r = subprocess.run(['curl', '-s', '--max-time', '45', '-A', UA, BOOK_URL],
                       capture_output=True)
    html = r.stdout.decode('utf-8', 'replace')
    m = re.search(r'<script id="__NEXT_DATA__" type="application/json">(.*?)</script>', html, re.S)
    if not m:
        raise RuntimeError('book page has no __NEXT_DATA__')
    try:
        data = json.loads(m.group(1))
        hdrs = data['props']['initialState']['axios']['headers']
        return hdrs['Authorization'], hdrs['X-Device-Uuid']
    except (KeyError, TypeError):
        pass
    am = re.search(r'"Authorization":\s*"(Bearer [^"]+)"', html)
    um = re.search(r'"X-Device-Uuid":\s*"([^"]+)"', html)
    if am and um:
        return am.group(1), um.group(1)
    raise RuntimeError('guest token not found in book page')

def fetch_list(auth, uuid, query):
    url = f'{API_BASE}/comics?locale=en&category=comic{query}'
    for attempt in range(3):
        r = subprocess.run(['curl', '-s', '--max-time', '60', '-A', UA,
                            '-H', f'Authorization: {auth}',
                            '-H', f'X-Device-Uuid: {uuid}',
                            '-H', 'Accept: application/json', url], capture_output=True)
        try:
            arr = json.loads(r.stdout.decode('utf-8', 'replace'))
            if isinstance(arr, list):
                return arr
        except Exception:
            pass
        time.sleep(2 * (attempt + 1))
    raise RuntimeError(f'list fetch failed: {query or "(recent)"}')

def fetch_catalog():
    auth, uuid = mint_token()
    completed = fetch_list(auth, uuid, '&filter=completed')
    recent = fetch_list(auth, uuid, '')
    out = {}
    for rec in completed + recent:
        out.setdefault(rec.get('id'), rec)
    return list(out.values())

# ---------------- titles.ts ----------------
def read_titles():
    src = open(TITLES_TS).read()
    slugs = set(re.findall(r'slug: "([^"]+)"', src))
    tp_slugs = set(re.findall(r'TAPPYTOON\("([^"]+)"\)', src))
    by_norm = {}
    authors = {}
    for m in re.finditer(r'    slug: "([^"]+)",\n    title: "([^"]+)",', src):
        blk = src[m.start():m.start() + 1200]
        am = re.search(r'    author: "([^"]+)",', blk)
        authors[m.group(1)] = am.group(1) if am else ''
        by_norm.setdefault(norm(m.group(2)), []).append(m.group(2))
    return src, slugs, tp_slugs, by_norm, authors

def entry_text(slug, title, status, genres, syn, author, eps, upd_at, tp_slug):
    lines = ['  {', f'    id: {ts_str(slug)},', f'    slug: {ts_str(slug)},', f'    title: {ts_str(title)},',
             f'    type: "manhwa",', f'    status: {ts_str(status)},',
             f'    genres: [{", ".join(ts_str(g) for g in genres)}],',
             f'    synopsis: {ts_str(syn)},']
    if author:
        lines.append(f'    author: {ts_str(author)},')
    if eps:
        lines.append(f'    episodes: {eps},')
    if upd_at:
        lines.append(f'    updatedAt: {ts_str(upd_at)},')
    lines += ['    links: [', f'      TAPPYTOON("{tp_slug}"),', '    ],', '  },']
    return '\n'.join(lines)

def find_block(text, title):
    # Barrier-safe: body lines must be 4-space-indented or blank, so the match
    # cannot span past a '  },' closer (2026-11-29 Manta lesson).
    pat = re.compile(r'  \{\n(?:(?:    [^\n]*|\s*)\n)*?    title: "' + re.escape(title.replace('\\', '\\\\').replace('"', '\\"')) + r'",\n(?:(?:    [^\n]*|\s*)\n)*?  \},', re.S)
    return pat.search(text)

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--check', action='store_true')
    ap.add_argument('--apply', action='store_true')
    args = ap.parse_args()
    if not (args.check or args.apply):
        ap.error('pass --check or --apply')
    print('fetching Tappytoon catalog (completed + recent)...', flush=True)
    catalog = fetch_catalog()
    print(f'{len(catalog)} titles (completed + recent, deduped)', flush=True)
    src, slugs, ex_tp, by_norm, authors = read_titles()
    new_entries, refreshes = [], []
    used_slugs = set(slugs)
    n_bl = 0
    for rec in sorted(catalog, key=lambda r: r.get('id') or 0):
        aliases = [g.get('alias') for g in rec.get('genres') or []]
        if 'bl' in aliases:
            n_bl += 1
            continue
        tp_slug = rec.get('slug') or ''
        title = (rec.get('title') or '').strip()
        tid = rec.get('id')
        key = norm(title)
        ex_title = None
        if tp_slug and tp_slug in ex_tp:
            m = re.search(r'TAPPYTOON\("' + re.escape(tp_slug) + r'"\)', src)
            blk_start = src.rfind('  {\n', 0, m.start())
            tm = re.search(r'title: "([^"]+)"', src[blk_start:m.start()])
            ex_title = tm.group(1) if tm else title
        if not ex_title:
            s = slugify(title)
            if s in slugs:
                # entry slug match; resolve its title via norm map
                cands = by_norm.get(key, [])
                if len(cands) == 1:
                    ex_title = cands[0]
        if not ex_title:
            cands = by_norm.get(key, [])
            if len(cands) == 1:
                ex_title = cands[0]
            elif len(cands) > 1:
                auth = norm(' / '.join(a.get('name', '') for a in rec.get('authors') or []))
                match = [c for c in cands
                         if auth and norm(authors.get(slugify(c), '')) == auth]
                if len(match) == 1:
                    ex_title = match[0]
                else:
                    print(f'  SKIP ambiguous: {title!r} (id {tid}) candidates={cands}')
                    continue
        if not ex_title:
            # Edition fallback (2026-12-01 dedupe lesson): Tappytoon sells
            # mature titles in two editions ("X" and "X [Steamy]" / "[Uncut]").
            # A new edition of an existing plain title must refresh that entry
            # (add a link) instead of creating a second card. The stripped
            # match requires a shared author name, because different works can
            # share a base title (e.g. "Falling" GL by Gyechasooyeol vs
            # "Falling [Steamy]" office romance by GomCookie - kept separate).
            stripped = re.sub(r'\s*\[(Steamy|Uncut)\]\s*$', '', title)
            if stripped != title:
                scands = by_norm.get(norm(stripped), [])
                auth_tokens = {norm(p) for p in
                               ' / '.join(a.get('name', '') for a in rec.get('authors') or []).split('/')
                               if norm(p)}
                auth_tokens |= {t.replace(' ', '') for t in auth_tokens}
                def _overlap(cand_title):
                    ea = authors.get(slugify(cand_title), '')
                    et = {norm(p) for p in ea.split('/') if norm(p)}
                    et |= {t.replace(' ', '') for t in et}
                    return bool(auth_tokens & et)
                match = [c for c in scands if _overlap(c)]
                if len(match) == 1:
                    ex_title = match[0]
                elif len(match) > 1:
                    print(f'  SKIP ambiguous (edition): {title!r} (id {tid}) candidates={match}')
                    continue
        nca = rec.get('newestChapterAccessibleAt')
        upd_at = nca[:10] if nca else None
        if ex_title:
            upd = {'title': ex_title, 'id': tid, 'slug': tp_slug, 'add_links': []}
            if tp_slug and tp_slug not in ex_tp:
                upd['add_links'].append(f'TAPPYTOON("{tp_slug}")')
            if rec.get('totalChaptersCount'):
                upd['fresh_episodes'] = rec['totalChaptersCount']
            if upd_at:
                upd['fresh_updated_at'] = upd_at
            if upd['add_links'] or rec.get('totalChaptersCount') or upd_at:
                refreshes.append(upd)
            continue
        slug = slugify(title)
        if not slug:
            slug = f'tappytoon-{tid}'
        base, n = slug, 2
        while slug in used_slugs:
            slug = f'{base}-tappytoon' if n == 2 else f'{base}-tappytoon-{n}'
            n += 1
        used_slugs.add(slug)
        genres = []
        for a in aliases:
            for g in GENRE_MAP.get(a, []):
                if g not in genres:
                    genres.append(g)
        genres = genres[:3] or ['Drama']
        author = ' / '.join(a.get('name', '') for a in rec.get('authors') or [] if a.get('name'))
        status = 'completed' if rec.get('isCompleted') else ('hiatus' if rec.get('isHiatus') else 'ongoing')
        new_entries.append({
            'slug': slug,
            'text': entry_text(slug, title, status, genres, rec.get('synopsis') or '',
                               author, rec.get('totalChaptersCount'), upd_at, tp_slug),
            'thumb': rec.get('posterThumbnailUrl') or '',
        })
    print(f'excluded BL: {n_bl}', flush=True)
    print(f'new series: {len(new_entries)} | refresh candidates: {len(refreshes)}', flush=True)
    for e in new_entries[:10]:
        print('  NEW', e['slug'])
    if args.check:
        print('CHECK mode: no files changed.')
        return
    # --apply: refresh existing entries first, then append new ones
    refreshed = links_added = 0
    for r in refreshes:
        mm = find_block(src, r['title'])
        if not mm:
            print(f'  WARN refresh: entry not found for {r["title"]!r}')
            continue
        block = mm.group(0)
        new_block = block
        new_block = re.sub(r'    updatedAt: null,\n', '', new_block)
        if r.get('add_links'):
            link_call = r['add_links'][0]
            if link_call not in new_block:
                lm = re.search(r'(    links: \[[^\]]*?)(\n    \],)', new_block, re.S)
                if lm:
                    new_block = new_block[:lm.start(2)] + f'\n      {link_call},' + new_block[lm.start(2):]
                else:
                    lm2 = re.search(r'(    links: \[[^\]]*?)(\],)', new_block)
                    assert lm2, f'links array not found in {r["title"]}'
                    new_block = new_block[:lm2.start(2)] + f', {link_call}' + new_block[lm2.start(2):]
                links_added += 1
        fresh_upd = r.get('fresh_updated_at')
        fresh_ep = r.get('fresh_episodes')
        if fresh_upd:
            em = re.search(r'    updatedAt: "([^"]+)"', new_block)
            ex_upd = em.group(1) if em else None
            ex_ep = re.search(r'    episodes: (\d+)', new_block)
            if not ex_upd or fresh_upd > ex_upd:
                anchor = re.search(r'    links: \[', new_block)
                assert anchor, f'links anchor not found in {r["title"]}'
                insert_lines = ''
                if fresh_ep and not ex_ep:
                    insert_lines += f'    episodes: {fresh_ep},\n'
                if not em:
                    insert_lines += f'    updatedAt: "{fresh_upd}",\n'
                if em:
                    new_block = new_block.replace(f'    updatedAt: "{ex_upd}"', f'    updatedAt: "{fresh_upd}"')
                if insert_lines:
                    new_block = new_block[:anchor.start()] + insert_lines + new_block[anchor.start():]
                if fresh_ep and ex_ep and fresh_ep > int(ex_ep.group(1)):
                    new_block = re.sub(r'    episodes: \d+,', f'    episodes: {fresh_ep},', new_block, count=1)
                refreshed += 1
        if new_block != block:
            src = src[:mm.start()] + new_block + src[mm.end():]
    print(f'refreshed {refreshed} existing entries, {links_added} TAPPYTOON links added')
    m = re.search(r'\n  \},\n\];', src)
    assert m, 'array end not found'
    ins = m.start() + len('\n  },')
    src = src[:ins] + '\n' + '\n'.join(e['text'] for e in new_entries) + src[ins:]
    open(TITLES_TS, 'w').write(src)
    print(f'appended {len(new_entries)} entries to titles.ts')
    os.makedirs(COVERS_DIR, exist_ok=True)
    def dl_cover(e):
        out = os.path.join(COVERS_DIR, e['slug'] + '.jpg')
        if os.path.exists(out) and os.path.getsize(out) > 2000:
            return e['slug'], 'skip'
        if not e['thumb']:
            return e['slug'], 'no-thumb'
        tmp = out + '.tmp'
        r = subprocess.run(['curl', '-s', '-L', '-o', tmp, '-H', f'User-Agent: {UA}',
                            '-H', 'Referer: https://www.tappytoon.com/', '--max-time', '30', e['thumb']],
                           capture_output=True)
        if not (os.path.exists(tmp) and os.path.getsize(tmp) > 2000):
            if os.path.exists(tmp):
                os.remove(tmp)
            return e['slug'], 'fail'
        # Option A: 192px wide. The workflow installs ffmpeg via apt; if it is
        # missing/fails anyway, keep the full-size file - a cover-resize failure
        # must never kill the whole run (2026-11-30 WEBTOON lesson).
        try:
            r2 = subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', tmp,
                                 '-vf', 'scale=192:-2', '-q:v', '4', out],
                                capture_output=True)
        except (FileNotFoundError, OSError):
            r2 = None
        if r2 is not None and r2.returncode == 0 and os.path.exists(out) and os.path.getsize(out) > 2000:
            os.remove(tmp)
            return e['slug'], 'ok'
        if os.path.exists(out):
            os.remove(out)
        os.replace(tmp, out)
        return e['slug'], 'ok'
    with ThreadPoolExecutor(max_workers=8) as ex:
        results = list(ex.map(dl_cover, new_entries))
    from collections import Counter
    print('covers:', Counter(r[1] for r in results))

if __name__ == '__main__':
    main()
