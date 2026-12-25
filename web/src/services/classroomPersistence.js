import { loadJson, loadText } from '../lib/data.js';
import { parseLessonXml, toStudentLesson } from '../utils/parseLessonXml.js';
import { dictionaryUrl } from './cosyLookup.js';

export const COSYDICTIONARY_DICTIONARY = 'https://cosylanguages.github.io/COSYdictionary/';

function isHomeworkSlide(slide) {
  if (!slide) return false;
  if (slide.homework === true || slide.homework === 'true') return true;
  if (String(slide.stage || '').toLowerCase() === 'homework') return true;
  return /homework/i.test(String(slide.title || ''));
}

/**
 * The demo <lesson> format marks homework explicitly. The published decks carry
 * the homework in the cool-down slide instead, so that is the fallback; a real
 * deck must never end a lesson with no homework at all.
 */
export function homeworkSlideIds(lesson) {
  const slides = lesson?.slides || [];
  const explicit = slides.filter((slide) => slide.homework === true || slide.homework === 'true');
  if (explicit.length) return explicit.map((slide) => slide.id);
  return slides
    .filter((slide) => isHomeworkSlide(slide) || String(slide.stage || '').toLowerCase() === 'cool-down')
    .map((slide) => slide.id);
}

export function normaliseSavedWords(words) {
  const seen = new Set();
  const result = [];
  for (const item of words || []) {
    const term = String(typeof item === 'string' ? item : item?.term || '').trim();
    const key = term.toLowerCase();
    if (!term || seen.has(key)) continue;
    seen.add(key);
    result.push(term);
  }
  return result;
}

export function savedWordUrl(term) {
  return dictionaryUrl(term) || `${COSYDICTIONARY_DICTIONARY}?q=${encodeURIComponent(String(term || '').trim())}`;
}

