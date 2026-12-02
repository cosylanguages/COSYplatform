/**
 * COSYplatform - CosyProgress
 * Handles saving and loading student lesson answers with Supabase sync and localStorage fallback.
 *
 * @typedef {Object} LessonAnswerPayload
 * @property {string} student_id - Authenticated student UUID
 * @property {string} lesson_id - Unique lesson identifier or path
 * @property {string} field_key - Exercise or input field identifier
 * @property {any} value - Student's saved answer value
 * @property {boolean|null} [is_correct] - Optional correctness state
 * @property {string} [updated_at] - ISO timestamp string
 */

window.CosyProgress = window.CosyProgress || {};

(function(global) {
  'use strict';

  const debounceTimers = new Map();
  // Serialize writes and resets per student/lesson so an in-flight upsert cannot
  // finish after a reset and recreate an answer that was just deleted.
  const lessonOperationQueues = new Map();
  const PENDING_STORAGE_KEY_PREFIX = 'cosy_pending_answers';
  const DEBOUNCE_DELAY = 800; // ms
  let queueRevision = 0;

  function getClient() {
    return (global.CosyAuth && global.CosyAuth.client) ? global.CosyAuth.client : null;
  }

  function getActiveEnrollmentId() {
    return (global.CosyAuth && global.CosyAuth.activeEnrollmentId) || null;
  }

  function pendingKey(lessonId, fieldKey, enrollmentId) {
    return enrollmentId
      ? `${enrollmentId}::${lessonId}::${fieldKey}`
      : `${lessonId}::${fieldKey}`;
  }

  async function getUserId() {
    const client = getClient();
    if (!client) return null;
    try {
      const { data: { session } } = await client.auth.getSession();
      return (session && session.user) ? session.user.id : null;
    } catch (e) {
      return null;
    }
  }

  function getStorageKey(userId) {
    return userId ? `${PENDING_STORAGE_KEY_PREFIX}_${userId}` : PENDING_STORAGE_KEY_PREFIX;
  }

  function getPendingFromStorage(userId) {
    try {
      const key = getStorageKey(userId);
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : {};
    } catch (e) {
      return {};
    }
  }

  function savePendingToStorage(userId, obj) {
    try {
      const key = getStorageKey(userId);
      localStorage.setItem(key, JSON.stringify(obj));
    } catch (e) {}
  }

  function queuePendingItem(userId, lessonId, fieldKey, value, isCorrect, enrollmentId) {
    const key = pendingKey(lessonId, fieldKey, enrollmentId);
    const stored = getPendingFromStorage(userId);
    const item = { userId, lessonId, fieldKey, value, isCorrect: isCorrect ?? null, enrollmentId: enrollmentId || null, time: Date.now(), revision: `${Date.now()}-${++queueRevision}-${Math.random().toString(36).slice(2)}` };
    stored[key] = item;
    savePendingToStorage(userId, stored);
    return item.revision;
  }

  function removePendingItem(userId, lessonId, fieldKey, expectedRevision, enrollmentId) {
    const key = pendingKey(lessonId, fieldKey, enrollmentId);
    const stored = getPendingFromStorage(userId);
    // An older in-flight request must never erase a newer locally queued value.
    if (stored[key] && stored[key].revision === expectedRevision) {
      delete stored[key];
      savePendingToStorage(userId, stored);
    }
  }

  function enqueueLessonOperation(userId, lessonId, operation) {
    const key = `${userId}::${lessonId}`;
    const previous = lessonOperationQueues.get(key) || Promise.resolve();
    const current = previous.catch(() => {}).then(operation);
    lessonOperationQueues.set(key, current);
    // Clean up only if this is still the newest operation for this lesson.
    current.then(
      () => { if (lessonOperationQueues.get(key) === current) lessonOperationQueues.delete(key); },
      () => { if (lessonOperationQueues.get(key) === current) lessonOperationQueues.delete(key); }
    );
    return current;
  }

  async function performUpsertNow(userId, lessonId, fieldKey, value, isCorrect, expectedRevision, enrollmentId) {
    const client = getClient();
    if (!client) return false;

    const currentUserId = await getUserId();
    if (!currentUserId || currentUserId !== userId) return false;

    try {
      const payload = {
        student_id: currentUserId,
        lesson_id: lessonId,
        field_key: fieldKey,
        value: value,
        is_correct: isCorrect !== undefined ? isCorrect : null,
        updated_at: new Date().toISOString()
      };
      if (enrollmentId) payload.enrollment_id = enrollmentId;

      const { error } = await client
        .from('lesson_answers')
        .upsert(payload, { onConflict: 'student_id,lesson_id,field_key' });

      if (error) {
        console.warn('CosyProgress: upsert error', error);
        return false;
      }
      removePendingItem(currentUserId, lessonId, fieldKey, expectedRevision, enrollmentId);
      return true;
    } catch (err) {
      console.warn('CosyProgress: save error', err);
      return false;
    }
  }

  function performUpsert(userId, lessonId, fieldKey, value, isCorrect, expectedRevision, enrollmentId) {
    return enqueueLessonOperation(userId, lessonId, () =>
      performUpsertNow(userId, lessonId, fieldKey, value, isCorrect, expectedRevision, enrollmentId)
    );
  }

  const CosyProgress = {
    /**
     * Saves an answer with ~800ms debounce. Updates offline queue and attempts sync.
     */
    async saveAnswer(lessonId, fieldKey, value, isCorrect) {
      if (!lessonId || !fieldKey) return;

      const userId = await getUserId();
      if (!userId) return;

      const enrollmentId = getActiveEnrollmentId();
      const revision = queuePendingItem(userId, lessonId, fieldKey, value, isCorrect, enrollmentId);

      const timerKey = `${userId}::${lessonId}::${fieldKey}::${enrollmentId || 'none'}`;
      if (debounceTimers.has(timerKey)) {
        clearTimeout(debounceTimers.get(timerKey));
      }

      const timer = setTimeout(async () => {
        debounceTimers.delete(timerKey);
        try {
          await performUpsert(userId, lessonId, fieldKey, value, isCorrect, revision, enrollmentId);
        } catch (err) {
          console.warn('CosyProgress: error performing debounced upsert', err);
        }
      }, DEBOUNCE_DELAY);

      debounceTimers.set(timerKey, timer);
    },

    /**
     * Loads answers for a given lessonId from Supabase.
     * Returns an object mapping field_key -> value.
     */
    async loadAnswers(lessonId) {
      if (!lessonId) return {};

      const client = getClient();
      if (!client) return {};

      const userId = await getUserId();
      if (!userId) return {};

      const enrollmentId = getActiveEnrollmentId();

      // Keep this user's unsynced answers usable if the server read is unavailable.
      const pendingAnswers = {};
      const pending = getPendingFromStorage(userId);
      Object.values(pending).forEach(item => {
        if (item && item.userId === userId && item.lessonId === lessonId && item.fieldKey) {
          if (!enrollmentId || !item.enrollmentId || item.enrollmentId === enrollmentId) {
            pendingAnswers[item.fieldKey] = item.value;
          }
        }
      });

      try {
        const baseQuery = () => client
          .from('lesson_answers')
          .select('field_key, value, is_correct, updated_at, enrollment_id')
          .eq('student_id', userId)
          .eq('lesson_id', lessonId);

        let rows = [];
        if (enrollmentId) {
          const [scoped, legacy] = await Promise.all([
            baseQuery().eq('enrollment_id', enrollmentId),
            baseQuery().is('enrollment_id', null)
          ]);
          if (scoped.error && legacy.error) return pendingAnswers;
          rows = [...(legacy.data || []), ...(scoped.data || [])];
        } else {
          const { data, error } = await baseQuery();
          if (error || !data) return pendingAnswers;
          rows = data;
        }

        const answers = {};
        rows.forEach(item => {
          answers[item.field_key] = item.value;
        });

        // Locally queued answers are newer than the last successful server sync.
        return Object.assign(answers, pendingAnswers);
      } catch (err) {
        console.warn('CosyProgress: loadAnswers error', err);
        return pendingAnswers;
      }
    },

    /**
     * Clears this authenticated student's saved answers for one lesson.
     * Returns false when the server cannot confirm the deletion, so the UI
     * does not claim a reset that would reappear on the next lesson load.
     */
    async clearLessonAnswers(lessonId) {
      if (!lessonId) return false;
      const client = getClient();
      const userId = await getUserId();
      if (!client || !userId) return false;
      const enrollmentId = getActiveEnrollmentId();

      // Capture only the queued revisions that existed when reset began. Saves
      // made while reset is running must remain queued and run after the delete.
      const pendingAtReset = getPendingFromStorage(userId);
      const resetRevisions = new Map();
      Object.entries(pendingAtReset).forEach(([key, item]) => {
        if (item && item.userId === userId && item.lessonId === lessonId) {
          if (!enrollmentId || !item.enrollmentId || item.enrollmentId === enrollmentId) {
            resetRevisions.set(key, item.revision);
          }
        }
      });

      // Cancel delayed writes. Already-running writes are serialized ahead of
      // the delete below, so they cannot recreate rows after reset verification.
      const timerSuffix = `::${enrollmentId || 'none'}`;
      for (const [timerKey, timer] of debounceTimers.entries()) {
        if (timerKey.startsWith(`${userId}::${lessonId}::`) && timerKey.endsWith(timerSuffix)) {
          clearTimeout(timer);
          debounceTimers.delete(timerKey);
        }
      }

      return enqueueLessonOperation(userId, lessonId, async () => {
        try {
          if (enrollmentId) {
            const [scopedDelete, legacyDelete] = await Promise.all([
              client.from('lesson_answers').delete()
                .eq('student_id', userId).eq('lesson_id', lessonId).eq('enrollment_id', enrollmentId),
              client.from('lesson_answers').delete()
                .eq('student_id', userId).eq('lesson_id', lessonId).is('enrollment_id', null)
            ]);
            if (scopedDelete.error || legacyDelete.error) {
              console.warn('CosyProgress: clear answers error', scopedDelete.error || legacyDelete.error);
              return false;
            }
          } else {
            const { error } = await client
              .from('lesson_answers')
              .delete()
              .eq('student_id', userId)
              .eq('lesson_id', lessonId);
            if (error) {
              console.warn('CosyProgress: clear answers error', error);
              return false;
            }
          }

          // Some RLS configurations can make DELETE affect zero rows without
          // returning an error. Verify the product's answers are actually gone
          // before discarding the local retry queue or telling the student reset
          // worked.
          let remainingCount = 0;
          if (enrollmentId) {
            const [scopedRemaining, legacyRemaining] = await Promise.all([
              client.from('lesson_answers').select('field_key')
                .eq('student_id', userId).eq('lesson_id', lessonId).eq('enrollment_id', enrollmentId),
              client.from('lesson_answers').select('field_key')
                .eq('student_id', userId).eq('lesson_id', lessonId).is('enrollment_id', null)
            ]);
            if (scopedRemaining.error || legacyRemaining.error) {
              console.warn('CosyProgress: answer reset could not be verified', scopedRemaining.error || legacyRemaining.error);
              return false;
            }
            remainingCount = (scopedRemaining.data || []).length + (legacyRemaining.data || []).length;
          } else {
            const { data: remaining, error: verifyError } = await client
              .from('lesson_answers')
              .select('field_key')
              .eq('student_id', userId)
              .eq('lesson_id', lessonId);
            if (verifyError || !Array.isArray(remaining)) {
              console.warn('CosyProgress: answer reset could not be verified', verifyError);
              return false;
            }
            remainingCount = remaining.length;
          }
          if (remainingCount > 0) {
            console.warn('CosyProgress: answer reset left rows behind');
            return false;
          }

          const pending = getPendingFromStorage(userId);
          resetRevisions.forEach((revision, key) => {
            if (pending[key] && pending[key].revision === revision) delete pending[key];
          });
          savePendingToStorage(userId, pending);
          return true;
        } catch (err) {
          console.warn('CosyProgress: clear answers error', err);
          return false;
        }
      });
    },

    /**
     * Immediately flushes debounced / unsynced pending answers to Supabase.
     */
    async flush() {
      for (const [timerKey, timer] of debounceTimers.entries()) {
        clearTimeout(timer);
      }
      debounceTimers.clear();

      const client = getClient();
      const currentUserId = await getUserId();
      if (!client || !currentUserId) return;

      const stored = getPendingFromStorage(currentUserId);
      const entries = Object.entries(stored);

      if (entries.length === 0) return;

      for (const [key, item] of entries) {
        if (item.userId && item.userId !== currentUserId) continue;
        const success = await performUpsert(currentUserId, item.lessonId, item.fieldKey, item.value, item.isCorrect, item.revision, item.enrollmentId || null);
        if (!success) {
          break;
        }
      }
    }
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('online', () => {
      CosyProgress.flush();
    });
    window.addEventListener('beforeunload', () => {
      CosyProgress.flush();
    });
  }

  global.CosyProgress = CosyProgress;
})(typeof window !== 'undefined' ? window : this);
