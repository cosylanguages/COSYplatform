/**
 * COSYplatform - Grammar spotlight renderer
 *
 * A `grammar-spotlight` element carries one block of authored text: an explanation,
 * an optional interactive word bank, numbered tasks with `___` gaps and an optional
 * speaking prompt. The text is split on those markers, not parsed as markup.
 *
 * This lived twice, once in student.html and once in teacher.html, differing by one
 * line, and the classroom had no copy at all, so 57 discussion decks rendered an
 * empty slide in a live lesson.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.CosyGrammarSpotlight = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  function render(title, content, escapeHtml) {
    var esc = escapeHtml || function (value) {
      return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
      });
    };

    if (!content || typeof content !== 'string') {
      return '<div class="grammar-box"><div class="grammar-box-header">' + esc(title || 'Language Focus') + '</div></div>';
    }

    var explanationLines = [];
    var wordBank = [];
    var tasks = [];
    var speakingPrompt = '';
    var mode = 'explanation';
    var currentTask = null;

    content.split('\n').map(function (line) { return line.trim(); }).filter(Boolean).forEach(function (line) {
      if (line.indexOf('Interactive Word Bank:') !== -1 || line.indexOf('Word Bank:') !== -1) {
        mode = 'word_bank';
        return;
      }
      if (line.indexOf('Task 1') !== -1 || line.indexOf('Task 2') !== -1 || /^📝/.test(line) || /^🗣/.test(line)) {
        if (line.indexOf('Speaking') !== -1 || /^🗣/.test(line)) {
          mode = 'speaking';
          currentTask = null;
          return;
        }
        mode = 'tasks';
        currentTask = { title: line, sentences: [] };
        tasks.push(currentTask);
        return;
      }
      if (line.indexOf('Tap a word chip') === 0 || line.indexOf('Check Answers') === 0 || line.indexOf('Reset Board') === 0) {
        return;
      }
      if (mode === 'explanation') {
        explanationLines.push(line);
      } else if (mode === 'word_bank') {
        wordBank.push(line);
      } else if (mode === 'tasks') {
        if (currentTask) currentTask.sentences.push(line);
        else tasks.push({ title: 'Structured Practice', sentences: [line] });
      } else if (mode === 'speaking') {
        speakingPrompt += (speakingPrompt ? ' ' : '') + line;
      }
    });

    var html = '<div class="grammar-box">';
    html += '<div class="grammar-box-header">' + esc(title || 'Language Focus & Structural Patterns') + '</div>';

    if (explanationLines.length) {
      html += '<div class="grammar-rule-text">' + esc(explanationLines.join(' ')) + '</div>';
    }

    if (wordBank.length) {
      html += '<div class="grammar-word-bank"><div class="word-bank-title">Word Bank (Tap / Copy into gaps):</div>' +
        '<div class="word-bank-chips">' +
        wordBank.map(function (word) { return '<span class="word-bank-chip">' + esc(word) + '</span>'; }).join('') +
        '</div></div>';
    }

    tasks.forEach(function (task) {
      html += '<div class="grammar-task-block"><div class="grammar-task-title">' + esc(task.title) + '</div>' +
        '<div class="grammar-task-sentences">' +
        task.sentences.map(function (sentence, index) {
          var formatted = esc(sentence).replace(/_{3,}/g, '<span class="grammar-gap">[ _____ ]</span>');
          return '<div class="grammar-sentence-item"><span class="grammar-sentence-num">' + (index + 1) + '.</span>' +
            '<span>' + formatted + '</span></div>';
        }).join('') +
        '</div></div>';
    });

    if (speakingPrompt) {
      html += '<div class="grammar-speaking-box"><strong>🗣️ Active Speaking Prompt:</strong> ' + esc(speakingPrompt) + '</div>';
    }

    return html + '</div>';
  }

  return { render: render };
});
