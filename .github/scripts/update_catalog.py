#!/usr/bin/env python3
"""WhereToon Manga Plus catalog updater (weekly, via GitHub Actions).

Fetches the Manga Plus web API (title_list/allV2 + title_detailV4),
detects new English series, refreshes episodes/updatedAt for the manga
already in src/data/titles.ts, and appends new entries.

The API returns Protocol Buffers, not JSON. This script ships a tiny
stdlib-only protobuf wire decoder, so no dependencies are needed.

Auth: the API takes a client-generated UUID as the SESSION-TOKEN header.
Any fresh UUID works. If the API ever 403s from Actions runners, the run
fails loudly with no commit; re-run manually or from another network.

Usage:
  python3 update_catalog.py --check      # dry run: print what would change
  python3 update_catalog.py --apply      # write changes into src/data/titles.ts
"""
import argparse, json, os, re, subprocess, sys, time, uuid
from datetime import datetime, timezone
try:
    from zoneinfo import ZoneInfo
    WIB = ZoneInfo("Asia/Jakarta")
except Exception:
    WIB = timezone.utc

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
TITLES_TS = os.path.join(ROOT, "src", "data", "titles.ts")
API = "https://jumpg-webapi.tokyo-cdn.com/api"
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
REFERER = "https://mangaplus.shueisha.co.jp/"
TOKEN = str(uuid.uuid4())

# ---------------- minimal protobuf wire decoder ----------------
def _varint(buf, pos):
    r = 0; s = 0
    while True:
        b = buf[pos]; pos += 1
        r |= (b & 0x7F) << s
        if not (b & 0x80): break
        s += 7
    return r, pos

def pb_parse(buf):
    import struct
    pos = 0; fields = []
    while pos < len(buf):
        tag, pos = _varint(buf, pos)
        if tag == 0: break
        fno, wt = tag >> 3, tag & 7
        if wt == 0:
            v, pos = _varint(buf, pos); fields.append((fno, wt, v))
        elif wt == 2:
            ln, pos = _varint(buf, pos)
            v = buf[pos:pos+ln]; pos += ln; fields.append((fno, wt, v))
        elif wt == 5:
            v = struct.unpack("<I", buf[pos:pos+4])[0]; pos += 4; fields.append((fno, wt, v))
        elif wt == 1:
            v = struct.unpack("<Q", buf[pos:pos+8])[0]; pos += 8; fields.append((fno, wt, v))
        else:
            raise ValueError(f"unsupported wire type {wt}")
    return fields

def _s(v):
    return v.decode("utf-8", "replace") if isinstance(v, bytes) else v

# ---------------- API ----------------
def api_get(path, tries=3):
    for attempt in range(tries):
        r = subprocess.run(["curl", "-s", "-w", "\n%{http_code}",
                            "-H", f"User-Agent: {UA}", "-H", f"SESSION-TOKEN: {TOKEN}",
                            "-H", f"Referer: {REFERER}", "--max-time", "30",
                            API + path], capture_output=True)
        body, _, code = r.stdout.rpartition(b"\n")
        if code.strip() == b"200" and len(body) > 100:
            return body
        time.sleep(2 * (attempt + 1))
    raise RuntimeError(f"API {path} failed after {tries} tries (last HTTP {code.decode(errors='replace')})")

def all_english_titles():
    data = api_get("/title_list/allV2")
    top = pb_parse(data)
    inner = pb_parse(dict((f, v) for f, _, v in top)[1])
    groups = pb_parse([v for f, _, v in inner if f == 25][0])
    out = []
    for fno, _, v in groups:
        if fno != 1: continue
        for gf, _, gv in pb_parse(v):
            if gf != 2: continue
            d = {"lang": 0}
            for ef, _, ev in pb_parse(gv):
                if ef == 1: d["id"] = ev
                elif ef == 2: d["name"] = _s(ev)
                elif ef == 3: d["author"] = _s(ev)
                elif ef == 7: d["lang"] = ev
            if d["lang"] == 0 and "id" in d:
                out.append(d)
    return out

def _chapters(fields):
    out = []
    for fno, wt, v in fields:
        if wt != 2: continue
        try: sub = pb_parse(v)
        except Exception: continue
        d = {}
        for sf, swt, sv in sub:
            if sf == 3 and swt == 2 and re.match(r"^#\d", _s(sv)): d["name"] = _s(sv)
            elif sf == 6 and swt == 0: d["start_ts"] = sv
        if "name" in d and "start_ts" in d: out.append(d)
        else: out.extend(_chapters(sub))
    return out

