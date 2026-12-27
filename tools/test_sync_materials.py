"""Offline regression tests; use only tiny synthetic repositories. No account or network."""
import hashlib, json, os, shutil, subprocess, sys, tempfile, unittest
from pathlib import Path
TOOL=Path(__file__).with_name('sync_materials.py')
def run(*args, cwd=None, ok=True):
    r=subprocess.run(args,cwd=cwd,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True)
    if ok and r.returncode: raise AssertionError(r.stdout)
    return r
def sha(data): return hashlib.sha256(data).hexdigest()
def digest(files): return sha(''.join(f'{k}\0{files[k]}\n' for k in sorted(files)).encode())
class SyncTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory();self.addCleanup(self.temp.cleanup)
        root=Path(self.temp.name);self.c=root/'model';self.p=root/'portal';self.c.mkdir();(self.p/'tools').mkdir(parents=True)
        shutil.copyfile(TOOL,self.p/'tools'/TOOL.name)
        self.lookup='school-russia/verified-sheet-lookup.mjs';self.page='school-russia/verified/school-world-workbook-2025-part1-01.mjs'
        self.paths=[self.lookup,self.page]
        for n in self.paths:
            for base in [self.c,self.p/'materials']:(base/n).parent.mkdir(parents=True,exist_ok=True)
        self.g('init','-q');self.g('config','user.name','Local fixture');self.g('config','user.email','fixture@example.invalid')
        self.g('remote','add','origin','https://github.com/rakovvv1988-bit/math-game.git')
        row=dict(volume='world-workbook-1',year=2025,isbn=None,page=1,tasks=[{'number':1}],hasRule=False,readingOnly=False)
        (self.c/self.lookup).write_text(' ['+json.dumps(row,separators=(',',':'))+',async version=>{}],\n')
        self.edition="/*printedPeterson2024*/['978-5-09-116257-8','978-5-09-116258-5','978-5-09-116259-2']"
        (self.c/'textbook-peterson.mjs').write_text(self.edition);(self.p/'materials/textbook-peterson.mjs').write_text(self.edition)
        for name in ('moro-catalog.html','grade3-catalog.html','moro-reference-data.json','moro-reference-data-p2.json','moro-reference.mjs','moro-leaf-15.mjs','moro-reference.css','portal.css','moro-coverage.js','peterson/components/provided-sheet-solutions.mjs','peterson/components/written-products.mjs','peterson/column-engine.mjs'):
            for base in [self.c,self.p/'materials']:(base/name).parent.mkdir(parents=True,exist_ok=True)
            (self.c/name).write_text('metadata');(self.p/'materials'/name).write_text('metadata')
        # Compact metadata fixture: no exact edition is falsely marked complete.
        meta=json.loads("{\"schema\":1,\"series\":\"moro\",\"grade\":3,\"workbookIndex\":{\"start\":3,\"end\":79,\"count\":77,\"exactEditionVerified\":false},\"editions\":{\"2025\":{\"text\":[{\"isbn\":\"978-5-09-119948-2\",\"bibliographicPages\":112,\"source\":\"catalogue\",\"readiness\":\"catalog-only\",\"verifiedPages\":[],\"exactEditionVerified\":false},{\"isbn\":\"978-5-09-119949-9\",\"bibliographicPages\":112,\"source\":\"library\",\"readiness\":\"catalog-only\",\"verifiedPages\":[],\"exactEditionVerified\":false}],\"work\":[{\"isbn\":\"978-5-09-120046-1\",\"bibliographicPages\":79,\"source\":\"library\",\"readiness\":\"catalog-only\",\"verifiedPages\":[],\"exactEditionVerified\":false},{\"isbn\":\"978-5-09-120047-8\",\"bibliographicPages\":80,\"source\":\"catalogue\",\"readiness\":\"catalog-only\",\"verifiedPages\":[],\"exactEditionVerified\":false}]},\"2026\":{\"text\":[{\"isbn\":\"978-5-09-127757-9\",\"bibliographicPages\":112,\"source\":\"catalogue\",\"readiness\":\"catalog-only\",\"verifiedPages\":[],\"exactEditionVerified\":false},{\"isbn\":\"978-5-09-127758-6\",\"bibliographicPages\":112,\"source\":\"catalogue\",\"readiness\":\"catalog-only\",\"verifiedPages\":[],\"exactEditionVerified\":false}],\"work\":[{\"isbn\":\"978-5-09-128363-1\",\"bibliographicPages\":80,\"source\":\"catalogue\",\"readiness\":\"catalog-only\",\"verifiedPages\":[],\"exactEditionVerified\":false},{\"isbn\":\"978-5-09-128364-8\",\"bibliographicPages\":80,\"source\":\"catalogue\",\"readiness\":\"catalog-only\",\"verifiedPages\":[],\"exactEditionVerified\":false}]}}}")
        coverage='window.MORO_COVERAGE = '+json.dumps(meta,separators=(',',':'))+';\n'
        (self.c/'moro-coverage.js').write_text(coverage);(self.p/'materials/moro-coverage.js').write_text(coverage)
        (self.c/self.page).write_text('correct');self.head=self.commit('initial')
        files={}
        for n in self.paths:
            b=(self.c/n).read_bytes();(self.p/'materials'/n).write_bytes(b);files[n]=sha(b)
        seal=dict(schema=1,source='rakovvv1988-bit/math-game',commit=self.head,fileCount=2,sha256=digest(files),files=files)
        (self.p/'materials-lock.json').write_text(json.dumps(seal))
        (self.p/'tools/materials-policy.json').write_text(json.dumps({'allowlistSha256':sha(('\n'.join(sorted(self.paths))+'\n').encode()),'knownBadSha256':{self.page:[sha(b'known obsolete')]},'unrouted':[]}))
        cat={'Окружающий мир|Рабочая тетрадь|2025|1':{'volume':'world-workbook-1','year':2025,'pages':{'1':[None,0,[1]]}}}
        (self.p/'index.html').write_text(f"const schoolContentRevision513='{seal['sha256'][:16]}';\nconst schoolIndex513="+json.dumps(cat,ensure_ascii=False,separators=(',',':'))+';\n'+self.edition+'\n')
    def g(self,*args):return run('git',*args,cwd=self.c).stdout.strip()
    def commit(self,msg):
        self.g('add','--all');self.g('commit','-qm',msg);head=self.g('rev-parse','HEAD');self.g('update-ref','refs/remotes/origin/main',head);return head
    def sync(self,mode,ok=True):return run(sys.executable,str(self.p/'tools'/TOOL.name),'--source',str(self.c),mode,ok=ok)
    def test_edition_drift(self):
        self.sync('--check')
        for f in [self.p/'index.html',self.p/'materials/textbook-peterson.mjs']:
            base=f.read_text();f.write_text(base.replace('978-5-09-116257-8','TEMP').replace('978-5-09-116258-5','978-5-09-116257-8').replace('TEMP','978-5-09-116258-5'))
            self.assertIn('differs from Kuboschyot',self.sync('--apply',False).stdout);f.write_text(base)
    def test_moro_drift(self):
        self.sync('--check');(self.p/'materials/moro-catalog.html').write_text('drift')
        self.assertIn('Moro catalogue differs',self.sync('--apply',False).stdout)
        self.assertEqual((self.p/'materials/moro-catalog.html').read_text(),'drift')
    def test_grade3_catalogue_drift(self):
        self.sync('--check');(self.p/'materials/grade3-catalog.html').write_text('drift')
        self.assertIn('Grade 3 catalogue differs',self.sync('--apply',False).stdout)
        self.assertEqual((self.p/'materials/grade3-catalog.html').read_text(),'drift')
    def test_moro_reference_asset_drift(self):
        self.sync('--check')
        for name,label in (('moro-reference-data.json','Moro reference data'),('moro-reference-data-p2.json','Moro part 2 reference data'),('moro-reference.mjs','Moro reference renderer'),('moro-leaf-15.mjs','Moro illustrated leaf'),('moro-reference.css','Moro reference style'),('portal.css','Materials portal style'),('moro-coverage.js','Moro edition coverage'),('peterson/components/written-products.mjs','Peterson written arithmetic'),('peterson/column-engine.mjs','Peterson column engine')):
            f=self.p/'materials'/name;original=f.read_bytes();f.write_text('drift')
            self.assertIn(label+' differs',self.sync('--apply',False).stdout);self.assertEqual(f.read_text(),'drift');f.write_bytes(original)
    def test_peterson_provided_sheet_drift(self):
        name='peterson/components/provided-sheet-solutions.mjs'
        self.sync('--check');f=self.p/'materials'/name
        original=f.read_bytes();f.write_text('drift')
        for mode in ('--check','--apply'):
            self.assertIn('Peterson provided-sheet solutions differs',self.sync(mode,False).stdout)
            self.assertEqual(f.read_text(),'drift')
        f.write_bytes(original);self.sync('--check')
        (self.c/name).write_text('reviewed update');self.commit('source update')
        self.assertIn('Peterson provided-sheet solutions differs',self.sync('--apply',False).stdout)
        self.assertEqual(f.read_bytes(),original)
        f.write_text('reviewed update');self.sync('--check')
    def test_moro_catalog_readiness_gate(self):
        self.sync('--check')
        c=self.c/'moro-coverage.js'; p=self.p/'materials/moro-coverage.js'; original=c.read_text()
        meta=json.loads(original.split(' = ',1)[1].strip().rstrip(';'))
        meta['editions']['2026']['work'][0]['verifiedPages']=[3]
        bad='window.MORO_COVERAGE = '+json.dumps(meta,separators=(',',':'))+';\n'
        c.write_text(bad);p.write_text(bad);self.commit('false exact page')
        self.assertIn('exact Moro readiness requires',self.sync('--check',False).stdout)
    def test_moro_isbn_placement_gate(self):
        self.sync('--check')
        c=self.c/'moro-coverage.js'; p=self.p/'materials/moro-coverage.js'
        original=c.read_text()
        # All eight ISBNs remain unique and checksum-valid in each mutation.
        for left,right in [
            (('2025','text',0),('2026','text',0)),
            (('2025','work',0),('2025','work',1)),
            (('2026','text',1),('2026','work',1)),
        ]:
            with self.subTest(left=left,right=right):
                meta=json.loads(original.split(' = ',1)[1].strip().rstrip(';'))
                a=meta['editions'][left[0]][left[1]][left[2]]
                b=meta['editions'][right[0]][right[1]][right[2]]
                a['isbn'],b['isbn']=b['isbn'],a['isbn']
                bad='window.MORO_COVERAGE = '+json.dumps(meta,separators=(',',':'))+';\n'
                c.write_text(bad);p.write_text(bad);self.commit('misplaced ISBN')
                self.assertIn('Moro edition/type/part ISBN mismatch',self.sync('--check',False).stdout)
        c.write_text(original);p.write_text(original);self.commit('restore correct editions')
        self.sync('--check')
    def test_roundtrip(self):
        self.sync('--check');(self.c/self.page).write_text('better');self.commit('reviewed')
        self.assertNotEqual(self.sync('--check',False).returncode,0)
        self.sync('--apply'); first=(self.p/'materials-lock.json').read_bytes();self.sync('--check')
        self.assertIn('0 payload writes',self.sync('--apply').stdout);self.assertEqual((self.p/'materials-lock.json').read_bytes(),first)
        self.g('update-ref','refs/remotes/origin/main',self.head)
        self.assertIn('old, unrelated or shallow',self.sync('--apply',False).stdout)
        self.assertEqual((self.p/'materials'/self.page).read_text(),'better')
    def test_local_drift(self):
        f=self.p/'materials'/self.page;f.write_text('unreviewed')
        self.assertIn('local divergence',self.sync('--apply',False).stdout);self.assertEqual(f.read_text(),'unreviewed')
    def test_old_content_in_new_commit(self):
        (self.c/self.page).write_text('known obsolete');self.commit('bad revert')
        self.assertIn('known pre-correction',self.sync('--apply',False).stdout)
        self.assertEqual((self.p/'materials'/self.page).read_text(),'correct')
    def test_mismatch_and_unreviewed_paths(self):
        f=self.p/'materials-lock.json';old=f.read_bytes();seal=json.loads(old)
        seal['files'][self.page]=sha(b'wrong');seal['sha256']=digest(seal['files'])
        f.write_text(json.dumps(seal));self.assertIn('does not contain',self.sync('--check',False).stdout);f.write_bytes(old)
        (self.c/'school-russia/verified/school-unreviewed.mjs').write_text('unreviewed');self.commit('new file')
        self.assertIn('new source paths need review',self.sync('--apply',False).stdout)
    def test_stale_badge_and_wrong_direction(self):
        f=self.p/'index.html';f.write_text(f.read_text().replace('[null,0,[1]]','[null,4,[1]]'))
        self.assertIn('stale embedded school',self.sync('--check',False).stdout)
        self.sync('--apply');self.sync('--check');self.g('remote','set-url','origin','https://github.com/rakovvv1988-bit/education-preview.git')
        self.assertIn('expected official Kuboschyot',self.sync('--apply',False).stdout)
if __name__=='__main__':unittest.main()
