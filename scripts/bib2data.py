#!/usr/bin/env python3
"""Convert _bibliography/publications.bib into _data/publications.json.

The Publications page (_pages/publications.html) is rendered from the JSON file,
so after editing the .bib run:

    python3 scripts/bib2data.py

and commit both files. (The pre-commit hook in scripts/hooks/ does this for you.)
Only the Python standard library is used.
"""

import json
import re
import sys
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BIB = ROOT / "_bibliography" / "publications.bib"
OUT = ROOT / "_data" / "publications.json"

# Fields used by the website only; they are left out of the exported BibTeX.
SITE_FIELDS = {
    "pubtype", "status", "award", "pdf", "code", "slides", "poster", "video",
    "website", "arxiv", "handle", "hidden", "venueshort", "colocated", "selected",
}
PUBTYPES = {"conference", "journal", "workshop", "thesis", "preprint"}
MONTHS = {m: m.capitalize() for m in
          "jan feb mar apr may jun jul aug sep oct nov dec".split()}


# --------------------------------------------------------------------------- parsing

class BibError(Exception):
    pass


def parse_bib(text):
    """Return a list of entries: {"type", "key", "fields": {name: raw value}}."""
    entries, i, n = [], 0, len(text)

    def line_of(pos):
        return text.count("\n", 0, pos) + 1

    while True:
        i = text.find("@", i)
        if i == -1:
            return entries
        m = re.compile(r"@\s*(\w+)\s*([{(])").match(text, i)
        if not m:
            raise BibError(f"line {line_of(i)}: malformed entry start")
        etype = m.group(1).lower()
        close = "}" if m.group(2) == "{" else ")"
        i = m.end()
        if etype in ("comment", "preamble", "string"):
            i = skip_balanced(text, i - 1, line_of)
            continue
        km = re.compile(r"\s*([^,\s]+)\s*,").match(text, i)
        if not km:
            raise BibError(f"line {line_of(i)}: entry without a key")
        key, i = km.group(1), km.end()
        fields = {}
        while True:
            ws = re.compile(r"[\s,]*").match(text, i)
            i = ws.end()
            if i >= n:
                raise BibError(f"entry {key}: missing closing '{close}'")
            if text[i] == close:
                i += 1
                break
            fm = re.compile(r"([\w-]+)\s*=\s*").match(text, i)
            if not fm:
                raise BibError(f"entry {key}, line {line_of(i)}: expected 'field = value'")
            name, i = fm.group(1).lower(), fm.end()
            value, i = read_value(text, i, key, line_of)
            if name in fields:
                raise BibError(f"entry {key}: field '{name}' appears twice")
            fields[name] = value
        entries.append({"type": etype, "key": key, "fields": fields})


def skip_balanced(text, i, line_of):
    depth = 0
    for j in range(i, len(text)):
        if text[j] in "{(":
            depth += 1
        elif text[j] in "})":
            depth -= 1
            if depth == 0:
                return j + 1
    raise BibError(f"line {line_of(i)}: unbalanced braces")


def read_value(text, i, key, line_of):
    """Read one field value; returns (raw string, next index)."""
    c = text[i]
    if c == "{":
        depth, j = 0, i
        while j < len(text):
            if text[j] == "\\":
                j += 2
                continue
            if text[j] == "{":
                depth += 1
            elif text[j] == "}":
                depth -= 1
                if depth == 0:
                    return text[i + 1:j], j + 1
            j += 1
        raise BibError(f"entry {key}, line {line_of(i)}: unbalanced braces in value")
    if c == '"':
        j = i + 1
        while j < len(text) and text[j] != '"':
            j += 2 if text[j] == "\\" else 1
        return text[i + 1:j], j + 1
    m = re.compile(r"[\w.-]+").match(text, i)
    if not m:
        raise BibError(f"entry {key}, line {line_of(i)}: cannot read value")
    word = m.group(0)
    return MONTHS.get(word.lower(), word), m.end()


# --------------------------------------------------------------------------- cleaning

ACCENTS = {"'": "\u0301", "`": "\u0300", "^": "\u0302", "~": "\u0303",
           '"': "\u0308", "c": "\u0327", "=": "\u0304", ".": "\u0307", "v": "\u030c"}


def latex_to_text(s):
    """Turn the LaTeX that shows up in BibTeX into plain Unicode text."""
    def accent(m):
        return unicodedata.normalize("NFC", m.group(2) + ACCENTS[m.group(1)])
    s = re.sub(r"\\([`'^~\"=.])\s*\{?\s*([A-Za-z])\s*\}?", accent, s)
    s = re.sub(r"\\(c|v)\s*\{\s*([A-Za-z])\s*\}", accent, s)
    s = re.sub(r"\{\\(i|j)\}|\\(i|j)\b", lambda m: m.group(1) or m.group(2), s)
    s = s.replace("\\&", "&").replace("\\%", "%").replace("\\_", "_")
    s = s.replace("---", "\u2014").replace("--", "\u2013").replace("~", "\u00a0")
    s = s.replace("{", "").replace("}", "")
    return re.sub(r"\s+", " ", s).strip()


def split_authors(raw):
    names = []
    for part in re.split(r"\s+and\s+", raw.strip()):
        name = latex_to_text(part)
        if "," in name:                       # "Last, First" -> "First Last"
            last, first = [x.strip() for x in name.split(",", 1)]
            name = f"{first} {last}"
        names.append(name)
    return names


def split_list(raw):
    return [x.strip() for x in raw.split(",") if x.strip()]


# --------------------------------------------------------------------------- output

