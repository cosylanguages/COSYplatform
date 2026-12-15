'use strict';

const { randomUUID } = require('node:crypto');

const SUPABASE_HOST = 'https://iajkejcmoykubthlwfra.supabase.co';

const CORS_HEADERS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization, apikey, content-type, prefer, accept, x-client-info, range',
  'access-control-allow-methods': 'GET, POST, PATCH, DELETE, OPTIONS'
};

function jsonResponse(route, status, body) {
  return route.fulfill({
    status,
    headers: { ...CORS_HEADERS, 'content-type': 'application/json' },
    body: body === undefined ? '' : JSON.stringify(body)
  });
}

function emptyResponse(route, status = 204) {
  return route.fulfill({ status, headers: CORS_HEADERS });
}

function fakeJwt(payload) {
  const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  return `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode(payload)}.e2e`;
}

function inList(value) {
  return String(value || '')
    .replace(/^in\.\(/, '')
    .replace(/\)$/, '')
    .split(',')
    .map(item => item.trim().replace(/^"|"$/g, ''))
    .filter(Boolean);
}

function rowMatches(row, searchParams) {
  for (const [key, value] of searchParams) {
    if (['select', 'order', 'limit', 'offset', 'on_conflict'].includes(key)) continue;
    if (value.startsWith('eq.')) {
      if (String(row[key]) !== value.slice(3)) return false;
    } else if (value.startsWith('neq.')) {
      if (String(row[key]) === value.slice(4)) return false;
    } else if (value.startsWith('in.(')) {
      if (!inList(value).includes(String(row[key]))) return false;
    } else if (value.startsWith('lt.')) {
      if (!(String(row[key]) < value.slice(3))) return false;
    } else if (value.startsWith('gt.')) {
      if (!(String(row[key]) > value.slice(3))) return false;
    } else if (value.startsWith('is.')) {
      const expected = value.slice(3);
      if (expected === 'null' && row[key] != null) return false;
      if (expected === 'not.null' && row[key] == null) return false;
    }
  }
  return true;
}

