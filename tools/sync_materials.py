#!/usr/bin/env python3
"""Check or update the reviewed teaching-data snapshot from Kuboschyot (stdlib, no network)."""
import argparse, hashlib, io, json, os, re, subprocess, sys, tempfile
from pathlib import Path

PORTAL = Path(__file__).resolve().parents[1]
OUT = PORTAL / 'materials'
SEAL = PORTAL / 'materials-lock.json'
POLICY = Path(__file__).with_name('materials-policy.json')
REPO = 'rakovvv1988-bit/math-game'
ORIGINS = {f'https://github.com/{REPO}', f'https://github.com/{REPO}.git', f'git@github.com:{REPO}.git'}
CANDIDATE = re.compile(r'(?:school-russia/verified/school-[a-zA-Z0-9._-]+\.mjs|school-russia/verified-sheet-lookup\.mjs|peterson/data/(?:reference-2025/)?(?:lessons|workbook)/part-[123]/[a-zA-Z0-9._-]+\.json|textbook-peterson-(?:(?:part[23]-)?[0-9]+(?:-page)?|lessons|readiness)\.mjs)')
sha = lambda b: hashlib.sha256(b).hexdigest()
def need(x, why):
    if not x: raise ValueError(why)
def git(src, *args, data=None):
    return subprocess.run(['git', '-C', str(src), *args], input=data, capture_output=True, check=True).stdout
def digest(entries):
    return sha(''.join(f'{k}\0{entries[k]}\n' for k in sorted(entries)).encode('utf-8'))
def read_blobs(src, commit, names):
    desc = git(src, 'ls-tree', '-r', '-z', commit).split(b'\0')
    all_files = {p.decode(): int(mode, 8) for line in desc if line for tag,p in [line.split(b'\t',1)] for mode in [tag.split(b' ',1)[0]]}
    candidates = {p for p in all_files if CANDIDATE.fullmatch(p)}
    extra = sorted(candidates - names - set(json.loads(POLICY.read_text())['unrouted']))
    need(not extra, 'new source paths need review and exact allowlist update: '+', '.join(extra))
    need(all(all_files.get(p)==0o100644 or all_files.get(p)==0o100755 for p in names), 'missing or non-regular source material')
    order = sorted(names)
    data = io.BytesIO(git(src, 'cat-file', '--batch', data=''.join(f'{commit}:{p}\n' for p in order).encode()))
    result = {}
    for p in order:
        _, typ, size = data.readline().split()
        need(typ == b'blob', 'not a data file: '+p)
        content = data.read(int(size))
        need(len(content) == int(size) and data.read(1)==b'\n', 'incomplete data: '+p)
        result[p] = content
    return result
def target(name):
    p = OUT/name
    need(p.resolve() == p and p.is_file(), 'missing or symlinked destination: '+name)
    return p
def atomic(p, data):
    fd,name=tempfile.mkstemp(prefix='.material-',dir=p.parent)
    try:
        with os.fdopen(fd,'wb') as f: f.write(data)
        os.chmod(name,0o644); os.replace(name,p)
    finally:
        if os.path.exists(name): os.unlink(name)
def projection(raw, html, tag):
    """Update only derived catalogue data and its cache key, never layout or auth."""
    table=re.compile(r'^const schoolIndex513=(.*);$',re.M); match=table.search(html)
    need(match and len(table.findall(html))==1, 'school catalogue marker missing')
    catalog=json.loads(match[1]); mapping={(b['volume'],b['year']):k for k,b in catalog.items()}
    new={k:dict(volume=b['volume'],year=b['year'],pages={}) for k,b in catalog.items()}
    lookup=raw['school-russia/verified-sheet-lookup.mjs'].decode('utf-8')
    source_rows=[json.loads(line.split(',async version=>',1)[0][2:]) for line in lookup.splitlines() if line.startswith(' [{') and ',async version=>' in line]
    need(source_rows, 'empty generated lookup')
    for r in source_rows:
        key=mapping.get((r['volume'],r['year']))
        need(key is not None, 'new volume needs a reviewed portal route')
        n=str(r['page']); pages=new[key]['pages']
        need(n not in pages, 'ambiguous page with multiple editions; add a route before syncing')
        flags=(int(r['hasRule'])|2*int(r['readingOnly'])|4*int(r.get('coverage')=='partial-reference' or any(t.get('coverage')=='partial-reference' for t in r['tasks']))|8*int(bool(r.get('supplementaryOnly'))))
        pages[n]=[r['isbn'],flags,[t['number'] for t in r['tasks']]]
    for b in new.values(): b['pages']=dict(sorted(b['pages'].items(),key=lambda x:int(x[0])))
    text=json.dumps(new,ensure_ascii=False,separators=(',',':'))
    need('<' not in text, 'unsupported inline catalogue value')
    html=table.sub(lambda _: 'const schoolIndex513='+text+';',html)
    marker=re.compile(r"^const schoolContentRevision513='[0-9a-f]{16}';$",re.M)
    need(len(marker.findall(html))==1, 'missing cache marker')
    return marker.sub("const schoolContentRevision513='"+tag[:16]+"';",html)
