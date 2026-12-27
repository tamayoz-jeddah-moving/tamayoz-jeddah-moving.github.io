#!/usr/bin/env python3
"""Add TikTok to the footer social row and the LocalBusiness sameAs list.

Ahmed asked (2026-12-27) for a TikTok icon beside Instagram, YouTube and
Pinterest on sukoonmovers.com, styled like the others and pointing at
https://www.tiktok.com/@sukoonmovers.

Run from the repo root:  python3 scripts/add-tiktok.py
Idempotent: a page that already has the link is left alone.
"""
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = 'https://www.tiktok.com/@sukoonmovers'
ICON = ('<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="currentColor">'
        '<path d="M12.53.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 '
        '4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 '
        '1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37'
        '-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 '
        '2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 '
        '1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03'
        '-.01-8.05.02-12.07z"/></svg>')


def li(label):
    return ('<li><a href="%s" target="_blank" rel="noopener"><span class="ic" style="--sc:#010101">%s</span>'
            '<span>%s</span></a></li>' % (URL, ICON, label))


def main():
    pages = changed = 0
    for path in sorted(ROOT.rglob('*.html')):
        if '.git' in path.as_posix():
            continue
        s = path.read_text(encoding='utf-8')
        orig = s
        m = re.search(r'<ul class="fsoc"[^>]*>.*?</ul>', s, re.S)
        if m:
            pages += 1
            row = m.group(0)
            if 'tiktok.com/@sukoonmovers' not in row:
                lang = re.search(r'<html[^>]*lang="([a-z]{2})"', s)
                label = 'TikTok' if lang and lang.group(1) == 'en' else 'تيك توك سكون'
                row_new = row[:row.rindex('</ul>')] + li(label) + '</ul>'
                s = s[:m.start()] + row_new + s[m.end():]
        # sameAs
        def add_same(mo):
            inner = mo.group(1)
            if 'tiktok.com/@sukoonmovers' in inner:
                return mo.group(0)
            return '"sameAs":[' + inner + ',"%s"]' % URL
        s = re.sub(r'"sameAs":\[([^\]]*)\]', add_same, s)
        if s != orig:
            path.write_text(s, encoding='utf-8')
            changed += 1
    print('pages with a social row: %d, files changed: %d' % (pages, changed))
    return 0


if __name__ == '__main__':
    sys.exit(main())
