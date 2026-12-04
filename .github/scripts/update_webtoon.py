#!/usr/bin/env python3
"""WhereToon WEBTOON EN + ID catalog updater (weekly, via GitHub Actions).

Re-pulls the WEBTOON Originals catalogs from the public genre pages
(SSR HTML, no API key), detects new series, refreshes episodes/updatedAt
for the WEBTOON titles already in src/data/titles.ts, and appends new
entries (with their cover thumbnails in public/covers/).

Sources (all public, no auth):
  Genre pages:   https://www.webtoons.com/{en,id}/genres/<slug>   (Originals only; Canvas lives elsewhere)
  Schedule:      https://www.webtoons.com/{en,id}/originals/<monday..sunday>
  Completed:     https://www.webtoons.com/{en,id}/originals/complete?sortOrder=MANA
  Detail pages:  https://www.webtoons.com/{en,id}/<genre>/<slug>/list?title_no=<N>
    EN details need an English locale cookie or they geo-redirect to /id/:
    curl -b "locale=en; countryCode=US; needCOPPA=true; needCCPA=true; needGDPR=false"
    ID details need no cookies. Detail pages are fetched with curl (no JS).

Known quirks (verified 2026-11-29):
  - EN and ID use DIFFERENT title_no schemes (Tower of God: EN 95, ID 749).
    Pairing is by normalized title, plus PAIR_OVERRIDES below for titles
    whose EN/ID names differ (Nano Machine/Nano Mashin, True Beauty/The
    Secret of Angel, ...). A fuzzy-looking pair with a different author is
    a DIFFERENT series - never pair on title similarity alone.
  - WEBTOON detail pages list only ~7-15 episodes for many famous older
    series (Lore Olympus shows 9, True Beauty 8, The Boxer 7) even though
    the series ran much longer; the episode viewer 404s past the listed
    count, so this is the platform's own data, not a fetch bug. When the
    listed count is <=15 with an update date before 2023, the numbers are
    treated as unreliable and left blank instead of written.
  - ID detail dates use Indonesian month abbreviations (Mei, Agu/Agt, Okt, Des).
  - Covers: genre-card thumbnails from webtoon-phinf.pstatic.net (480x623 files,
    stored resized to 192px wide per option A, Mal 2026-11-29).

Usage:
  python3 update_webtoon.py --check      # dry run: print what would change
  python3 update_webtoon.py --apply      # write changes into src/data/titles.ts + public/covers/
"""
import argparse, html as htmllib, json, os, re, subprocess, sys, time, unicodedata
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
try:
    from zoneinfo import ZoneInfo
    WIB = ZoneInfo("Asia/Jakarta")
except Exception:
    WIB = timezone.utc

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
TITLES_TS = os.path.join(ROOT, "src", "data", "titles.ts")
COVERS_DIR = os.path.join(ROOT, "public", "covers")
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
EN_COOKIES = "locale=en; countryCode=US; needCOPPA=true; needCCPA=true; needGDPR=false"

EN_GENRES = ["action", "comedy", "drama", "fantasy", "graphic-novel", "heartwarming",
             "historical", "horror", "mystery", "romance", "sf", "slice-of-life",
             "sports", "supernatural", "thriller", "tiptoon"]
ID_GENRES = ["action", "comedy", "drama", "fantasy", "horror", "local", "romance",
             "romantic-fantasy", "slice-of-life", "thriller", "web-novel"]
DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]

