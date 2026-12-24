"""Check the local search artifacts. With --live compare them to the production bytes."""
from concurrent.futures import ThreadPoolExecutor
from datetime import date
from hashlib import sha256
from pathlib import Path
from urllib.parse import urlparse
from urllib.robotparser import RobotFileParser
import json,re,subprocess,sys,time,xml.etree.ElementTree as ET

root=Path(__file__).resolve().parents[1]/'dist'
base='https://renatsound.github.io/'
def read(path):
    return (root/path).read_text()
def local(url):
    assert url.startswith(base),url
    path=url[len(base):]
    return path+'index.html' if not path or path.endswith('/') else path

sitemap=ET.parse(root/'sitemap.xml')
pages={e.findtext('{*}loc'):e.findtext('{*}lastmod') for e in sitemap.getroot()}
assert len(pages)==len(sitemap.getroot())==len(list(root.rglob('index.html')))
assert all(date.fromisoformat(d)<=date.today() for d in pages.values())
files=['sitemap.xml','robots.txt','llms.txt','catalog.json']
for filename in ['google604e4b81a894ee98.html', 'yandex_d8b1f9706ccdb8b3.html', 'BingSiteAuth.xml']:
    assert (root/filename).is_file(), filename
    files.append(filename)
files.extend(p.name for p in root.glob('?'*32+'.txt'))
assert 'Verification: d8b1f9706ccdb8b3' in read('yandex_d8b1f9706ccdb8b3.html')
assert ET.parse(root/'BingSiteAuth.xml').findtext('user')=='23990683F49A19D585E78F9746A15CDB'
bot=RobotFileParser()
bot.parse(read('robots.txt').splitlines())
assert bot.site_maps()==[base+'sitemap.xml']
agents=['Googlebot','bingbot','YandexBot','OAI-SearchBot','ChatGPT-User','Claude-SearchBot','PerplexityBot']
catalog=json.loads(read('catalog.json'))['recordings']
records={item['url']: item for item in catalog}
assert len(records)==len(catalog)
tracks=json.loads(read('tracks.js').split(' = ',1)[1].split(';\n')[0])
count=clips=feeds=0
for page in pages:
    path=local(page)
    md=local(page+'index.md')
    files.extend([path,md])
    html=read(path)
    text=read(md)
    assert 'undefined' not in html+text and page in text and f'href="{page}index.md"' in html
    assert f'rel="canonical" href="{page}"' in html and 'content="index,follow' in html
    data=json.loads(re.search(r'<script type="application/ld\+json">(.+?)</script>',html)[1])
    site,meta,editor,speaker=data['@graph']
    assert meta['url']==page and editor['name']=='Alexrenat' and editor['sameAs'][0]=='https://t.me/alexrenat'
    lang=meta['inLanguage']
    if page.startswith(base+'en/lectures/'):
        assert lang=='en' and meta['@type'] in ('CollectionPage','Article')
        assert '<audio' not in html and 'tracks.js' not in html
        if meta['@type']=='Article':
            assert meta['isBasedOn'].startswith('https://aajonus.net/')
            assert html.count('class="speech"')==text.count(page+'#p')>4
        continue
    if page not in records:
        feeds+=1
        path=local(page+'feed.xml')
        files.append(path)
        feed=ET.parse(root/path)
        assert feed.findtext('channel/language')==lang
        items=feed.findall('channel/item')
        assert len(items)==len(tracks)
        for item in items:
            r=records[item.findtext('link')]
            enclosure=item.find('enclosure')
            assert r['language']==lang and enclosure.get('url')==r['audio']['url']
            assert int(enclosure.get('length'))==(root/local(enclosure.get('url'))).stat().st_size
        continue
    rec=records[page]
    assert rec['markdown'] in read('llms.txt') and rec['language']==lang
    media=meta['mainEntity']
    assert media['contentUrl']==rec['audio']['url'] and media['inLanguage']==rec['audio']['language']
    assert len(rec['chapters'])==len(media['hasPart'])==4
    track=f"{rec['workshop']:02}"
    for i,line in enumerate(tracks[track]):
        marker=f'{track}/{lang}/p{i}'
        assert f'id="{marker}"' in html and f'({page}#{marker})' in text
        count+=1
    end=0
    for ch,part in zip(rec['chapters'],media['hasPart']):
        idx=int(ch['url'].split('/p')[-1])
        assert ch['url'].startswith(page+'#') and ch['url']==part['url'] and part['name']==ch['name']
        assert end==ch['startOffset']==tracks[track][idx][lang][0]
        end=ch['endOffset']
        assert end>ch['startOffset']
        clips+=1
    assert abs(float(media['duration'][2:-1])-end)<=.51
assert len(records)==len(tracks)*feeds
archive = base+'en/lectures/'
entries = json.loads(read('en/lectures/catalog.json'))
assert {r['url'] for r in entries} == {p for p in pages if p.startswith(archive) and p!=archive}
assert len(entries)==len(set(r['date'] for r in entries))==139
assert len(set(r['source'] for r in entries)) == len(entries)
assert read('en/lectures/index.html').count('<li data-kind=')==len(entries)
for number,day in [(54,'2013-06-22'),(1,'1998-06-27')]:
    assert f'Workshop №{number}<' in read(f'en/lectures/{day}/index.html')
    assert f'en/lectures/{day}/' in read(f'aajonus-vonderplanitz/seminar-{number}/index.html')
for agent in agents:
    assert all(bot.can_fetch(agent,link) for link in list(pages)+[base+f for f in files])
print(f'{len(pages)} pages, {feeds} feeds, {len(records)} previews, {clips} chapters, {count} phrases. Robots OK for {len(agents)} agents.',flush=True)
if '--live' in sys.argv:
    def verify(path):
        url=base+(path[:-10] if path.endswith('index.html') else path)
        expected=(root/path).read_bytes()
        for attempt in range(5):
            # Also check the regular public URL, which may have a cached version after deployment.
            target=url if not attempt else url+'?v='+sha256(expected).hexdigest()[:10]
            r=subprocess.run(['curl','-fsS','--max-time','15','--compressed','-w','\n%{http_code}',target],capture_output=True)
            data,_,status=r.stdout.rpartition(b'\n')
            if not r.returncode and status==b'200' and data==expected:return
            time.sleep(2+attempt)
        raise RuntimeError(f'{url} HTTP {status}, length {len(data)}, expected {len(expected)}')
    with ThreadPoolExecutor(6) as pool:list(pool.map(verify,files))
    print(f'{len(files)} production files matched.')
