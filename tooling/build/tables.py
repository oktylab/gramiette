# Makes src/data/foods/<table>-<version>.json.gz from the publisher's own download (docs/guides/data.md has the addresses):
#   python3 -I tooling/build/tables.py <swiss|tfda|bls|norway|sweden> <folder with the download> <out file>
# One row per food: its number, its names, its group, portions in grams, and the values as text by the table's own
# column name. "traces" and "<0.5" stay words and "~3" is the publisher's estimate; src/clients/foodTables reads them.
import csv, gzip, json, re, sys, zipfile
import xml.etree.ElementTree as ET
from pathlib import Path

NS = '{http://schemas.openxmlformats.org/spreadsheetml/2006/main}'
REL = '{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id'


def sheets(file):
    """Every sheet of an .xlsx file as (name, rows), without a library."""
    book = zipfile.ZipFile(file)
    strings = []
    for _, el in ET.iterparse(book.open('xl/sharedStrings.xml')):
        if el.tag == NS + 'si':
            strings.append(''.join(t.text or '' for t in el.iter(NS + 't')))
            el.clear()
    target = {r.get('Id'): r.get('Target') for r in ET.fromstring(book.read('xl/_rels/workbook.xml.rels'))}

    def rows(path):
        for _, el in ET.iterparse(book.open(path)):
            if el.tag != NS + 'row':
                continue
            cells = {}
            for c in el.iter(NS + 'c'):
                column = 0
                for letter in re.match(r'[A-Z]+', c.get('r')).group(0):
                    column = column * 26 + ord(letter) - 64
                v = c.find(NS + 'v')
                if c.get('t') == 's' and v is not None:
                    cells[column - 1] = strings[int(v.text)]
                elif c.get('t') == 'inlineStr':
                    cells[column - 1] = ''.join(t.text or '' for t in c.iter(NS + 't'))
                elif v is not None:
                    cells[column - 1] = v.text
            el.clear()
            yield [(cells.get(i) or '').strip() for i in range(max(cells, default=-1) + 1)]

    for s in ET.fromstring(book.read('xl/workbook.xml')).find(NS + 'sheets'):
        path = target[s.get(REL)].lstrip('/')
        yield s.get('name'), rows(path if path.startswith('xl/') else 'xl/' + path)


def number(text):
    """A number as short text (a spreadsheet stores 74.1 as 74.099999999999994), None for anything else."""
    try:
        n = float(text)
    except (TypeError, ValueError):
        return None
    return None if n < 0 or n != n else f'{n:.7g}'


def table(rows, first):
    """The rows below the one whose first cell is `first`, as (header, row)."""
    header = None
    for r in rows:
        if r and r[0] == first:
            header = r
        elif header and r and r[0]:
            yield header, r + [''] * (len(header) - len(r))


def swiss(folder):
    names = {}
    for lang, file in (('fr', 'fr.xlsx'), ('de', 'de.xlsx')):
        for i, (_, rows) in enumerate(sheets(folder / file)):
            if i > 1:
                break
            for _, r in table(rows, 'ID'):
                names[(i, r[0], lang)] = (r[3], [s.strip() for s in re.split('[;,]', r[4]) if s.strip()])
    for i, (_, rows) in enumerate(sheets(folder / 'en.xlsx')):
        if i > 1:
            break
        for h, r in table(rows, 'ID'):
            values = {}
            for c in range(8, len(h) - 1, 3):
                column, v = re.sub(r'\s*\([^()]*g\)$|\s*\(k(J|cal)\)$', '', h[c]), r[c]
                n = number(v)
                if n is not None:
                    values[column] = ('~' if r[c + 1] == 'Estimation' else '') + n
                elif v == 'tr.':
                    values[column] = 'traces'
                elif v.startswith('<'):
                    values[column] = '<' + v[1:].strip()
            fr, de = names.get((i, r[0], 'fr'), ('', [])), names.get((i, r[0], 'de'), ('', []))
            yield {'id': 'gb'[i] + r[0], 'en': r[3], 'fr': fr[0], 'de': de[0], 'also': [s.strip() for s in re.split('[;,]', r[4]) if s.strip()] + fr[1] + de[1], 'group': r[5].split('/')[0], 'density': number(r[6]), 'values': values}


