#!/usr/bin/env python3
"""
Tests for cosy-course/1 and cosy-product/1.

  python3 scripts/xml-v1/test_course.py <repo-root>

Positive: every roadmap and curriculum converts, validates, and ROUND-TRIPS to the original JSON; the catalogue round-trips;
          the public build removes all teacher notes and restores them exactly.
Negative: each mutation of a valid file must be rejected.
"""
import copy, os, sys
from lxml import etree
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import convert_course as cc, compile_course as cp

repo = sys.argv[1] if len(sys.argv) > 1 else '.'
results, products, man, status, detail, pbad = cc.convert_all(repo)
CX = etree.XMLSchema(etree.parse(os.path.join(cc.SCHEMAS, 'cosy-course.xsd')))
PX = etree.XMLSchema(etree.parse(os.path.join(cc.SCHEMAS, 'cosy-product.xsd')))
fails = 0


def check(label, ok):
    global fails
    print(f"{'PASS' if ok else 'FAIL'}  {label}")
    fails += 0 if ok else 1


total = sum(status.values())
check(f"all {total} courses convert, validate and round-trip exactly ({dict(status)})", status['ok'] == total and total > 150)
check(f"catalogue round-trips for every manifest entry (mismatches: {pbad})", pbad == 0)
lost = 0; n = 0
for name, (C, info, _) in results.items():
    P, notes = cp.public_course(C); n += len(notes)
    if P.find('.//teacher-note') is not None or etree.tostring(cp.restore_notes(P, notes), method='c14n') != etree.tostring(C, method='c14n'):
        lost += 1
check(f"public build strips and restores {n} teacher notes without loss (failures: {lost})", lost == 0 and n > 0)

# ---- negative tests
base = next(C for _, (C, i, _) in results.items() if i['has_plan'] and i['has_seq'] and i['linked'] > 3)
pbase = next(iter(products.values()))


def reject(label, mutate, schema, root):
    r = copy.deepcopy(root); mutate(r)
    check(f'rejected: {label}', not schema.validate(r))


def dangling(r): next(s for s in r.iter('slot') if s.get('plan')).set('plan', 'p99999')
def twice(r):
    sl = [s for s in r.iter('slot') if s.get('plan')]; sl[1].set('plan', sl[0].get('plan'))
def align(r): r.find('meta').set('alignment', 'magic')
def unknown(r): etree.SubElement(next(r.iter('lesson')), 'surprise')
def level(r): r.set('level', 'D9')
def fmt(r): r.set('format', 'cosy-course/2')
def noid(r): del next(r.iter('slot')).attrib['lesson']
reject('slot points at a plan lesson that does not exist', dangling, CX, base)
reject('two slots claim the same plan lesson', twice, CX, base)
reject('alignment value outside the enumeration', align, CX, base)
reject('unknown element inside a plan lesson', unknown, CX, base)
reject('course level "D9"', level, CX, base)
reject('wrong format version', fmt, CX, base)
reject('slot without a lesson id', noid, CX, base)
reject('product course with an invalid content value', lambda r: r.find('course').set('content', 'everything'), PX, pbase)
reject('product with the same course id twice', lambda r: r.append(copy.deepcopy(r.find('course'))), PX, pbase)
reject('product course without listed flag', lambda r: r.find('course').attrib.pop('listed'), PX, pbase)

# student audience must not carry notes (what the public build guarantees)
pub, _ = cp.public_course(base)
leak = copy.deepcopy(pub); lesson = next(leak.iter('lesson')); etree.SubElement(lesson, 'teacher-note').text = 'secret'
check('a student-audience course with a teacher note is detected', leak.get('audience') == 'student' and leak.find('.//teacher-note') is not None
      and cp.has_notes(leak) if hasattr(cp, 'has_notes') else False)
print(f"\n{'ALL PASSED' if not fails else str(fails) + ' FAILED'}")
sys.exit(1 if fails else 0)