GENRE_MAP = {
    'action': ['Action'], 'fantasy': ['Fantasy'], 'romance': ['Romance'],
    'drama': ['Drama'], 'comedy': ['Comedy'], 'thriller': ['Thriller'],
    'supernatural': ['Supernatural'], 'horror': ['Horror'], 'sf': ['Sci-Fi'],
    'slice-of-life': ['Slice of Life'], 'sports': ['Sports'],
    'super-hero': ['Superhero'], 'graphic-novel': ['Drama'],
    'heartwarming': ['Drama'], 'historical': ['Drama'], 'mystery': ['Thriller'],
    'tiptoon': ['Slice of Life'], 'romantic-fantasy': ['Romance', 'Fantasy'],
    'local': [], 'web-novel': ['Fantasy'],
}
PAIR_OVERRIDES = [
    ('true beauty', 'the secret of angel true beauty'),
    ('the remarried empress', 'the second marriage the remarried empress'),
    ('nano machine', 'nano mashin'),
    ('manager kim', 'manajer kim agent kim reactivated'),
    ('to you who doesn t love me', "to you who don t love me"),
    ('raising a child with a ceo', 'raising a child with ceo'),
    ('mosquito wars', 'mosquito war'),
    ("sarah i m sorry welcome to our galaxy", "sera i m sorry welcome to our galaxy"),
    ('the end of a relationship', 'the end of relationship'),
    ('deadlife', 'dead life'),
    ('reawakened man', 'reawaken man'),
    ('ghost wife', "ghost s wife"),
    ('hanlim gym', 'hallim gym'),
    ('seabird and the wolf', 'seabird and wolf'),
    ('so not my type', 'not my type'),
    ('i can t keep up with my stallion duke', "i can t keep up with my duke"),
    ('swimming lessons for a mermaid', 'swimming class for mermaid'),
]
ID_SUFFIX_RE = re.compile(r'\s*-\s*kisah asli (film|animasi|drama|webtoon|novel).*$', re.I)
TRANS = str.maketrans({'ä': 'a', 'ö': 'o', 'ü': 'u', 'é': 'e', 'è': 'e', 'ê': 'e',
                       'á': 'a', 'à': 'a', 'â': 'a', 'í': 'i', 'ó': 'o', 'ô': 'o',
                       'ú': 'u', 'ñ': 'n', 'ç': 'c', 'ß': 'ss', '○': 'o', '×': 'x', '☆': '-', '★': '-'})
MONTHS = {'Jan': 1, 'Feb': 2, 'Mar': 3, 'Apr': 4, 'May': 5, 'Mei': 5, 'Jun': 6, 'Jul': 7,
          'Aug': 8, 'Agu': 8, 'Agt': 8, 'Sep': 9, 'Oct': 10, 'Okt': 10, 'Nov': 11, 'Dec': 12, 'Des': 12}

def clean_title(t):
    return ID_SUFFIX_RE.sub('', t).strip()

def norm(t):
    t = unicodedata.normalize('NFKD', clean_title(t))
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
    # Site style rule: no long dashes anywhere (em/en dash, horizontal bar
    # -> "-"), and collapse whitespace runs so a raw newline can never
    # break a TS string literal (2026-12-02 bilingual lesson).
    s = re.sub(r'\s+', ' ', (s or '').replace('\u2014', '-').replace('\u2013', '-').replace('\u2015', '-')).strip()
    return '"' + s.replace('\\', '\\\\').replace('"', '\\"') + '"'

def parse_date(s):
    s = s.strip()
    m = re.match(r'(\d{1,2}) ([A-Za-z]{3}) (\d{4})', s)
    if m: return f'{m.group(3)}-{MONTHS[m.group(2)]:02d}-{int(m.group(1)):02d}'
    m = re.match(r'([A-Za-z]{3}) (\d{1,2}), (\d{4})', s)
    if m: return f'{m.group(3)}-{MONTHS[m.group(1)]:02d}-{int(m.group(2)):02d}'
    return None

# ---------------- fetching ----------------
def curl(url, cookies=None, tries=3, max_time='45'):
    for attempt in range(tries):
        cmd = ['curl', '-s', '-L', '-H', f'User-Agent: {UA}', '--max-time', max_time]
        if cookies: cmd += ['-b', cookies]
        cmd.append(url)
        r = subprocess.run(cmd, capture_output=True)
        if r.returncode == 0 and len(r.stdout) > 5000:
            return r.stdout.decode('utf-8', 'replace')
        time.sleep(2 * (attempt + 1))
    return None