class SupabaseMock {
  constructor(options = {}) {
    // Opt-in fixtures: the default mock keeps an empty floor and no past lessons,
    // so specs that assert "nothing needs you" stay true.
    this.liveRoom = options.liveRoom === true;
    this.teachingHistory = options.teachingHistory === true;
    this.awaitingStatus = options.awaitingStatus === true;
    this.overdueHomework = options.overdueHomework === true;
    this.rescheduled = options.rescheduled === true;
    this.profiles = [
      {
        id: '11111111-1111-4111-8111-111111111111',
        role: 'student',
        display_name: 'Test Student',
        language_access: ['en'],
        course_level: ['a1'],
        ui_lang: 'en',
        email: 'student@cosy.test'
      },
      {
        id: '22222222-2222-4222-8222-222222222222',
        role: 'teacher',
        display_name: 'Test Teacher',
        language_access: ['en'],
        course_level: '*',
        ui_lang: 'en',
        email: 'teacher@cosy.test'
      },
      {
        id: '33333333-3333-4333-8333-333333333333',
        role: 'founder',
        display_name: 'Test Founder',
        language_access: ['*'],
        course_level: '*',
        ui_lang: 'en',
        email: 'founder@cosy.test'
      }
    ];
    this.courses = [
      { id: 'general-en-a1', title: 'General English A1', language: 'en', cefr: 'a1', course_type: 'General', is_public_preview: true },
      { id: 'general-fr-a1', title: 'General French A1', language: 'fr', cefr: 'a1', course_type: 'General', is_public_preview: true },
      // Hidden from the preview, so the request panel must not offer it.
      { id: 'general-de-a1', title: 'General German A1', language: 'de', cefr: 'a1', course_type: 'General', is_public_preview: false }
    ];
    this.teacherStudents = [
      {
        teacher_id: '22222222-2222-4222-8222-222222222222',
        student_id: '11111111-1111-4111-8111-111111111111',
        status: 'active'
      }
    ];
    this.requests = [];
    this.grants = [];
    // A course the student can open, for tests that follow a link into homework.html.
    if (options.courseAccess) {
      const ids = Array.isArray(options.courseAccess) ? options.courseAccess : [options.courseAccess];
      ids.forEach((courseId, index) => {
        this.grants.push({
          grant_id: `aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa${String(index).padStart(2, '0')}`,
          student_id: '11111111-1111-4111-8111-111111111111',
          course_id: courseId,
          status: 'active'
        });
      });
    }
    this.reports = [];
    this.blocks = [];
    this.audit = [];
    this.progress = [
      {
        student_id: '11111111-1111-4111-8111-111111111111',
        lesson_id: 'EN-A1-001',
        answered: 10,
        correct: 8,
        incorrect: 2,
        last_activity: new Date().toISOString()
      }
    ];
    this.answers = [];
    // Homework the student has not handed in and the due date has passed: the teacher
    // queue has a row for it, so the bell has to count it too.
    this.assignments = options.overdueHomework === true ? [
      {
        homework_id: 'hw-overdue-1',
        student_id: '11111111-1111-4111-8111-111111111111',
        enrollment_id: 'enrol-student-en-a1',
        course_id: 'general-en-a1',
        lesson_id: 'EN-A1-001',
        title: 'Rewrite the introduction',
        due_at: new Date(Date.now() - 2 * 86400000).toISOString(),
        status: 'assigned'
      }
    ] : [];
    // A ledger with one purchase of ten lessons and three taught, so the balance is seven.
    this.credits = options.credits === true ? [
      { credit_id: 'credit-purchase-1', student_id: '11111111-1111-4111-8111-111111111111', teacher_id: null, delta: 10, reason: 'purchase', note: 'Pack of ten', created_at: new Date(Date.now() - 20 * 86400000).toISOString() },
      { credit_id: 'credit-lesson-1', student_id: '11111111-1111-4111-8111-111111111111', teacher_id: '22222222-2222-4222-8222-222222222222', delta: -1, reason: 'lesson', note: null, created_at: new Date(Date.now() - 9 * 86400000).toISOString() },
      { credit_id: 'credit-lesson-2', student_id: '11111111-1111-4111-8111-111111111111', teacher_id: '22222222-2222-4222-8222-222222222222', delta: -1, reason: 'lesson', note: null, created_at: new Date(Date.now() - 5 * 86400000).toISOString() },
      { credit_id: 'credit-lesson-3', student_id: '11111111-1111-4111-8111-111111111111', teacher_id: '22222222-2222-4222-8222-222222222222', delta: -1, reason: 'lesson', note: null, created_at: new Date(Date.now() - 2 * 86400000).toISOString() }
    ] : [];
    // The student reads their own history straight from teaching_sessions; the lesson
    // matches a recap below, so the "Your last lesson" card can say the recap is ready.
    this.teachingSessions = options.teachingHistory === true ? [
      {
        teaching_session_id: 'session-student-done-1',
        student_id: '11111111-1111-4111-8111-111111111111',
        teacher_id: '22222222-2222-4222-8222-222222222222',
        course_id: 'general-it-b1',
        lesson_id: 'lessons/it-b1/3.json',
        lesson_title: 'Raccontare un episodio',
        starts_at: new Date(Date.now() - 26 * 60 * 60 * 1000).toISOString(),
        duration_minutes: 50,
        status: 'completed'
      },
      {
        teaching_session_id: 'session-student-next-1',
        student_id: '11111111-1111-4111-8111-111111111111',
        teacher_id: '22222222-2222-4222-8222-222222222222',
        course_id: 'general-it-b1',
        lesson_id: 'lessons/it-b1/4.json',
        lesson_title: 'Descrivere una foto',
        starts_at: new Date(Date.now() + 20 * 60 * 60 * 1000).toISOString(),
        duration_minutes: 50,
        status: 'scheduled'
      }
    ] : [];
    // A lesson about to start, so the join row can be exercised.
    this.scheduledSessions = options.lessonSoon === true ? [
      {
        teaching_session_id: 'session-soon-1',
        student_id: '11111111-1111-4111-8111-111111111111',
        teacher_id: '22222222-2222-4222-8222-222222222222',
        course_id: 'general-it-b1',
        course_title: 'Italian B1',
        lesson_id: 'lessons/it-b1/4.json',
        lesson_title: 'Descrivere una foto',
        teacher_name: 'Giulia Rossi',
        room_id: '',
        starts_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
        duration_minutes: 50,
        status: 'scheduled'
      }
    ] : [];
    // A lesson that ended but has no status yet, so the teacher can be asked what happened.
    // Marking it completed is what the charge trigger reacts to.
    if (options.awaitingStatus === true) {
      this.teachingSessions.push({
        teaching_session_id: 'session-awaiting-1',
        student_id: '11111111-1111-4111-8111-111111111111',
        teacher_id: '22222222-2222-4222-8222-222222222222',
        course_id: 'general-it-b1',
        lesson_id: 'lessons/it-b1/2.json',
        lesson_title: 'Chiedere indicazioni',
        starts_at: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
        duration_minutes: 50,
        status: 'scheduled'
      });
    }
    // A lesson the teacher moved, waiting for a new time. Booking it must move this row, not copy it.
    if (options.rescheduled === true) {
      this.teachingSessions.push({
        teaching_session_id: 'session-moved-1',
        student_id: '11111111-1111-4111-8111-111111111111',
        teacher_id: '22222222-2222-4222-8222-222222222222',
        course_id: 'general-en-a1',
        lesson_id: 'EN-A1-001',
        lesson_title: 'Greetings',
        starts_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
        duration_minutes: 50,
        status: 'rescheduled'
      });
    }

    // One piece of writing waiting to be graded, so the review flow has something to act on.
    this.submissions = options.submissions === true ? [
      {
        id: 'ffffffff-ffff-4fff-8fff-ffffffffffff',
        student_id: '11111111-1111-4111-8111-111111111111',
        lesson_id: 'lessons/it-b1/3.json',
        field_key: 'homework:writing',
        kind: 'text',
        text_content: 'Ieri sono andata al mercato e ho comprato delle mele.',
        status: 'submitted',
        feedback: null,
        audio_path: null,
        created_at: new Date(Date.now() - 60 * 60 * 1000).toISOString()
      }
    ] : [];

    // Work that came back: the teacher has answered, and the student has not read it yet.
    this.gradedHomework = options.gradedHomework === true ? [
      {
        homework_id: '99999999-9999-4999-8999-999999999999',
        student_id: '11111111-1111-4111-8111-111111111111',
        course_id: 'general-it-b1',
        course_title: 'Italian B1',
        lesson_id: 'lessons/it-b1/3.json',
        title: 'Riscrivi la storia',
        status: 'reviewed',
        feedback: 'Ottimo uso del passato prossimo. Attenta agli accenti.',
        due_at: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
        reviewed_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
      }
    ] : [];

    // Handed in and not yet marked: the student is waiting on the teacher.
    this.homework = options.gradedHomework === true ? this.gradedHomework : options.submittedHomework === true ? [
      {
        homework_id: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
        student_id: '11111111-1111-4111-8111-111111111111',
        course_id: 'general-it-b1',
        course_title: 'Italian B1',
        lesson_id: 'lessons/it-b1/3.json',
        title: 'Riscrivi la storia',
        status: 'submitted',
        due_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
      }
    ] : options.homework === true ? [
      {
        homework_id: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
        student_id: '11111111-1111-4111-8111-111111111111',
        course_id: 'general-it-b1',
        course_title: 'Italian B1',
        lesson_id: 'lessons/it-b1/3.json',
        title: 'Riscrivi la storia',
        status: 'assigned',
        due_at: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString()
      }
    ] : [];

    // homework.html selects the table directly, so the fixture lives in both places.
    const knownHomework = new Set(this.assignments.map(row => row.homework_id));
    this.homework.forEach(row => {
      if (!knownHomework.has(row.homework_id)) this.assignments.push(row);
    });
    this.recaps = [
      {
        recap_id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
        student_id: '11111111-1111-4111-8111-111111111111',
        lesson_id: 'lessons/it-b1/3.json',
        lesson_title: 'Raccontare un episodio',
        course_id: 'general-it-b1',
        course_title: 'Italian B1',
        teacher_id: '22222222-2222-4222-8222-222222222222',
        teacher_name: 'Giulia Rossi',
        covered: ['passato prossimo', 'connettivi di tempo'],
        new_words: ['allora', 'poi', 'mentre'],
        corrections: ['ho andato → sono andato'],
        skills: { speaking: 4, listening: 3 },
        homework_note: 'Riscrivi la storia al passato, 5 frasi.',
        next_lesson_id: 'lessons/it-b1/4.json',
        next_lesson_title: 'Descrivere una foto',
        teacher_note: 'Buon progresso sul passato prossimo.',
        created_at: new Date(Date.now() - 2 * 86400000).toISOString(),
        shared_at: new Date(Date.now() - 2 * 86400000).toISOString()
      },
      {
        recap_id: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
        student_id: '11111111-1111-4111-8111-111111111111',
        lesson_id: 'lessons/it-b1/2.json',
        lesson_title: 'Parlare della famiglia',
        course_id: 'general-it-b1',
        course_title: 'Italian B1',
        teacher_id: '22222222-2222-4222-8222-222222222222',
        teacher_name: 'Giulia Rossi',
        covered: ['possessivi', 'descrizione delle persone'],
        new_words: ['mamma', 'fratello'],
        corrections: [],
        skills: { speaking: 3 },
        homework_note: null,
        next_lesson_id: null,
        next_lesson_title: null,
        teacher_note: null,
        created_at: new Date(Date.now() - 9 * 86400000).toISOString(),
        shared_at: new Date(Date.now() - 9 * 86400000).toISOString()
      }
    ];
    this.linkRecapsToHomework();
  }

