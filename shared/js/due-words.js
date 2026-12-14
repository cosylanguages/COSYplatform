/**
 * A deadline said in days, for every role.
 *
 * "14/12" makes the reader do arithmetic, and 24-hour arithmetic is wrong for
 * people: a deadline at 23:00 tonight is due today, not tomorrow. So the
 * distance is counted in local calendar days and each workspace supplies the
 * words under its own key prefix.
 */
(function () {
  'use strict';

  function startOfDay(ms) {
    const date = new Date(ms);
    date.setHours(0, 0, 0, 0);
    return date.getTime();
  }

  // 0 is today, 1 is tomorrow, negative is past. null means "no deadline".
  function daysUntil(dueAt, now) {
    if (!dueAt) return null;
    const at = new Date(dueAt).getTime();
    if (Number.isNaN(at)) return null;
    return Math.round((startOfDay(at) - startOfDay(now == null ? Date.now() : now)) / 86400000);
  }

  // { key, params } for a caller that owns the words: prefix + '.dueToday' and friends.
  function words(dueAt, now, prefix) {
    const days = daysUntil(dueAt, now);
    if (days === null) return null;
    const ns = prefix || 'student.attention';
    if (days < -1) return { key: ns + '.dueOverdue', params: { count: Math.abs(days) } };
    if (days === -1) return { key: ns + '.dueOverdueOne' };
    if (days === 0) return { key: ns + '.dueToday' };
    if (days === 1) return { key: ns + '.dueTomorrow' };
    return { key: ns + '.dueIn', params: { count: days } };
  }

  window.CosyDueWords = { daysUntil, words };
})();
