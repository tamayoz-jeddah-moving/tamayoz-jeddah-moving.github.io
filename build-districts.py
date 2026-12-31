#!/usr/bin/env python3
"""Rebuild the Arabic districts menu on every Arabic page from districts.json.

The districts menu exists twice on each page: the desktop dropdown panel
(id="ddg2") and the mobile panel (id="mng2"). Both are generated from
districts.json so a new district can never land on some pages and not others.

Usage (from the repo root):
    python3 build-districts.py            # rewrite every *.html in this folder
    python3 build-districts.py --check    # report drift, change nothing

The script only replaces the inner content of those two panels. Everything
else in the file is left byte-for-byte as it was. A page whose own district is
in the list gets aria-current="page" on that link only.
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))
CONFIG = os.path.join(ROOT, "districts.json")

# Pages that are not Arabic content pages: no menu, or a retired stub.
SKIP = {"404.html", "tools.html", "naql-athath-jeddah.html"}


def load_districts():
    with open(CONFIG, encoding="utf-8") as fh:
        data = json.load(fh)
    districts = data["districts"]
    if not districts:
        raise SystemExit("districts.json has an empty list")
    return districts


def panel_html(districts, current, compact):
    sep = "" if compact else " "
    parts = []
    for d in districts:
        href, label = d["href"], d["label"]
        if href == current:
            parts.append('<a href="%s" aria-current="page">%s</a>' % (href, label))
        else:
            parts.append('<a href="%s">%s</a>' % (href, label))
    return sep.join(parts)


def panel_matches(inner, districts, current):
    """True when the panel already lists exactly these districts, in order,
    with aria-current only on the page's own district."""
    found = re.findall(r'<a href="([^"]+)"([^>]*)>([^<]*)</a>', inner)
    if len(found) != len(districts):
        return False
    for (href, attrs, label), d in zip(found, districts):
        if href != d["href"] or label.strip() != d["label"]:
            return False
        marked = 'aria-current="page"' in attrs
        if marked != (href == current):
            return False
    return True


def rewrite(path, districts, check_only):
    name = os.path.basename(path)
    with open(path, encoding="utf-8") as fh:
        html = fh.read()
    if 'id="ddg2"' not in html and 'id="mng2"' not in html:
        return "no-menu"
    before = html
    changed_panels = []
    for pid, compact in (("ddg2", True), ("mng2", False)):
        pattern = re.compile(r'(id="%s" hidden>)(.*?)(</div>)' % pid, re.S)
        match = pattern.search(html)
        if not match:
            changed_panels.append(pid + ":missing")
            continue
        if panel_matches(match.group(2), districts, name):
            continue
        new = pattern.sub(lambda m: m.group(1) + panel_html(districts, name, compact) + m.group(3), html, count=1)
        if new != html:
            changed_panels.append(pid)
        html = new
    if html == before:
        return "unchanged"
    if check_only:
        return "drift(" + ",".join(changed_panels) + ")"
    with open(path, "w", encoding="utf-8") as fh:
        fh.write(html)
    return "updated(" + ",".join(changed_panels) + ")"


def main():
    check_only = "--check" in sys.argv
    districts = load_districts()
    pages = sorted(f for f in os.listdir(ROOT) if f.endswith(".html") and f not in SKIP)
    results = {}
    for page in pages:
        results[page] = rewrite(os.path.join(ROOT, page), districts, check_only)
    for page, status in results.items():
        print("%-46s %s" % (page, status))
    counts = {}
    for status in results.values():
        key = status.split("(")[0]
        counts[key] = counts.get(key, 0) + 1
    print("\n%d pages, %d districts: %s" % (len(pages), len(districts), counts))


if __name__ == "__main__":
    main()