  // Same shape as public.sync_homework_recap_link(): a recap answers its lesson's homework.
  linkRecapsToHomework() {
    const recaps = Array.isArray(this.recaps) ? this.recaps : [];
    this.assignments.forEach(row => {
      if (!row || !row.student_id || !row.lesson_id) return;
      const recap = recaps.find(item => item && item.student_id === row.student_id && item.lesson_id === row.lesson_id);
      if (recap) row.recap_id = recap.recap_id;
    });
  }

  profileFor(email) {
    return this.profiles.find(profile => profile.email === email);
  }

  sessionFor(profile) {
    const expiresAt = Math.floor(Date.now() / 1000) + 3600;
    const token = fakeJwt({
      sub: profile.id,
      email: profile.email,
      role: 'authenticated',
      aud: 'authenticated',
      exp: expiresAt
    });
    return {
      access_token: token,
      token_type: 'bearer',
      expires_in: 3600,
      expires_at: expiresAt,
      refresh_token: `refresh-${profile.id}`,
      user: {
        id: profile.id,
        aud: 'authenticated',
        role: 'authenticated',
        email: profile.email,
        email_confirmed_at: new Date().toISOString(),
        app_metadata: {},
        user_metadata: {},
        created_at: new Date().toISOString()
      }
    };
  }

