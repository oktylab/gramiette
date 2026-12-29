# Makes src/data/foods/ciqual-<date>.json.gz from the XML files of the CIQUAL table (docs/guides/data.md has the
# address): python3 -I tooling/build/ciqual.py <folder with alim_, alim_grp_, const_ and compo_ files> <out file>
# Values stay as the table writes them ("traces", "< 0.5"); src/clients/foodTables/ciqual.ts reads them.
import gzip, html, json, re, sys
from pathlib import Path

KEEP = '328 25000 31000 32000 33110 34100 40000 40302 40303 40304 41833 42053 42263 75100 10110 10190 10200 10120 10150 10260 10300 10290 10251 10340 10530 51104 52100 53100 71010 54101 54104 55100 56100 56200 56310 56400 56500 56600 56700 56702 400 60000'.split()
folder, out = Path(sys.argv[1]), Path(sys.argv[2])


def records(kind, tag):
    file = next(f for f in folder.glob(f'{kind}_2*.xml'))
    print('reading', file.name, flush=True)
    for body in re.findall(rf'<{tag}>(.*?)</{tag}>', file.read_text(encoding='utf-8-sig'), re.S):
        yield {k: html.unescape(v).strip() for k, v in re.findall(r'<(\w+)>(.*?)</\1>', body, re.S)}


# the finer group: "fruits, vegetables, legumes and nuts" is four things to a person
groups = {}
for r in records('alim_grp', 'ALIM_GRP'):
    groups[r['alim_grp_code'], r['alim_ssgrp_code']] = r['alim_grp_nom_eng'] if r['alim_ssgrp_nom_eng'] in ('', '-') else r['alim_ssgrp_nom_eng']
foods = {}
for r in records('alim', 'ALIM'):
    foods[r['alim_code']] = {'code': r['alim_code'], 'fr': ' '.join(r['alim_nom_fr'].split()), 'en': ' '.join(r['alim_nom_eng'].split()), 'group': groups.get((r['alim_grp_code'], r['alim_ssgrp_code'])), 'values': {}}
for r in records('compo', 'COMPO'):
    if r['const_code'] in KEEP and r['teneur'] != '-':
        foods[r['alim_code']]['values'][r['const_code']] = r['teneur'].replace(',', '.')
data = json.dumps(list(foods.values()), ensure_ascii=False, separators=(',', ':')).encode()
out.write_bytes(gzip.compress(data, 9, mtime=0))
print(len(foods), 'foods,', sum(len(f['values']) for f in foods.values()), 'values,', out.stat().st_size, 'bytes', flush=True)
