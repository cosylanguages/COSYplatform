"""Reading texts written for individual lessons, keyed by course id and lesson slug.

A deck builder fills its reading slide from the manual page's example bank, which makes a lesson *set in*
a situation rather than *about* one. A course may carry authored texts in
``data/authored-context/<course-id>.json``; a lesson listed there opens its reading slide with its own
title, text and one comprehension question, and the manual examples follow underneath.

    {"the-return-window": {"title": "...", "text": "...",
                           "question": {"question": "...", "options": ["...", "..."]}}}

The key is the lesson title run through :func:`slug`, so the entry and the deck cannot disagree about which
lesson it belongs to.
"""
import json
import os
import re
import unicodedata

DATA_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'data', 'authored-context')

CYRILLIC = {'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd', 'е': 'e', 'ё': 'e', 'ж': 'zh',
            'з': 'z', 'и': 'i', 'й': 'y', 'к': 'k', 'л': 'l', 'м': 'm', 'н': 'n', 'о': 'o',
            'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'у': 'u', 'ф': 'f', 'х': 'kh', 'ц': 'ts',
            'ч': 'ch', 'ш': 'sh', 'щ': 'shch', 'ъ': '', 'ы': 'y', 'ь': '', 'э': 'e', 'ю': 'yu',
            'я': 'ya'}
GREEK = {'α': 'a', 'β': 'v', 'γ': 'g', 'δ': 'd', 'ε': 'e', 'ζ': 'z', 'η': 'i', 'θ': 'th', 'ι': 'i',
         'κ': 'k', 'λ': 'l', 'μ': 'm', 'ν': 'n', 'ξ': 'x', 'ο': 'o', 'π': 'p', 'ρ': 'r', 'σ': 's',
         'ς': 's', 'τ': 't', 'υ': 'y', 'φ': 'f', 'χ': 'ch', 'ψ': 'ps', 'ω': 'o'}

_CACHE = {}


def slug(text):
    s = unicodedata.normalize('NFD', text.lower())
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
    s = ''.join(GREEK.get(c, c) for c in s)
    s = ''.join(CYRILLIC.get(c, c) for c in s)
    s = s.replace('&', ' and ').replace("'", '-').replace('\u2019', '-')
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')


def load(course_id):
    """Every authored text for one course, by lesson slug. Empty when the course has none."""
    if course_id not in _CACHE:
        path = os.path.join(DATA_DIR, course_id + '.json')
        try:
            with open(path, encoding='utf-8') as handle:
                _CACHE[course_id] = json.load(handle)
        except (OSError, ValueError):
            _CACHE[course_id] = {}
    return _CACHE[course_id]


def for_lesson(course_id, title):
    """The authored text for one lesson, or an empty dict."""
    return load(course_id).get(slug(title)) or {}


def elements(context, label='Read'):
    """The slide elements an authored text contributes: a title line, the text, one question."""
    if not context:
        return []
    out = [{'type': 'instruction', 'content': f"{label}: {context['title']}."},
           {'type': 'blockquote', 'content': context['text']}]
    question = context.get('question') or {}
    if question.get('question'):
        out.append({'type': 'test', 'content': question['question'], 'options': question['options']})
    return out