  async handle(route) {
    const request = route.request();
    const method = request.method();
    if (method === 'OPTIONS') return emptyResponse(route, 204);

    const url = new URL(request.url());
    if (url.pathname.startsWith('/auth/v1/token')) {
      const body = request.postDataJSON() || {};
      const profile = this.profileFor(body.email);
      if (!profile || body.password !== 'cosy-test') {
        return jsonResponse(route, 400, {
          error: 'invalid_grant',
          error_description: 'Invalid login credentials'
        });
      }
      return jsonResponse(route, 200, this.sessionFor(profile));
    }

    if (url.pathname === '/auth/v1/user' && method === 'GET') {
      const profile = this.profiles[0];
      return jsonResponse(route, 200, {
        id: profile.id,
        aud: 'authenticated',
        role: 'authenticated',
        email: profile.email
      });
    }

    if (url.pathname === '/auth/v1/logout') return emptyResponse(route, 204);

    if (!url.pathname.startsWith('/rest/v1/')) {
      return jsonResponse(route, 404, { message: 'Not mocked' });
    }

    const path = url.pathname.slice('/rest/v1/'.length);
    if (path.startsWith('rpc/')) {
      return this.handleRpc(route, path.slice(4), request);
    }

    const table = path;
    const rows = this.rowsFor(table) || [];

    if (method === 'GET') {
      const filtered = rows.filter(row => rowMatches(row, url.searchParams));
      const accept = String(request.headers().accept || '');
      if (accept.includes('application/vnd.pgrst.object+json')) {
        return jsonResponse(route, 200, filtered[0] || null);
      }
      return jsonResponse(route, 200, filtered);
    }

    if (method === 'POST') {
      const body = request.postDataJSON() || {};
      const inserted = this.insert(table, body);
      return jsonResponse(route, 201, Array.isArray(inserted) ? inserted : [inserted]);
    }

    if (method === 'PATCH') {
      const body = request.postDataJSON() || {};
      const filtered = rows.filter(row => rowMatches(row, url.searchParams));
      filtered.forEach(row => {
        const before = row.status;
        Object.assign(row, body);
        // The real database has a trigger on this transition; the mock mirrors it so the
        // student's balance moves the same way in a test as it does in production.
        // Mirrors the trigger from 20261214090000: grading a submission answers the
        // homework row for that lesson, and the student's queue reads that row.
        if (table === 'lesson_submissions' && body.status === 'reviewed' && before !== 'reviewed') {
          this.reviewHomeworkFor(row);
        }
        if (table === 'teaching_sessions' && before !== body.status) {
          if (body.status === 'completed') this.chargeCompletedSession(row);
          if (body.status === 'no_show') this.chargeCompletedSession(row, 'no_show');
        }
      });
      // PostgREST returns the affected rows when the client asks for representation, which is what
      // `.select()` does after an update. Returning 204 always would make every save look like a
      // refusal, and the page would report a failure that never happened.
      const prefer = String(route.request().headers()['prefer'] || '');
      return prefer.includes('return=representation')
        ? jsonResponse(route, 200, filtered)
        : emptyResponse(route, 204);
    }

    if (method === 'DELETE') {
      const filtered = rows.filter(row => rowMatches(row, url.searchParams));
      filtered.forEach(row => {
        const index = rows.indexOf(row);
        if (index >= 0) rows.splice(index, 1);
      });
      return emptyResponse(route, 204);
    }

    return jsonResponse(route, 405, { message: 'Method not mocked' });
  }