def title_detail(mid):
    data = api_get(f"/title_detailV4?title_id={mid}&clang=eng")
    top = pb_parse(data)
    detail = None
    for fno, _, v in top:
        if fno == 1:
            for f2, _, v2 in pb_parse(v):
                if f2 == 8: detail = pb_parse(v2)
    if detail is None: raise ValueError(f"no detail view for {mid}")
    out = {"id": mid, "tags": [], "chapters": []}
    for fno, wt, v in detail:
        if fno == 1 and wt == 2:
            for tf, _, tv in pb_parse(v):
                if tf == 2: out["title"] = _s(tv)
                elif tf == 3: out["author"] = _s(tv)
        elif fno == 3 and wt == 2:
            out["overview"] = _s(v)
        elif fno == 18 and wt == 0:
            # exact views count (2026-12-01 ratings; verified: One Piece
            # 267,037,536 > Chainsaw Man 150,601,186 > Dandadan 100,213,938)
            out["views"] = v
        elif fno == 31 and wt == 2:
            for tf, _, tv in pb_parse(v):
                if tf == 1: out["tags"].append(_s(tv))
        elif fno == 47 and wt == 2:
            out["chapters"].extend(_chapters(pb_parse(v)))
    if out["chapters"]:
        latest = max(out["chapters"], key=lambda c: c["start_ts"])
        m = re.match(r"^#(\d+(?:\.\d+)?)", latest["name"])
        out["episodes"] = int(float(m.group(1))) if m else None
        out["updated_at"] = datetime.fromtimestamp(latest["start_ts"], WIB).strftime("%Y-%m-%d")
    return out

# ---------------- titles.ts ----------------
TRANS = str.maketrans({"ä": "a", "ö": "o", "ü": "u", "é": "e", "è": "e", "ê": "e",
                       "á": "a", "à": "a", "â": "a", "í": "i", "ó": "o", "ô": "o",
                       "ú": "u", "ñ": "n", "ç": "c", "ß": "ss", "○": "o", "×": "x",
                       "☆": "-", "★": "-"})

def slugify(title):
    s = title.translate(TRANS)
    s = s.replace("&", " and ")
    s = s.replace("'", "").replace("’", "").replace(".", "")
    s = re.sub(r"[^a-z0-9]+", "-", s.lower())
    return s.strip("-")

# Manga Plus tag -> site genre (site vocabulary is the 17 genres in titles.ts).
# Tag names are stripped before lookup ("Sport / Club Activities " has a
# trailing space in the API). "Spin-off" is not a genre and maps to nothing.
TAG_TO_GENRES = {
    "Battle / Action": ["Action"],
    "Sci-Fi / Fantasy": ["Sci-Fi", "Fantasy"],
    "Romantic Comedy": ["Romance", "Comedy"],
    "Comedy": ["Comedy"],
    "Romance": ["Romance"],
    "Horror": ["Horror"],
    "Horror / Supernatural": ["Horror", "Supernatural"],
    "Mystery": ["Thriller"],
    "Mystery / Thriller": ["Thriller"],
    "Suspense": ["Thriller"],
    "Drama": ["Drama"],
    "History / Period": ["Drama"],
    "Historical": ["Drama"],
    "Slice of Life": ["Slice of Life"],
    "Sports": ["Sports"],
    "Sport / Club Activities": ["Sports"],
    "Supernatural": ["Supernatural"],
    "School": ["School"],
    "Music": ["Slice of Life"],
    "Gourmet": ["Slice of Life"],
    "Food": ["Slice of Life"],
    "Gangsta": ["Action"],
    # Labels, not genres: contribute nothing.
    "One-shot": [],
    "Manga Award": [],
}

def ts_str(s):
    # Site style rule: no long dashes anywhere (em/en dash, horizontal bar
    # -> "-"), and collapse whitespace runs so a raw newline can never
    # break a TS string literal (2026-12-02 bilingual lesson).
    s = re.sub(r'\s+', ' ', (s or '').replace('\u2014', '-').replace('\u2013', '-').replace('\u2015', '-')).strip()
    return '"' + s.replace("\\", "\\\\").replace('"', '\\"') + '"'

def load_existing():
    src = open(TITLES_TS).read()
    ids = {int(m) for m in re.findall(r"MANGAPLUS\((\d+)\)", src)}
    slugs = set(re.findall(r'slug: "([^"]+)"', src))
    return src, ids, slugs

def make_entry(detail, existing_slugs):
    slug = slugify(detail["title"])
    base, n = slug, 2
    while slug in existing_slugs:
        slug = f"{base}-{n}"; n += 1
    genres = []
    for t in detail.get("tags", []):
        for g in TAG_TO_GENRES.get(t.strip(), []):
            if g not in genres: genres.append(g)
    ep = f"\n    episodes: {detail['episodes']}," if detail.get("episodes") else ""
    up = f"\n    updatedAt: \"{detail['updated_at']}\"," if detail.get("updated_at") else ""
    vw = f"\n    mangaPlusViews: {detail['views']}," if detail.get("views") else ""
    au = f"\n    author: {ts_str(detail['author'])}," if detail.get("author") else ""
    # EN synopsis for the EN locale (bilingual build 2026-12-02): the
    # Manga Plus overview is English; `synopsis` stays empty (no ID text).
    se = f"\n    synopsisEn: {ts_str(detail['overview'])}," if detail.get("overview") else ""
    genres_ts = "[" + ", ".join(ts_str(g) for g in genres) + "]"
    entry = ('  {\n    id: %s,\n    slug: %s,\n    title: %s,\n    type: "manga",\n'
             '    status: "ongoing",\n    genres: %s,\n    synopsis: "",%s%s%s%s%s\n'
             '    links: [MANGAPLUS(%d)],\n  },') % (
        ts_str(slug), ts_str(slug), ts_str(detail["title"]), genres_ts, se, au, ep, up, vw, detail["id"])
    return entry, slug