def parse_genre_page(src, locale):
    # NOTE (2026-11-29): the old single-regex version (.*?<img src=...> AFTER the
    # author div) hung catastrophically - in the real card HTML the <img> comes
    # BEFORE the title, so the lazy .*? chains scanned the whole page per card
    # (a fresh genre page took >20 min). Parse windowed instead: find each card
    # anchor, then read title/author/thumb from the text up to the next anchor.
    # Verified 0.01s / 652 cards on a saved genre page.
    out = []
    anchor_re = re.compile(
        r'<a href="https://www\.webtoons\.com/(en|id)/([a-z\-]+)/([a-z0-9\-]+)/list\?title_no=(\d+)"'
        r'[^>]*class="link _genre_title_a"[^>]*data-title-no="(\d+)"[^>]*data-genre="([^"]+)"[^>]*data-language-code="([^"]+)"[^>]*>')
    title_re = re.compile(r'<strong class="title">([^<]+)</strong>')
    author_re = re.compile(r'<div class="author">([^<]+)</div>')
    img_re = re.compile(r'<img[^>]*src="([^"]+)"')
    anchors = list(anchor_re.finditer(src))
    for i, m in enumerate(anchors):
        end = anchors[i + 1].start() if i + 1 < len(anchors) else m.start() + 4000
        win = src[m.start():end]
        t = title_re.search(win); a = author_re.search(win); im = img_re.search(win)
        if not (t and a and im):
            continue
        out.append({'locale': locale, 'title_no': int(m.group(4)), 'genre_slug': m.group(2),
                    'slug': m.group(3), 'data_genre': m.group(6), 'lang': m.group(7),
                    'title': htmllib.unescape(t.group(1).strip()),
                    'author': htmllib.unescape(a.group(1).strip()), 'thumb': im.group(1)})
    return out

def parse_abbr(raw, locale):
    # WEBTOON displays abbreviated counts ("1.3B", "4.2M" EN; "455,5JT",
    # "1,5JT" ID), so the stored number is approximate. EN: B=1e9, M=1e6,
    # K=1e3 (decimal ".", thousand ","). ID: M=1e9 (Miliar), JT=1e6 (Juta),
    # RB=1e3 (Ribu), K=1e3 (decimal ",", thousand ".").
    raw = (raw or '').strip()
    if not raw:
        return None
    mult = {'B': 1_000_000_000, 'M': 1_000_000, 'K': 1_000} if locale == 'en' else \
           {'M': 1_000_000_000, 'JT': 1_000_000, 'RB': 1_000, 'K': 1_000}
    suffix = ''
    for suf in sorted(mult, key=len, reverse=True):
        if raw.upper().endswith(suf):
            suffix = suf
            raw = raw[:-len(suf)]
            break
    if locale == 'en':
        raw = raw.replace(',', '')
    else:
        raw = raw.replace('.', '').replace(',', '.')
    try:
        return int(float(raw) * mult.get(suffix, 1))
    except ValueError:
        return None

def parse_detail(src, locale='en'):
    out = {}
    m = re.search(r'<p class="summary">(.*?)</p>', src, re.S)
    if m: out['synopsis'] = htmllib.unescape(re.sub(r'\s+', ' ', m.group(1)).strip())
    m = re.search(r'property="com-linewebtoon:webtoon:author" content="([^"]+)"', src)
    if m: out['author'] = htmllib.unescape(m.group(1))
    # stats (2026-12-01 ratings): grade_area views + subscribes
    m = re.search(r'class="ico_view">view</span>\s*<em class="cnt">([^<]+)</em>', src)
    if m: out['views'] = parse_abbr(m.group(1), locale)
    m = re.search(r'class="ico_subscribe">subscribe</span>\s*<em class="cnt">([^<]+)</em>', src)
    if m: out['subs'] = parse_abbr(m.group(1), locale)
    eps = [int(x) for x in re.findall(r'data-episode-no="(\d+)"', src)]
    dates = re.findall(r'<span class="date">([^<]+)</span>', src)
    if eps:
        out['episodes'] = max(eps)
        if dates: out['updated_at'] = parse_date(dates[0])
    m = re.search(r'<p class="day_info">(.*?)</p>', src, re.S)
    if m: out['completed'] = 'COMPLETED' in re.sub(r'<[^>]+>', '', m.group(1))
    return out

