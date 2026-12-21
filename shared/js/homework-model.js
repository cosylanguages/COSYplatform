/**
 * COSYplatform - homework model.
 *
 * Every lesson deck already carries the material a homework page needs: the
 * can-do, the target vocabulary, the grammar links, the reading text, the
 * error pairs and the teacher's homework note. This module turns that material
 * into five practice sections (speaking, writing, listening, grammar,
 * vocabulary) without writing a second syllabus.
 */
(function (global) {
  'use strict';

  const MAX_GAP_QUESTIONS = 8;
  const MAX_GRAMMAR_QUESTIONS = 6;
  const MAX_LISTENING_QUESTIONS = 3;
  const MAX_CORRECTIONS = 6;
  const BLANK = /_{2,}|…|\.\.\./;

  function text(value) {
    return typeof value === 'string' ? value.trim() : '';
  }

  function unique(values) {
    const seen = new Set();
    const out = [];
    values.forEach((value) => {
      const key = text(value).toLowerCase();
      if (!key || seen.has(key)) return;
      seen.add(key);
      out.push(text(value));
    });
    return out;
  }

  function escapeRegExp(value) {
    return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function normalize(value) {
    return text(value)
      .toLowerCase()
      .replace(/[‘’]/g, "'")
      .replace(/[“”]/g, '"')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function cleanLine(value) {
    return text(value)
      .replace(/^[-*•]\s*/, '')
      .replace(/^\d+[.)]\s*/, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function humanize(value) {
    const words = text(value).replace(/[-_]+/g, ' ').split(/\s+/).filter(Boolean);
    if (!words.length) return '';
    return words[0].charAt(0).toUpperCase() + words[0].slice(1) + (words.length > 1 ? ` ${words.slice(1).join(' ')}` : '');
  }

  function elements(deck) {
    const out = [];
    (Array.isArray(deck && deck.slides) ? deck.slides : []).forEach((slide) => {
      (Array.isArray(slide && slide.elements) ? slide.elements : []).forEach((el) => {
        if (el && typeof el.content === 'string' && el.content.trim()) out.push(el.content);
        if (el && typeof el.title === 'string' && el.title.trim()) out.push(el.title);
      });
    });
    return out;
  }

  function corpus(deck) {
    return elements(deck).join('\n');
  }

  function extractVocabulary(deck) {
    const links = deck && deck.links;
    let raw = Array.isArray(links && links.vocabulary) ? links.vocabulary : [];
    if (!raw.length) {
      const slide = (deck.slides || []).find((s) => /vocabulary|lexis|words/i.test(String(s.title || '')));
      const block = slide && (slide.elements || []).find((el) => el && el.type === 'blockquote' && typeof el.content === 'string');
      if (block) raw = block.content.split(/[\n,;]+/);
    }
    return unique(raw.map((item) => {
      if (typeof item === 'string') return item;
      return item && (item.word || item.term || item.label || item.value || item.id);
    }).filter((item) => item && item.length <= 60)).slice(0, 20);
  }

  function extractGrammar(deck) {
    const links = deck && deck.links;
    const raw = Array.isArray(links && links.grammar) ? links.grammar : [];
    const out = raw.map((item) => {
      if (typeof item === 'string') return { id: item, title: humanize(item), url: '' };
      const id = text(item && (item.topic_id || item.id || item.slug));
      const title = text(item && (item.title || item.label)) || humanize(id);
      const url = text(item && (item.manual_url || item.url));
      return { id, title, url };
    }).filter((item) => item.title);
    if (out.length) return out.slice(0, 4);
    const instruction = elements(deck).find((value) => /grammar focus\s*:/i.test(value));
    if (instruction) {
      const match = instruction.match(/grammar focus\s*:\s*(.+)/i);
      if (match) return [{ id: '', title: cleanLine(match[1]).replace(/\.$/, ''), url: '' }];
    }
    return [];
  }

  function extractReading(deck) {
    const slides = Array.isArray(deck && deck.slides) ? deck.slides : [];
    const readingSlide = slides.find((s) => /reading|listening/i.test(String(s.title || '')) || s.stage === 'reading-listening');
    const pool = [];
    if (readingSlide) {
      (readingSlide.elements || []).forEach((el) => {
        if (el && el.type === 'blockquote' && typeof el.content === 'string' && el.content.length > 100) pool.push(el.content);
      });
    }
    if (!pool.length) {
      slides.forEach((s) => {
        (s.elements || []).forEach((el) => {
          if (el && el.type === 'blockquote' && typeof el.content === 'string' && el.content.length > 100) pool.push(el.content);
        });
      });
    }
    pool.sort((a, b) => b.length - a.length);
    return text(pool[0]).replace(/\s+/g, ' ').trim();
  }

  function extractErrorPairs(deck) {
    const pairs = [];
    elements(deck).forEach((value) => {
      String(value).split(/\n+/).forEach((line) => {
        const match = line.match(/❌\s*(.+?)\s*(?:→|->)\s*✅?\s*(.+)/u);
        if (!match) return;
        const wrong = cleanLine(match[1]);
        const right = cleanLine(match[2]);
        if (wrong && right && wrong.length <= 300 && right.length <= 300) pairs.push({ wrong, right });
      });
    });
    return pairs.slice(0, MAX_CORRECTIONS);
  }

  function extractTests(deck) {
    const tests = [];
    (Array.isArray(deck && deck.slides) ? deck.slides : []).forEach((slide) => {
      (slide.elements || []).forEach((el) => {
        if (!el || el.type !== 'test' || !text(el.content)) return;
        const options = Array.isArray(el.options) ? el.options.map(text).filter(Boolean) : [];
        if (options.length < 2) return;
        tests.push({
          question: cleanLine(el.content),
          options,
          stage: text(slide.stage),
          slideTitle: text(slide.title)
        });
      });
    });
    return tests;
  }

  function countPhrase(phrase, haystack) {
    const needle = normalize(phrase).replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
    if (needle.length < 2) return 0;
    if (!needle.includes(' ')) {
      const re = new RegExp(`(^|[^\\p{L}\\p{N}])${escapeRegExp(needle)}($|[^\\p{L}\\p{N}])`, 'gu');
      return (haystack.match(re) || []).length;
    }
    let count = 0;
    let index = 0;
    while ((index = haystack.indexOf(needle, index)) !== -1) {
      count += 1;
      index += needle.length;
    }
    return count;
  }

  function candidatePhrases(question, option) {
    const out = [];
    const optionText = cleanLine(option);
    if (BLANK.test(question)) {
      const parts = question.split(BLANK);
      const before = cleanLine(parts[0] || '').split(/\s+/).filter(Boolean).slice(-3).join(' ');
      const after = cleanLine(parts[1] || '').split(/\s+/).filter(Boolean).slice(0, 3).join(' ');
      if (before || after) out.push(`${before} ${optionText} ${after}`);
      if (after) out.push(`${optionText} ${after}`);
      if (before) out.push(`${before} ${optionText}`);
      const previousWord = before.split(/\s+/).filter(Boolean).slice(-1)[0] || '';
      if (previousWord) out.push(`${previousWord} ${optionText}`);
    } else {
      out.push(optionText);
      const words = optionText.split(/\s+/).filter(Boolean);
      if (words.length > 4) out.push(words.slice(0, 4).join(' '));
      if (words.length > 3) out.push(words.slice(0, 3).join(' '));
    }
    return out;
  }

  /**
   * A deck has no answer key, but its examples usually contain the correct
   * phrase. Score each option by how often the phrase around the blank appears
   * in the lesson text and accept an answer only when one option is unique.
   */
  function inferChoiceAnswer(question, options, source) {
    const haystack = normalize(source);
    if (!haystack || !Array.isArray(options) || options.length < 2) return null;
    const scores = options.map((option) => {
      const candidates = candidatePhrases(question, option);
      return candidates.reduce((best, candidate) => Math.max(best, countPhrase(candidate, haystack)), 0);
    });
    const best = Math.max(...scores);
    if (best <= 0) return null;
    const winners = options.filter((_, index) => scores[index] === best);
    return winners.length === 1 ? winners[0] : null;
  }

  function extractSentences(deck) {
    const out = [];
    elements(deck).forEach((value) => {
      String(value).split(/\n+/).forEach((line) => {
        const cleaned = cleanLine(line);
        if (!cleaned || /❌|✅|course overview|active vocabulary|success criteria|vocabulary to recycle|can-do objective/i.test(cleaned)) return;
        cleaned.split(/(?<=[.!?])\s+/).forEach((sentence) => {
          const candidate = sentence.trim();
          const words = candidate.split(/\s+/).filter(Boolean);
          if (candidate.length >= 25 && candidate.length <= 260 && words.length >= 5) out.push(candidate);
        });
      });
    });
    return unique(out);
  }

  function shuffleFor(word, values) {
    const seed = Array.from(word).reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
    return values
      .map((value, index) => ({ value, key: (seed * 31 + index * 17) % 997 }))
      .sort((a, b) => a.key - b.key)
      .map((item) => item.value);
  }

  function buildGapQuestions(deck, vocabulary) {
    const sentences = extractSentences(deck);
    const questions = [];
    vocabulary.forEach((word, index) => {
      const escaped = escapeRegExp(word);
      const re = new RegExp(`(^|[^\\p{L}\\p{N}])${escaped}([^\\p{L}\\p{N}]|$)`, 'iu');
      const sentence = sentences.find((candidate) => re.test(candidate) && !new RegExp(`^${escaped}$`, 'iu').test(candidate));
      if (!sentence) return;
      const filled = sentence.replace(re, (match, before, after) => `${before}___${after}`);
      if (filled === sentence) return;
      const distractors = shuffleFor(word, vocabulary.filter((item) => item.toLowerCase() !== word.toLowerCase())).slice(0, 3);
      if (!distractors.length) return;
      questions.push({
        id: `vocab-gap-${index + 1}`,
        word,
        sentence: filled,
        options: shuffleFor(word, [word, ...distractors]),
        answer: word
      });
    });
    return questions.slice(0, MAX_GAP_QUESTIONS);
  }

  function fallbackListeningScript(deck, vocabulary) {
    const title = text(deck && deck.title);
    const canDo = text(deck && deck.canDo);
    const words = vocabulary.slice(0, 6).join(', ');
    return [title, canDo, words].filter(Boolean).join('. ') + '.';
  }

  function extractSuccessCriteria(deck) {
    const slides = Array.isArray(deck && deck.slides) ? deck.slides : [];
    const slide = slides.find((s) => /freer|production|practice/i.test(String(s.title || '')) || s.stage === 'freer-practice');
    if (!slide) return [];
    const block = (slide.elements || []).find((el) => el && el.type === 'blockquote' && /success criteria/i.test(String(el.content || '')));
    if (!block) return [];
    return String(block.content)
      .split(/\n+/)
      .map(cleanLine)
      .filter((line) => line && !/success criteria/i.test(line))
      .slice(0, 5);
  }

  function buildHomework(deck, meta = {}) {
    const safeDeck = deck && typeof deck === 'object' ? deck : {};
    const vocabulary = extractVocabulary(safeDeck);
    const grammar = extractGrammar(safeDeck);
    const reading = extractReading(safeDeck);
    const lessonText = corpus(safeDeck);
    const tests = extractTests(safeDeck);
    const grammarTests = tests.filter((test) => /grammar|practice/i.test(`${test.stage} ${test.slideTitle}`)).slice(0, MAX_GRAMMAR_QUESTIONS);
    const listeningTests = tests.filter((test) => /reading|listening/i.test(`${test.stage} ${test.slideTitle}`)).slice(0, MAX_LISTENING_QUESTIONS);
    const title = text(safeDeck.title) || text(meta.title) || 'Homework';
    const canDo = text(safeDeck.canDo);
    const homeworkNote = text(safeDeck.homework);
    const successCriteria = extractSuccessCriteria(safeDeck);
    const pronunciation = text(safeDeck.links && safeDeck.links.phonetics) || extractPronunciation(safeDeck);
    const listeningScript = reading || fallbackListeningScript(safeDeck, vocabulary);
    const grammarQuestions = grammarTests.map((test, index) => ({
      id: `grammar-${index + 1}`,
      question: test.question,
      options: test.options,
      answer: inferChoiceAnswer(test.question, test.options, lessonText)
    }));
    const listeningQuestions = listeningTests.map((test, index) => ({
      id: `listening-${index + 1}`,
      question: test.question,
      options: test.options,
      answer: inferChoiceAnswer(test.question, test.options, reading || lessonText)
        || inferChoiceAnswer(test.question, test.options, lessonText)
    }));
    const gaps = buildGapQuestions(safeDeck, vocabulary);
    const gapWords = new Set(gaps.map((gap) => gap.word.toLowerCase()));
    const writingWords = vocabulary.filter((word) => !gapWords.has(word.toLowerCase())).slice(0, 6);
    const targetWords = vocabulary.slice(0, 8);

    const sections = [
      {
        id: 'speaking',
        icon: '',
        titleKey: 'homework.speaking',
        leadKey: 'homework.speakingLead',
        tasks: [
          {
            type: 'record',
            id: 'speaking-main',
            promptKey: canDo ? 'homework.talkPrompt' : 'homework.talkFallback',
            promptParams: canDo ? { cando: canDo } : { title },
            prompt: canDo
              ? `Talk for 60–90 seconds: ${canDo}`
              : `Talk for 60–90 seconds about "${title}".`,
            criteria: successCriteria.length ? successCriteria : [],
            targetWords,
            minSeconds: 45,
            maxSeconds: 90
          },
          ...(pronunciation ? [{
            type: 'read-aloud',
            id: 'speaking-read',
            text: pronunciation,
            promptKey: 'homework.readAloud'
          }] : [])
        ]
      },
      {
        id: 'writing',
        icon: 'Write',
        titleKey: 'homework.writing',
        leadKey: 'homework.writingLead',
        tasks: [
          {
            type: 'long-text',
            id: 'writing-main',
            prompt: homeworkNote || '',
            promptKey: homeworkNote ? '' : 'homework.writePrompt',
            promptParams: { title },
            minWords: 80,
            targetWords,
            grammarTitles: grammar.map((item) => item.title),
            checklist: [
              targetWords.length ? { key: 'homework.checklistTarget', params: { count: Math.min(5, targetWords.length), words: targetWords.join(', ') } } : null,
              grammar.length ? { key: 'homework.checklistGrammar', params: { grammar: grammar.map((item) => item.title).join('; ') } } : null,
              { key: 'homework.checklistCheck', params: {} }
            ].filter(Boolean)
          },
          ...(reading ? [{
            type: 'short-text',
            id: 'writing-summary',
            promptKey: 'homework.summaryPrompt',
            promptParams: {},
            minWords: 30
          }] : [])
        ]
      },
      {
        id: 'listening',
        icon: '',
        titleKey: 'homework.listening',
        leadKey: 'homework.listeningLead',
        script: listeningScript,
        questions: listeningQuestions,
        tasks: [{
          type: 'listen',
          id: 'listening-main',
          promptKey: listeningQuestions.length ? 'homework.listenQuestions' : 'homework.listenNotes',
          promptParams: {}
        }]
      },
      {
        id: 'grammar',
        icon: '',
        titleKey: 'homework.grammar',
        leadKey: 'homework.grammarLead',
        questions: grammarQuestions,
        corrections: extractErrorPairs(safeDeck),
        grammar: grammar,
        tasks: [{
          type: 'grammar',
          id: 'grammar-main',
          promptKey: grammar.length ? 'homework.grammarTask' : 'homework.grammarFallback',
          promptParams: { grammar: grammar.map((item) => item.title).join('; ') }
        }]
      },
      {
        id: 'vocabulary',
        icon: '',
        titleKey: 'homework.vocabulary',
        leadKey: 'homework.vocabularyLead',
        gaps,
        words: vocabulary,
        writingWords,
        tasks: [{
          type: 'vocabulary',
          id: 'vocabulary-main',
          promptKey: gaps.length ? 'homework.vocabGaps' : 'homework.vocabWriting',
          promptParams: {}
        }]
      }
    ];

    return {
      lesson: {
        id: text(safeDeck.id) || text(meta.lessonId),
        title,
        level: text(safeDeck.level) || text(meta.level),
        language: text(safeDeck.language) || text(meta.language),
        unit: text(safeDeck.unit) || text(meta.unit),
        canDo,
        homework: homeworkNote,
        courseId: text(meta.courseId),
        courseTitle: text(meta.courseTitle),
        lessonNumber: meta.lessonNumber || null,
        lessonPath: text(meta.lessonPath)
      },
      vocabulary,
      grammar,
      reading,
      sections
    };
  }

  function extractPronunciation(deck) {
    const slides = Array.isArray(deck && deck.slides) ? deck.slides : [];
    const slide = slides.find((s) => s.stage === 'pronunciation' || /pronunciation|rhythm/i.test(String(s.title || '')));
    if (!slide) return '';
    const block = (slide.elements || []).find((el) => el && el.type === 'blockquote' && typeof el.content === 'string');
    return text(block && block.content);
  }

  function wordCount(value) {
    return String(value || '').trim().split(/\s+/).filter(Boolean).length;
  }

  function usedTargetWords(value, words) {
    const haystack = normalize(value);
    return (Array.isArray(words) ? words : []).filter((word) => {
      const needle = normalize(word);
      if (!needle) return false;
      const re = new RegExp(`(^|[^\\p{L}\\p{N}])${escapeRegExp(needle)}($|[^\\p{L}\\p{N}])`, 'u');
      return re.test(haystack);
    });
  }

  function scoreAnswers(questions, answers) {
    const list = Array.isArray(questions) ? questions : [];
    const map = answers && typeof answers === 'object' ? answers : {};
    let correct = 0;
    let answered = 0;
    let total = 0;
    list.forEach((question) => {
      if (question.answer) total += 1;
      if (map[question.id]) answered += 1;
      if (question.answer && map[question.id] === question.answer) correct += 1;
    });
    return { correct, answered, total };
  }

  global.CosyHomeworkModel = {
    buildHomework,
    extractVocabulary,
    extractGrammar,
    extractReading,
    extractErrorPairs,
    extractTests,
    inferChoiceAnswer,
    buildGapQuestions,
    wordCount,
    usedTargetWords,
    scoreAnswers
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = global.CosyHomeworkModel;
  }
})(typeof window !== 'undefined' ? window : global);
