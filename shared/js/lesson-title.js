/**
 * The name of a lesson, as the course's own roadmap writes it.
 *
 * A deck carries its own `<cosy-lesson title>` and the roadmap carries the syllabus title, and the
 * two are not always the same string: the deck for roadmap entry `1.1 Hello! I am … Coffee or tea?`
 * is titled `Week 1 · Lesson 1 — Hello! Coffee or tea?`. The catalog lists the roadmap title, so the
 * lesson page must print the same one or a learner sees two names for one lesson.
 *
 *   CosyLessonTitle.forLesson(courseId, lessonPath) -> Promise<string|null>
 *
 * A lesson with no roadmap entry (a Studio lesson, a deck opened by URL) returns null and the page
 * keeps the deck's own title.
 */
(function (root) {
  'use strict';

  const cache = new Map();

  function fetchRoadmap(courseId) {
    const id = String(courseId || '').trim();
    if (!id) return Promise.resolve(null);
    if (cache.has(id)) return cache.get(id);
    const candidates = [`roadmaps/${id}.json`, `roadmaps/${id.replace('curriculum-', '')}.json`];
    const promise = (async () => {
      for (const url of candidates) {
        try {
          const res = await root.fetch(url);
          if (res && res.ok) return await res.json();
        } catch (error) { /* try the next candidate */ }
      }
      return null;
    })();
    cache.set(id, promise);
    return promise;
  }

  async function forLesson(courseId, lessonPath) {
    const path = String(lessonPath || '').trim();
    if (!path) return null;
    const roadmap = await fetchRoadmap(courseId);
    const sequence = roadmap && Array.isArray(roadmap.sequence) ? roadmap.sequence : [];
    const entry = sequence.find(item => item && (item.lessonFile || item.lesson_file) === path);
    return entry && entry.title ? String(entry.title) : null;
  }

  function clear() { cache.clear(); }

  const api = { forLesson, clear };
  root.CosyLessonTitle = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
