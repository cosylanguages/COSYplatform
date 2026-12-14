/**
 * COSYplatform role access rules.
 *
 * The catalog is a staff tool: teachers and founders browse it. Students are
 * sent to their workspace, which owns homework and vocabulary.
 */
(function (global) {
  'use strict';

  const ROLES = ['student', 'teacher', 'founder'];
  const STAFF_ROLES = ['teacher', 'founder'];
  const WORKSPACES = {
    student: 'student.html',
    teacher: 'teacher.html',
    founder: 'founder.html'
  };

  function normalizeRole(value) {
    const role = String(value || 'student').trim().toLowerCase();
    return ROLES.includes(role) ? role : 'student';
  }

  function isStaff(value) {
    return STAFF_ROLES.includes(normalizeRole(value));
  }

  function isStudent(value) {
    return normalizeRole(value) === 'student';
  }

  function workspaceForRole(value) {
    return WORKSPACES[normalizeRole(value)];
  }

  /**
   * The workspace that owns a role's dashboard, or null for an unknown role.
   * Callers use the null to fall back instead of sending someone to a page
   * their role guard will reject.
   */
  function landingForRole(value) {
    const role = String(value || '').trim().toLowerCase();
    return WORKSPACES[role] || null;
  }

  /**
   * Returns the student workspace URL for a catalog visit, or null when the
   * visitor is allowed to stay in the catalog.
   */
  function catalogRedirect(value, search) {
    if (isStaff(value)) return null;
    return workspaceForRole(value) + (search || '');
  }

  /**
   * Decides what the catalog entry point does for the current session.
   *
   * A visitor reads the catalog and a roadmap; a lesson link still asks for an
   * account. A signed-in student is sent to their workspace, staff stay. The
   * bare app root is the front door, so everyone signed in lands on the
   * workspace for their role.
   *
   * @param {{authenticated?: boolean, role?: string, bareRoot?: boolean, hasLesson?: boolean,
   *   hasCourse?: boolean, hasLevel?: boolean, search?: string}} options
   * @returns {{action: 'redirect', target: string, needsLogin?: boolean} |
   *   {action: 'render', view: 'catalog'|'roadmap', role: string, isStaff: boolean, isVisitor: boolean}}
   */
  function catalogRoute(options) {
    const opts = options || {};
    const search = opts.search || '';
    const authenticated = Boolean(opts.authenticated);
    const role = authenticated ? normalizeRole(opts.role) : 'visitor';
    const isStaff = authenticated && STAFF_ROLES.includes(role);

    if (opts.bareRoot) {
      return authenticated
        ? { action: 'redirect', target: landingForRole(role) || 'profile.html' }
        : { action: 'redirect', target: 'index.html' + search };
    }

    if (opts.hasLesson) {
      if (!authenticated) return { action: 'redirect', target: 'login.html', needsLogin: true };
      return { action: 'redirect', target: (isStaff ? WORKSPACES.teacher : WORKSPACES.student) + search };
    }

    if (authenticated && !isStaff) {
      return { action: 'redirect', target: workspaceForRole(role) + search };
    }

    return {
      action: 'render',
      view: opts.hasCourse && opts.hasLevel ? 'roadmap' : 'catalog',
      role,
      isStaff,
      isVisitor: !authenticated
    };
  }

  /**
   * Removes the courses the founder took out of the public preview.
   *
   * Signed-in people see the whole manifest; a visitor does not see a course
   * whose syllabus is not public. `hiddenCourseIds` may be a Set or an array.
   *
   * @param {Array<{id: string}>} courses
   * @param {Iterable<string>} hiddenCourseIds
   * @param {boolean} authenticated
   * @returns {Array<{id: string}>}
   */
  function visibleCourses(courses, hiddenCourseIds, authenticated) {
    const list = Array.isArray(courses) ? courses : [];
    if (authenticated) return list.slice();
    const hidden = new Set(hiddenCourseIds || []);
    return list.filter(course => course && !hidden.has(course.id));
  }

  global.CosyAccess = {
    ROLES,
    STAFF_ROLES,
    normalizeRole,
    isStaff,
    isStudent,
    workspaceForRole,
    landingForRole,
    catalogRedirect,
    catalogRoute,
    visibleCourses
  };
})(typeof window !== 'undefined' ? window : globalThis);