  // Same shape as public.sync_homework_review_from_submission().
  reviewHomeworkFor(submission) {
    if (!submission || !submission.student_id || !submission.lesson_id) return [];
    const answered = this.assignments.filter(row =>
      row.student_id === submission.student_id &&
      row.lesson_id === submission.lesson_id &&
      row.status === 'submitted'
    );
    const stamp = submission.reviewed_at || new Date().toISOString();
    answered.forEach(row => {
      row.status = 'reviewed';
      row.feedback = submission.feedback || row.feedback || null;
      row.reviewed_at = stamp;
      row.updated_at = new Date().toISOString();
    });
    return answered;
  }

  // Lessons with this outcome in the last 30 days, as founder_credit_summary() counts them.
  recentOutcome(status) {
    const since = Date.now() - 30 * 24 * 60 * 60 * 1000;
    return this.teachingSessions.filter(session =>
      session.status === status && new Date(session.starts_at).getTime() >= since
    ).length;
  }

  // Mirrors public.charge_completed_lesson(): one -1 row per completed session, never twice.
  chargeCompletedSession(session, reason = 'lesson') {
    if (!session || !session.student_id) return null;
    const already = this.credits.some(row => row.teaching_session_id === session.teaching_session_id);
    if (already) return null;
    const row = {
      credit_id: randomUUID(),
      student_id: session.student_id,
      teacher_id: session.teacher_id || null,
      delta: -1,
      reason,
      teaching_session_id: session.teaching_session_id,
      note: null,
      created_by: null,
      created_at: new Date().toISOString()
    };
    this.credits.unshift(row);
    return row;
  }