def load_one_shots():
    p = os.path.join(os.path.dirname(os.path.abspath(__file__)), "mangaplus-one-shots.json")
    try:
        return set(json.load(open(p))), p
    except Exception:
        return set(), p

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true")
    ap.add_argument("--apply", action="store_true")
    args = ap.parse_args()
    if not (args.check or args.apply):
        ap.error("pass --check or --apply")
    print("fetching Manga Plus catalog (allV2)...")
    api_titles = all_english_titles()
    print(f"API English titles: {len(api_titles)}")
    src, existing_ids, existing_slugs = load_existing()
    one_shots, one_shots_path = load_one_shots()
    new = [t for t in api_titles if t["id"] not in existing_ids]
    known_os = [t for t in new if t["id"] in one_shots]
    print(f"new titles not in titles.ts: {len(new)} ({len(known_os)} known one-shots skipped, no API call)")
    new = [t for t in new if t["id"] not in one_shots]
    entries = []
    one_shots_dirty = False
    for t in new:
        d = title_detail(t["id"])
        time.sleep(0.3)
        tags = [x.strip() for x in d.get("tags", [])]
        if "One-shot" in tags:
            print(f"  SKIP one-shot {t['id']} {d.get('title')}")
            one_shots.add(t["id"])
            one_shots_dirty = True
            continue
        entry, slug = make_entry(d, existing_slugs)
        existing_slugs.add(slug)
        entries.append(entry)
        print(f"  NEW {t['id']} {d.get('title')} -> {slug} | genres={d.get('tags')} ep={d.get('episodes')} updated={d.get('updated_at')}")
    # refresh episodes/updatedAt for manga already in the catalog
    refresh = []
    for mid in sorted(existing_ids):
        d = title_detail(mid)
        time.sleep(0.3)
        refresh.append(d)
    print(f"refreshed details for {len(refresh)} existing manga titles")
    if args.check:
        print("CHECK mode: no file changes.")
        return
    # --apply: write refreshes + new entries, but only if something changed
    src = open(TITLES_TS).read()
    n_refreshed = 0
    for d in refresh:
        mid = d["id"]
        pat = re.compile(r"  \{\n(?:[^\n]*\n)*?    links: \[MANGAPLUS\(" + str(mid) + r"\)\],\n  \},\n")
        bm = pat.search(src)
        if not bm:
            continue
        block = bm.group(0)
        nb = block
        ep, upd = d.get("episodes"), d.get("updated_at")
        old_ep = re.search(r"episodes: (\d+)", nb)
        old_up = re.search(r'updatedAt: "([^"]+)"', nb)
        old_up_null = re.search(r"updatedAt: null", nb)
        # stats refresh (2026-12-01 ratings): overwrite with the fresh exact
        # views count (views only grow)
        vw = d.get("views")
        old_vw = re.search(r"mangaPlusViews: (\d+)", nb)
        if vw is not None and old_vw and int(old_vw.group(1)) != vw:
            nb = nb.replace(f"mangaPlusViews: {old_vw.group(1)}", f"mangaPlusViews: {vw}")
        if vw is not None and not old_vw:
            nb = nb.replace("    links: [", f"    mangaPlusViews: {vw},\n    links: [")
        if ep is not None and old_ep and int(old_ep.group(1)) != ep:
            nb = nb.replace(f"episodes: {old_ep.group(1)}", f"episodes: {ep}")
        if upd and old_up and old_up.group(1) != upd:
            nb = nb.replace(f'updatedAt: "{old_up.group(1)}"', f'updatedAt: "{upd}"')
        if ep is not None and not old_ep:
            nb = nb.replace("    links: [", f"    episodes: {ep},\n    links: [")
        if upd and old_up_null:
            nb = nb.replace("    updatedAt: null,", f'    updatedAt: "{upd}",')
        elif upd and not old_up:
            nb = nb.replace("    links: [", f'    updatedAt: "{upd}",\n    links: [')
        if nb != block:
            src = src[:bm.start()] + nb + src[bm.end():]
            n_refreshed += 1
    if entries:
        anchor = "];\n\nexport function getTitleBySlug"
        assert src.count(anchor) == 1
        src = src.replace(anchor, "\n".join(entries) + "\n" + anchor)
    if one_shots_dirty:
        json.dump(sorted(one_shots), open(one_shots_path, "w"))
        print(f"one-shot exclusion list updated: {len(one_shots)} IDs")
    if entries or n_refreshed:
        open(TITLES_TS, "w").write(src)
        print(f"appended {len(entries)} new entries; refreshed episodes/updatedAt for {n_refreshed} existing entries")
    elif not one_shots_dirty:
        print("nothing changed.")

if __name__ == "__main__":
    main()
