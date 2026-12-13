#!/usr/bin/env python3
"""Collect public publication metadata only; never copy or store a PDF."""
import json
import re
from datetime import datetime
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit
from urllib.request import Request, urlopen

SOURCE = 'https://dvarmalchus.com/Download.aspx'
PDF_PATH = re.compile(r'/Download/[0-9A-Fa-f-]{36}\.pdf\Z')


class Table(HTMLParser):
    def __init__(self):
        super().__init__()
        self.rows, self.row, self.link, self.cell = [], None, None, None

    def handle_starttag(self, tag, attrs):
        if tag == 'tr':
            self.row, self.link = [], None
        elif tag == 'td' and self.row is not None:
            self.cell = []
        elif tag == 'a' and self.cell is not None:
            href = urljoin(SOURCE, dict(attrs).get('href', ''))
            url = urlsplit(href)
            if url.scheme == 'https' and url.netloc == 'dvarmalchus.com' and PDF_PATH.fullmatch(url.path):
                self.link = href

    def handle_data(self, data):
        if self.cell is not None:
            self.cell.append(data)

    def handle_endtag(self, tag):
        if tag == 'td' and self.cell is not None:
            self.row.append(' '.join(''.join(self.cell).split()))
            self.cell = None
        elif tag == 'tr' and self.row is not None:
            if self.link and len(self.row) == 2:
                title, date = self.row
                try:
                    start = datetime.strptime(date, '%B %d, %Y').date()
                except ValueError:
                    pass
                else:
                    if start.weekday() == 6 and re.search(r'[א-ת]', title) and 3 <= len(title) <= 100:
                        self.rows.append(dict(start=start.isoformat(), title=title, url=self.link))
            self.row, self.link = None, None


def extract(html):
    table = Table()
    table.feed(html)
    if not table.rows:
        raise ValueError('No dated booklet PDF links found; existing catalog preserved')
    if len({row['start'] for row in table.rows}) != len(table.rows):
        raise ValueError('Ambiguous issue dates; existing catalog preserved')
    return table.rows


def main():
    import sys
    snapshot = Path(__file__).resolve().parent.parent / 'dvar-weekly.json'
    old = json.loads(snapshot.read_text(encoding='utf-8')) if snapshot.is_file() else {'issues': []}
    rows = {row['start']: row for row in old['issues']}
    if len(sys.argv) == 2:
        html = Path(sys.argv[1]).read_text(encoding='utf-8')
    else:
        req = Request(SOURCE, headers={'User-Agent': 'LimudYomi-WeeklyLink/1.0'})
        with urlopen(req, timeout=30) as response:
            html = response.read(2_000_000).decode('utf-8-sig')
    for row in extract(html):
        rows[row['start']] = row
    latest = sorted(rows.values(), key=lambda row: row['start'])[-26:]
    snapshot.write_text(json.dumps({'source': SOURCE, 'issues': latest}, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')


if __name__ == '__main__':
    main()