def fetch_catalog(locale):
    genres = EN_GENRES if locale == 'en' else ID_GENRES
    catalog = {}
    def fetch_one(g):
        src = curl(f'https://www.webtoons.com/{locale}/genres/{g}')
        if not src: raise RuntimeError(f'genre page {locale}/{g} failed')
        return g, parse_genre_page(src, locale)
    with ThreadPoolExecutor(max_workers=6) as ex:
        for g, entries in ex.map(fetch_one, genres):
            for e in entries:
                key = e['title_no']
                if key not in catalog:
                    catalog[key] = e; catalog[key]['also_genres'] = []
                if g not in catalog[key]['also_genres'] and g != e['genre_slug']:
                    catalog[key]['also_genres'].append(g)
    return list(catalog.values())

def fetch_status(locale):
    updating, completed = set(), set()
    for d in DAYS:
        src = curl(f'https://www.webtoons.com/{locale}/originals/{d}')
        if src: updating |= {int(x) for x in re.findall(r'title_no=(\d+)', src)}
    src = curl(f'https://www.webtoons.com/{locale}/originals/complete?sortOrder=MANA')
    if src: completed |= {int(x) for x in re.findall(r'title_no=(\d+)', src)}
    return updating, completed

def fetch_detail(locale, entry):
    url = f"https://www.webtoons.com/{locale}/{entry['genre_slug']}/{entry['slug']}/list?title_no={entry['title_no']}"
    src = curl(url, cookies=(EN_COOKIES if locale == 'en' else None))
    return parse_detail(src, locale) if src else {}

# ---------------- titles.ts ----------------
def read_titles():
    src = open(TITLES_TS).read()
    slugs = set(re.findall(r'slug: "([^"]+)"', src))
    en_nos = {int(x) for x in re.findall(r'WEBTOON_EN\("[^"]*title_no=(\d+)"\)', src)}
    id_nos = {int(x) for x in re.findall(r'WEBTOON_ID\("[^"]*title_no=(\d+)"\)', src)}
    by_norm = {}
    for m in re.finditer(r'title: "([^"]+)"', src):
        by_norm.setdefault(norm(m.group(1)), m.group(1))
    return src, slugs, en_nos, id_nos, by_norm

def genres_for(entry):
    out = []
    for g in [entry['genre_slug']] + entry.get('also_genres', []):
        for mapped in GENRE_MAP.get(g, []):
            if mapped not in out: out.append(mapped)
    return out[:3] or ['Drama']

