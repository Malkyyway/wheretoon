#!/usr/bin/env python3
"""WhereToon Manta catalog updater (weekly, via GitHub Actions).

Re-pulls the Manta EN catalog from the public sitemap, detects new series,
refreshes episodes/updatedAt for the Manta titles already in
src/data/titles.ts, and appends new entries (with their cover posters in
public/covers/).

Sources (all public, no auth):
  Catalog:  https://manta.net/sitemap.xml  (filter /en/series/<slug>?seriesId=<N>)
  Details:  https://manta.net/en/series/<slug>?seriesId=<N>  (Next.js __NEXT_DATA__)

Known quirks (verified 2026-11-29):
  - type codes: 10 = manhwa, 50/60 = manga, 30/40 = WEB NOVELS (episode data
    has wordCount, not panel images) -> novels are EXCLUDED (Phase 2 novel type).
  - BL rule (Mal, 2026-11-25): exclude tag 'BL' or Top/Bottom role tags. GL kept.
  - Cover: image '1280x1840_480' is the 480x690 portrait poster; 'title' is an
    820x628 LANDSCAPE banner - wrong for 3/4 cards. CDN does not check Referer.
  - Synopsis (description.long) contains literal \\n\\n paragraph breaks - the
    TS string must collapse whitespace (2026-11-29 TS1005 lesson).
  - episodes = max episode ord; updatedAt = max episode openAt (series.updatedAt
    is just cache time). 23 series have no episodes -> left blank.
  - The entry-block regex must keep the 4-space-indent barrier (a bare
    (?:[^\\n]*\\n)*? matches a GIANT block from entry #0 and once corrupted
    Tower of God's updatedAt - 2026-11-29 lesson). Blank lines are allowed.

Usage:
  python3 update_manta.py --check      # dry run: print what would change
  python3 update_manta.py --apply      # write changes into src/data/titles.ts + public/covers/
"""
import argparse, json, os, re, subprocess, sys, time, unicodedata
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
TITLES_TS = os.path.join(ROOT, "src", "data", "titles.ts")
COVERS_DIR = os.path.join(ROOT, "public", "covers")
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
SITEMAP_URL = "https://manta.net/sitemap.xml"
SERIES_URL = "https://manta.net/en/series/{slug}?seriesId={sid}"

TRANS = str.maketrans({'ä': 'a', 'ö': 'o', 'ü': 'u', 'é': 'e', 'è': 'e', 'ê': 'e',
                       'á': 'a', 'à': 'a', 'â': 'a', 'í': 'i', 'ó': 'o', 'ô': 'o',
                       'ú': 'u', 'ñ': 'n', 'ç': 'c', 'ß': 'ss', '○': 'o', '×': 'x', '☆': '-', '★': '-'})
TAG_TO_GENRES = {
    'Action': ['Action'], 'Adventure': ['Adventure'], 'Comedy': ['Comedy'],
    'Drama': ['Drama'], 'Fantasy/Sci-Fi': ['Fantasy', 'Sci-Fi'],
    'Historical': ['Drama'], 'Horror': ['Horror'], 'Isekai': ['Isekai'],
    'Martial arts': ['Martial Arts'], 'Mystery': ['Thriller'],
    'Romance': ['Romance'], 'Romantasy': ['Romance', 'Fantasy'],
    'School life': ['School'], 'Academy': ['School'], 'College/University': ['School'],
    'Slice of life': ['Slice of Life'], 'Sports': ['Sports'],
    'Supernatural': ['Supernatural'], 'Suspense': ['Thriller'], 'Thriller': ['Thriller'],
    'GL': ['Romance'], 'Transmigration/Reincarnation': ['Isekai'],
    'Superpowers': ['Superhero'], 'Crime/Mob': ['Thriller'], 'Dystopian': ['Sci-Fi'],
    'Food': ['Slice of Life'],
}
IMPORT_TYPES = {10: 'manhwa', 50: 'manga', 60: 'manga'}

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
    # Collapse all whitespace runs: Manta synopses contain literal \n\n breaks,
    # and a raw newline inside a TS string literal breaks the file (TS1005).
    # Site style rule: no long dashes anywhere (em/en dash, horizontal bar -> "-").
    s = re.sub(r'\s+', ' ', (s or '').replace('\u2014', '-').replace('\u2013', '-').replace('\u2015', '-')).strip()
    return '"' + s.replace('\\', '\\\\').replace('"', '\\"') + '"'

def is_bl(tags):
    for t in tags or []:
        if t == 'BL':
            return True
        words = t.split()
        if 'Top' in words or 'Bottom' in words:
            return True
    return False

def genres_for(tags):
    out = []
    for t in tags or []:
        for g in TAG_TO_GENRES.get(t, []):
            if g not in out:
                out.append(g)
    return out[:3] or ['Drama']