  rowsFor(table) {
    switch (table) {
      case 'profiles': return this.profiles;
      case 'courses': return this.courses;
      case 'teacher_students': return this.teacherStudents;
      case 'course_access_requests': return this.requests;
      case 'access_grants': return this.grants;
      case 'moderation_reports': return this.reports;
      case 'user_blocks': return this.blocks;
      case 'admin_audit_log': return this.audit;
      case 'lesson_progress': return this.progress;
      case 'lesson_answers': return this.answers;
      case 'teaching_sessions': return this.teachingSessions;
      case 'lesson_credits': return this.credits;
      case 'homework_assignments': return this.assignments;
      case 'lesson_submissions': return this.submissions;
      default: return null;
    }
  }

  insert(table, body) {
    const now = new Date().toISOString();
    if (table === 'course_access_requests') {
      const row = {
        request_id: randomUUID(),
        student_id: body.student_id,
        course_id: body.course_id,
        note: body.note || null,
        status: 'pending',
        created_at: now,
        reviewed_at: null,
        review_note: null
      };
      this.requests.push(row);
      return row;
    }
    if (table === 'moderation_reports') {
      const urgent = ['boundary_violation', 'self_harm', 'threat'].includes(body.category);
      const row = {
        report_id: randomUUID(),
        reporter_id: body.reporter_id,
        category: body.category,
        target_type: body.target_type,
        target_id: body.target_id,
        target_user_id: body.target_user_id || null,
        note: body.note || null,
        evidence: body.evidence || {},
        priority: urgent ? 'urgent' : 'normal',
        status: 'open',
        created_at: now,
        acknowledged_at: null,
        resolved_at: null,
        resolved_by: null,
        resolution_note: null
      };
      this.reports.push(row);
      return row;
    }
    if (table === 'user_blocks') {
      const existing = this.blocks.find(row =>
        row.blocker_id === body.blocker_id && row.blocked_id === body.blocked_id
      );
      if (existing) return existing;
      const row = {
        block_id: randomUUID(),
        blocker_id: body.blocker_id,
        blocked_id: body.blocked_id,
        reason: body.reason || null,
        created_at: now
      };
      this.blocks.push(row);
      return row;
    }
    if (table === 'access_grants') {
      const row = { grant_id: randomUUID(), ...body, created_at: now };
      this.grants.push(row);
      return row;
    }
    if (table === 'lesson_credits') {
      const row = {
        credit_id: randomUUID(),
        created_at: now,
        teacher_id: null,
        teaching_session_id: null,
        note: null,
        created_by: null,
        ...body
      };
      this.credits.unshift(row);
      return row;
    }
    if (table === 'lesson_recaps') {
      const row = {
        recap_id: randomUUID(),
        created_at: now,
        updated_at: now,
        covered: [],
        new_words: [],
        corrections: [],
        skills: {},
        ...body
      };
      this.recaps.unshift(row);
      this.linkRecapsToHomework();
      return row;
    }
    return { ...body };
  }

