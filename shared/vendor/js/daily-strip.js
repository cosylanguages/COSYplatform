/**
 * COSYlanguages Daily Strip Component Engine
 * File: js/daily-strip.js
 *
 * Integrated with COSYpractice (https://cosylanguages.github.io/COSYpractice/):
 * - Unified day streak (`cosy-streak`, `practice_streak`)
 * - Direct deep-link launchers to interactive practice modules
 * - Daily Challenge sync matching COSYpractice's 7-day schedule
 */

(function () {
    'use strict';

    // Chrome labels follow the language the strip is practising, not the interface
    // language. The dictionary is fetched from data/ui/<lang>.json and cached for the
    // session; English literals remain the last-resort fallback. `dailyUi` is null
    // until the fetch settles, so the first paint can use window.t() if a host has it.
    let dailyUi = null;
    const t = (key, fallback) => {
        if (dailyUi) return dailyUi[key] || fallback;
        const value = (typeof window !== 'undefined' && window.t) ? window.t(key) : '';
        return value || fallback;
    };

    const COSY_DICTIONARY_DAILY_BASE = 'https://cosylanguages.github.io/COSYdictionary/daily/';

    // Inline line-art icons keep the strip independent of emoji fonts.
    const ICON_SVG = {
        spark: '<path d="M12 3.5l1.7 5.1 5.1 1.7-5.1 1.7L12 17.1l-1.7-5.1-5.1-1.7 5.1-1.7z"/>',
        speak: '<path d="M4 5h16v10H9l-5 4V5z"/><path d="M8 9h8M8 12h5"/>',
        write: '<path d="M4 20l4-1 10-10-3-3L5 16l-1 4z"/><path d="M13 6l3 3"/>',
        fact: '<path d="M9 18h6M10 21h4"/><path d="M8 14a5 5 0 1 1 8 0c-.8.8-1.3 1.7-1.4 3H9.4c-.1-1.3-.6-2.2-1.4-3z"/>',
        book: '<path d="M4 5h6a2 2 0 0 1 2 2v12a2 2 0 0 0-2-2H4z"/><path d="M20 5h-6a2 2 0 0 0-2 2v12a2 2 0 0 1 2-2h6z"/>',
        palette: '<path d="M12 3a9 9 0 1 0 0 18h1.5a2 2 0 0 0 0-4H12a2 2 0 0 1 0-4h4a5 5 0 0 0 5-5c0-3-4-5-9-5z"/><circle cx="7.5" cy="10" r=".8"/><circle cx="10" cy="6.5" r=".8"/><circle cx="15" cy="7" r=".8"/>',
        chat: '<path d="M4 5h16v10H9l-5 4V5z"/><path d="M8 9h8M8 12h5"/>',
        link: '<path d="M10 13a5 5 0 0 0 7 0l2-2a5 5 0 0 0-7-7l-1 1"/><path d="M14 11a5 5 0 0 0-7 0l-2 2a5 5 0 0 0 7 7l1-1"/>',
        letter: '<path d="M5 19L12 5l7 14"/><path d="M8 14h8"/>',
        puzzle: '<path d="M10 4h4v3a2 2 0 1 0 4 0V4h2v6h-3a2 2 0 1 0 0 4h3v6h-6v-3a2 2 0 1 0-4 0v3H4v-6h3a2 2 0 1 0 0-4H4V4h6z"/>',
        flame: '<path d="M12 3c1 4 4 5 4 9a4 4 0 0 1-8 0c0-2 1-3 2-4 0 2 1 3 2 3 0-2-1-4 0-8z"/>',
        globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 4 6 4 9s-1 6-4 9c-3-3-4-6-4-9s1-6 4-9z"/>',
        eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
        eyeOff: '<path d="M3 3l18 18"/><path d="M10.6 6.2A10.8 10.8 0 0 1 12 6c6 0 10 6 10 6a18 18 0 0 1-3.2 3.8"/><path d="M6.2 6.2C3.4 8 2 12 2 12s4 6 10 6c1.3 0 2.5-.3 3.6-.7"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
        listen: '<path d="M4 10v4h3l5 4V6l-5 4H4z"/><path d="M16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"/>',
        clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
        ruler: '<path d="M4 17L17 4l3 3L7 20z"/><path d="M8 13l3 3M11 10l3 3M14 7l3 3"/>',
        share: '<path d="M12 16V4"/><path d="M8 8l4-4 4 4"/><path d="M5 20h14"/>',
        download: '<path d="M12 4v12"/><path d="M7 11l5 5 5-5"/><path d="M5 20h14"/>'
    };

    function icon(name) {
        const svg = ICON_SVG[name] || ICON_SVG.spark;
        return `<span class="daily-strip-icon" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false">${svg}</svg></span>`;
    }

    const COSY_PRACTICE_BASE = 'https://cosylanguages.github.io/COSYpractice/';
    const COSY_HUB_DATA_BASE = 'https://cosylanguages.github.io/COSYlanguages/data/daily/';
    const COSY_UI_BASE = 'https://cosylanguages.github.io/COSYlanguages/data/ui/';
    const COSY_DAILY_BOARD_URL = 'https://cosylanguages.github.io/COSYlanguages/daily/';
    const COSY_GAMES_BASE = 'https://cosylanguages.github.io/COSYgames/';

    // A failed calendar fetch is remembered only for the life of the page. Caching it
    // for the session left the strip empty after a deploy until the tab was closed.
    const missingCalendarKeys = new Set();

    // Each daily file has exactly one owner: COSYpractice publishes the speaking and
    // writing prompts, this repository publishes the fun facts. COSYdictionary holds the
    // vocabulary calendars only, so it is not a fallback for any of them.
    const DAILY_SOURCES = {
        speaking: [COSY_PRACTICE_BASE + 'data/daily/'],
        writing: [COSY_PRACTICE_BASE + 'data/daily/'],
        facts: [COSY_HUB_DATA_BASE]
    };

    // Every tab a strip can show. A host picks and orders them with data-slots="word,phrasal-verb";
    // without it a strip shows the default four below. `calendar` names the COSYdictionary calendar slot a tab reads.
    const TAB_REGISTRY = {
        speaking: { id: 'speaking', label: 'Speaking Prompt', labelKey: 'strip_tab_speaking', icon: 'speak' },
        writing: { id: 'writing', label: 'Writing Prompt', labelKey: 'strip_tab_writing', icon: 'write' },
        fact: { id: 'fact', label: 'Fun Fact', labelKey: 'strip_tab_fact', icon: 'fact' },
        word: { id: 'word', label: 'Word of the Day', labelKey: 'strip_tab_word', icon: 'book', calendar: 'word' },
        noun: { id: 'noun', label: 'Noun of the Day', labelKey: 'strip_tab_noun', icon: 'book', calendar: 'noun' },
        adjective: { id: 'adjective', label: 'Adjective of the Day', labelKey: 'strip_tab_adjective', icon: 'palette', calendar: 'adjective' },
        idiom: { id: 'idiom', label: 'Idiom of the Day', labelKey: 'strip_tab_idiom', icon: 'chat', calendar: 'idiom' },
        'phrasal-verb': { id: 'phrasal-verb', label: 'Phrasal Verb of the Day', labelKey: 'strip_tab_phrasal_verb', icon: 'link', calendar: 'phrasal-verb' },
        verb: { id: 'verb', label: 'Verb of the Day', labelKey: 'strip_tab_verb', icon: 'letter', calendar: 'verb' },
        'verb-prep': { id: 'verb-prep', label: 'Verb + Preposition', labelKey: 'strip_tab_verb_prep', icon: 'puzzle', calendar: 'verb-prep' }
    };
    const TABS_CONFIG = ['speaking', 'writing', 'fact'].map(id => TAB_REGISTRY[id]);

    // COSYpractice 7-day rotating schedule mapping
    const DAILY_SCHEDULE = {
        0: { cat: 'speaking', label: 'Speaking Fluency', labelKey: 'strip_sched_speaking_fluency', icon: 'speak', theme: 'speaking' },
        1: { cat: 'writing', label: 'Writing & Expression', labelKey: 'strip_sched_writing_expression', icon: 'write', theme: 'writing' },
        2: { cat: 'grammar', label: 'Grammar Accuracy', labelKey: 'strip_sched_grammar_accuracy', icon: 'ruler', theme: 'all' },
        3: { cat: 'speaking', label: 'Speaking Conversation', labelKey: 'strip_sched_speaking_conversation', icon: 'speak', theme: 'speaking' },
        4: { cat: 'writing', label: 'Writing & Opinion', labelKey: 'strip_sched_writing_opinion', icon: 'write', theme: 'writing' },
        5: { cat: 'vocabulary', label: 'Vocabulary Expansion', labelKey: 'strip_sched_vocabulary_expansion', icon: 'book', theme: 'all' },
        6: { cat: 'speaking', label: 'Weekend Speaking Club', labelKey: 'strip_sched_weekend_speaking', icon: 'speak', theme: 'speaking' }
    };

    function getDayOfYear() {
        const now = new Date();
        const start = new Date(now.getFullYear(), 0, 0);
        const diff = now - start + (start.getTimezoneOffset() - now.getTimezoneOffset()) * 60 * 1000;
        return Math.floor(diff / 86400000);
    }

    function getTodayKey() {
        const d = new Date();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${d.getFullYear()}-${month}-${day}`;
    }

    function getYesterdayKey() {
        const d = new Date();
        d.setDate(d.getDate() - 1);
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${d.getFullYear()}-${month}-${day}`;
    }

    function getTodaySchedule() {
        const dayOfWeek = new Date().getDay();
        return DAILY_SCHEDULE[dayOfWeek] || DAILY_SCHEDULE[0];
    }

    function getUnifiedStreak() {
        const s1 = parseInt(localStorage.getItem('cosy-streak') || '0', 10);
        const s2 = parseInt(localStorage.getItem('practice_streak') || '0', 10);
        return Math.max(s1, s2, 0);
    }

    function getUnifiedPoints() {
        return parseInt(localStorage.getItem('cosy_total_points') || '0', 10);
    }

    function getDoneTabs() {
        try {
            const raw = localStorage.getItem(`cosy.dailyDone.${getTodayKey()}`);
            const ids = raw ? JSON.parse(raw) : [];
            return Array.isArray(ids) ? ids : [];
        } catch (e) {
            return [];
        }
    }

    function setDoneTabs(ids) {
        try {
            localStorage.setItem(`cosy.dailyDone.${getTodayKey()}`, JSON.stringify(ids));
        } catch (e) {
            // Ignore storage quota or privacy-mode errors
        }
        document.dispatchEvent(new CustomEvent('cosyDailyProgress', { detail: { date: getTodayKey(), doneIds: ids.slice() } }));
    }

    function isTabDone(id) {
        return getDoneTabs().indexOf(id) !== -1;
    }

    function markTabDone(id, done) {
        const ids = getDoneTabs();
        const at = ids.indexOf(id);
        if (done === false) {
            if (at !== -1) ids.splice(at, 1);
        } else if (at === -1) {
            ids.push(id);
        }
        setDoneTabs(ids);
        return ids;
    }

    function isPracticeDoneToday() {
        const todayStr = getTodayKey();
        const lastPractice = localStorage.getItem('cosy-last-practice');
        const dcLast = localStorage.getItem('dc_last_completed');
        return lastPractice === todayStr || dcLast === todayStr;
    }

    async function fetchCategoryData(lang, category) {
        const cacheKey = `cosy_daily_${lang}_${category}`;
        try {
            const cached = sessionStorage.getItem(cacheKey);
            if (cached) {
                return JSON.parse(cached);
            }
        } catch (e) {
            // Ignore sessionStorage access errors
        }

        const remoteCategory = category === 'fact' ? 'facts' : category;
        const bases = DAILY_SOURCES[remoteCategory] || [COSY_DICTIONARY_DAILY_BASE];

        for (const base of bases) {
            try {
                const res = await fetch(`${base}${lang}/${remoteCategory}.json`);
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                const data = await res.json();
                if (Array.isArray(data) && data.length > 0) {
                    try {
                        sessionStorage.setItem(cacheKey, JSON.stringify(data));
                    } catch (e) {
                        // Ignore storage quota errors
                    }
                    return data;
                }
            } catch (err) {
                // Try the next location; the caller falls back to built-in prompts if none has data
            }
        }
        return null;
    }

    // The band guides ship in English inside this file; data/daily/<lang>/band-guide.json carries the same
    // structure per language, including the exams that actually certify *that* language. Anything missing
    // from a translation falls back to the English guide rather than leaving a gap in the panel.
    async function fetchBandGuide(lang) {
        const cacheKey = `cosy_band_guide_${lang}`;
        try {
            const cached = sessionStorage.getItem(cacheKey);
            if (cached) return JSON.parse(cached);
        } catch (e) {
            // Ignore sessionStorage access errors
        }

        try {
            const res = await fetch(`${COSY_HUB_DATA_BASE}${lang}/band-guide.json`);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data = await res.json();
            if (!data || !data.bands) return null;
            try {
                sessionStorage.setItem(cacheKey, JSON.stringify(data));
            } catch (e) {
                // Ignore storage quota errors
            }
            return data;
        } catch (err) {
            return null;
        }
    }

    // The strip's own chrome (tabs, Level:, Follow-up questions, Listen, Mark done,
    // Hide answer) is translated from the dictionary of the language being practised.
    // The five interface languages have a full data/ui dictionary; the other daily
    // languages fall back to data/daily/<lang>/strip-ui.json, then to the English
    // literals in this file.
    const UI_DICTIONARY_LANGS = ['en', 'fr', 'it', 'ru', 'el'];
    async function fetchUiDictionary(lang) {
        const cacheKey = `cosy_strip_ui_v3_${lang}`;
        try {
            const cached = sessionStorage.getItem(cacheKey);
            if (cached) return JSON.parse(cached);
        } catch (e) {
            // Ignore sessionStorage access errors
        }

        try {
            const url = UI_DICTIONARY_LANGS.includes(lang)
                ? `${COSY_UI_BASE}${lang}.json`
                : `${COSY_HUB_DATA_BASE}${lang}/strip-ui.json`;
            const res = await fetch(url, { cache: 'no-cache' });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data = await res.json();
            if (!data || typeof data !== 'object') return {};
            try {
                sessionStorage.setItem(cacheKey, JSON.stringify(data));
            } catch (e) {
                // Ignore storage quota errors
            }
            return data;
        } catch (err) {
            return {};
        }
    }

    // ---- Dictionary-backed calendar (COSYdictionary/daily/<lang>/calendar/<slot>/YYYY-MM.json) ----
    const CALENDAR_LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

    // Calendar levels to try for a strip level band, most wanted first. Each of the six
    // bands asks for its own level; pickCalendarCard falls back to the nearest published
    // one when a slot has no card at that level (idioms start at B1, phrasal verbs at A2).
    function calendarLevelPreference(selectedLevel, dayOfYear, slot) {
        const band = normalizeBand(selectedLevel);
        if (!band) return ['A1'];
        // Idioms and phrasal verbs start at A2; A1 readers take the easiest card there.
        if (band === 'a1' && (!slot || slot === 'idiom' || slot === 'phrasal-verb')) return ['A2'];
        return [band.toUpperCase()];
    }

    // Choose one level's card from a calendar day; falls back to the nearest level the language has.
    function pickCalendarCard(day, selectedLevel, dayOfYear, slot) {
        if (!day || typeof day !== 'object') return null;
        const available = Object.keys(day).filter(l => day[l] && day[l].word);
        if (!available.length) return null;
        const prefs = calendarLevelPreference(selectedLevel, dayOfYear, slot);
        const hit = prefs.find(l => available.includes(l));
        if (hit) return { level: hit, card: day[hit] };
        const want = CALENDAR_LEVELS.indexOf(prefs[0]);
        available.sort((a, b) => Math.abs(CALENDAR_LEVELS.indexOf(a) - want) - Math.abs(CALENDAR_LEVELS.indexOf(b) - want));
        return { level: available[0], card: day[available[0]] };
    }

    // Returns the day object for dateKey, or null when the language/month has no calendar.
    // A missing calendar is remembered for the session so we do not re-request a 404.
    async function fetchCalendarDay(lang, slot, dateKey) {
        const month = dateKey.slice(0, 7);
        const cacheKey = `cosy_daily_cal_${lang}_${slot}_${month}`;
        let cal = null;
        try {
            const cached = sessionStorage.getItem(cacheKey);
            if (cached) cal = JSON.parse(cached);
        } catch (e) {
            // Ignore sessionStorage access/parse errors
        }
        // Older versions cached a failed fetch as {missing:true}; ignore it so the
        // calendar can heal as soon as the file exists.
        if (cal && (cal.missing || !cal.days)) cal = null;
        if (!cal) {
            if (missingCalendarKeys.has(cacheKey)) return null;
            try {
                const res = await fetch(`${COSY_DICTIONARY_DAILY_BASE}${lang}/calendar/${slot}/${month}.json`, { cache: 'no-store' });
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                cal = await res.json();
            } catch (err) {
                missingCalendarKeys.add(cacheKey);
                return null;
            }
            try {
                sessionStorage.setItem(cacheKey, JSON.stringify(cal));
            } catch (e) {
                // Ignore storage quota errors
            }
        }
        return (cal && cal.days && cal.days[dateKey]) || null;
    }

    function calendarCardToItem(pick, slot) {
        const c = pick.card;
        const item = {
            definition: c.definition,
            example: c.example,
            literal_meaning: c.literal_meaning,
            emoji: c.emoji,
            // verb cards come from cumulative pools, so show the verb's own level, not the pool it was drawn for
            level: (slot === 'verb' || slot === 'verb-prep') && c.level ? c.level : pick.level,
            fromCalendar: true,
            preposition: c.preposition,
            prepositions: c.prepositions,
            case: c.case,
            pattern: c.pattern,
            common_mistake: c.common_mistake,
            review: Boolean(c.review),
            slotLevel: c.slot_level || pick.level,
            derivatives: c.derivatives,
            antonyms: c.antonyms,
            synonyms: c.synonyms
        };
        if (slot === 'word' || slot === 'noun' || slot === 'adjective') {
            // "la gare", "l'orage": no space after an elided article
            const article = c.article ? c.article + (/['’]$/.test(c.article) ? '' : ' ') : '';
            item.text = article + c.word;
            item.pos = c.pos;
            item.transcription = c.transcription;
        } else if (slot === 'verb' || slot === 'verb-prep') {
            const prep = slot === 'verb-prep' && c.preposition && c.preposition !== 'none' ? ` ${c.preposition}` : '';
            item.text = c.word + prep;
            item.transcription = c.transcription;
        } else {
            item.idiom = c.word;
            item.transcription = c.transcription;
        }
        return item;
    }


    // General-course speaking cards carry an activity key; the chip shows a readable label for it.
    // A role-play or interview card has a matching COSYgames surface. These links
    // are derived from the card activity, so the daily data stays free of game URLs.
    function gamePracticeLink(item, lang) {
        const level = item.level || '';
        if (!level) return null;
        if (item.activity === 'role-play' && ['en', 'fr', 'it', 'ru', 'el'].includes(lang)) {
            return {
                href: `${COSY_GAMES_BASE}roleplay/?level=${encodeURIComponent(level)}&lang=${encodeURIComponent(lang)}`,
                labelKey: 'strip_game_role_play',
                fallback: 'Practise the scene in Roleplay'
            };
        }
        if (item.activity === 'interview' && ['en', 'fr', 'ru'].includes(lang)) {
            return {
                href: `${COSY_GAMES_BASE}100-questions/?deck=interview&level=${encodeURIComponent(level)}`,
                labelKey: 'strip_game_interview',
                fallback: 'Practise interview questions'
            };
        }
        if (item.activity === 'describe' && ['en', 'fr', 'it', 'ru', 'el'].includes(lang)) {
            return {
                href: `${COSY_GAMES_BASE}scene-match/?mode=photo&track=general&level=${encodeURIComponent(level)}`,
                labelKey: 'strip_game_photo_description',
                fallback: 'Practise with a photo'
            };
        }
        return null;
    }

    const ACTIVITY_LABELS = {
        brainstorm: 'Brainstorm',
        analyse: 'Analyse',
        describe: 'Describe',
        compare: 'Compare',
        discuss: 'Discuss',
        narrate: 'Tell a story',
        'role-play': 'Role-play',
        'problem-solving': 'Problem-solving',
        interview: 'Interview',
        plan: 'Plan together',
        present: 'Present',
        identify: 'Identify'
    };

    // "45s", "1 min 30s", "2 min" — speaking times are stored in seconds.
    function formatDuration(seconds) {
        const total = Math.max(0, Math.round(Number(seconds) || 0));
        if (total < 60) return `${total}s`;
        const minutes = Math.floor(total / 60);
        const rest = total % 60;
        return rest ? `${minutes} min ${rest}s` : `${minutes} min`;
    }

    function buildPracticeRecordText({ lang, level, item, tabId, draft }) {
        const raw = item.raw || {};
        const track = item.track === 'general' ? 'General course' : 'Exam preparation';
        const lines = [
            'COSYlanguages daily practice',
            `Date: ${getTodayKey()}`,
            `Language: ${String(lang || '').toUpperCase()}`,
            `Level: ${String(level || item.level || '').toUpperCase()}`,
            `Track: ${track}`
        ];
        if (raw.exam) lines.push(`Exam: ${raw.exam}`);
        if (raw.part) lines.push(`Part: ${raw.part}`);
        if (raw.task) lines.push(`Task: ${raw.task}`);
        lines.push('', 'Prompt:', item.text);
        if (tabId === 'writing') {
            lines.push('', 'My draft:', (draft || '').trim() || '(not written yet)');
            if (item.checklist.length) {
                lines.push('', 'Self-check:');
                item.checklist.forEach(point => lines.push(`- ${point}`));
            }
        } else {
            lines.push('', 'My answer:', '(record your answer and attach the audio file)');
        }
        if (item.followUps.length) {
            lines.push('', 'Follow-up questions:');
            item.followUps.forEach((question, index) => lines.push(`${index + 1}. ${question}`));
        }
        return lines.join('\n');
    }

    // Offline last resort: one English prompt per CEFR band. The real prompts live in COSYpractice (data/daily),
    // so this is only used when every fetch fails.
    const BUILT_IN_PROMPTS = {
        speaking: {
            'a1': [{ prompt: "Introduce yourself: say your name, where you are from, and what languages you are learning.", level: 'A1' }],
            'a2': [{ prompt: "Describe your typical morning routine and what helps you wake up smoothly.", level: 'A2' }],
            'b1': [{ prompt: "Talk about a hobby you enjoy. Explain when you started it and why it matters to you.", level: 'B1' }],
            'b2': [{ prompt: "Describe a decision you made recently. What were the options, and how did you choose?", level: 'B2' }],
            'c1': [{ prompt: "Discuss how technology has changed the way people build and keep friendships.", level: 'C1' }],
            'c2': [{ prompt: "To what extent does speaking multiple languages alter an individual's worldview or cognitive perception?", level: 'C2' }]
        },
        writing: {
            'a1': [{ prompt: "Write 3-4 simple sentences about what you do every morning.", level: 'A1' }],
            'a2': [{ prompt: "Write a short paragraph describing your ideal relaxing day from morning to evening.", level: 'A2' }],
            'b1': [{ prompt: "Write a short email to a friend recommending a book or film you enjoyed, and explain why.", level: 'B1' }],
            'b2': [{ prompt: "Write an article for a local magazine about the advantages and disadvantages of working from home.", level: 'B2' }],
            'c1': [{ prompt: "Write a formal letter to a council explaining a local problem and proposing a solution.", level: 'C1' }],
            'c2': [{ prompt: "Write a persuasive essay on whether public transit should be free in major cities.", level: 'C2' }]
        }
    };

    const BAND_ORDER = ['a1', 'a2', 'b1', 'b2', 'c1', 'c2'];
    const LEVEL_LABELS = { 'a1': 'A1', 'a2': 'A2', 'b1': 'B1', 'b2': 'B2', 'c1': 'C1', 'c2': 'C2' };
    // Two-level values were the old filter. They are migrated to their lower level so a
    // stored preference keeps working, and expanded when a host passes them in data-levels.
    const LEGACY_BANDS = { 'b1-b2': ['b1', 'b2'], 'c1-c2': ['c1', 'c2'] };

    function normalizeBand(value) {
        const v = String(value || '').toLowerCase().trim();
        if (BAND_ORDER.includes(v)) return v;
        const pair = LEGACY_BANDS[v];
        return pair ? pair[0] : null;
    }

    // Fallback copy of window.COSY_DAILY_LEVELS in js/data/languages.js. Sibling repos
    // embed this file without the registry, so the daily ceiling must travel with the
    // component. Every language has curated daily cards at all six levels.
    const LEVELS_BY_LANG = {
        en: ['a1', 'a2', 'b1', 'b2', 'c1', 'c2'],
        fr: ['a1', 'a2', 'b1', 'b2', 'c1', 'c2'],
        ru: ['a1', 'a2', 'b1', 'b2', 'c1', 'c2'],
        it: ['a1', 'a2', 'b1', 'b2', 'c1', 'c2'],
        el: ['a1', 'a2', 'b1', 'b2', 'c1', 'c2'],
        de: ['a1', 'a2', 'b1', 'b2', 'c1', 'c2'],
        es: ['a1', 'a2', 'b1', 'b2', 'c1', 'c2'],
        pt: ['a1', 'a2', 'b1', 'b2', 'c1', 'c2'],
        hy: ['a1', 'a2', 'b1', 'b2', 'c1', 'c2'],
        ka: ['a1', 'a2', 'b1', 'b2', 'c1', 'c2'],
        tt: ['a1', 'a2', 'b1', 'b2', 'c1', 'c2'],
        ba: ['a1', 'a2', 'b1', 'b2', 'c1', 'c2'],
        cv: ['a1', 'a2', 'b1', 'b2', 'c1', 'c2'],
        br: ['a1', 'a2', 'b1', 'b2', 'c1', 'c2']
    };

    function levelsForLanguage(lang, override) {
        if (override) {
            const requested = String(override).split(',')
                .flatMap((x) => {
                    const token = x.trim().toLowerCase();
                    return LEGACY_BANDS[token] || (BAND_ORDER.includes(token) ? [token] : []);
                });
            if (requested.length) return BAND_ORDER.filter((band) => requested.includes(band));
        }
        const map = (typeof window !== 'undefined' && (window.COSY_DAILY_LEVELS || window.COSY_LANGUAGE_LEVELS)) || LEVELS_BY_LANG;
        const list = map[String(lang || '').toLowerCase()];
        if (!Array.isArray(list) || !list.length) return BAND_ORDER.slice();
        // A sibling repo may still ship the old two-level map; expand it rather than
        // silently dropping every band above A2.
        const expanded = list.flatMap((token) => {
            const value = String(token).toLowerCase().trim();
            return LEGACY_BANDS[value] || (BAND_ORDER.includes(value) ? [value] : []);
        });
        return BAND_ORDER.filter((band) => expanded.includes(band));
    }

    // A level chosen in one language may be above another language's ceiling. Keep the
    // learner at the nearest available band instead of showing an empty prompt.
    function clampLevel(level, allowed) {
        const bands = Array.isArray(allowed) && allowed.length ? allowed : BAND_ORDER;
        const norm = normalizeBand(level);
        if (!norm) return bands[0];
        if (bands.includes(norm)) return norm;
        const target = BAND_ORDER.indexOf(norm);
        return bands.reduce((best, band) => (
            Math.abs(BAND_ORDER.indexOf(band) - target) < Math.abs(BAND_ORDER.indexOf(best) - target) ? band : best
        ), bands[0]);
    }

    // CEFR levels are separate. B1 and B2 are two levels, not a range: a card tagged
    // B1 is B1 content and must not appear when the learner selected B2.
    function levelInBand(itemLevel, band) {
        if (!itemLevel) return false;
        const lvl = String(itemLevel).toLowerCase().trim();
        const target = normalizeBand(band);
        return Boolean(target) && lvl === target;
    }

    function pickItemForLevel(items, selectedLevel, dayIdx, track) {
        if (!items || items.length === 0) return null;
        // A1 is general-only. If the pool has no general card, return nothing rather
        // than falling back to an exam card. Above A1 the track filter keeps its old
        // forgiving fallback so a sparse level still shows a prompt.
        if (track === 'general' || track === 'exam') {
            const byTrack = items.filter((it) => (it && it.track === 'general' ? 'general' : 'exam') === track);
            if (byTrack.length > 0) items = byTrack;
            else if (normalizeBand(selectedLevel) === 'a1') return null;
        }
        const norm = normalizeBand(selectedLevel) || 'a1';
        const start = Math.max(0, BAND_ORDER.indexOf(norm));

        const distances = BAND_ORDER.map((b, i) => i)
            .sort((a, b) => Math.abs(a - start) - Math.abs(b - start) || a - b);
        const others = distances.filter((i) => i !== start);

        const poolAt = (i) => {
            const matching = items.filter((it) => levelInBand(it && it.level, BAND_ORDER[i]));
            if (matching.length === 0) return null;
            // hand-curated prompts written for one band win over loosely tagged ones
            const curated = matching.filter((it) => it.curated);
            return curated.length > 0 ? curated : matching;
        };

        for (const i of [start, ...others]) {
            const pool = poolAt(i);
            if (pool) return pool[dayIdx % pool.length];
        }

        return items[dayIdx % items.length];
    }

    // Last-resort content when no data file could be fetched. Real content comes from the data files
    // (COSYpractice for prompts, the hub for facts, COSYdictionary for vocabulary), never from this function.
    function getLocalFallback(lang, category, selectedLevel, dayIdx) {
        const lvl = normalizeBand(selectedLevel) || 'a1';
        if (category === 'fact') {
            return ['Learning a new language expands memory and cognitive flexibility.'];
        }
        const prompts = BUILT_IN_PROMPTS[category];
        const list = prompts ? (prompts[lvl] || prompts['a1']) : [];
        // Built-ins are general practice, not exam tasks. Tag them so the A1 track filter
        // does not mistake an untagged string for an exam card.
        return list.map((prompt) => {
            if (typeof prompt === 'string') return { prompt, level: lvl.toUpperCase(), track: 'general' };
            return { track: 'general', ...prompt };
        });
    }

    // Meta is assembled on every render, not once at parse time: the dictionary that
    // localizes its labels arrives after the data is fetched.
    function buildMeta(item) {
        const parts = buildMetaParts(item);
        const bits = [];
        parts.facts.forEach(fact => {
            bits.push(fact.label ? `${fact.label}${fact.join || ': '}${fact.value}` : fact.value);
        });
        parts.details.forEach(detail => {
            bits.push(`${detail.label}: ${detail.value}`);
        });
        if (parts.example) {
            bits.push(`${t('strip_example', 'Example')}: "${parts.example}"`);
        }
        return bits.join(' • ');
    }

    // The card used to print every fact as one long bullet-separated line. Keep the
    // string for callers that read item.meta, but render a structured version:
    // small facts (level, part of speech, IPA, case, pattern) on one row, the
    // dictionary notes as labelled rows, and the example as its own quiet quote.
    function buildMetaParts(item) {
        if (!item || typeof item === 'string') return { facts: [], details: [], example: '' };
        const facts = [];
        const details = [];
        if (item.level) facts.push({ label: t('strip_cefr', 'CEFR'), value: item.level.toUpperCase(), join: ' ' });
        if (item.review) facts.push({
            value: item.slotLevel
                ? t('strip_review_for', 'Review for {level}').replace('{level}', item.slotLevel.toUpperCase())
                : t('strip_review', 'Review')
        });
        if (item.pos) facts.push({ value: posLabel(item.pos) });
        if (item.transcription) facts.push({ value: item.transcription, kind: 'ipa' });
        if (item.preposition) {
            const preps = Array.isArray(item.prepositions) && item.prepositions.length > 1
                ? item.prepositions
                : [item.preposition];
            facts.push({
                value: item.preposition === 'none'
                    ? t('strip_no_preposition', 'No preposition (direct object)')
                    : `+ ${preps.join(' / ')}`
            });
        }
        if (item.case) facts.push({ label: t('strip_case', 'Case'), value: item.case });
        if (item.pattern) facts.push({ label: t('strip_pattern', 'Pattern'), value: item.pattern });
        if (Array.isArray(item.derivatives) && item.derivatives.length) {
            details.push({ label: t('strip_derivatives', 'Derivatives'), value: item.derivatives.join(', ') });
        }
        if (Array.isArray(item.antonyms) && item.antonyms.length) {
            details.push({ label: t('strip_antonyms', 'Antonyms'), value: item.antonyms.join(', ') });
        }
        if (Array.isArray(item.synonyms) && item.synonyms.length) {
            details.push({ label: t('strip_synonyms', 'Synonyms'), value: item.synonyms.join(', ') });
        }
        if (item.literal_meaning) {
            details.push({ label: t('strip_literally', 'Literally'), value: `"${item.literal_meaning}"` });
        }
        if (item.common_mistake) {
            details.push({ label: t('strip_common_mistake', 'Common mistake'), value: item.common_mistake });
        }
        if (Array.isArray(item.phonemes) && item.phonemes.length) {
            details.push({ label: t('strip_sounds', 'Sounds'), value: item.phonemes.join(' ') });
        }
        if (item.tip) details.push({ label: t('strip_tip', 'Tip'), value: item.tip });
        return { facts, details, example: item.example || '' };
    }

    // Parts of speech come from the data in English ("adverb"); show them in the UI language.
    function posLabel(value) {
        const key = 'pos_' + String(value).toLowerCase().replace(/\s+/g, '_');
        return t(key, value);
    }

    function parseDailyItem(item) {
        if (!item) return {
            text: t('strip_no_content', 'No content available today.'),
            translation: '', meta: '', raw: null, followUps: []
        };
        if (typeof item === 'string') return { text: item, translation: '', meta: '', raw: null, followUps: [] };
        const text = item.prompt || item.fact || item.idiom || item.text || item.question || item.phrase || '';
        const translation = item.translation || item.real_meaning || item.meaning || item.explanation || item.ru || item.en || '';
        return {
            text,
            translation,
            definition: item.definition || item.real_meaning || '',
            emoji: item.emoji || '',
            fromCalendar: Boolean(item.fromCalendar),
            raw: item,
            meta: buildMeta(item),
            level: item.level || '',
            preposition: item.preposition || '',
            pattern: item.pattern || '',
            case: item.case || '',
            review: Boolean(item.review),
            slotLevel: item.slotLevel || '',
            // exam-style speaking scaffolding; all optional so older cached prompts still render
            track: item.track === 'general' ? 'general' : 'exam',
            exam: item.exam || '',
            part: item.part || '',
            task: item.task || '',
            activity: item.activity || '',
            followUps: Array.isArray(item.follow_ups) ? item.follow_ups.filter(q => typeof q === 'string' && q.trim()) : [],
            prepSeconds: Number.isFinite(Number(item.prep_seconds)) && Number(item.prep_seconds) > 0 ? Number(item.prep_seconds) : 0,
            speakSeconds: Number.isFinite(Number(item.speak_seconds)) && Number(item.speak_seconds) > 0 ? Number(item.speak_seconds) : 0,
            // writing scaffolding; optional so legacy prompts keep rendering
            genre: item.genre || '',
            wordMin: Number.isFinite(Number(item.word_min)) && Number(item.word_min) > 0 ? Number(item.word_min) : 0,
            wordMax: Number.isFinite(Number(item.word_max)) && Number(item.word_max) > 0 ? Number(item.word_max) : 0,
            writeMinutes: Number.isFinite(Number(item.write_minutes)) && Number(item.write_minutes) > 0 ? Number(item.write_minutes) : 0,
            checklist: Array.isArray(item.checklist) ? item.checklist.filter(c => typeof c === 'string' && c.trim()) : []
        };
    }

    class DailyStripComponent {
        constructor(element) {
            this.container = element;
            this.lang = this.container.getAttribute('data-lang') || localStorage.getItem('cosy.pinnedLang') || 'en';
            // data-slots="word,phrasal-verb" chooses and orders the tabs; unknown names are ignored.
            const slots = (this.container.getAttribute('data-slots') || '').split(',').map(x => x.trim()).filter(id => TAB_REGISTRY[id]);
            this.tabs = slots.length ? slots.map(id => TAB_REGISTRY[id]) : TABS_CONFIG;
            this.rawTitle = this.container.getAttribute('data-title');
            // data-compact="true": no Practice challenge pill, streak or "done today" button (for non-Practice hosts)
            this.compact = this.container.getAttribute('data-compact') === 'true';
            // data-recall="true": vocabulary cards start with the answer hidden, so the learner recalls before revealing.
            this.recall = this.container.getAttribute('data-recall') === 'true';
            this.activeTab = this.tabs[0].id;
            // data-levels="a1,a2" lets a host narrow or widen the ceiling for one mount.
            this.levelOverride = this.container.getAttribute('data-levels');
            this.selectedLevel = this.container.getAttribute('data-level')
                || localStorage.getItem(`cosy.dailyLevel.${this.lang}`)
                || localStorage.getItem('cosy.dailyLevel')
                || 'a1';
            this.selectedLevel = clampLevel(this.selectedLevel, this.allowedLevels());
            // data-track="general" hides exam tasks; "exam" keeps only them. The
            // two-mode switch in the speaking and writing panels writes the same
            // value back to storage, so the choice follows the learner across pages.
            const trk = (this.container.getAttribute('data-track')
                || localStorage.getItem('cosy.dailyTrack')
                || 'general').toLowerCase();
            this.track = ['general', 'exam'].includes(trk) ? trk : 'general';
            this.categoryData = {};
            this.bandGuide = null;
            this.destroyed = false;
            this.uniqueId = 'ds_' + Math.random().toString(36).substring(2, 9);
            this.init();
        }

        destroy() {
            this.destroyed = true;
        }

        async init() {
            const ready = await this.loadDailyUi();
            if (this.destroyed) return;
            if (ready) {
                this.renderShell();
                this.bindEvents();
                await this.loadBandGuide();
                if (this.destroyed) return;
                await this.loadAllCategories();
                if (this.destroyed) return;
                this.renderContent();
                this.updateStreakUI();
            } else {
                // A language switch landed while this dictionary was loading; the
                // newer reload owns the first paint. Keep the shared listeners alive.
                this.bindEvents();
            }
        }

        async loadDailyUi() {
            const lang = this.lang;
            const dict = await fetchUiDictionary(lang);
            if (this.destroyed || this.lang !== lang) return false;
            dailyUi = dict;
            return true;
        }

        // Resolved per render: the constructor runs before the dictionary is loaded.
        get title() {
            return this.rawTitle || t('strip_title', 'Daily Practice Strip');
        }

        renderShell() {
            const currentStreak = getUnifiedStreak();
            const isDoneToday = isPracticeDoneToday();
            const doneCount = this.tabs.filter(tab => isTabDone(tab.id)).length;
            const progressPct = this.tabs.length ? Math.round((doneCount / this.tabs.length) * 100) : 0;

            this.container.classList.add('daily-strip-container');
            this.container.innerHTML = `
                <div class="daily-strip-header">
                    <div class="daily-strip-title-wrap">
                        <span class="daily-strip-title-icon">${icon('spark')}</span>
                        <h2 class="daily-strip-title">${this.escapeHTML(this.title)}</h2>
                        <span class="daily-strip-lang-badge">${this.lang.toUpperCase()}</span>
                        <a href="${COSY_DAILY_BOARD_URL}" class="daily-strip-all-link" title="${this.escapeHTML(t('strip_all_daily_title', 'Open the unified daily board'))}">${this.escapeHTML(t('strip_all_daily', 'All daily'))} <span aria-hidden="true">↗</span></a>
                    </div>
                    ${this.compact ? '' : `<div class="daily-strip-header-actions">
                        <div class="daily-strip-progress" title="${this.escapeHTML(t('strip_daily_pass_title', 'Your daily pass: {done} of {total} cards done').replace('{done}', doneCount).replace('{total}', this.tabs.length))}">
                            <svg viewBox="0 0 36 36" aria-hidden="true">
                                <circle class="daily-strip-progress-track" cx="18" cy="18" r="15" pathLength="100"></circle>
                                <circle class="daily-strip-progress-fill" cx="18" cy="18" r="15" pathLength="100" stroke-dasharray="${progressPct} 100" transform="rotate(-90 18 18)"></circle>
                            </svg>
                            <span class="daily-strip-progress-text">${doneCount}/${this.tabs.length}</span>
                        </div>
                        <div class="daily-strip-streak" title="${this.escapeHTML(t('strip_streak_title', 'Your current practice streak across COSYpractice and COSYlanguages'))}">
                            ${icon('flame')} <span class="daily-strip-streak-count">${currentStreak}</span> ${this.escapeHTML(t('strip_streak_days', 'day streak'))}
                        </div>
                        <button type="button" class="daily-strip-done-btn ${isDoneToday ? 'completed' : ''}" aria-label="${this.escapeHTML(t('strip_mark_done_aria', 'Mark daily practice done'))}">
                            ${isDoneToday ? this.escapeHTML(t('strip_done_today', '✓ Done today')) : this.escapeHTML(t('strip_mark_done', 'Mark done today'))}
                        </button>
                    </div>`}
                </div>

                <div class="daily-strip-tabs" role="tablist" aria-label="${this.escapeHTML(t('strip_tabs_aria', 'Daily Dose Categories'))}">
                    ${this.tabs.map((tab) => `
                        <button type="button"
                                class="daily-strip-tab"
                                id="${this.uniqueId}_tab_${tab.id}"
                                role="tab"
                                aria-selected="${tab.id === this.activeTab ? 'true' : 'false'}"
                                aria-controls="${this.uniqueId}_panel_${tab.id}"
                                tabindex="${tab.id === this.activeTab ? '0' : '-1'}"
                                data-tab="${tab.id}">
                            ${icon(tab.icon)} ${this.escapeHTML(this.tabLabel(tab))}
                        </button>
                    `).join('')}
                </div>

                <div class="daily-strip-panels">
                    ${this.tabs.map((tab) => `
                        <div id="${this.uniqueId}_panel_${tab.id}"
                             class="daily-strip-panel"
                             role="tabpanel"
                             aria-labelledby="${this.uniqueId}_tab_${tab.id}"
                             ${tab.id !== this.activeTab ? 'hidden' : ''}>
                            <div class="daily-strip-content-main">
                                <p class="daily-strip-prompt">Loading daily content...</p>
                            </div>
                        </div>
                    `).join('')}
                </div>
                ${this.container.getAttribute('data-directory') === 'true' ? `<div class="daily-strip-directory" data-daily-directory data-compact="true" data-self="${this.escapeHTML(this.container.getAttribute('data-directory-self') || 'languages')}"${this.container.getAttribute('data-directory-exclude') ? ` data-exclude="${this.escapeHTML(this.container.getAttribute('data-directory-exclude'))}"` : ''}></div>` : ''}
            `;
            this.mountDirectory();
        }

        // data-directory="true" adds one line of links to the other COSYlanguages daily surfaces under the tabs.
        // If daily-directory.js has not run yet it renders the slot itself when it loads.
        mountDirectory() {
            const slot = this.container.querySelector && this.container.querySelector('[data-daily-directory]');
            const dir = typeof window !== 'undefined' && window.COSY_DailyDirectory;
            if (slot && dir && typeof dir.renderCompact === 'function') {
                // The directory is part of the daily box, so its heading follows the
                // language being practised, not the interface language.
                slot.setAttribute('data-lang', this.lang);
                dir.renderCompact(slot);
            }
        }

        bindEvents() {
            this.bindDomEvents();

            // Listen for cross-component storage or streak updates
            const onStreakUpdated = () => this.updateStreakUI();
            window.addEventListener('cosyStreakUpdated', onStreakUpdated);
            window.addEventListener('storage', (e) => {
                if (e.key === 'cosy-streak' || e.key === 'practice_streak' || e.key === 'cosy-last-practice' || e.key === 'dc_last_completed') {
                    this.updateStreakUI();
                }
            });

            // The i18n engine announces a switch as cosyLanguageChanged; cosy:langchange is
            // the older name other pages still fire. A host with its own daily-language
            // picker pins data-lang and owns the strip; otherwise the strip follows.
            const onLanguageChanged = async (e) => {
                if (this.container.getAttribute('data-lang')) return;
                const newLang = (e.detail && e.detail.lang) || localStorage.getItem('cosy.pinnedLang') || 'en';
                if (newLang === this.lang) return;
                this.lang = newLang;
                await this.reloadForLang();
                this.updateStreakUI();
            };
            document.addEventListener('cosyLanguageChanged', onLanguageChanged);
            window.addEventListener('cosy:langchange', onLanguageChanged);

            // The dictionary arrives after this file runs, so a strip rendered on
            // DOMContentLoaded would keep the English literals. Repaint once it lands.
            document.addEventListener('cosyI18nReady', () => {
                this.renderShell();
                this.bindDomEvents();
                this.renderContent();
                this.updateStreakUI();
            }, { once: true });
        }

        bindDomEvents() {
            // Tab click & keyboard events
            const tabsList = this.container.querySelector('.daily-strip-tabs');
            tabsList.addEventListener('click', (e) => {
                const btn = e.target.closest('.daily-strip-tab');
                if (btn) {
                    this.switchTab(btn.getAttribute('data-tab'));
                }
            });

            tabsList.addEventListener('keydown', (e) => {
                const tabs = Array.from(tabsList.querySelectorAll('.daily-strip-tab'));
                const currentIndex = tabs.findIndex(t => t.getAttribute('data-tab') === this.activeTab);
                let targetIndex = -1;

                if (e.key === 'ArrowRight') {
                    targetIndex = (currentIndex + 1) % tabs.length;
                } else if (e.key === 'ArrowLeft') {
                    targetIndex = (currentIndex - 1 + tabs.length) % tabs.length;
                } else if (e.key === 'Home') {
                    targetIndex = 0;
                } else if (e.key === 'End') {
                    targetIndex = tabs.length - 1;
                }

                if (targetIndex !== -1) {
                    e.preventDefault();
                    const targetTab = tabs[targetIndex];
                    this.switchTab(targetTab.getAttribute('data-tab'));
                    targetTab.focus();
                }
            });

            // "Mark done today" button
            const doneBtn = this.container.querySelector('.daily-strip-done-btn');
            if (doneBtn) {
                doneBtn.addEventListener('click', () => {
                    this.handleMarkDone();
                });
            }

        }

        switchTab(tabId) {
            if (this.activeTab === tabId) return;
            this.activeTab = tabId;

            this.tabs.forEach(tab => {
                const tabBtn = this.container.querySelector(`#${this.uniqueId}_tab_${tab.id}`);
                const panel = this.container.querySelector(`#${this.uniqueId}_panel_${tab.id}`);
                const isActive = tab.id === tabId;

                if (tabBtn) {
                    tabBtn.setAttribute('aria-selected', isActive ? 'true' : 'false');
                    tabBtn.setAttribute('tabindex', isActive ? '0' : '-1');
                }
                if (panel) {
                    if (isActive) {
                        panel.removeAttribute('hidden');
                    } else {
                        panel.setAttribute('hidden', '');
                    }
                }
            });
        }

        async loadBandGuide() {
            this.bandGuide = await fetchBandGuide(this.lang);
        }

        // Tab labels are resolved at render time, not at module load: the i18n engine
        // fills the dictionary asynchronously, after this file is parsed.
        tabLabel(tab) {
            return tab.labelKey ? t(tab.labelKey, tab.label) : tab.label;
        }

        activityLabel(map, prefix, key) {
            return t(prefix + key, map[key] || key);
        }

        allowedLevels() {
            return levelsForLanguage(this.lang, this.levelOverride);
        }

        clampLevelToLanguage() {
            this.selectedLevel = clampLevel(this.selectedLevel, this.allowedLevels());
            return this.selectedLevel;
        }

        // Panel chrome (Level:, Prep, Speak, words, Follow-up questions, ...) follows the
        // language being practised. A language without a data/ui dictionary falls back
        // to its band-guide chrome, then to the English literals.
        chrome() {
            const c = (this.bandGuide && this.bandGuide.chrome) || {};
            const ui = key => (dailyUi && dailyUi[key]) || '';
            return {
                level: ui('strip_level') || c.level || 'Level:',
                speak: ui('strip_speak') || c.speak || 'Speak', words: ui('strip_words') || c.words || 'words',
                followUps: ui('strip_follow_ups') || c.followUps || 'Follow-up questions'
            };
        }

        async loadAllCategories() {
            const dayIdx = getDayOfYear();
            for (const config of this.tabs) {
                if (config.calendar) {
                    // Dictionary-backed slot (word, verb, phrasal verb); falls through to the legacy lists when absent.
                    const day = await fetchCalendarDay(this.lang, config.calendar, getTodayKey());
                    const pick = pickCalendarCard(day, this.selectedLevel, dayIdx, config.calendar);
                    if (pick) {
                        this.categoryData[config.id] = parseDailyItem(calendarCardToItem(pick, config.calendar));
                        continue;
                    }
                    if (config.id === 'word' || config.id === 'noun' || config.id === 'adjective') {
                        // these tabs have no legacy list to fall back on
                        this.categoryData[config.id] = parseDailyItem(null);
                        continue;
                    }
                }

                // Data files first (COSYpractice prompts, hub facts, COSYdictionary vocabulary), built-in last resort after
                const isPrompt = config.id === 'speaking' || config.id === 'writing';
                const levelAware = isPrompt;
                const pickFrom = (list) => (levelAware
                    ? pickItemForLevel(list, this.selectedLevel, dayIdx,
                        normalizeBand(this.selectedLevel) === 'a1' ? 'general' : this.track)
                    : list[dayIdx % list.length]);
                let rawItem = null;
                const remoteList = await fetchCategoryData(this.lang, config.id);
                if (remoteList && remoteList.length > 0) rawItem = pickFrom(remoteList);
                if (!rawItem) {
                    const list = getLocalFallback(this.lang, config.id, this.selectedLevel, dayIdx);
                    if (list && list.length > 0) rawItem = pickFrom(list);
                }
                this.categoryData[config.id] = parseDailyItem(rawItem);
            }
        }

        renderContent() {
            this.tabs.forEach(tab => {
                const panel = this.container.querySelector(`#${this.uniqueId}_panel_${tab.id}`);
                if (!panel) return;

                const item = this.categoryData[tab.id] || {
                    text: t('strip_content_unavailable', 'Content unavailable.'),
                    translation: '', meta: '', raw: null, followUps: []
                };
                const chrome = this.chrome();
                const hasTranslation = Boolean(item.translation);
                // Published word levels can be narrower than the selected band; say so instead of silently
                // showing an A2 word as if it were C1 material. Review cards already carry their own label.
                const levelNote = item.fromCalendar && item.level && !item.review && !levelInBand(item.level, this.selectedLevel)
                    ? t('strip_nearest_level', 'Nearest available level: {level}').replace('{level}', item.level)
                    : '';
                const metaHTML = this.buildMetaHTML(item.raw, levelNote);

                const showLevelBar = (tab.id === 'speaking' || tab.id === 'writing' || item.fromCalendar);
                const allowedLevels = this.allowedLevels();
                const levelButtons = allowedLevels.map((band) => `
                    <button type="button" class="daily-strip-level-btn ${this.selectedLevel === band ? 'active' : ''}" data-level="${band}">${LEVEL_LABELS[band]}</button>
                `).join('');
                const levelsLimited = allowedLevels.length < BAND_ORDER.length
                    ? `<span class="daily-strip-levels-note">${this.escapeHTML(
                        t('strip_levels_limited', 'This language currently offers {levels}.')
                            .replace('{levels}', allowedLevels.map((band) => LEVEL_LABELS[band]).join(' · '))
                    )}</span>`
                    : '';
                const examsStartA2 = normalizeBand(this.selectedLevel) === 'a1'
                    ? `<span class="daily-strip-levels-note">${this.escapeHTML(
                        t('strip_exams_start_a2', 'Exams start at A2. A1 is general practice only.')
                    )}</span>`
                    : '';
                const levelBarHTML = showLevelBar ? `
                    <div class="daily-strip-level-bar" role="group" aria-label="${this.escapeHTML(t('strip_level_filter', 'CEFR Level Filter'))}">
                        <span class="daily-strip-level-label">${this.escapeHTML(chrome.level)}</span>
                        ${levelButtons}
                        ${levelsLimited}
                        ${examsStartA2}
                    </div>
                ` : '';
                // Exam prep and general courses are different audiences. The switch
                // only appears on the two prompt tabs; vocabulary cards have no track.
                const showTrackBar = (tab.id === 'speaking' || tab.id === 'writing')
                    && normalizeBand(this.selectedLevel) !== 'a1';
                const trackOptions = [
                    { id: 'general', label: t('strip_track_general', 'General course') },
                    { id: 'exam', label: t('strip_track_exam', 'Exam prep') }
                ];
                const trackBarHTML = showTrackBar ? `
                    <div class="daily-strip-level-bar daily-strip-track-bar" role="group" aria-label="${this.escapeHTML(t('strip_track_filter', 'Card track'))}">
                        <span class="daily-strip-level-label">${this.escapeHTML(t('strip_track_label', 'Track'))}</span>
                        ${trackOptions.map((option) => `
                            <button type="button" class="daily-strip-level-btn daily-strip-track-btn ${this.track === option.id ? 'active' : ''}" data-track-mode="${option.id}" aria-pressed="${this.track === option.id}">${this.escapeHTML(option.label)}</button>
                        `).join('')}
                    </div>
                ` : '';

                // Writing shows only the word target and the time limit; speaking keeps the
                // speaking timer. The prompt carries the task, so exam, part, task and genre
                // are not chips.
                const chips = [];
                const isSpeaking = tab.id === 'speaking';
                const isWriting = tab.id === 'writing';
                const draftId = `${this.uniqueId}_draft_${tab.id}`;
                const draftKey = `cosy.dailyDraft.${this.lang}.${(item.raw && item.raw.id) || item.text.slice(0, 60)}`;
                const draftHTML = isWriting ? `
                    <label class="daily-strip-draft-label" for="${draftId}">${this.escapeHTML(t('strip_draft_label', 'Your draft'))}</label>
                    <textarea id="${draftId}" class="daily-strip-draft" rows="5" placeholder="${this.escapeHTML(t('strip_draft_placeholder', 'Write your answer here. It stays in this browser.'))}"></textarea>
                ` : '';
                // General-course cards practise the skill for its own sake: show the activity instead of an exam.
                if (isSpeaking && !item.exam && item.activity) chips.push(`<span class="daily-strip-chip daily-strip-chip-activity">${this.escapeHTML(this.activityLabel(ACTIVITY_LABELS, 'strip_activity_', item.activity))}</span>`);
                if (isSpeaking && item.speakSeconds) chips.push(`<span class="daily-strip-chip">${icon('speak')} ${this.escapeHTML(chrome.speak)} ${this.escapeHTML(formatDuration(item.speakSeconds))}</span>`);
                if (isWriting && (item.wordMin || item.wordMax)) {
                    const target = item.wordMin && item.wordMax
                        ? `${item.wordMin}-${item.wordMax} ${chrome.words}`
                        : `${item.wordMin || item.wordMax}+ ${chrome.words}`;
                    chips.push(`<span class="daily-strip-chip">${icon('write')} ${this.escapeHTML(target)}</span>`);
                }
                if (isWriting && item.writeMinutes) chips.push(`<span class="daily-strip-chip">${icon('clock')} ${this.escapeHTML(item.writeMinutes)} min</span>`);
                const chipsHTML = chips.length ? `<div class="daily-strip-chips">${chips.join('')}</div>` : '';

                // Both prompt tabs can carry follow-ups: speaking answers them aloud, writing uses them to extend the draft.
                const followUpsHTML = (isSpeaking || isWriting) && item.followUps.length ? `
                    <div class="daily-strip-followups">
                        <span class="daily-strip-followups-label">${this.escapeHTML(chrome.followUps)}</span>
                        <ul class="daily-strip-followups-list">
                            ${item.followUps.map(q => `<li>${this.escapeHTML(q)}</li>`).join('')}
                        </ul>
                    </div>
                ` : '';

                const isVocab = Boolean(tab.calendar);
                const answerId = `${this.uniqueId}_answer_${tab.id}`;
                const translationButtonHTML = hasTranslation ? `
                    <button type="button" class="daily-strip-toggle-translation-btn" data-target="${this.uniqueId}_trans_${tab.id}">
                        ${icon('globe')} ${this.escapeHTML(t('strip_show_translation', 'Show Translation'))}
                    </button>
                ` : '';
                const answerHTML = `
                    ${item.definition ? `<div class="daily-strip-definition">${this.escapeHTML(item.definition)}</div>` : ''}
                    ${hasTranslation ? `<div class="daily-strip-translation" id="${this.uniqueId}_trans_${tab.id}" hidden>${this.escapeHTML(item.translation)}</div>` : ''}
                    ${metaHTML}
                    ${isVocab ? translationButtonHTML : ''}
                `;
                const answerBlockHTML = isVocab
                    ? `<div class="daily-strip-answer" id="${answerId}"${this.recall ? ' hidden' : ''}>${answerHTML}</div>`
                    : answerHTML;
                const revealHTML = isVocab
                    ? `<button type="button" class="daily-strip-reveal-btn" data-target="${answerId}" aria-expanded="${this.recall ? 'false' : 'true'}" aria-label="${this.escapeHTML(this.recall ? t('strip_show_answer', 'Show answer') : t('strip_hide_answer', 'Hide answer'))}" title="${this.escapeHTML(this.recall ? t('strip_show_answer', 'Show answer') : t('strip_hide_answer', 'Hide answer'))}">${this.recall ? `${icon('eye')} ${this.escapeHTML(t('strip_show_answer', 'Show answer'))}` : `${icon('eyeOff')} ${this.escapeHTML(t('strip_hide_answer', 'Hide answer'))}`}</button>`
                    : '';
                const tabDone = isTabDone(tab.id);
                const speakText = [item.text, item.definition].filter(Boolean).join('. ').slice(0, 500);
                const gameLink = isSpeaking ? gamePracticeLink(item, this.lang) : null;
                const practiceActionsHTML = (isSpeaking || isWriting) ? `
                    <button type="button" class="daily-strip-copy-btn" data-copy-tab="${tab.id}">${icon('share')} ${this.escapeHTML(t('strip_copy_teacher', 'Copy for teacher'))}</button>
                    <button type="button" class="daily-strip-copy-btn" data-download-tab="${tab.id}">${icon('download')} ${this.escapeHTML(t('strip_download', 'Download'))}</button>
                    <span class="daily-strip-copy-status" role="status" aria-live="polite"></span>
                ` : '';

                panel.innerHTML = `
                    ${levelBarHTML ? `<div class="daily-strip-filters">${levelBarHTML}${trackBarHTML}</div>` : ''}
                    ${chipsHTML}
                    <div class="daily-strip-content-main">
                        <p class="daily-strip-prompt">${this.escapeHTML(item.text)}</p>
                        ${draftHTML}
                        ${revealHTML}
                        ${answerBlockHTML}
                        ${followUpsHTML}
                    </div>
                    <div class="daily-strip-footer">
                        <div class="daily-strip-actions-left">
                            ${hasTranslation && !isVocab ? translationButtonHTML : ''}
                            ${practiceActionsHTML}
                            ${gameLink ? `<a class="daily-strip-game-link" href="${this.escapeHTML(gameLink.href)}" target="_blank" rel="noopener noreferrer">${icon('spark')} ${this.escapeHTML(t(gameLink.labelKey, gameLink.fallback))}</a>` : ''}
                            ${speakText ? `<button type="button" class="daily-strip-listen-btn" data-speak="${this.escapeHTML(speakText)}">${icon('listen')} ${this.escapeHTML(t('strip_listen', 'Listen'))}</button>` : ''}
                            <button type="button" class="daily-strip-card-done ${tabDone ? 'completed' : ''}" data-done-tab="${tab.id}" aria-pressed="${tabDone}">${tabDone ? `✓ ${this.escapeHTML(t('strip_card_done', 'Done'))}` : `○ ${this.escapeHTML(t('strip_card_mark_done', 'Mark done'))}`}</button>
                        </div>
                    </div>
                `;

                // Bind level buttons
                if (showLevelBar) {
                    panel.querySelectorAll('.daily-strip-level-btn[data-level]').forEach(btn => {
                        btn.addEventListener('click', async (e) => {
                            const newLevel = e.target.getAttribute('data-level');
                            if (newLevel && this.allowedLevels().includes(newLevel) && newLevel !== this.selectedLevel) {
                                this.selectedLevel = newLevel;
                                try {
                                    localStorage.setItem('cosy.dailyLevel', newLevel);
                                    localStorage.setItem(`cosy.dailyLevel.${this.lang}`, newLevel);
                                } catch (err) {}
                                await this.loadAllCategories();
                                this.renderContent();
                            }
                        });
                    });
                }

                // Bind the exam/general track switch.
                if (showTrackBar) {
                    panel.querySelectorAll('.daily-strip-track-btn').forEach(btn => {
                        btn.addEventListener('click', async (e) => {
                            const next = e.target.getAttribute('data-track-mode');
                            if (!['general', 'exam'].includes(next) || next === this.track) return;
                            this.track = next;
                            try {
                                localStorage.setItem('cosy.dailyTrack', next);
                            } catch (err) {}
                            await this.loadAllCategories();
                            this.renderContent();
                        });
                    });
                }

                // Bind translation toggle button
                const transBtn = panel.querySelector('.daily-strip-toggle-translation-btn');
                if (transBtn) {
                    transBtn.addEventListener('click', () => {
                        const transDiv = panel.querySelector(`#${this.uniqueId}_trans_${tab.id}`);
                        if (transDiv) {
                            const isHidden = transDiv.hasAttribute('hidden');
                            if (isHidden) {
                                transDiv.removeAttribute('hidden');
                                transBtn.innerHTML = `${icon('globe')} ${this.escapeHTML(t('strip_hide_translation', 'Hide Translation'))}`;
                            } else {
                                transDiv.setAttribute('hidden', '');
                                transBtn.innerHTML = `${icon('globe')} ${this.escapeHTML(t('strip_show_translation', 'Show Translation'))}`;
                            }
                        }
                    });
                }

                // Recall mode: reveal the meaning only after the learner has tried to retrieve it.
                const revealBtn = panel.querySelector('.daily-strip-reveal-btn');
                if (revealBtn) {
                    revealBtn.addEventListener('click', () => {
                        const answer = panel.querySelector(`#${answerId}`);
                        if (!answer) return;
                        const hidden = answer.hasAttribute('hidden');
                        if (hidden) {
                            answer.removeAttribute('hidden');
                            revealBtn.innerHTML = `${icon('eyeOff')} ${this.escapeHTML(t('strip_hide_answer', 'Hide answer'))}`;
                            revealBtn.setAttribute('aria-expanded', 'true');
                            revealBtn.setAttribute('aria-label', t('strip_hide_answer', 'Hide answer'));
                            revealBtn.setAttribute('title', t('strip_hide_answer', 'Hide answer'));
                        } else {
                            answer.setAttribute('hidden', '');
                            revealBtn.innerHTML = `${icon('eye')} ${this.escapeHTML(t('strip_show_answer', 'Show answer'))}`;
                            revealBtn.setAttribute('aria-expanded', 'false');
                            revealBtn.setAttribute('aria-label', t('strip_show_answer', 'Show answer'));
                            revealBtn.setAttribute('title', t('strip_show_answer', 'Show answer'));
                        }
                    });
                }

                // Per-card completion: the daily pass ring counts cards, while "Mark done today" keeps the streak.
                const cardDoneBtn = panel.querySelector('.daily-strip-card-done');
                if (cardDoneBtn) {
                    cardDoneBtn.addEventListener('click', () => {
                        const next = !isTabDone(tab.id);
                        markTabDone(tab.id, next);
                        cardDoneBtn.classList.toggle('completed', next);
                        cardDoneBtn.setAttribute('aria-pressed', String(next));
                        cardDoneBtn.textContent = next
                            ? `✓ ${t('strip_card_done', 'Done')}`
                            : `○ ${t('strip_card_mark_done', 'Mark done')}`;
                        this.updateProgressUI();
                        if (this.tabs.every(itemTab => isTabDone(itemTab.id))) this.handleMarkDone();
                    });
                }

                const listenBtn = panel.querySelector('.daily-strip-listen-btn');
                if (listenBtn) {
                    listenBtn.addEventListener('click', () => {
                        const text = listenBtn.getAttribute('data-speak');
                        if (!text || !window.speechSynthesis || !window.SpeechSynthesisUtterance) return;
                        const tags = { en: 'en-US', fr: 'fr-FR', it: 'it-IT', ru: 'ru-RU', el: 'el-GR', de: 'de-DE', es: 'es-ES', pt: 'pt-PT' };
                        window.speechSynthesis.cancel();
                        const utterance = new window.SpeechSynthesisUtterance(text);
                        utterance.lang = tags[this.lang] || 'en-US';
                        utterance.rate = 0.9;
                        window.speechSynthesis.speak(utterance);
                    });
                }

                // Writing practice stays in the browser: the draft is restored from localStorage,
                // and the learner can copy or download a record to send to a teacher.
                const draftEl = panel.querySelector('.daily-strip-draft');
                if (draftEl) {
                    try {
                        const saved = localStorage.getItem(draftKey);
                        if (saved) draftEl.value = saved;
                    } catch (error) {}
                    draftEl.addEventListener('input', () => {
                        try { localStorage.setItem(draftKey, draftEl.value); } catch (error) {}
                    });
                }

                const statusEl = panel.querySelector('.daily-strip-copy-status');
                const copyBtn = panel.querySelector('[data-copy-tab]');
                if (copyBtn) {
                    copyBtn.addEventListener('click', () => {
                        const text = this.buildPracticeRecord(item, tab, draftEl ? draftEl.value : '');
                        void this.copyPracticeRecord(text, statusEl);
                    });
                }
                const downloadBtn = panel.querySelector('[data-download-tab]');
                if (downloadBtn) {
                    downloadBtn.addEventListener('click', () => {
                        const text = this.buildPracticeRecord(item, tab, draftEl ? draftEl.value : '');
                        const level = this.selectedLevel || item.level || 'level';
                        this.downloadPracticeRecord(text, `cosy-practice-${this.lang}-${getTodayKey()}-${level}-${tab.id}.txt`, statusEl);
                    });
                }
            });
        }

        buildPracticeRecord(item, tab, draft) {
            return buildPracticeRecordText({
                lang: this.lang,
                level: this.selectedLevel || item.level,
                item,
                tabId: tab.id,
                draft
            });
        }

        async copyPracticeRecord(text, statusEl) {
            let copied = false;
            try {
                await navigator.clipboard.writeText(text);
                copied = true;
            } catch (error) {
                const fallback = document.createElement('textarea');
                fallback.value = text;
                fallback.setAttribute('readonly', '');
                fallback.style.position = 'fixed';
                fallback.style.opacity = '0';
                document.body.appendChild(fallback);
                fallback.select();
                copied = document.execCommand('copy');
                fallback.remove();
            }
            if (statusEl) {
                statusEl.textContent = copied
                    ? t('strip_copied', 'Copied')
                    : t('strip_copy_failed', 'Could not copy');
                setTimeout(() => { statusEl.textContent = ''; }, 3000);
            }
            return copied;
        }

        downloadPracticeRecord(text, filename, statusEl) {
            const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = filename;
            document.body.appendChild(link);
            link.click();
            link.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
            if (statusEl) {
                statusEl.textContent = t('strip_downloaded', 'Downloaded');
                setTimeout(() => { statusEl.textContent = ''; }, 3000);
            }
        }

        buildMetaHTML(rawItem, levelNote) {
            const parts = rawItem ? buildMetaParts(rawItem) : { facts: [], details: [], example: '' };
            const factsHTML = parts.facts.length
                ? `<div class="daily-strip-meta-facts">${parts.facts.map(fact => {
                    const kind = fact.kind ? ` daily-strip-fact-${fact.kind}` : '';
                    const label = fact.label
                        ? `<span class="daily-strip-fact-label">${this.escapeHTML(fact.label)}</span>`
                        : '';
                    return `<span class="daily-strip-fact${kind}">${label}<span class="daily-strip-fact-value">${this.escapeHTML(fact.value)}</span></span>`;
                }).join('')}</div>`
                : '';
            const detailsHTML = parts.details.length
                ? `<div class="daily-strip-meta-details">${parts.details.map(detail => `
                    <div class="daily-strip-meta-row">
                        <span class="daily-strip-meta-label">${this.escapeHTML(detail.label)}</span>
                        <span class="daily-strip-meta-value">${this.escapeHTML(detail.value)}</span>
                    </div>`).join('')}</div>`
                : '';
            const exampleHTML = parts.example
                ? `<div class="daily-strip-example">
                        <span class="daily-strip-example-label">${this.escapeHTML(t('strip_example', 'Example'))}</span>
                        <span class="daily-strip-example-text">“${this.escapeHTML(parts.example)}”</span>
                    </div>`
                : '';
            const noteHTML = levelNote
                ? `<div class="daily-strip-meta-note">${this.escapeHTML(levelNote)}</div>`
                : '';
            if (!factsHTML && !detailsHTML && !exampleHTML && !noteHTML) return '';
            return `<div class="daily-strip-meta">${factsHTML}${detailsHTML}${exampleHTML}${noteHTML}</div>`;
        }

        handleMarkDone() {
            const todayStr = getTodayKey();
            const yesterdayStr = getYesterdayKey();
            const lastPractice = localStorage.getItem('cosy-last-practice') || localStorage.getItem('dc_last_completed');
            let streak = getUnifiedStreak();

            if (lastPractice !== todayStr) {
                if (lastPractice === yesterdayStr) {
                    streak += 1;
                } else {
                    streak = 1;
                }

                // Synchronize streak across COSYlanguages and COSYpractice keys
                localStorage.setItem('cosy-streak', String(streak));
                localStorage.setItem('practice_streak', String(streak));
                localStorage.setItem('cosy-last-practice', todayStr);

                // Dispatch unified events
                const detail = { streak, lastCompleted: todayStr };
                document.dispatchEvent(new CustomEvent('cosyStreakUpdated', { detail }));
            }

            this.updateStreakUI();
        }

        updateProgressUI() {
            const done = this.tabs.filter(tab => isTabDone(tab.id)).length;
            const percent = this.tabs.length ? Math.round((done / this.tabs.length) * 100) : 0;
            const fill = this.container.querySelector('.daily-strip-progress-fill');
            if (fill) fill.setAttribute('stroke-dasharray', `${percent} 100`);
            const text = this.container.querySelector('.daily-strip-progress-text');
            if (text) text.textContent = `${done}/${this.tabs.length}`;
            const ring = this.container.querySelector('.daily-strip-progress');
            if (ring) {
                ring.setAttribute('title', t('strip_daily_pass_title', 'Your daily pass: {done} of {total} cards done')
                    .replace('{done}', done).replace('{total}', this.tabs.length));
            }
        }

        updateStreakUI() {
            const currentStreak = getUnifiedStreak();
            const isDoneToday = isPracticeDoneToday();

            const streakCountEl = this.container.querySelector('.daily-strip-streak-count');
            if (streakCountEl) streakCountEl.textContent = currentStreak;

            const doneBtn = this.container.querySelector('.daily-strip-done-btn');
            if (doneBtn) {
                if (isDoneToday) {
                    doneBtn.classList.add('completed');
                    doneBtn.textContent = t('strip_done_today', '✓ Done today');
                } else {
                    doneBtn.classList.remove('completed');
                    doneBtn.textContent = t('strip_mark_done', 'Mark done today');
                }
            }
        }

        // Public: switch the strip's language (used by hosts that offer their own language picker).
        setLang(code) {
            if (!code || code === this.lang) return Promise.resolve();
            this.lang = code;
            this.container.setAttribute('data-lang', code);
            dailyUi = null;
            return this.reloadForLang();
        }

        async reloadForLang() {
            const stored = localStorage.getItem(`cosy.dailyLevel.${this.lang}`);
            if (stored) this.selectedLevel = stored;
            this.clampLevelToLanguage();
            if (!await this.loadDailyUi() || this.destroyed) return;
            this.renderShell();
            this.bindDomEvents();
            await this.loadBandGuide();
            if (this.destroyed) return;
            await this.loadAllCategories();
            if (this.destroyed) return;
            this.renderContent();
            this.updateStreakUI();
        }

        escapeHTML(str) {
            if (!str) return '';
            return String(str)
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;');
        }
    }

    function initAllDailyStrips() {
        document.querySelectorAll('[data-daily-strip]').forEach(el => {
            if (el.hasAttribute('data-manual-init')) return;
            if (!el.__dailyStripInstance) {
                el.__dailyStripInstance = new DailyStripComponent(el);
            }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initAllDailyStrips);
    } else {
        initAllDailyStrips();
    }

    // Expose helpers & component for modular testing and programmatic usage
    window.COSY_DailyStrip = DailyStripComponent;
    window.COSY_DailyStrip_Helpers = {
        getUnifiedStreak,
        getUnifiedPoints,
        isPracticeDoneToday,
        getTodaySchedule,
        getTodayKey,
        getYesterdayKey,
        calendarLevelPreference,
        pickCalendarCard,
        fetchCategoryData,
        fetchBandGuide,
        fetchUiDictionary,
        getDoneTabs,
        isTabDone,
        markTabDone,
        DAILY_SOURCES,
        fetchCalendarDay,
        calendarCardToItem,
        parseDailyItem,
        gamePracticeLink,
        buildMetaParts,
        buildPracticeRecordText,
        pickItemForLevel,
        getLocalFallback,
        formatDuration,
        DAILY_SCHEDULE,
        BAND_ORDER,
        LEVEL_LABELS,
        LEVELS_BY_LANG,
        LEGACY_BANDS,
        normalizeBand,
        levelsForLanguage,
        clampLevel,
        levelInBand
    };
})();