# ---------------- fetching ----------------
def curl_text(url, tries=3, max_time='45'):
    for attempt in range(tries):
        r = subprocess.run(['curl', '-s', '-L', '-H', f'User-Agent: {UA}',
                            '--max-time', max_time, url], capture_output=True)
        if r.returncode == 0 and len(r.stdout) > 5000:
            return r.stdout.decode('utf-8', 'replace')
        time.sleep(2 * (attempt + 1))
    return None

def fetch_catalog():
    src = curl_text(SITEMAP_URL)
    if not src:
        raise RuntimeError('manta sitemap fetch failed')
    out = {}
    for m in re.finditer(r'<loc>(https://manta\.net/en/series/([^/?#]+)\?seriesId=(\d+))</loc>', src):
        sid = int(m.group(3))
        if sid not in out:
            out[sid] = {'slug': m.group(2), 'seriesId': sid, 'url': m.group(1)}
    return list(out.values())

def find_series(obj):
    if isinstance(obj, dict):
        if 'webtoonId' in obj:
            return obj
        for v in obj.values():
            r = find_series(v)
            if r is not None:
                return r
    elif isinstance(obj, list):
        for v in obj:
            r = find_series(v)
            if r is not None:
                return r
    return None

def parse_series_html(html):
    m = re.search(r'<script id="__NEXT_DATA__" type="application/json">(.*?)</script>', html, re.S)
    if not m:
        return None, 'no NEXT_DATA'
    try:
        data = json.loads(m.group(1))
    except Exception as e:
        return None, f'json error: {e}'
    s = find_series(data)
    if not s:
        return None, 'no series object'
    d = s.get('data') or {}
    title = (d.get('title') or {}).get('en') or ''
    creators = d.get('creators') or []
    author = ''
    for role in ('Original Story', 'Writer', 'Author'):
        for c in creators:
            if c.get('role') == role:
                author = c.get('name', '')
                break
        if author:
            break
    if not author and creators:
        author = creators[0].get('name', '')
    desc = d.get('description') or {}
    synopsis = desc.get('long') or desc.get('short') or ''
    tags = []
    for t in d.get('tags') or []:
        name = (t.get('name') or {}).get('en') or ''
        if name:
            tags.append(name)
    eps = s.get('episodes') or []
    ords, opens = [], []
    for e in eps:
        try:
            ords.append(int(e.get('ord', 0)))
        except (TypeError, ValueError):
            pass
        if e.get('openAt'):
            opens.append(str(e['openAt'])[:10])
    episodes = max(ords) if ords else None
    updated_at = max(opens) if opens else None
    is_completed = d.get('isCompleted')
    hiatus = any((sch.get('data') or {}).get('isOnHiatus') for sch in s.get('seriesSchedules') or [])
    status = 'completed' if is_completed else ('hiatus' if hiatus else 'ongoing')
    img = s.get('image') or {}
    cover = ''
    for key in ('1280x1840_480', '1280x1840-2_480', 'title', 'title_450'):
        v = img.get(key)
        if isinstance(v, dict) and v.get('downloadUrl'):
            cover = v['downloadUrl']
            break
    return {
        'seriesId': s.get('id'), 'type': s.get('type'), 'title': title,
        'author': author, 'synopsis': synopsis, 'tags': tags,
        'episodes': episodes, 'updatedAt': updated_at, 'status': status,
        'cover': cover,
    }, None

def fetch_detail(entry):
    url = SERIES_URL.format(slug=entry['slug'], sid=entry['seriesId'])
    html = curl_text(url)
    if not html:
        return {'seriesId': entry['seriesId'], 'slug': entry['slug'], 'error': 'fetch failed'}
    rec, err = parse_series_html(html)
    if err:
        return {'seriesId': entry['seriesId'], 'slug': entry['slug'], 'error': err}
    rec['slug'] = entry['slug']
    return rec

# ---------------- titles.ts ----------------
def read_titles():
    src = open(TITLES_TS).read()
    slugs = set(re.findall(r'slug: "([^"]+)"', src))
    manta_ids = {int(x) for x in re.findall(r'MANTA\("[^"]+",\s*(\d+)\)', src)}
    by_norm = {}
    authors = {}
    for m in re.finditer(r'    slug: "([^"]+)",\n    title: "([^"]+)",', src):
        blk = src[m.start():m.start() + 1200]
        am = re.search(r'    author: "([^"]+)",', blk)
        authors[m.group(1)] = am.group(1) if am else ''
        by_norm.setdefault(norm(m.group(2)), []).append(m.group(2))
    return src, slugs, manta_ids, by_norm, authors

