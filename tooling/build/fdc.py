# Makes src/data/foods/usda-<set>-<version>.json.gz from a JSON download of USDA FoodData Central, which is far too large for
# this repository: python3 -I tooling/build/fdc.py <the .json file> <out file>. The records keep the USDA's own shape, with
# only the fields src/clients/foodTables/usda.ts reads.
import gzip, json, sys
from pathlib import Path

NUTRIENTS = {1008, 2048, 2047, 1062, 1003, 1005, 1050, 1004, 1085, 1079, 2000, 1063, 1009, 1258, 1292, 1293, 1257, 1404, 1278, 1272, 1253, 1093, 1092, 1087, 1090, 1091, 1089, 1095, 1098, 1101, 1103, 1100, 1106, 1165, 1166, 1167, 1170, 1175, 1176, 1190, 1177, 1178, 1162, 1114, 1109, 1185, 1051, 1018, 1057}
FIELDS = ('fdcId', 'ndbNumber', 'dataType', 'description', 'publicationDate')


def records(file):
    text, decoder = file.read_text(encoding='utf-8'), json.JSONDecoder()
    at = text.index('[') + 1
    while True:
        while text[at] in ' \r\n\t,':
            at += 1
        if text[at] == ']':
            return
        record, at = decoder.raw_decode(text, at)
        yield record


foods = []
for f in records(Path(sys.argv[1])):
    small = {k: f[k] for k in FIELDS if f.get(k) is not None}
    if f.get('foodCategory'):
        small['foodCategory'] = {'description': f['foodCategory']['description']}
    small['foodNutrients'] = [{'nutrient': {'id': n['nutrient']['id'], 'unitName': n['nutrient']['unitName']}, 'amount': n['amount']} for n in f['foodNutrients'] if n.get('nutrient', {}).get('id') in NUTRIENTS and 'amount' in n]
    small['foodPortions'] = [{**{k: p[k] for k in ('id', 'amount', 'value', 'modifier', 'portionDescription', 'gramWeight') if p.get(k) not in (None, '')}, 'measureUnit': {'name': (p.get('measureUnit') or {}).get('name')}} for p in f.get('foodPortions', [])]
    foods.append(small)
    if len(foods) % 1000 == 0:
        print(len(foods), 'foods read', flush=True)
out = Path(sys.argv[2])
out.write_bytes(gzip.compress(json.dumps(foods, ensure_ascii=False, separators=(',', ':')).encode(), 9, mtime=0))
print(len(foods), 'foods,', out.stat().st_size, 'bytes', flush=True)