def bls(folder):
    file = next(folder.rglob('BLS_4_0_Daten_*_DE.xlsx'))
    _, rows = next(sheets(file))
    for h, r in table(rows, 'BLS Code'):
        values = {}
        for c in range(3, len(h) - 1, 3):
            column, v = h[c].split(' ')[0], r[c]
            n = number(v)
            if n is not None:
                values[column] = n
            elif v == 'TR':
                values[column] = 'traces'
            elif v.startswith('<'):
                values[column] = '<' + v[1:].strip()
        yield {'id': r[0], 'en': r[2], 'de': r[1], 'values': values}


def norway(folder):
    read = lambda name: json.loads((folder / name).read_text())
    groups = {g['foodGroupId']: g for g in read('food-groups-en.json')['foodGroups']}
    local = {f['foodId']: f['foodName'] for f in read('foods-nb.json')['foods']}
    for f in read('foods-en.json')['foods']:
        group = groups.get(f['foodGroupId'], {})
        while group.get('parentId') in groups:
            group = groups[group['parentId']]
        values = {c['nutrientId']: number(c['quantity']) for c in f['constituents'] if 'quantity' in c}
        values['kcal'] = number(f['calories']['quantity'])
        portions = [[p['portionName'], p['quantity']] for p in f['portions'] if p['unit'] == 'g' and p['quantity'] > 0]
        yield {'id': f['foodId'], 'en': f['foodName'], 'nb': local.get(f['foodId'], ''), 'group': group.get('name'), 'portions': portions, 'link': f['uri'], 'values': values}


def sweden(folder):
    """foods-en.json, foods-sv.json and values/<number>.json: the answers of the agency's API, one file per food."""
    read = lambda name: json.loads((folder / name).read_text())
    local = {f['nummer']: f['namn'] for f in read('foods-sv.json')['livsmedel']}
    for f in read('foods-en.json')['livsmedel']:
        values = {}
        for v in read(f"values/{f['nummer']}.json"):
            n = number(v['varde']) if v.get('varde') is not None and v.get('viktGram') == 100 else None
            if n is None:
                continue
            column = 'kcal' if v['enhet'] == 'kcal' else 'kJ' if v['enhet'] == 'kJ' else v['euroFIRkod']
            below = v.get('vardetypkod') == 'BL'
            values[column] = 'traces' if v.get('vardetypkod') == 'TR' else '<' + n if below else n
        yield {'id': str(f['nummer']), 'en': f['namn'], 'sv': local.get(f['nummer'], ''), 'values': values}


STATE = re.compile(r'\b(raw|cooked|boiled|fried|steamed|baked|roasted|grilled|stewed|dried|frozen|canned)\b', re.I)
GROUPS = {'魚貝類': 'Fish and seafood', '加工調理食品及其他類': 'Prepared foods', '蔬菜類': 'Vegetables', '水果類': 'Fruit', '肉類': 'Meat', '調味料及香辛料類': 'Seasonings and spices', '糕餅點心類': 'Pastry and snacks', '穀物類': 'Cereals', '乳品類': 'Dairy', '飲料類': 'Beverages', '蛋類': 'Eggs', '菇類': 'Mushrooms', '澱粉類': 'Starches', '豆類': 'Legumes', '油脂類': 'Oils and fats', '堅果及種子類': 'Nuts and seeds', '藻類': 'Algae', '糖類': 'Sugars'}


def tfda(folder):
    """A row per food and component. A food without an English name is left out: nobody could find or read it here."""
    foods = {}
    with open(next(folder.rglob('20_2.csv')), encoding='utf-8-sig', newline='') as file:
        for r in csv.DictReader(file):
            food = foods.setdefault(r['整合編號'], {'row': r, 'values': {}})
            n = number(r['每100克含量'])
            if n is not None:
                food['values'][r['分析項']] = n
    for key, food in foods.items():
        r = food['row']
        names = [' '.join(n.split()) for n in r['樣品英文名稱'].split(';') if n.strip()]
        if not names:
            continue
        # the sample's description says raw or cooked where the name does not
        state = re.search(r'樣品狀態:\s*([^;,]+)', r['內容物描述'])
        if state and not STATE.search(names[0]):
            names[0] += ', raw' if state[1].startswith('生') else ', cooked' if state[1].startswith('熟') else ''
        yield {'id': key, 'en': names[0][0].upper() + names[0][1:], 'also': names[1:], 'group': GROUPS.get(r['食品分類']), 'values': food['values']}


