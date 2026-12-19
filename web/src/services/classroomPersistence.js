import { loadText } from '../lib/data.js';
import { parseLessonXml, toStudentLesson } from '../utils/parseLessonXml.js';
import { dictionaryUrl } from './cosyLookup.js';

export const COSYDATA_DICTIONARY = 'https://cosylanguages.github.io/COSYdata/';

export function homeworkSlideIds(lesson) {
  return (lesson?.slides || [])
    .filter((slide) => slide.homework === true)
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
  return dictionaryUrl(term) || `${COSYDATA_DICTIONARY}?q=${encodeURIComponent(String(term || '').trim())}`;
}

export function homeworkLessonCandidates(lessonId) {
  const clean = String(lessonId || '')
    .trim()
    .replace(/^\/+/, '')
    .replace(/^public\//, '');
  if (!clean || clean.includes('..')) return [];

  const candidates = [];
  if (/\.xml$/i.test(clean)) candidates.push(clean);
  if (clean.startsWith('data/') || clean.startsWith('lessons/')) candidates.push(clean);
  candidates.push(`data/lessons/${clean}.xml`, `lessons/${clean}.xml`, `${clean}.xml`);
  return [...new Set(candidates)];
}

export async function loadHomeworkLesson(lessonId, { loadTextImpl = loadText, DOMParserImpl } = {}) {
  const candidates = homeworkLessonCandidates(lessonId);
  if (!candidates.length) throw new Error('That homework has no valid lesson id.');

  let lastError = null;
  for (const path of candidates) {
    try {
      const xml = await loadTextImpl(path);
      const parsed = parseLessonXml(xml, DOMParserImpl ? { DOMParser: DOMParserImpl } : {});
      return toStudentLesson(parsed);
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
  studentId,
  savedWords = []
} = {}) {
  if (!client) return { persisted: false, reason: 'no-client', slideIds: [] };
  if (!roomId) return { persisted: false, reason: 'no-room', slideIds: [] };

  const slideIds = homeworkSlideIds(lesson);
  const words = normaliseSavedWords(savedWords);
  const { data, error } = await client.rpc('save_classroom_lesson', {
    p_room_id: String(roomId),
    p_lesson_id: lesson?.id || null,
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