export function homeworkLessonCandidates(lessonId) {
  const clean = String(lessonId || '')
    .trim()
    .replace(/^\/+/, '')
    .replace(/^public\//, '');
  if (!clean || clean.includes('..')) return [];

  const candidates = [];
  if (/\.(xml|json)$/i.test(clean)) candidates.push(clean);
  if (clean.startsWith('data/') || clean.startsWith('lessons/')) candidates.push(clean);
  candidates.push(
    `data/lessons/${clean}.xml`,
    `data/lessons/${clean}.json`,
    `lessons/${clean}.xml`,
    `lessons/${clean}.json`,
    `${clean}.xml`,
    `${clean}.json`
  );
  return [...new Set(candidates)];
}

function lessonKind(path) {
  return /\.json$/i.test(path) ? 'json' : 'xml';
}

function normaliseJsonLesson(deck, path) {
  const slides = (deck?.slides || []).map((slide, index) => ({
    ...slide,
    id: slide.id || `${deck?.id || path}-slide-${index + 1}`,
    kind: 'json'
  }));
  return {
    ...deck,
    id: deck?.id || path.split('/').pop().replace(/\.json$/i, ''),
    title: deck?.title || 'Homework',
    lang: deck?.language || deck?.lang || 'en',
    level: deck?.level || '',
    kind: 'json',
    slides
  };
}

function xmlText(node) {
  return String(node?.textContent || '').replace(/\s+/g, ' ').trim();
}

function normaliseCosyXmlLesson(text, path, DOMParserImpl) {
  const Parser = DOMParserImpl || (typeof DOMParser !== 'undefined' ? DOMParser : null);
  if (!Parser) throw new Error('An XML parser is required to open this homework.');
  const doc = new Parser().parseFromString(text, 'application/xml');
  const root = doc.documentElement;
  if (!root || root.tagName !== 'cosy-lesson') throw new Error('That XML is not a COSY lesson.');

  const slides = Array.from(root.children)
    .filter((node) => node.tagName === 'cosy-slide')
    .map((slide, index) => {
      const elements = [];
      for (const child of Array.from(slide.children)) {
        const tag = child.tagName;
        if (tag === 'cosy-instruction' || tag === 'cosy-text' || tag === 'cosy-title') {
          const content = xmlText(child);
          if (content) elements.push({ type: 'instruction', content });
        } else if (tag === 'cosy-embed') {
          const provider = (child.getAttribute('provider') || '').toLowerCase();
          if (['youtube', 'vimeo', 'spotify', 'soundcloud'].includes(provider)) {
            elements.push({
              type: 'embed',
              provider,
              id: child.getAttribute('id') || '',
              kind: child.getAttribute('kind') || '',
              url: child.getAttribute('url') || '',
              title: child.getAttribute('title') || '',
              by: child.getAttribute('by') || '',
              minutes: child.getAttribute('minutes') || '',
              start: child.getAttribute('start') || ''
            });
          }
        } else if (tag === 'cosy-sources') {
          const items = Array.from(child.querySelectorAll('cosy-source')).map((n) => ({
            provider: n.getAttribute('provider') || '',
            title: n.getAttribute('title') || '',
            by: n.getAttribute('by') || '',
            minutes: n.getAttribute('minutes') || '',
            href: n.getAttribute('href') || ''
          }));
          if (items.length) elements.push({ type: 'sources', title: child.getAttribute('title') || '', items });
        } else if (tag === 'cosy-reading') {
          const lines = Array.from(child.querySelectorAll('cosy-reading-line'))
            .map(xmlText).filter(Boolean);
          if (lines.length) {
            elements.push({
              type: 'reading',
              title: child.getAttribute('title') || '',
              words: Number(child.getAttribute('words')) || 0,
              lines
            });
          }
        } else if (tag === 'cosy-blockquote') {
          const content = xmlText(child);
          if (content) elements.push({ type: 'blockquote', content });
        } else if (tag === 'cosy-input') {
          elements.push({ type: 'input', placeholder: child.getAttribute('placeholder') || 'Your answer' });
        } else if (tag === 'cosy-essay') {
          const topic = xmlText(child.querySelector('cosy-essay-topic')) || xmlText(child);
          elements.push({ type: 'essay', label: topic || 'Write your answer', placeholder: topic || 'Write your answer' });
        } else if (tag === 'cosy-record') {
          elements.push({ type: 'record', content: 'Record your answer.' });
        } else if (tag === 'cosy-test') {
          const question = xmlText(child.querySelector('cosy-test-question-text')) || 'Choose an answer';
          const options = Array.from(child.querySelectorAll('cosy-test-item'))
            .map((item) => ({ text: xmlText(item), correct: item.getAttribute('correct') === 'true' }));
          elements.push({ type: 'test', content: question, options: options.map((option) => option.text), correct: options });
        } else if (tag === 'cosy-vocabulary') {
          const content = Array.from(child.querySelectorAll('cosy-vocabulary-item'))
            .map((item) => {
              const word = item.getAttribute('word') || '';
              const definition = item.getAttribute('definition') || '';
              return word ? `${word} — ${definition}` : '';
            })
            .filter(Boolean)
            .join('\n');
          if (content) elements.push({ type: 'blockquote', content });
        } else if (tag === 'ul' || tag === 'ol' || tag === 'p') {
          const content = xmlText(child);
          if (content) elements.push({ type: 'instruction', content });
        }
      }
      return {
        id: slide.getAttribute('id') || `${root.getAttribute('id') || path}-slide-${index + 1}`,
        title: slide.getAttribute('title') || `Slide ${index + 1}`,
        stage: slide.getAttribute('stage') || '',
        homework: slide.getAttribute('homework') === 'true',
        kind: 'json',
        elements
      };
    });

  return {
    id: root.getAttribute('id') || path.split('/').pop().replace(/\.xml$/i, ''),
    title: root.getAttribute('title') || 'Homework',
    lang: root.getAttribute('language') || 'en',
    level: root.getAttribute('level') || '',
    kind: 'json',
    slides
  };
}

async function resolveLessonFromIndex(lessonId, loadJsonImpl) {
  const clean = String(lessonId || '').trim();
  if (!clean || clean.includes('..') || clean.includes('/')) return '';
  try {
    const index = await loadJsonImpl('data/lesson-index.json');
    const courses = Array.isArray(index?.courses) ? index.courses : [];
    for (const course of courses) {
      for (const entry of course?.lessons || []) {
        const path = Array.isArray(entry) ? entry[0] : entry?.path;
        if (!path) continue;
        const stem = String(path).split('/').pop().replace(/\.(xml|json)$/i, '');
        if (stem === clean) return path;
      }
    }
  } catch {
    // The index is a convenience; a path stored in the homework row still works.
  }
  return '';
}

export async function loadHomeworkLesson(
  lessonId,
  { loadTextImpl = loadText, loadJsonImpl = loadJson, DOMParserImpl } = {}
) {
  const indexed = await resolveLessonFromIndex(lessonId, loadJsonImpl);
  const candidates = indexed
    ? [indexed, ...homeworkLessonCandidates(lessonId).filter((path) => path !== indexed)]
    : homeworkLessonCandidates(lessonId);
  if (!candidates.length) throw new Error('That homework has no valid lesson id.');

  let lastError = null;
  for (const path of candidates) {
    try {
      const text = await loadTextImpl(path);
      if (lessonKind(path) === 'json') {
        return normaliseJsonLesson(JSON.parse(text), path);
      }
      if (/<cosy-lesson[\s>]/i.test(text.slice(0, 2000))) {
        return normaliseCosyXmlLesson(text, path, DOMParserImpl);
      }
      const parsed = parseLessonXml(text, DOMParserImpl ? { DOMParser: DOMParserImpl } : {});
      return { ...toStudentLesson(parsed), kind: 'xml' };
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError || new Error('The homework lesson file could not be loaded.');
}

export function filterHomeworkSlides(lesson, slideIds) {
  const byId = new Map((lesson?.slides || []).map((slide) => [slide.id, slide]));
  return (slideIds || []).map((id) => byId.get(id)).filter(Boolean);
}

export async function saveCompletedClassroom(client, {
  roomId,
  lesson,
  lessonPath = '',
  studentId,
  savedWords = []
} = {}) {
  if (!client) return { persisted: false, reason: 'no-client', slideIds: [] };
  if (!roomId) return { persisted: false, reason: 'no-room', slideIds: [] };

  const slideIds = homeworkSlideIds(lesson);
  const words = normaliseSavedWords(savedWords);
  const { data, error } = await client.rpc('save_classroom_lesson', {
    p_room_id: String(roomId),
    p_lesson_id: lessonPath || lesson?.id || null,
    p_lesson_title: lesson?.title || null,
    p_student_id: studentId || null,
    p_saved_words: words,
    p_homework_slide_ids: slideIds
  });
  if (error) throw new Error(error.message || 'The lesson could not be saved.');

  const row = Array.isArray(data) ? data[0] : data;
  return {
    persisted: true,
    sessionId: row?.session_id || null,
    homeworkId: row?.homework_id || null,
    slideIds,
    savedWords: words
  };
}

export async function loadStudentClassroomDashboard(client, studentId) {
  if (!client || !studentId) return { sessions: [], homework: [] };

  const [sessionResult, homeworkResult] = await Promise.all([
    client
      .from('classroom_sessions')
      .select('session_id, id, lesson_id, lesson_title, status, saved_words, started_at, ended_at, teacher_id, student_id')
      .eq('student_id', studentId)
      .eq('status', 'ended')
      .order('ended_at', { ascending: false })
      .limit(20),
    client
      .from('classroom_homework')
      .select('id, session_id, student_id, lesson_id, slide_ids, responses, completed_at, created_at')
      .eq('student_id', studentId)
      .order('created_at', { ascending: false })
  ]);

  if (sessionResult.error) throw new Error(sessionResult.error.message || 'Past lessons could not be loaded.');
  if (homeworkResult.error) throw new Error(homeworkResult.error.message || 'Homework could not be loaded.');

  return {
    sessions: sessionResult.data || [],
    homework: homeworkResult.data || []
  };
}

export async function saveHomeworkResponses(client, homeworkId, {
  studentId,
  responses,
  completedAt
} = {}) {
  if (!client || !homeworkId) return false;
  const patch = { responses: responses || {} };
  if (completedAt !== undefined) patch.completed_at = completedAt;

  let query = client
    .from('classroom_homework')
    .update(patch)
    .eq('id', homeworkId);
  if (studentId) query = query.eq('student_id', studentId);
  const { error } = await query;
  if (error) throw new Error(error.message || 'Homework could not be saved.');
  return true;
}

export default {
  homeworkSlideIds,
  normaliseSavedWords,
  savedWordUrl,
  homeworkLessonCandidates,
  loadHomeworkLesson,
  filterHomeworkSlides,
  saveCompletedClassroom,
  loadStudentClassroomDashboard,
  saveHomeworkResponses
};