# the columns src/clients/foodTables reads: the others are left out of the file
KEEP = {
    'swiss': 'Energy, kilocalories|Energy, kilojoules|Fat, total|Fatty acids, saturated|Fatty acids, monounsaturated|Fatty acids, polyunsaturated|Alpha-linolenic acid|Eicosapentaenoic acid EPA|Docosahexaenoic acid (DHA)|Cholesterol|Carbohydrates, available|Sugars|Starch|Dietary fibres|Protein|Alcohol|Water|Vitamin A activity, RAE|Vitamin B1 (thiamine)|Vitamin B2 (riboflavin)|Vitamin B6 (pyridoxine)|Vitamin B12 (cobalamin)|Niacin|Folate|Pantothenic acid|Vitamin C (ascorbic acid)|Vitamin D (calciferol)|Vitamin E (α-tocopherol)|Potassium (K)|Sodium (Na)|Calcium (Ca)|Magnesium (Mg)|Phosphorus (P)|Iron (Fe)|Iodide (I)|Zinc (Zn)|Selenium (Se)',
    'bls': 'ENERCC|WATER|PROT625|FAT|CHO|FIBT|ALC|VITAA|VITD|VITE|VITK|THIA|RIBF|NIA|PANTAC|VITB6|BIOT|FOL|VITB12|VITC|NA|K|CA|MG|P|FE|ZN|ID|CU|MN|SUGAR|STARCH|FASAT|FAMS|FAPU|F18:3CN3|F20:5CN3|F22:6CN3|CHORL',
    'norway': 'kcal|Vann|Fett|Mettet|Trans|Enumet|Flerum|C18:3n-3AlfaLinolensyre|C20:5n-3Eikosapentaensyre|C22:6n-3Dokosaheksaensyre|Kolest|Karbo|Stivel|Mono+Di|Fiber|Protein|Alko|Vit A|Vit D|Vit E|Vit B1|Vit B2|Niacin|Vit B6|Folat|Vit B12|Vit C|Ca|Fe|Na|K|Mg|Zn|Se|Cu|P|I',
    'sweden': 'kcal|WATER|FAT|FASAT|FAMS|FAPU|F18:3|F20:5|F22:6|CHORL|CHO|SUGAR|FIBT|PROT|ALC|VITA|VITD|VITE|THIACLHCL|RIBF|NIA|VITB6|FOL|VITB12|VITC|CA|FE|NA|K|MG|ZN|SE|P|ID',
    'tfda': '修正熱量|熱量|粗蛋白|粗脂肪|總碳水化合物|膳食纖維|糖質總量|飽和脂肪|脂肪酸M總量|脂肪酸P總量|反式脂肪|次亞麻油酸(18:3)|廿碳五烯酸(20:5)|廿二碳六烯酸(22:6)|膽固醇|鈉|鉀|鈣|鎂|磷|鐵|鋅|銅|錳|視網醇當量(RE)|維生素B1|維生素B2|菸鹼素|維生素B6|葉酸|維生素B12|維生素C|維生素D總量(ug)|α-維生素E當量(α-TE)|維生素K1|維生素K2(MK-4)|維生素K2(MK-7)|水分|酒精含量',
}
READ = {'swiss': swiss, 'bls': bls, 'norway': norway, 'sweden': sweden, 'tfda': tfda}


def main(name, folder, out):
    keep, foods, seen = set(KEEP[name].split('|')), [], set()
    for f in READ[name](folder):
        seen |= f['values'].keys()
        f['values'] = {k: v for k, v in f['values'].items() if k in keep and v is not None}
        foods.append({k: v for k, v in f.items() if v})
        if len(foods) % 1000 == 0:
            print(len(foods), 'foods read', flush=True)
    if keep - seen:
        raise SystemExit(f'these columns are not in the file any more: {sorted(keep - seen)}')
    out.write_bytes(gzip.compress(json.dumps(foods, ensure_ascii=False, separators=(',', ':')).encode(), 9, mtime=0))
    print(len(foods), 'foods,', sum(len(f.get('values', {})) for f in foods), 'values,', out.stat().st_size, 'bytes', flush=True)


main(sys.argv[1], Path(sys.argv[2]), Path(sys.argv[3]))
