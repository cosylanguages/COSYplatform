#!/usr/bin/env python3
"""
Public build of a course: remove the teacher-facing notes from <plan> and hand them back separately.

  public, notes = public_course(course_root)      # public: audience="student", no <teacher-note>
  course_root'  = restore_notes(public, notes)    # exact inverse (used by the tests)

Why: the curriculum's lesson-level `teacher_notes` ship in public files today (5,000+ lessons). They are a text blob with
structured data inside (`code: ...`, `cando: ...`) and are teacher-facing. A course is not shuffled or keyed like a lesson,
so the only job here is separation; notes are addressed by plan-lesson id and belong in the private store with the lesson keys.
"""
import copy, sys, os
from lxml import etree

HERE = os.path.dirname(os.path.abspath(__file__))
COURSE_XSD = etree.XMLSchema(etree.parse(os.path.join(HERE, '..', '..', 'schemas', 'xml', 'cosy-course.xsd')))


def public_course(C):
    if C.get('audience', 'authoring') != 'authoring':
        raise ValueError('not an authoring course')
    P = copy.deepcopy(C)
    notes = {}
    for lesson in P.iter('lesson'):
        n = lesson.find('teacher-note')
        if n is not None:
            notes[lesson.get('id')] = n.text
            lesson.remove(n)
    P.set('audience', 'student')
    if not COURSE_XSD.validate(P):
        raise ValueError('public course is not schema-valid: ' + str(COURSE_XSD.error_log.last_error))
    return P, notes


def restore_notes(P, notes):
    C = copy.deepcopy(P)
    C.set('audience', 'authoring')
    for lesson in C.iter('lesson'):
        if lesson.get('id') in notes:
            etree.SubElement(lesson, 'teacher-note').text = notes[lesson.get('id')]
    return C


def has_notes(C):
    """True if the course carries teacher notes. A course with audience="student" must return False."""
    return C.find('.//teacher-note') is not None