def entry_text(slug, title, mtype, status, genres, syn, author, eps, upd_at, mslug, sid):
    lines = ['  {', f'    id: {ts_str(slug)},', f'    slug: {ts_str(slug)},', f'    title: {ts_str(title)},',
             f'    type: "{mtype}",', f'    status: {ts_str(status)},',
             f'    genres: [{", ".join(ts_str(g) for g in genres)}],',
             f'    synopsis: {ts_str(syn)},']
    if author:
        lines.append(f'    author: {ts_str(author)},')
    if eps:
        lines.append(f'    episodes: {eps},')
    if upd_at:
        lines.append(f'    updatedAt: {ts_str(upd_at)},')
    lines += ['    links: [', f'      MANTA("{mslug}", {sid}),', '    ],', '  },']
    return '\n'.join(lines)

def find_block(text, title):
    # Barrier-safe: body lines must be 4-space-indented or blank, so the match
    # cannot span past a '  },' closer (see header note).
    pat = re.compile(r'  \{\n(?:(?:    [^\n]*|\s*)\n)*?    title: "' + re.escape(title.replace('\\', '\\\\').replace('"', '\\"')) + r'",\n(?:(?:    [^\n]*|\s*)\n)*?  \},', re.S)
    return pat.search(text)

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--check', action='store_true')
    ap.add_argument('--apply', action='store_true')
    args = ap.parse_args()
    if not (args.check or args.apply):
        ap.error('pass --check or --apply')
    print('fetching Manta catalog (sitemap)...', flush=True)
    catalog = fetch_catalog()
    print(f'{len(catalog)} series in sitemap', flush=True)
    print(f'fetching {len(catalog)} detail pages...', flush=True)
    with ThreadPoolExecutor(max_workers=8) as ex:
        details = list(ex.map(fetch_detail, catalog))
    ok = [d for d in details if 'error' not in d]
    bad = [d for d in details if 'error' in d]
    print(f'details OK: {len(ok)}  FAILED: {len(bad)}', flush=True)
    for b in bad[:10]:
        print('  FAIL', b['seriesId'], b.get('slug'), b.get('error'))
    src, slugs, ex_ids, by_norm, authors = read_titles()
    new_entries, refreshes = [], []
    used_slugs = set(slugs)
    n_novel = n_bl = 0
    for rec in sorted(ok, key=lambda r: r.get('seriesId') or 0):
        mtype = IMPORT_TYPES.get(rec.get('type'))
        if not mtype:
            n_novel += 1
            continue
        if is_bl(rec.get('tags') or []):
            n_bl += 1
            continue
        sid = rec['seriesId']
        mslug = rec['slug']
        title = rec.get('title') or ''
        key = norm(title)
        ex_title = None
        if sid in ex_ids:
            m = re.search(r'MANTA\("' + re.escape(mslug) + r'",\s*' + str(sid) + r'\)', src)
            if m:
                blk_start = src.rfind('  {\n', 0, m.start())
                tm = re.search(r'title: "([^"]+)"', src[blk_start:m.start()])
                ex_title = tm.group(1) if tm else title
        if not ex_title:
            cands = by_norm.get(key, [])
            if len(cands) == 1:
                ex_title = cands[0]
            elif len(cands) > 1:
                auth = norm(rec.get('author') or '')
                match = [c for c in cands
                         if auth and norm(authors.get(slugify(c), '')) == auth]
                if len(match) == 1:
                    ex_title = match[0]
                else:
                    print(f'  SKIP ambiguous: {title!r} (id {sid}) candidates={cands}')
                    continue
        if ex_title:
            upd = {'title': ex_title, 'seriesId': sid, 'slug': mslug, 'add_links': []}
            if sid not in ex_ids:
                upd['add_links'].append(f'MANTA("{mslug}", {sid})')
            if rec.get('episodes'):
                upd['fresh_episodes'] = rec['episodes']
            if rec.get('updatedAt'):
                upd['fresh_updated_at'] = rec['updatedAt']
            if upd['add_links'] or rec.get('episodes') or rec.get('updatedAt'):
                refreshes.append(upd)
            continue
        slug = mslug if re.fullmatch(r'[a-z0-9-]+', mslug or '') else slugify(title)
        if not slug:
            slug = f'manta-{sid}'
        base, n = slug, 2
        while slug in used_slugs:
            slug = f'{base}-manta' if n == 2 else f'{base}-manta-{n}'
            n += 1
        used_slugs.add(slug)
        new_entries.append({
            'slug': slug,
            'text': entry_text(slug, title, mtype, rec.get('status') or 'ongoing',
                               genres_for(rec.get('tags') or []), rec.get('synopsis') or '',
                               rec.get('author') or '', rec.get('episodes'), rec.get('updatedAt'),
                               mslug, sid),
            'thumb': rec.get('cover') or '',
        })
    print(f'excluded novels: {n_novel} | excluded BL: {n_bl}', flush=True)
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
    print(f'refreshed {refreshed} existing entries, {links_added} MANTA links added')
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
                            '-H', 'Referer: https://manta.net/', '--max-time', '30', e['thumb']],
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
