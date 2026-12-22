/**
 * COSYplatform - Lesson Resolver Client
 * Determines lesson availability and resolves lesson file paths for roadmap sequence items.
 *
 * @typedef {Object} RoadmapItem
 * @property {string} [id] - Roadmap item ID
 * @property {string} [title] - Lesson title
 * @property {string} [lessonFile] - Relative path to XML/HTML lesson file
 * @property {boolean} [teacherLed] - Whether lesson is teacher-led
 * @property {('planned'|'available'|'completed')} [status] - Availability status
 */
(function (global) {
  'use strict';

  /**
   * Turn the server's teacher view of a Studio lesson ({body, answerKey, notes}) into a lesson body
   * the classroom can show: teacher notes become slide.teacherNotes, and each answer in the key is
   * attached to its question as element.teacherKey. Returns the body as a JSON string.
   */
  function mergeStudioTeacherView(view) {
    const body = view && view.body && typeof view.body === 'object' ? JSON.parse(JSON.stringify(view.body)) : null;
    if (!body || !Array.isArray(body.slides)) throw new Error('Lesson content is unavailable.');
    const keys = {};
    (Array.isArray(view.answerKey) ? view.answerKey : []).forEach((e) => {
      if (e && typeof e.blockId === 'string' && Array.isArray(e.acceptedAnswers)) {
        keys[e.blockId] = e.acceptedAnswers.filter((a) => typeof a === 'string');
      }
    });
    body.slides.forEach((slide) => {
      (Array.isArray(slide && slide.elements) ? slide.elements : []).forEach((el) => {
        if (el && typeof el.fieldKey === 'string' && keys[el.fieldKey]) el.teacherKey = keys[el.fieldKey];
      });
    });
    (Array.isArray(view.notes) ? view.notes : []).forEach((n) => {
      const slide = n && Number.isInteger(n.slide) ? body.slides[n.slide] : null;
      if (!slide || !Array.isArray(n.texts)) return;
      slide.teacherNotes = (slide.teacherNotes || []).concat(
        n.texts.filter((t) => typeof t === 'string' && t).map((t) => ({ type: 'instruction', title: 'Teacher note', content: t }))
      );
    });
    return JSON.stringify(body);
  }

  /**
   * True when a lesson body is XML. The body decides, not the lesson path: a lesson keeps the same id
   * (often an `.xml` path, which progress and taught-lesson rows are keyed by) while its stored body
   * moves from XML to a JSON deck.
   */
  function isXmlContent(text) {
    return typeof text === 'string' && text.replace(/^\uFEFF/, '').trimStart().charAt(0) === '<';
  }

  async function loadLessonContent(client, lessonPath, role) {
    const pathParts = typeof lessonPath === 'string' ? lessonPath.split('/') : [];
    if (
      !lessonPath ||
      pathParts.some(part => !part || part === '.' || part === '..')
    ) {
      throw new Error('Lesson content is unavailable.');
    }

    const studentView = role === 'student';
    if (!studentView && role !== 'teacher' && role !== 'founder') {
      throw new Error('Lesson content is unavailable.');
    }

    // Studio lessons have no teacher body in `lessons`. Teachers get the student body plus the
    // answer key and notes from one server function that checks they may read the lesson.
    if (client && !studentView && lessonPath.startsWith('studio:')) {
      const { data, error } = await client.rpc('get_studio_lesson_teacher_view', { p_lesson_id: lessonPath });
      if (error || !data) throw new Error('Lesson content is unavailable.');
      return mergeStudioTeacherView(data);
    }

    if (client) {
      // 0. A deck published from the catalog wins over the repository file: the founder edits it in
      // the browser, publish_lesson_draft stores it, and this is where a learner picks it up.
      if (studentView) {
        try {
          const { data: published, error: publishedError } = await client
            .rpc('get_published_lesson', { p_lesson_id: lessonPath });
          if (!publishedError && typeof published === 'string' && published.trim()) {
            return published;
          }
        } catch (e) {
          // Not published, or the function is not installed yet: read the tables below.
        }
      }

      // 1. Try student_lesson_content for student role (RLS-guarded sanitized student body)
      if (studentView) {
        try {
          const { data: scData, error: scError } = await client
            .from('lesson_student_content')
            .select('body')
            .eq('lesson_id', lessonPath)
            .maybeSingle();

          if (!scError && scData && typeof scData.body === 'string') {
            return scData.body;
          }
        } catch (e) {
          // Fallback to legacy/public checks
        }
      }

      // 2. Try canonical 'lessons' for teacher/founder. Students must not read
      // lessons.body: the row-level student policy is metadata-only, but a
      // selected column is not row-filtered, so this path is role-gated here.
      if (!studentView) {
        try {
          const { data: contractData, error: contractError } = await client
            .from('lessons')
            .select('body')
            .eq('id', lessonPath)
            .maybeSingle();

          if (!contractError && contractData && typeof contractData.body === 'string') {
            return contractData.body;
          }
        } catch (e) {
          // Fallback to legacy content tables
        }
      }

      // 3. Fallback to legacy tables if path matches legacy scheme
      if (lessonPath.startsWith('lessons/')) {
        const table = studentView ? 'student_lesson_content' : 'lesson_content';
        const column = studentView ? 'content' : 'xml_content';
        const { data, error } = await client
          .from(table)
          .select(column)
          .eq('lesson_id', lessonPath)
          .maybeSingle();

        if (!error && data && typeof data[column] === 'string') {
          return data[column];
        }
      }
    }

    // Fallback static fetch for local preview or unmigrated assets
    try {
      const res = await fetch(lessonPath);
      if (res.ok) {
        const text = await res.text();
        return text;
      }
    } catch (err) {
      console.warn('[LessonResolver] Static fetch failed:', err);
    }

    throw new Error('Lesson content is unavailable.');
  }

  async function saveLessonToSupabase(payload) {
    const client = global.CosyAuth ? global.CosyAuth.client : null;
    if (!client) {
      throw new Error('Supabase client is not initialized.');
    }

    const { lesson_id, title, language, level, template_type, xml_content } = payload;
    if (!lesson_id || !xml_content) {
      throw new Error('Missing required lesson data.');
    }

    const { data, error } = await client
      .from('lesson_content')
      .upsert({
        lesson_id: lesson_id,
        xml_content: xml_content,
        updated_at: new Date().toISOString()
      }, { onConflict: 'lesson_id' });

    if (error) {
      console.error('[CosyLessons] Error saving lesson to Supabase:', error);
      throw error;
    }
    return data;
  }

  /**
   * Publish an edited deck from the catalog: one row for staff, one for learners, written together by
   * `publish_lesson_draft`. The server checks that the caller may author lessons; this function only
   * carries the body and its two labels.
   */
  async function publishLessonDraft(payload) {
    const client = global.CosyAuth ? global.CosyAuth.client : null;
    if (!client) throw new Error('Supabase client is not initialized.');
    const lessonId = payload && payload.lesson_id;
    const body = payload && payload.body;
    if (!lessonId || !body) throw new Error('Missing required lesson data.');
    const { data, error } = await client.rpc('publish_lesson_draft', {
      p_lesson_id: lessonId,
      p_body: body,
      p_language: payload.language || null,
      p_level: payload.level || null
    });
    if (error) {
      console.error('[CosyLessons] Error publishing lesson:', error);
      throw error;
    }
    return data;
  }

  const CosyLessons = {
    loadLessonContent(lessonPath, role) {
      const client = global.CosyAuth ? global.CosyAuth.client : null;
      return loadLessonContent(client, lessonPath, role);
    },

    saveLessonToSupabase(payload) {
      return saveLessonToSupabase(payload);
    },

    publishLesson(payload) {
      return publishLessonDraft(payload);
    },

    getLessonState(item, role) {
      if (item && item.teacherLed && role === 'student') {
        return 'teacher-led';
      }
      if (
        item &&
        typeof item.lessonFile === 'string' &&
        item.lessonFile.trim() !== '' &&
        item.status !== 'planned'
      ) {
        return 'available';
      }
      return 'planned';
    },

    getLessonPath(item) {
      if (
        item &&
        typeof item.lessonFile === 'string' &&
        item.lessonFile.trim() !== ''
      ) {
        return item.lessonFile;
      }
      return null;
    }
  };

  CosyLessons.mergeStudioTeacherView = mergeStudioTeacherView;
  CosyLessons.isXmlContent = isXmlContent;
  global.CosyLessons = CosyLessons;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { loadLessonContent, mergeStudioTeacherView, isXmlContent };
  }
})(typeof window !== 'undefined' ? window : global);