def entry_text(slug, title, alt, status, genres, syn, author, eps, upd_at, links, views=None, subs=None, syn_en=None):
    lines = ['  {', f'    id: {ts_str(slug)},', f'    slug: {ts_str(slug)},', f'    title: {ts_str(title)},']
    if alt: lines.append(f'    altTitles: [{", ".join(ts_str(a) for a in alt)}],')
    lines += [f'    type: "manhwa",', f'    status: {ts_str(status)},',
              f'    genres: [{", ".join(ts_str(g) for g in genres)}],',
              f'    synopsis: {ts_str(syn)},']
    # EN synopsis for the EN locale (bilingual build 2026-12-02): only when
    # it differs from the (Indonesian-preferred) synopsis above.
    if syn_en and syn_en != syn:
        lines.append(f'    synopsisEn: {ts_str(syn_en)},')
    if author: lines.append(f'    author: {ts_str(author)},')
    if eps: lines.append(f'    episodes: {eps},')
    if upd_at: lines.append(f'    updatedAt: {ts_str(upd_at)},')
    if views: lines.append(f'    webtoonViews: {views},')
    if subs: lines.append(f'    webtoonSubs: {subs},')
    lines += ['    links: ['] + [f'      {l},' for l in links] + ['    ],', '  },']
    return '\n'.join(lines)

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--check', action='store_true')
    ap.add_argument('--apply', action='store_true')
    args = ap.parse_args()
    if not (args.check or args.apply):
        ap.error('pass --check or --apply')
    print('fetching WEBTOON catalogs...', flush=True)
    en_cat = fetch_catalog('en'); id_cat = fetch_catalog('id')
    print(f'EN {len(en_cat)} titles, ID {len(id_cat)} titles', flush=True)
    upd_en, comp_en = fetch_status('en'); upd_id, comp_id = fetch_status('id')
    # pair
    id_to_en = {id_k: en_k for en_k, id_k in PAIR_OVERRIDES}
    series = {}
    for c in en_cat: series[norm(c['title'])] = {'en': c, 'id': None}
    for c in id_cat:
        key = id_to_en.get(norm(c['title']), norm(c['title']))
        if key in series: series[key]['id'] = c
        else: series[key] = {'en': None, 'id': c}
    print(f'{len(series)} distinct series ({sum(1 for s in series.values() if s["en"] and s["id"])} EN+ID pairs)', flush=True)
    src, slugs, ex_en, ex_id, by_norm = read_titles()
    new_entries, refreshes, link_adds = [], [], []
    used_slugs = set(slugs)
    for key, s in sorted(series.items()):
        en_c, id_c = s['en'], s['id']
        already = (by_norm.get(key) is not None) or \
                  (en_c and en_c['title_no'] in ex_en) or (id_c and id_c['title_no'] in ex_id)
        if already:
            # refresh: fetch details only for series already in titles.ts (cheap: reuse detail fetch)
            d_en = fetch_detail('en', en_c) if en_c else {}
            d_id = fetch_detail('id', id_c) if id_c else {}
            eps = max([(d_en.get('episodes') or 0), (d_id.get('episodes') or 0)])
            upd_at = max([d_en.get('updated_at') or '', d_id.get('updated_at') or ''])
            if eps <= 15 and upd_at and upd_at < '2023-01-01':
                eps, upd_at = 0, ''
            # stats: EN detail preferred (same rule as the 2026-12-01 bulk fill)
            views = d_en.get('views') or d_id.get('views')
            subs = d_en.get('subs') or d_id.get('subs')
            if eps or upd_at or views or subs:
                refreshes.append({'key': key, 'title': by_norm.get(key) or clean_title((en_c or id_c)['title']),
                                  'episodes': eps or None, 'updated_at': upd_at or None,
                                  'views': views, 'subs': subs,
                                  'add_links': []})
            continue
        # new series: fetch details, build entry
        d_en = fetch_detail('en', en_c) if en_c else {}
        d_id = fetch_detail('id', id_c) if id_c else {}
        title = clean_title(en_c['title']) if en_c else clean_title(id_c['title'])
        comp = ((en_c and en_c['title_no'] in comp_en) or (id_c and id_c['title_no'] in comp_id))
        upd = ((en_c and en_c['title_no'] in upd_en) or (id_c and id_c['title_no'] in upd_id))
        status = 'completed' if (comp and not upd) else 'ongoing'
        syn = (d_id.get('synopsis') or '') or (d_en.get('synopsis') or '')
        syn_en = (d_en.get('synopsis') or '') if (d_id.get('synopsis') and d_en.get('synopsis') and d_en.get('synopsis') != d_id.get('synopsis')) else None
        author = (d_en.get('author') or '') or (d_id.get('author') or '') or (en_c or id_c)['author']
        eps = max([(d_en.get('episodes') or 0), (d_id.get('episodes') or 0)])
        upd_at = max([d_en.get('updated_at') or '', d_id.get('updated_at') or ''])
        if eps <= 15 and upd_at and upd_at < '2023-01-01':
            eps, upd_at = 0, ''
        views = d_en.get('views') or d_id.get('views')
        subs = d_en.get('subs') or d_id.get('subs')
        genres = genres_for(en_c or id_c)
        if en_c and id_c:
            for g in genres_for(id_c):
                if g not in genres and len(genres) < 3: genres.append(g)
        slug = slugify(title)
        if not slug:
            cand = ((en_c or {}).get('slug') or (id_c or {}).get('slug') or '')
            cand = re.sub(r'[^a-z0-9]+', '-', cand.lower()).strip('-')
            slug = cand or f"webtoon-{(en_c or id_c)['title_no']}"
        base, n = slug, 2
        while slug in used_slugs:
            slug = f'{base}-{n}'; n += 1
        used_slugs.add(slug)
        alt = []
        if en_c and id_c:
            id_title = clean_title(id_c['title'])
            if norm(id_title) != norm(title): alt.append(id_title)
        links = []
        if en_c: links.append(f"WEBTOON_EN(\"{en_c['genre_slug']}/{en_c['slug']}/list?title_no={en_c['title_no']}\")")
        if id_c: links.append(f"WEBTOON_ID(\"{id_c['genre_slug']}/{id_c['slug']}/list?title_no={id_c['title_no']}\")")
        thumb = (en_c or {}).get('thumb') or (id_c or {}).get('thumb') or ''
        new_entries.append({'slug': slug, 'text': entry_text(slug, title, alt, status, genres, syn, author, eps or None, upd_at or None, links, views, subs, syn_en), 'thumb': thumb})
    print(f'new series: {len(new_entries)} | refresh candidates: {len(refreshes)}', flush=True)
    for e in new_entries[:10]: print('  NEW', e['slug'])
    if args.check:
        print('CHECK mode: no files changed.')
        return
    # --apply: refresh existing entries first, then append new ones
    en_cat_nos = {c['title_no'] for c in en_cat}
    id_cat_nos = {c['title_no'] for c in id_cat}
    def find_block(text, title):
        pat = re.compile(r'  \{\n(?:    [^\n]+\n)*?    title: "' + re.escape(title) + r'",\n(?:    [^\n]+\n)*?  \},', re.S)
        return pat.search(text)
    refreshed = 0
    for r in refreshes:
        mm = find_block(src, r['title'])
        if not mm:
            print(f'  WARN refresh: entry not found for {r["title"]!r}'); continue
        block = mm.group(0); new_block = block
        fresh_upd = r.get('updated_at'); fresh_ep = r.get('episodes')
        if fresh_upd:
            em = re.search(r'    updatedAt: "([^"]+)"', new_block)
            ex_upd = em.group(1) if em else None
            ex_ep = re.search(r'    episodes: (\d+)', new_block)
            if not ex_upd or fresh_upd > ex_upd:
                # a stale 'updatedAt: null' line counts as missing; drop it so we
                # never end up with a duplicate property (TS1117)
                new_block = re.sub(r'    updatedAt: null,\n', '', new_block)
                if em:
                    new_block = new_block.replace(f'    updatedAt: "{ex_upd}"', f'    updatedAt: "{fresh_upd}"')
                elif ex_ep:
                    new_block = new_block.replace(f'    episodes: {ex_ep.group(1)},', f'    episodes: {ex_ep.group(1)},\n    updatedAt: "{fresh_upd}",', 1)
                else:
                    # neither line exists (e.g. old two-line synopsis entries):
                    # anchor on the links array, which every entry has
                    new_block = new_block.replace('    links: [', f'    updatedAt: "{fresh_upd}",\n    links: [', 1)
                if fresh_ep and ex_ep and fresh_ep > int(ex_ep.group(1)):
                    new_block = re.sub(r'    episodes: \d+,', f'    episodes: {fresh_ep},', new_block, count=1)
                elif fresh_ep and not ex_ep:
                    if '    updatedAt: ' in new_block:
                        new_block = new_block.replace('    updatedAt: ', f'    episodes: {fresh_ep},\n    updatedAt: ', 1)
                    else:
                        new_block = new_block.replace('    links: [', f'    episodes: {fresh_ep},\n    links: [', 1)
                refreshed += 1
        # stats refresh (2026-12-01 ratings): overwrite with the fresh
        # platform numbers (views/subs only grow; the values are abbreviated
        # anyway, so a re-fetch is the honest source of truth)
        for field, val in (('webtoonViews', r.get('views')), ('webtoonSubs', r.get('subs'))):
            if not val:
                continue
            if re.search(rf'    {field}: \d+,', new_block):
                new_block = re.sub(rf'    {field}: \d+,', f'    {field}: {val},', new_block, count=1)
            else:
                new_block = new_block.replace('    links: [', f'    {field}: {val},\n    links: [', 1)
        if new_block != block:
            src = src[:mm.start()] + new_block + src[mm.end():]
            if not fresh_upd:
                # counted here only when the stats-only refresh changed the
                # block (entries with a fresh updatedAt were counted above)
                refreshed += 1
    print(f'refreshed {refreshed} existing entries')
    m = re.search(r'\n  \},\n\];', src)
    assert m, 'array end not found'
    ins = m.start() + len('\n  },')
    src = src[:ins] + '\n' + '\n'.join(e['text'] for e in new_entries) + src[ins:]
    open(TITLES_TS, 'w').write(src)
    print(f'appended {len(new_entries)} entries to titles.ts')
    # covers
    os.makedirs(COVERS_DIR, exist_ok=True)
    def dl_cover(e):
        out = os.path.join(COVERS_DIR, e['slug'] + '.jpg')
        if os.path.exists(out) and os.path.getsize(out) > 2000: return e['slug'], 'skip'
        if not e['thumb']: return e['slug'], 'no-thumb'
        tmp = out + '.tmp'
        r = subprocess.run(['curl', '-s', '-L', '-o', tmp, '-H', f'User-Agent: {UA}',
                            '-H', 'Referer: https://www.webtoons.com/', '--max-time', '30', e['thumb']],
                           capture_output=True)
        if not (os.path.exists(tmp) and os.path.getsize(tmp) > 2000):
            if os.path.exists(tmp): os.remove(tmp)
            return e['slug'], 'fail'
        # Option A (Mal, 2026-11-29): covers are stored at 192px wide so the
        # catalog stays light as it grows. The workflow installs ffmpeg via
        # apt; if it is missing/fails anyway, keep the full-size file - a
        # cover-resize failure must never kill the whole run (it did exactly
        # that on 2026-11-30: FileNotFoundError 'ffmpeg' in run #2, because
        # GitHub ubuntu runners do NOT ship ffmpeg preinstalled).
        try:
            r2 = subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', tmp,
                                 '-vf', 'scale=192:-2', '-q:v', '4', out],
                                capture_output=True)
        except (FileNotFoundError, OSError):
            r2 = None
        if r2 is not None and r2.returncode == 0 and os.path.exists(out) and os.path.getsize(out) > 2000:
            os.remove(tmp)
            return e['slug'], 'ok'
        if os.path.exists(out): os.remove(out)
        os.replace(tmp, out)
        return e['slug'], 'ok'
    with ThreadPoolExecutor(max_workers=8) as ex:
        results = list(ex.map(dl_cover, new_entries))
    from collections import Counter
    print('covers:', Counter(r[1] for r in results))
if __name__ == '__main__':
    main()
