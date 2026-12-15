"""Shared-source, rendered-link and content-preservation contracts."""
import json,re,subprocess,unittest,hashlib,os
from pathlib import Path
CONTRACT=json.loads((Path(__file__).resolve().parents[1]/"_qa/site-contract.json").read_text(encoding="utf8"))
SITE=Path(os.environ.get("KGL_SITE_DIR",str(Path(__file__).resolve().parents[1]/"_site")))
def normalized(s):
    s=re.sub(r"^---\n[\s\S]*?\n---\n","",s)
    s=re.sub(r'\{% include header.html part="head" %\}|<!-- header:head:start -->[\s\S]*?<!-- header:head:end -->',"HEADER_HEAD",s)
    s=re.sub(r"\{% include header.html %\}|<!-- shared:header:start -->[\s\S]*?<!-- shared:header:end -->","HEADER_BODY",s)
    return re.sub(r"\n+","\n",s).strip()
from html.parser import HTMLParser
from header import ROOT,FRONT,HEAD_INCLUDE,HEADER_INCLUDE,HEADER,without_header,pages,update
from seasonal_hero import hero,homepage_hero,without_hero,without_homepage_hero,replace_hero,replace_homepage_hero
from homepage_og import upgrade_homepage_metadata

class Links(HTMLParser):
    def __init__(self,source):super().__init__();self.links=[];self.feed(source)
    def handle_starttag(self,t,a):
        a=dict(a)
        if t=='a':self.links.append(a.get('href'))

class HeaderTests(unittest.TestCase):
    def test_every_source_uses_one_include_and_no_copied_header(self):
        self.assertEqual(len(pages()),len(CONTRACT["pages"]))
        for path in pages():
            s=(ROOT/path).read_text(encoding='utf8')
            self.assertTrue(s.startswith(FRONT));self.assertEqual(s.count(HEAD_INCLUDE),1);self.assertEqual(s.count(HEADER_INCLUDE),1)
            self.assertNotIn('<header',s);self.assertNotIn('data-seasonal-logo',s)
        self.assertEqual(update(check=True)['changed'],[])
    def test_rendered_navigation_and_all_existing_links(self):
        rows=json.loads((ROOT/'_data/bilingual-pages.json').read_text(encoding='utf8'))
        for row in rows:
            for lang,prefix in [('en',''),('fr','fr/')]:
                path=prefix+row['file'];s=(SITE/path).read_text(encoding='utf8');header=HEADER.search(s)[0]
                old_result=subprocess.run(['git','show','525617b7862105d329fa9160e9a8650f1a3a1ec0:'+path],cwd=ROOT,capture_output=True)
                old=old_result.stdout.decode('utf8') if old_result.returncode==0 else None
                with self.subTest(path=path):
                    self.assertEqual(s.count('<header '),1);self.assertNotIn('{%',s);self.assertNotIn('{{',s)
                    if old: self.assertTrue(set(Links(HEADER.search(old)[0]).links)<=set(Links(header).links))
                    for model in CONTRACT['models']: self.assertIn(('/fr' if lang=='fr' else '')+model['path'],Links(header).links)
                    self.assertEqual(header.count('class="ninja-mega-category"'),5)
                    self.assertEqual(header.count('<picture data-seasonal-logo'),1)
                    switch=re.search(r'<!-- bilingual:switch:start -->(.*?)<!-- bilingual:switch:end -->',header,re.S)[1]
                    self.assertEqual(Links(switch).links,[row['en'],row['fr']])
                    self.assertEqual(normalized(s),normalized((ROOT/path).read_text(encoding='utf8')))

    def test_existing_hero_workflow_and_assets_are_unchanged(self):
        base='525617b7862105d329fa9160e9a8650f1a3a1ec0'
        for path,replace,mask in [('index.html',replace_homepage_hero,without_homepage_hero),('fr/index.html',replace_homepage_hero,without_homepage_hero),('ninja/index.html',replace_hero,without_hero),('fr/ninja/index.html',replace_hero,without_hero)]:
            source=(ROOT/path).read_text(encoding='utf8')
            for season in ('classic','christmas'):
                after=replace(source,season,'fr' if path.startswith('fr/') else 'en')
                self.assertEqual(mask(after),mask(source))
                self.assertIn(HEAD_INCLUDE,after);self.assertIn(HEADER_INCLUDE,after)
        for path,digest in CONTRACT['protectedFiles'].items():
            data=(ROOT/path).read_bytes()
            if path in CONTRACT['textProtectedFiles']: data=data.replace(b'\r\n',b'\n')
            self.assertEqual(hashlib.sha256(data).hexdigest(),digest,path)
        for path in ('scripts/seasonal_hero.py','scripts/seasonal_workflow.py'):
            self.assertEqual((ROOT/path).read_text(encoding='utf8'),subprocess.check_output(['git','show',CONTRACT['baselineSha']+':'+path],cwd=ROOT).decode('utf8').replace('\r\n','\n'))


if __name__=='__main__':unittest.main()