def venue_line(etype, f):
    if etype == "phdthesis":
        venue = f"PhD thesis, {f.get('school', '')}"
    elif etype == "mastersthesis":
        venue = f"Master's thesis, {f.get('school', '')}"
    else:
        venue = f.get("booktitle") or f.get("journal") or f.get("howpublished") or ""
        if f.get("colocated"):
            venue += f", co-located with {f['colocated']}"
        if f.get("volume"):
            venue += f", {f['volume']}"
            if f.get("number"):
                venue += f" ({f['number']})"
    venue += f", {f.get('year', '')}"
    if f.get("language"):
        venue += f" ({f['language']})"
    return venue


def venue_short(etype, f):
    """Short label for the left column: explicit venueshort, else the acronym
    in parentheses at the end of the venue, e.g. "... Systems (EuroSys)"."""
    if f.get("venueshort"):
        return f["venueshort"]
    if etype == "phdthesis":
        return "PhD thesis"
    if etype == "mastersthesis":
        return "MSc thesis"
    if f.get("pubtype") == "preprint" and f.get("arxiv"):
        return "arXiv"
    m = re.search(r"\(([^()]+)\)\s*$", f.get("booktitle") or f.get("journal") or "")
    return m.group(1) if m else ""


def export_bibtex(e):
    """A clean BibTeX entry for citation: standard fields only."""
    fields = [(k, v) for k, v in e["fields"].items() if k not in SITE_FIELDS]
    if e["fields"].get("colocated"):              # booktitle names the host too
        fields = [(k, f"{v}, co-located with {e['fields']['colocated']}" if k == "booktitle" else v)
                  for k, v in fields]
    width = max(len(k) for k, _ in fields)
    body = ",\n".join(
        f"  {k.ljust(width)} = {v if k == 'month' and v.isalpha() and len(v) == 3 else '{' + v + '}'}"
        for k, v in fields)
    return f"@{e['type']}{{{e['key']},\n{body}\n}}"


def to_record(e, order):
    raw = e["fields"]
    f = {k: latex_to_text(v) for k, v in raw.items() if k != "author"}
    key = e["key"]
    for need in ("title", "author", "year", "pubtype"):
        if need not in raw:
            raise BibError(f"entry {key}: missing required field '{need}'")
    if f["pubtype"] not in PUBTYPES:
        raise BibError(f"entry {key}: pubtype must be one of {sorted(PUBTYPES)}, got '{f['pubtype']}'")
    if not re.fullmatch(r"\d{4}", f["year"]):
        raise BibError(f"entry {key}: year must be four digits, got '{f['year']}'")

    links = []
    def add(kind, label, url):
        links.append({"kind": kind, "label": label, "url": url})
    if f.get("pdf"):
        add("pdf", "PDF", f["pdf"])
    if f.get("doi"):
        add("doi", "DOI " + f["doi"], "https://doi.org/" + f["doi"])
    if f.get("handle"):
        add("doi", "Handle", f["handle"])
    if f.get("arxiv"):
        add("arxiv", "arXiv", "https://arxiv.org/abs/" + f["arxiv"])
    repos = split_list(f.get("code", ""))
    for url in repos:
        add("code", "Code" if len(repos) == 1 else "Code · " + url.rstrip("/").rsplit("/", 1)[-1], url)
    for kind, label in (("slides", "Slides"), ("poster", "Poster"),
                        ("video", "Video"), ("website", "Website")):
        if f.get(kind):
            add(kind, label, f[kind])

    rec = {
        "key": key,
        "type": f["pubtype"],
        "year": f["year"],
        "order": order,
        "title": f["title"],
        "authors": split_authors(raw["author"]),
        "venue": venue_line(e["type"], f),
        "short": venue_short(e["type"], f),
        "links": links,
        "bibtex": export_bibtex(e),
    }
    if not rec["short"]:
        raise BibError(f"entry {key}: no acronym in parentheses at the end of the venue; add venueshort")
    rec["link"] = (links[0]["url"] if links and links[0]["kind"] in ("pdf", "doi", "arxiv") else "")
    if f.get("selected", "").strip().lower() == "true":
        rec["selected"] = True
    for opt in ("award", "note", "status"):
        if f.get(opt):
            rec[opt] = f[opt]
    return rec


def main():
    try:
        entries = parse_bib(BIB.read_text(encoding="utf-8"))
        keys = [e["key"] for e in entries]
        dupes = sorted({k for k in keys if keys.count(k) > 1})
        if dupes:
            raise BibError(f"duplicate keys: {', '.join(dupes)}")
        visible = [e for e in entries if e["fields"].get("hidden", "").strip().lower() != "true"]
        records = [to_record(e, i) for i, e in enumerate(visible)]
    except BibError as err:
        sys.exit(f"{BIB.relative_to(ROOT)}: {err}")

    # newest year first; within a year, keep the order of the .bib file
    records.sort(key=lambda r: (-int(r["year"]), r["order"]))
    for r in records:
        del r["order"]

    out = json.dumps(records, ensure_ascii=False, indent=2) + "\n"
    if OUT.exists() and OUT.read_text(encoding="utf-8") == out:
        print(f"{OUT.relative_to(ROOT)} is up to date ({len(records)} publications)")
        return
    OUT.write_text(out, encoding="utf-8")
    hidden = len(entries) - len(visible)
    print(f"wrote {OUT.relative_to(ROOT)}: {len(records)} publications"
          + (f" ({hidden} hidden)" if hidden else ""))


if __name__ == "__main__":
    main()