  handleRpc(route, name, request) {
    const body = request.postDataJSON() || {};
    if (name === 'list_my_teaching_sessions' && !this.teachingHistory) {
      return jsonResponse(route, 200, []);
    }
    if (name === 'list_my_teaching_sessions') {
      const yesterday = new Date(Date.now() - 26 * 60 * 60 * 1000);
      const tomorrow = new Date(Date.now() + 20 * 60 * 60 * 1000);
      // Like the real function, only the rows inside the asked window come back.
      const from = body.p_from ? new Date(body.p_from) : null;
      const to = body.p_to ? new Date(body.p_to) : null;
      const inWindow = startsAt => {
        const at = new Date(startsAt);
        return (!from || at >= from) && (!to || at <= to);
      };
      return jsonResponse(route, 200, [
        {
          teaching_session_id: 'session-done-1',
          student_id: '11111111-1111-4111-8111-111111111111',
          student_name: 'Test Student',
          course_id: 'general-en-a1',
          course_title: 'General English A1',
          lesson_id: 'EN-A1-001',
          lesson_title: 'Greetings',
          starts_at: yesterday.toISOString(),
          duration_minutes: 50,
          status: 'completed'
        },
        {
          teaching_session_id: 'session-next-1',
          student_id: '11111111-1111-4111-8111-111111111111',
          student_name: 'Test Student',
          course_id: 'general-en-a1',
          course_title: 'General English A1',
          lesson_id: 'EN-A1-002',
          lesson_title: 'Introductions',
          starts_at: tomorrow.toISOString(),
          duration_minutes: 50,
          status: 'scheduled'
        }
      ].concat(this.awaitingStatus ? [{
        teaching_session_id: 'session-awaiting-1',
        student_id: '11111111-1111-4111-8111-111111111111',
        student_name: 'Test Student',
        course_id: 'general-it-b1',
        course_title: 'General Italian B1',
        lesson_id: 'lessons/it-b1/2.json',
        lesson_title: 'Chiedere indicazioni',
        starts_at: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
        duration_minutes: 50,
        status: 'scheduled'
      }] : []).concat(this.rescheduled ? [{
        teaching_session_id: 'session-moved-1',
        student_id: '11111111-1111-4111-8111-111111111111',
        student_name: 'Test Student',
        course_id: 'general-en-a1',
        course_title: 'General English A1',
        lesson_id: 'EN-A1-001',
        lesson_title: 'Greetings',
        starts_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
        duration_minutes: 50,
        status: 'rescheduled'
      }] : []).filter(row => inWindow(row.starts_at)));
    }
    if (name === 'list_live_rooms' && !this.liveRoom) {
      return jsonResponse(route, 200, []);
    }
    if (name === 'list_live_rooms') {
      return jsonResponse(route, 200, [
        {
          room_id: 'room-live-1',
          session_id: 'session-live-1',
          host_name: 'Test Teacher',
          student_name: 'Test Student',
          course_title: 'General English A1',
          lesson_title: 'Greetings',
          started_at: new Date(Date.now() - 20 * 60 * 1000).toISOString(),
          participant_count: 2
        }
      ]);
    }
    if (name === 'list_session_help_requests' && !this.liveRoom) {
      return jsonResponse(route, 200, []);
    }
    if (name === 'list_session_help_requests') {
      const minutesAgo = minutes => new Date(Date.now() - minutes * 60 * 1000).toISOString();
      return jsonResponse(route, 200, [
        {
          help_id: 'help-1',
          session_id: 'session-live-1',
          student_id: '11111111-1111-4111-8111-111111111111',
          student_name: 'Test Student',
          status: 'pending',
          message: 'I am stuck on exercise 3.',
          context: { stage_title: 'Practice' },
          requested_at: minutesAgo(4),
          acknowledged_at: null
        },
        {
          help_id: 'help-2',
          session_id: 'session-live-1',
          student_id: '22222222-2222-4222-8222-222222222222',
          student_name: 'Second Student',
          status: 'pending',
          message: 'Could you repeat the last part?',
          context: { stage_title: 'Listening' },
          requested_at: minutesAgo(1),
          acknowledged_at: null
        }
      ]);
    }
    if (name === 'list_my_lesson_credits') {
      const rows = this.credits
        .filter(row => row.student_id === '11111111-1111-4111-8111-111111111111')
        .map(row => ({
          credit_id: row.credit_id,
          delta: row.delta,
          reason: row.reason,
          note: row.note,
          created_at: row.created_at
        }));
      return jsonResponse(route, 200, rows);
    }
    if (name === 'teacher_credit_summary') {
      const taught = this.credits.filter(row => row.reason === 'lesson');
      const recent = taught.filter(row => Date.now() - new Date(row.created_at).getTime() <= 30 * 86400000);
      return jsonResponse(route, 200, [{
        delivered_30d: recent.length,
        delivered_total: taught.length,
        students: new Set(taught.map(row => row.student_id)).size
      }]);
    }
    if (name === 'charge_unbilled_lessons') {
      const charged = new Set(this.credits.map(row => row.teaching_session_id).filter(Boolean));
      const pending = this.teachingSessions.filter(session =>
        session.status === 'completed' && session.student_id && !charged.has(session.teaching_session_id)
      );
      pending.forEach(session => this.chargeCompletedSession(session));
      return jsonResponse(route, 200, pending.length);
    }
    if (name === 'founder_credit_summary') {
      const balances = new Map();
      this.credits.forEach(row => balances.set(row.student_id, (balances.get(row.student_id) || 0) + row.delta));
      const recent = rows => rows.filter(row => Date.now() - new Date(row.created_at).getTime() <= 30 * 86400000);
      const charged = new Set(this.credits.map(row => row.teaching_session_id).filter(Boolean));
      return jsonResponse(route, 200, [{
        outstanding: [...balances.values()].reduce((total, value) => total + Math.max(value, 0), 0),
        used_30d: recent(this.credits.filter(row => row.reason === 'lesson')).length,
        purchased_30d: recent(this.credits.filter(row => row.reason === 'purchase'))
          .reduce((total, row) => total + row.delta, 0),
        students_with_credits: [...balances.values()].filter(value => value > 0).length,
        unbilled: this.teachingSessions.filter(session =>
          session.status === 'completed' && session.student_id && !charged.has(session.teaching_session_id)
        ).length,
        student_absences_30d: this.recentOutcome('no_show'),
        teacher_absences_30d: this.recentOutcome('teacher_absent')
      }]);
    }
    if (name === 'list_my_scheduled_sessions') {
      return jsonResponse(route, 200, this.scheduledSessions);
    }
    if (name === 'list_my_homework') {
      return jsonResponse(route, 200, this.homework);
    }
    if (name === 'list_my_lesson_recaps') {
      const limit = Number(body.p_limit);
      const rows = Number.isFinite(limit) && limit > 0 ? this.recaps.slice(0, limit) : this.recaps;
      return jsonResponse(route, 200, rows);
    }
    if (name === 'list_my_active_course_grants') {
      return jsonResponse(route, 200, this.grants.map(grant => ({ course_id: grant.course_id })));
    }
    if (name === 'approve_course_access_request') {
      const row = this.requests.find(requestRow => requestRow.request_id === body.p_request_id);
      if (row) {
        row.status = 'approved';
        row.reviewed_at = new Date().toISOString();
        row.review_note = 'Approved in E2E';
        this.grants.push({
          grant_id: randomUUID(),
          user_id: row.student_id,
          student_id: row.student_id,
          course_id: row.course_id,
          course: row.course_id,
          valid_from: new Date().toISOString().slice(0, 10),
          valid_until: null,
          created_at: new Date().toISOString()
        });
      }
      return emptyResponse(route, 204);
    }
    if (name === 'decline_course_access_request') {
      const row = this.requests.find(requestRow => requestRow.request_id === body.p_request_id);
      if (row) {
        row.status = 'declined';
        row.reviewed_at = new Date().toISOString();
        row.review_note = body.p_review_note || null;
      }
      return emptyResponse(route, 204);
    }
    return jsonResponse(route, 200, []);
  }

  async install(page) {
    await page.route(`${SUPABASE_HOST}/**`, route => this.handle(route));
    await page.route('https://cosylanguages.github.io/**', route => route.abort());
    await page.route('https://fonts.googleapis.com/**', route => route.abort());
    await page.route('https://fonts.gstatic.com/**', route => route.abort());
  }
}

module.exports = { SupabaseMock };
