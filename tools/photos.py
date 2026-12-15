"""按 tools/picks.json 从 Wikimedia Commons 下载照片，缩小后写进 img/，并把照片清单写进 index.html。

用法：python3 tools/photos.py            # 只下载还没有的照片，然后更新 index.html
     python3 tools/photos.py --refresh  # 重新下载全部

picks.json 每条：{"id": "f01", "sp": "fennec", "file": "File:....jpg", "tags": [...], "cap": "说明"}
大图长边 1280 px，缩略图 400×400（居中裁成正方形）。不保留 EXIF。
"""
import io, json, os, re, sys, time, html, urllib.parse, urllib.request
from PIL import Image, ImageOps

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UA = 'fox-album-builder/1.0 (personal static site)'
API = 'https://commons.wikimedia.org/w/api.php'
LONG, THUMB = 1280, 400


def fetch(url, binary=False):
    for i in range(7):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': UA})
            with urllib.request.urlopen(req, timeout=60) as r:
                data = r.read()
                return data if binary else json.loads(data)
        except Exception as e:
            print('  重试', i, e, file=sys.stderr)
            time.sleep(5 * 2 ** i)
    raise RuntimeError('下载失败：' + url)


def strip(s):
    return html.unescape(re.sub(r'<[^>]+>', '', s or '')).strip()


def meta(titles):
    out = {}
    for i in range(0, len(titles), 40):
        q = urllib.parse.urlencode({'action': 'query', 'format': 'json', 'formatversion': 2, 'titles': '|'.join(titles[i:i + 40]),
                                    'prop': 'imageinfo', 'iiprop': 'url|size|extmetadata', 'iiurlwidth': LONG})
        for p in fetch(API + '?' + q)['query']['pages']:
            ii = p['imageinfo'][0]
            em = ii.get('extmetadata', {})
            out[p['title']] = {'thumb': ii['thumburl'], 'page': ii['descriptionurl'],
                               'a': strip(em.get('Artist', {}).get('value')) or '未署名',
                               'l': strip(em.get('LicenseShortName', {}).get('value'))}
        time.sleep(1)
    return out


def main():
    refresh = '--refresh' in sys.argv
    picks = json.load(open(os.path.join(ROOT, 'tools', 'picks.json')))
    os.makedirs(os.path.join(ROOT, 'img', 't'), exist_ok=True)
    info = meta([p['file'] for p in picks])
    photos = []
    for n, p in enumerate(picks, 1):
        m = info[p['file']]
        big = os.path.join(ROOT, 'img', p['id'] + '.jpg')
        small = os.path.join(ROOT, 'img', 't', p['id'] + '.jpg')
        if refresh or not (os.path.exists(big) and os.path.exists(small)):
            print(f'{n}/{len(picks)} 下载 {p["id"]} {p["file"][5:60]}')
            im = ImageOps.exif_transpose(Image.open(io.BytesIO(fetch(m['thumb'], True)))).convert('RGB')
            im.thumbnail((LONG, LONG), Image.LANCZOS)
            im.save(big, 'JPEG', quality=80, optimize=True, progressive=True)
            s = min(im.size)
            sq = im.crop(((im.width - s) // 2, (im.height - s) // 2, (im.width - s) // 2 + s, (im.height - s) // 2 + s))
            sq.resize((THUMB, THUMB), Image.LANCZOS).save(small, 'JPEG', quality=76, optimize=True, progressive=True)
            time.sleep(1.2)
        w, h = Image.open(big).size
        photos.append({'id': p['id'], 'sp': p['sp'], 'tags': p['tags'], 'cap': p['cap'], 'w': w, 'h': h,
                       'a': m['a'], 'l': m['l'], 'u': m['page']})
    mb = sum(os.path.getsize(os.path.join(ROOT, 'img', p['id'] + '.jpg')) + os.path.getsize(os.path.join(ROOT, 'img', 't', p['id'] + '.jpg')) for p in photos) / 1e6
    json.dump(photos, open(os.path.join(ROOT, 'photos.json'), 'w'), ensure_ascii=False, indent=0)
    idx = os.path.join(ROOT, 'index.html')
    src = open(idx, encoding='utf-8').read()
    src = re.sub(r'const PHOTOS = .*?;\n', lambda _: 'const PHOTOS = ' + json.dumps(photos, ensure_ascii=False, separators=(',', ':')) + ';\n', src, count=1)
    src = re.sub(r'const IMG_MB = .*?;\n', lambda _: f'const IMG_MB = {round(mb)};\n', src, count=1)
    open(idx, 'w', encoding='utf-8').write(src)
    print('照片', len(photos), '张，共', round(mb, 1), 'MB；已写入 index.html')


if __name__ == '__main__':
    main()