def check_peterson_catalog(src, ref, html):
    # All three route renderers must use the same printed 2024 edition, in part order.
    def isbns(script):
        found=re.findall(r"/\*printedPeterson2024\*/\[([^\]]+)\]", script)
        need(len(found)==1, 'missing Peterson 2024 edition map')
        ids=re.findall(r"'(978-[0-9-]+)'",found[0])
        need(len(ids)==len(set(ids))==3, 'expected three distinct Peterson edition ISBNs')
        for isbn in ids:
            digits=isbn.replace('-','')
            need(len(digits)==13 and sum(int(d)*(1 if i%2==0 else 3) for i,d in enumerate(digits))%10==0,'invalid Peterson ISBN')
        return ids
    source=isbns(git(src,'show',ref+':textbook-peterson.mjs').decode())
    need(source==isbns(html)==isbns((OUT/'textbook-peterson.mjs').read_text()),'Peterson 2024 catalogue differs from Kuboschyot')

def check_moro_coverage(src, ref):
    """Fail closed: exact edition readiness cannot be inferred from a locator or partial reference."""
    script=git(src,'show',ref+':moro-coverage.js').decode('utf-8')
    match=re.search(r'^window\.MORO_COVERAGE = (\{.*\});$',script,re.M)
    need(match, 'invalid Moro edition coverage registry')
    m=json.loads(match[1])
    need(m.get('schema')==1 and m.get('series')=='moro' and m.get('grade')==3, 'invalid Moro coverage schema')
    i=m.get('workbookIndex',{})
    need(i=={'start':3,'end':79,'count':77,'exactEditionVerified':False}, 'unverified Moro workbook index cannot become exact edition coverage')
    editions=m.get('editions',{})
    need(set(editions)=={'2025','2026'}, 'Moro edition years need explicit review')
    # Reviewed ISBNs are bound to their exact year, book type and part.
    expected = {
        ('2025', 'text'): ('978-5-09-119948-2', '978-5-09-119949-9'),
        ('2025', 'work'): ('978-5-09-120046-1', '978-5-09-120047-8'),
        ('2026', 'text'): ('978-5-09-127757-9', '978-5-09-127758-6'),
        ('2026', 'work'): ('978-5-09-128363-1', '978-5-09-128364-8'),
    }
    ids=set()
    for year,books in editions.items():
        need(set(books)=={'text','work'}, 'Moro textbook/workbook separation missing')
        for kind,parts in books.items():
            need(isinstance(parts,list) and len(parts)==2, 'expected two parts per Moro volume')
            for part,v in enumerate(parts):
                isbn=v.get('isbn',''); digits=isbn.replace('-','')
                need(isbn==expected[(year,kind)][part], 'Moro edition/type/part ISBN mismatch')
                need(len(digits)==13 and digits.isdigit() and sum(int(d)*(1 if j%2==0 else 3) for j,d in enumerate(digits))%10==0 and isbn not in ids, 'invalid or duplicate exact Moro ISBN')
                ids.add(isbn)
                need(type(v.get('bibliographicPages')) is int and v['bibliographicPages']>0 and v.get('source') in {'library','catalogue'}, 'invalid bibliographic extent')
                need(v.get('readiness')=='catalog-only' and v.get('verifiedPages')==[] and v.get('exactEditionVerified') is False, 'exact Moro readiness requires separately reviewed source, rights and complete solutions')
    return ids

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source', required=True, type=Path, help='local checkout of the official math-game repository; fetch origin/main first')
    g=parser.add_mutually_exclusive_group(required=True);g.add_argument('--check', action='store_true');g.add_argument('--apply', action='store_true')
    args=parser.parse_args()
    src=args.source.resolve()
    need(src!=PORTAL and src!=OUT and git(src,'remote','get-url','origin').decode().strip() in ORIGINS, 'expected official Kuboschyot source, never the portal itself')
    policy=json.loads(POLICY.read_text()); old=json.loads(SEAL.read_text())
    need(old['schema']==1 and old['source']==REPO and re.fullmatch('[a-f0-9]{40}',old['commit']), 'invalid source receipt')
    names=set(old['files'])
    need(names and all(CANDIDATE.fullmatch(n) for n in names) and len(names)==old['fileCount'] and sha(('\n'.join(sorted(names))+'\n').encode())==policy['allowlistSha256'], 'allowlist mismatch; additions need explicit review')
    need(digest(old['files'])==old['sha256'], 'damaged snapshot digest')
    # Read official Git objects, never checkout working files.
    ref=git(src,'rev-parse','--verify','refs/remotes/origin/main^{commit}').decode().strip()
    need(subprocess.run(['git','-C',str(src),'merge-base','--is-ancestor',old['commit'],ref]).returncode==0, 'old, unrelated or shallow source; fetch full official history before retrying')
    raw=read_blobs(src,ref,names); fresh={p:sha(raw[p]) for p in sorted(names)}
    oldpin=fresh if ref==old['commit'] else {p:sha(b) for p,b in read_blobs(src,old['commit'],names).items()}
    need(oldpin==old['files'], 'recorded source commit does not contain this snapshot')
    for p,wrong in policy['knownBadSha256'].items():
        need(p in names and fresh[p] not in wrong, 'known pre-correction data reappeared: '+p)
    actual={p:sha(target(p).read_bytes()) for p in names}
    changed=sorted(p for p in names if fresh[p]!=old['files'][p])
    drift=sorted(p for p in names if actual[p] not in {old['files'][p],fresh[p]})
    need(not drift, 'local divergence; do not overwrite: '+', '.join(drift))
    todo=sorted(p for p in names if actual[p]!=fresh[p])
    html_path=PORTAL/'index.html'; html=html_path.read_text()
    check_peterson_catalog(src,ref,html)
    check_moro_coverage(src,ref)
    for name,label in (('moro-catalog.html','Moro catalogue'),('grade3-catalog.html','Grade 3 catalogue'),('moro-reference-data.json','Moro reference data'),('moro-reference-data-p2.json','Moro part 2 reference data'),('moro-reference.mjs','Moro reference renderer'),('moro-leaf-15.mjs','Moro illustrated leaf'),('moro-reference.css','Moro reference style'),('portal.css','Materials portal style'),('moro-coverage.js','Moro edition coverage'),('peterson/components/provided-sheet-solutions.mjs','Peterson provided-sheet solutions'),('peterson/components/written-products.mjs','Peterson written arithmetic'),('peterson/column-engine.mjs','Peterson column engine')):
        need(git(src,'show',ref+':'+name)==target(name).read_bytes(),label+' differs from Kuboschyot')
    out_html=projection(raw,html,digest(fresh))
    if args.check:
        need(html==out_html, 'stale embedded school catalogue or revision')
        need(not todo and not changed, f'out of sync: {len(todo)} material(s), {len(changed)} source change(s); run --apply after review')
    elif changed or todo or html!=out_html:
        for p in todo: atomic(target(p),raw[p])
        if html!=out_html: atomic(html_path,out_html.encode())
        if changed:
            old.update(commit=ref, files=fresh, sha256=digest(fresh))
            atomic(SEAL,(json.dumps(old,ensure_ascii=False,indent=2)+'\n').encode())
        need(all(sha(target(p).read_bytes())==fresh[p] for p in names),'failed readback')
    print(f'{len(names)} reviewed teaching files; {len(changed)} source changes; {len(todo)} payload writes; sha256 {digest(fresh)}; source {ref}')
if __name__=='__main__':
    try: main()
    except (ValueError, KeyError, OSError, subprocess.CalledProcessError) as e:
        print(f'Sync blocked: {e}',file=sys.stderr);sys.exit(1)
