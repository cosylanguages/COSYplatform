/**
 * COSYplatform - the lesson renderer
 *
 * One function walks a lesson's XML and returns HTML for the student view. Every task keeps
 * its answer in the markup (`data-answer`, `data-correct="1"`), so grading
 * (shared/js/lesson-grading.js) and the teacher reveal (shared/js/lesson-teach.js) read one
 * source instead of each task carrying its own copy.
 *
 * The page supplies what belongs to it:
 *   escapeHtml, lessonText      the page's own helpers
 *   getSavedInput(key)          the learner's saved answer
 *   recordWidget(id, seconds)   the recording card
 * Everything else (CosyLessonSkin, CosyLessonMatch, CosyI18n, studentSubmissions) is read
 * from the page's globals through `root`.
 */
(function (root, factory) {
  var api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.CosyLessonRenderXml = api;
})(typeof window !== 'undefined' ? window : globalThis, function (root) {
  'use strict';

  function defaultEscape(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  // A dialogue blank is a box, not an underscore: the deck writes `<cosy-gap/>` inside the line and
  // the learner types into it where the sentence says it. The skin escapes every line, so a line
  // travels to it with \u0001<n>\u0001 standing in for each blank and `inline()` swaps them back.
  const GAP_MARK = /\u0001(\d+)\u0001/g;

  function blockquoteSource(node) {
    const gaps = [];
    const walk = (parent) => {
      let text = '';
      for (const child of parent.childNodes) {
        if (child.nodeType === 3) { text += child.nodeValue; continue; }
        const tag = child.tagName ? child.tagName.toLowerCase() : '';
        if (tag === 'cosy-gap') { gaps.push(child); text += `\u0001${gaps.length - 1}\u0001`; continue; }
        text += walk(child);
      }
      return text;
    };
    return { text: walk(node), gaps };
  }

  function render(node, ctx, pathPrefix) {
    ctx = ctx || {};
    var mode = ctx.mode === 'teacher' ? 'teacher' : 'student';
    var escapeHtml = ctx.escapeHtml || defaultEscape;
    var lessonText = ctx.lessonText || function (key, fallback) { return fallback == null ? key : fallback; };
    var getSavedInput = ctx.getSavedInput || function () { return ''; };
    var recordWidget = ctx.recordWidget || function () { return ''; };
    if (pathPrefix == null) pathPrefix = 'n';

      // A blank is a box the learner types into, wherever the sentence says it: inside a dialogue
      // bubble, a paragraph or a cell. It keeps its own key so the answer survives a reload, and it
      // carries `data-answer` only when the deck authored one, because most dialogue blanks are
      // personal ("my name is ___") and marking a name wrong teaches nothing.
      const gapBox = (gap, key) => {
        const answer = gap.getAttribute ? gap.getAttribute('answer') : null;
        const size = Math.max(4, Number(gap.getAttribute && gap.getAttribute('size')) || 8);
        const label = lessonText('lesson.gapLabel', 'Your answer');
        const saved = String(getSavedInput(key) || '');
        if (mode === 'teacher') {
          // A keyed blank shows the answer a teacher would reveal. A personal blank has no key, so it
          // stays typeable: a teacher typing a name into it is demonstrating the task, not answering it.
          if (!answer) {
            return `<span class="cosy-gap"><input class="cosy-gap__input" type="text" size="${size}" value="${escapeHtml(saved)}" aria-label="${escapeHtml(label)}" /></span>`;
          }
          return `<span class="cosy-gap cosy-gap--teacher"><input class="cosy-gap__input" type="text" size="${size}" value="${escapeHtml(answer)}" disabled aria-label="${escapeHtml(label)}" />` +
            `<span class="cosy-gap__key">${escapeHtml(answer)}</span></span>`;
        }
        return `<span class="cosy-gap"><input class="cosy-gap__input" type="text" size="${size}" value="${escapeHtml(saved)}"` +
          `${answer ? ` data-answer="${escapeHtml(answer)}"` : ''} aria-label="${escapeHtml(label)}"` +
          ` oninput="saveStudentInput('${escapeHtml(key)}', this.value)" /></span>`;
      };

      const gapLine = (line, gaps, keyPrefix) => {
        const text = String(line == null ? '' : line);
        const re = new RegExp(GAP_MARK.source, 'g');
        let out = '';
        let last = 0;
        let m;
        while ((m = re.exec(text)) !== null) {
          out += escapeHtml(text.slice(last, m.index));
          const gap = gaps[Number(m[1])];
          if (gap) out += gapBox(gap, `${keyPrefix}_gap_${m[1]}`);
          last = m.index + m[0].length;
        }
        return out + escapeHtml(text.slice(last));
      };

      let output = "";
      let elementIdx = 0;

      for (let child of node.childNodes) {
        if (child.nodeType === Node.TEXT_NODE) {
          output += child.nodeValue;
          continue;
        }

        const tagName = child.tagName ? child.tagName.toLowerCase() : "";
        const fieldKey = `${pathPrefix}_${tagName}_${elementIdx++}`;

        if (tagName === "cosy-teacher-notes") {
          if (mode === "student") continue;
          const noteType = child.getAttribute("type") || "instruction";
          const noteTitle = child.getAttribute("title") || (noteType === "speech" ? "Suggested Speech Script & CCQs" : "Stage Aim & Guidance");
          const noteClass = noteType === "speech" ? "teacher-note-speech" : "teacher-note-instruction";
          output += `<div class="teacher-note-box ${noteClass}"><div class="teacher-note-header">${escapeHtml(noteTitle)}</div><div>${render(child, ctx, fieldKey)}</div></div>`;
          continue;
        }

        if (tagName === "p" || tagName === "ul" || tagName === "ol" || tagName === "li" || tagName === "h1" || tagName === "h2" || tagName === "h3") {
          const plainClass = (child.getAttribute("class") || "").replace(/[^A-Za-z0-9 _-]/g, "").trim();
          output += `<${tagName}${plainClass ? ` class="${escapeHtml(plainClass)}"` : ""}>${render(child, ctx, fieldKey)}</${tagName}>`;
        } else if (tagName === "cosy-instruction") {
          output += `<cosy-instruction>${render(child, ctx, fieldKey)}</cosy-instruction>`;
        } else if (tagName === "cosy-embed") {
          // The method check, not the object check: a browser holding a cached lesson-skin.js from
          // before this tag existed has the object and no method, and calling it kills the lesson.
          if (root.CosyLessonSkin && typeof root.CosyLessonSkin.embed === "function") {
            output += root.CosyLessonSkin.embed({
              provider: child.getAttribute("provider") || "",
              id: child.getAttribute("id") || "",
              kind: child.getAttribute("kind") || "",
              url: child.getAttribute("url") || "",
              title: child.getAttribute("title") || "",
              by: child.getAttribute("by") || "",
              minutes: child.getAttribute("minutes") || "",
              start: child.getAttribute("start") || "",
            });
          }
        } else if (tagName === "cosy-sources") {
          const items = Array.from(child.querySelectorAll("cosy-source")).map((n) => ({
            provider: n.getAttribute("provider") || "",
            title: n.getAttribute("title") || "",
            by: n.getAttribute("by") || "",
            minutes: n.getAttribute("minutes") || "",
            href: n.getAttribute("href") || "",
          }));
          if (root.CosyLessonSkin && typeof root.CosyLessonSkin.sources === "function") {
            output += root.CosyLessonSkin.sources({ items: items, title: child.getAttribute("title") || "" });
          } else if (items.length) {
            output += `<div class="ls-sources"><p class="ls-sources__title">${escapeHtml(child.getAttribute("title") || "Sources")}</p><ul>${items.map((i) => `<li>${escapeHtml(i.title)}${i.by ? ` — ${escapeHtml(i.by)}` : ""}${i.href ? ` · <a href="${escapeHtml(i.href)}" target="_blank" rel="noopener">${escapeHtml(i.provider)}</a>` : ""}</li>`).join("")}</ul></div>`;
          }
        } else if (tagName === "cosy-reading") {
          const lines = Array.from(child.querySelectorAll("cosy-reading-line"))
            .map((n) => (n.textContent || "").trim()).filter(Boolean);
          if (root.CosyLessonSkin && typeof root.CosyLessonSkin.reading === "function") {
            output += root.CosyLessonSkin.reading({
              title: child.getAttribute("title") || "",
              words: Number(child.getAttribute("words")) || 0,
              source: child.getAttribute("source") || "",
              lines: lines,
            });
          } else if (lines.length) {
            // A cached skin without reading() must still show the passage, not swallow it.
            output += `<div class="ls-reading"><h4>${escapeHtml(child.getAttribute("title") || "Reading")}</h4>${lines.map((l) => `<p>${escapeHtml(l)}</p>`).join("")}</div>`;
          }
        } else if (tagName === "cosy-blockquote") {
          // Plain text: let the skin draw bubbles, wordlists and overviews. A quote that carries
          // blanks is still a dialogue: the skin draws it and each blank becomes a box. Anything
          // else keeps the raw box.
          const source = blockquoteSource(child);
          const onlyGaps = Array.from(child.childNodes).every(
            (n) => n.nodeType === 3 || (n.tagName && n.tagName.toLowerCase() === "cosy-gap")
          );
          if (root.CosyLessonSkin && onlyGaps) {
            output += `<div class="cosy-quote">${root.CosyLessonSkin.blockquote(source.text, {
              inline: (line) => gapLine(line, source.gaps, fieldKey)
            })}</div>`;
          } else {
            output += `<cosy-blockquote>${render(child, ctx, fieldKey)}</cosy-blockquote>`;
          }
        } else if (tagName === "cosy-gap") {
          // A blank outside a quote (a paragraph, a cell) is the same box.
          output += gapLine(`\u0001${0}\u0001`, [child], fieldKey);
        } else if (tagName === "cosy-text") {
          const type = child.getAttribute("type");
          if (type === "strong") output += `<strong>${render(child, ctx, fieldKey)}</strong>`;
          else if (type === "em") output += `<em>${render(child, ctx, fieldKey)}</em>`;
          else output += render(child, ctx, fieldKey);
        } else if (tagName === "cosy-input") {
          if (mode === "teacher") {
          const answers = child.querySelectorAll("cosy-input-item");
          let ansList = [];
          answers.forEach(a => ansList.push(a.textContent));

          output += `
            <div style="margin: 12px 0;">
              <input type="text" disabled placeholder="${escapeHtml(child.getAttribute("placeholder") || lessonText("lesson.studentInputPlaceholder", "Student input..."))}" style="padding: 6px 12px; border: 1px solid #cbd5e1; border-radius: 6px;" />
              <div class="answer-key-box">
                <div class="answer-key-title">Answer Key:</div>
                <div>${ansList.join(" / ") || "Free response"}</div>
              </div>
            </div>
          `;
        
          } else {
          const placeholder = child.getAttribute("placeholder") || lessonText("lesson.typeHere", "Type here...");
          const saved = getSavedInput(fieldKey);
          const gapAnswer = child.getAttribute("answer");
          output += `
            <div class="cosy-input-box" style="display: inline-block;">
              <input type="text" placeholder="${escapeHtml(placeholder)}" value="${saved.replace(/"/g, '&quot;')}"${gapAnswer ? ` data-answer="${escapeHtml(gapAnswer)}"` : ''} oninput="saveStudentInput('${fieldKey}', this.value)" />
              <span class="cosy-feedback" aria-live="polite"></span>
            </div>
          `;
        
          }} else if (tagName === "cosy-select") {
          if (mode === "teacher") {
          const items = child.querySelectorAll("cosy-select-item-title, cosy-select-item");
          const rights = Array.from(items)
            .filter(it => it.getAttribute("correct") === "true")
            .map(it => it.textContent.trim())
            .filter(Boolean);

          output += `<div class="cosy-select-box" style="margin: 10px 0;">`;
          items.forEach(it => {
            const txt = it.textContent.trim();
            const isRight = it.getAttribute("correct") === "true";
            output += `<div class="cosy-select-option${isRight ? " is-right" : ""}" style="padding: 4px 8px; margin: 4px 0;${isRight ? " background: #dcfce7; font-weight: 600;" : ""}">${escapeHtml(txt)}</div>`;
          });
          if (rights.length) {
            output += `<div class="answer-key-box"><div class="answer-key-title">Answer Key:</div><div>${escapeHtml(rights.join(" / "))}</div></div>`;
          }
          output += `</div>`;
        
          } else {
          const items = child.querySelectorAll("cosy-select-item-title, cosy-select-item");
          const saved = getSavedInput(fieldKey);
          // A lesson may mark two sentences correct ("It's seven o'clock." and "I get up at seven
          // o'clock."), and the grader splits its answer on "|". Keeping only the first marked a
          // right answer wrong in 31 decks.
          const correctValue = Array.from(items)
            .filter(it => it.getAttribute("correct") === "true")
            .map(it => it.textContent.trim())
            .filter(Boolean)
            .join("|");
          output += `<div class="cosy-select-box"><select onchange="saveStudentInput('${fieldKey}', this.value)"${correctValue ? ` data-correct-value="${escapeHtml(correctValue)}"` : ''} style="padding: 6px 12px; border-radius: 6px; border: 1px solid #cbd5e1; margin: 6px 0; font-size: 0.9rem;"><option value="">${escapeHtml(lessonText("lesson.selectPlaceholder", "-- Select option --"))}</option>`;
          items.forEach(it => {
            const txt = it.textContent.trim();
            output += `<option value="${escapeHtml(txt)}" ${saved === txt ? 'selected' : ''}>${escapeHtml(txt)}</option>`;
          });
          output += `</select><span class="cosy-feedback" aria-live="polite"></span></div>`;
        
          }} else if (tagName === "cosy-test") {
          if (mode === "teacher") {
          const questions = child.querySelectorAll("cosy-test-question");
          questions.forEach(q => {
            const qText = q.querySelector("cosy-test-question-text")?.textContent || lessonText("lesson.questionFallback", "Question");
            output += `<div style="background: var(--subtle-surface, #f8fafc); padding: 12px; border-radius: 8px; margin: 12px 0; border: 1px solid #e2e8f0;"><strong>${escapeHtml(qText)}</strong>`;
            const answers = q.querySelectorAll("cosy-test-item");
            answers.forEach(a => {
              const isCorrect = a.getAttribute("correct") === "true";
              output += `<div style="padding: 4px 8px; margin: 4px 0; ${isCorrect ? 'background: #dcfce7; font-weight: 600; color: #15803d;' : ''}">${escapeHtml(a.textContent)} ${isCorrect ? `(${escapeHtml(lessonText('lesson.correctAnswer', 'Correct Answer'))})` : ''}</div>`;
            });
            output += `</div>`;
          });
        
          } else {
          const questions = child.querySelectorAll("cosy-test-question");
          if (questions.length > 0) {
            questions.forEach((q, qIdx) => {
              const qKey = `${fieldKey}_q${qIdx}`;
              const savedAns = getSavedInput(qKey);
              const qText = q.querySelector("cosy-test-question-text")?.textContent || lessonText("lesson.questionFallback", "Question");
              output += `<div class="cosy-test-question"><strong>${escapeHtml(qText)}</strong>`;
              const answers = q.querySelectorAll("cosy-test-item");
              answers.forEach((a, aIdx) => {
                const optVal = a.textContent.trim();
                const isChecked = savedAns === optVal ? 'checked' : '';
                const isCorrect = a.getAttribute("correct") === "true" ? ' data-correct="1"' : '';
                output += `<label class="cosy-test-option"${isCorrect}><input type="radio" name="${qKey}" value="${escapeHtml(optVal)}" ${isChecked} onchange="saveStudentInput('${qKey}', this.value)" /> ${escapeHtml(optVal)}</label>`;
              });
              output += `</div>`;
            });
          }
        
          }} else if (tagName === "cosy-dnd-text") {
          if (mode === "teacher") {
            // no drag-and-drop in the teacher view: the words and the text are enough
            output += render(child, ctx, fieldKey);
          } else {
          const drags = child.querySelectorAll("cosy-dnd-text-drag");
          let dragWords = [];
          drags.forEach(d => dragWords.push(d.textContent.trim()));

          output += `<div style="background: var(--subtle-surface, #f8fafc); border: 1px solid var(--cosy-paper-rule); border-radius: 8px; padding: 16px; margin: 16px 0;">`;
          output += `<div style="margin-bottom: 12px; font-weight: 600; font-size: 0.85rem; color: var(--cosy-color-ink-muted, #5C5957);">Word Bank (Choose the missing words):</div>`;
          output += `<div style="display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 16px;">`;
          dragWords.forEach(w => {
            output += `<span style="background: var(--student-light); color: var(--student-primary); border: 1px solid #bae6fd; font-weight: 600; padding: 4px 10px; border-radius: 16px; font-size: 0.85rem;">${w}</span>`;
          });
          output += `</div>`;

          const content = child.querySelector("cosy-dnd-text-content");
          if (content) {
            let contentHtml = content.innerHTML;
            let dropIdx = 0;
            contentHtml = contentHtml.replace(/<cosy-dnd-text-drop[^>]*>/gi, () => {
              const dropKey = `${fieldKey}_drop_${dropIdx++}`;
              const savedVal = getSavedInput(dropKey);
              let selHtml = `<select onchange="saveStudentInput('${dropKey}', this.value)" style="padding: 4px 8px; border-radius: 6px; border: 1px solid #cbd5e1; font-weight: 600; color: var(--accent-ink, #0369a1); font-size: 0.9rem;"><option value="">[ ___ ]</option>`;
              dragWords.forEach(dw => {
                selHtml += `<option value="${dw.replace(/"/g, '&quot;')}" ${savedVal === dw ? 'selected' : ''}>${dw}</option>`;
              });
              selHtml += `</select>`;
              return selHtml;
            });
            output += `<div>${contentHtml}</div>`;
          }
          output += `</div>`;
        
          }} else if (tagName === "cosy-vocabulary") {
          if (mode === "teacher") {
          const items = child.querySelectorAll("cosy-vocabulary-item");
          output += `<div style="background: var(--subtle-surface, #f8fafc); border-radius: 8px; padding: 12px; margin: 12px 0;">`;
          items.forEach(v => {
            const example = v.getAttribute("example") || "";
            const pos = v.getAttribute("pos") || "";
            output += `<div style="padding: 6px 0; border-bottom: 1px solid #e2e8f0;"><strong>${escapeHtml(v.getAttribute("word"))}</strong>${pos ? ` <span style="font-size:.7rem;text-transform:uppercase;color:#64748b;">${escapeHtml(pos)}</span>` : ""}: ${escapeHtml(v.getAttribute("definition"))}${example ? `<div style="font-style:italic;color:#64748b;font-size:.85rem;">“${escapeHtml(example)}”</div>` : ""}</div>`;
          });
          output += `</div>`;
        
          } else {
          const items = child.querySelectorAll("cosy-vocabulary-item");
          const listLanguage = (child.getAttribute("language") || root.currentStudentLessonLanguage || "en").toLowerCase();
          const listTitle = child.getAttribute("title") || "Words for today";
          output += `<div class="cosy-vocab" data-language="${escapeHtml(listLanguage)}">`;
          output += `<div class="cosy-vocab__head"><span class="cosy-vocab__title">${escapeHtml(listTitle)}</span>` +
            `<button type="button" class="add-vocab-btn" data-scope="all" onclick="addLessonWords(this)">+ Add all words</button></div>`;
          items.forEach(v => {
            const word = v.getAttribute("word") || "";
            const definition = v.getAttribute("definition") || "";
            const example = v.getAttribute("example") || "";
            const pos = v.getAttribute("pos") || "";
            const cosyId = v.getAttribute("cosydictionary") || v.getAttribute("id") || "";
            const payload = escapeHtml(JSON.stringify({
              id: cosyId,
              term: word,
              meaning: definition,
              example: example,
              pos: pos,
              source: cosyId ? "COSYdictionary · " + cosyId : "Lesson wordlist"
            }));
            const icon = v.getAttribute("icon") || "";
            output += `<div class="cosy-vocab-item" data-word="${payload}">
              ${icon ? `<img class="cosy-vocab-item__icon" src="${escapeHtml(icon)}" alt="" loading="lazy">` : ""}
              <div class="cosy-vocab-item__body">
                <button type="button" class="cosy-vocab-item__term" data-word-card="${escapeHtml(word)}" data-word-card-id="${escapeHtml(cosyId)}">${escapeHtml(word)}</button>
                <div class="cosy-vocab-item__def">${escapeHtml(definition)}</div>
              </div>
              <button type="button" class="add-vocab-btn" data-scope="one" onclick="addLessonWords(this)">+ Add</button>
            </div>`;
          });
          output += `<div class="cosy-vocab__status" role="status" aria-live="polite"></div></div>`;
        
          }} else if (tagName === "cosy-record") {
          if (mode === "teacher") {
          const seconds = Number(child.getAttribute("time")) || 60;
          const limit = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
          output += `
            <div style="background:#fff;border:1px solid #e2e8f0;border-radius:10px;padding:12px;margin:12px 0;">
              <strong style="font-size:.9rem;">🎙 ${escapeHtml(lessonText('lesson.speakingTask', 'Speaking task'))} · ${limit}</strong>
              <div style="font-size:.78rem;color:#64748b;margin-top:4px;">${escapeHtml(lessonText('lesson.speakingTaskHint', 'Say it aloud. Record it in your lesson view.'))}</div>
            </div>`;
        
          } else {
          const maxTime = child.getAttribute("time") || "120";
          const widgetId = `rec_${fieldKey}`;
          output += recordWidget(widgetId, maxTime);
        
          }} else if (tagName === "cosy-essay") {
          if (mode === "teacher") {
          const essayTopic = child.querySelector("cosy-essay-topic")?.textContent
            || lessonText("lesson.essayTopicFallback", "Writing Assignment");
          const essayWords = child.getAttribute("words");
          output += `
            <div style="background: var(--subtle-surface, #f8fafc); border: 1px dashed #cbd5e1; border-radius: 10px; padding: 12px; margin: 12px 0;">
              <strong>${escapeHtml(essayTopic)}</strong>${essayWords ? ` <span style="font-size:.75rem;color:#64748b;">(${escapeHtml(essayWords)})</span>` : ''}
              <textarea disabled placeholder="${escapeHtml(lessonText('lesson.essayPlaceholder', 'Write your answer here...'))}" style="width:100%;height:88px;margin-top:8px;padding:8px;border:1px solid #cbd5e1;border-radius:8px;font-size:.85rem;"></textarea>
            </div>`;
        
          } else {
          const topic = child.querySelector("cosy-essay-topic")?.textContent || lessonText("lesson.essayTopicFallback", "Writing Assignment");
          const savedText = getSavedInput(`${fieldKey}_essay`);
          const statusId = `${fieldKey}_essay_status`;
          const subKey = `${fieldKey}_essay`;
          const sub = (root.studentSubmissions || {})[subKey];
          let statusText = (root.CosyI18n && root.CosyI18n.t) ? root.CosyI18n.t("submission.notSubmitted") : "Not submitted";
          let badgeClass = "background: var(--cosy-paper-rule); color: var(--cosy-color-ink-muted);";
          if (sub) {
            if (sub.status === "reviewed") {
              statusText = (root.CosyI18n && root.CosyI18n.t) ? root.CosyI18n.t("submission.reviewed") : "Reviewed";
              badgeClass = "background: var(--cosy-color-sage-pale); color: var(--cosy-color-sage-dark);";
            } else if (sub.status === "submitted") {
              statusText = (root.CosyI18n && root.CosyI18n.t) ? root.CosyI18n.t("submission.submitted") : "Submitted";
              badgeClass = "background: #e0f2fe; color: #0369a1;";
            }
          }

          output += `
            <div class="essay-widget">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                <p style="margin: 0;"><strong>${escapeHtml(topic)}</strong></p>
                <span style="font-size: 0.75rem; font-weight: 700; padding: 2px 8px; border-radius: 12px; ${badgeClass}">${statusText}</span>
              </div>
              <textarea id="${fieldKey}_essay_textarea" placeholder="${(root.CosyI18n && root.CosyI18n.t) ? root.CosyI18n.t('submission.writeAnswerHere') : 'Write your answer here...'}" oninput="saveStudentInput('${fieldKey}_essay', this.value); document.getElementById('${statusId}').innerText='${(root.CosyI18n && root.CosyI18n.t) ? root.CosyI18n.t('submission.savedOnDevice') : 'Saved on this device'}';">${escapeHtml(savedText)}</textarea>
              <div style="display: flex; align-items: center; justify-content: center; gap: 12px; margin-top: 8px; flex-wrap: wrap;">
                <button class="btn" style="background: var(--student-primary);" onclick="saveStudentInput('${fieldKey}_essay', document.getElementById('${fieldKey}_essay_textarea').value); document.getElementById('${statusId}').innerText='${(root.CosyI18n && root.CosyI18n.t) ? root.CosyI18n.t('submission.savedOnDevice') : 'Saved on this device'}';">${(root.CosyI18n && root.CosyI18n.t) ? root.CosyI18n.t('submission.saveEssayResponse') : 'Save Essay Response'}</button>
                <button class="btn" style="background: #047857;" onclick="submitEssayToTeacher('${fieldKey}')">${(root.CosyI18n && root.CosyI18n.t) ? root.CosyI18n.t("submission.submitToTeacher") : "Submit to teacher "}</button>
                <button class="btn btn-outline" onclick="copyEssayText('${fieldKey}_essay_textarea')">${(root.CosyI18n && root.CosyI18n.t) ? root.CosyI18n.t('submission.copyText') : 'Copy text'}</button>
                <span id="${statusId}" style="font-size: 0.8rem; color: var(--cosy-color-sage-dark); font-weight: 600;">${savedText ? ((root.CosyI18n && root.CosyI18n.t) ? root.CosyI18n.t('submission.savedOnDevice') : 'Saved on this device') : ''}</span>
              </div>
              ${sub && sub.status === "reviewed" && sub.feedback ? `
                <div style="margin-top: 12px; background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 6px; padding: 10px; text-align: left; font-size: 0.85rem;">
                  <strong style="color: var(--cosy-color-sage-dark);">${(root.CosyI18n && root.CosyI18n.t) ? root.CosyI18n.t("submission.teacherFeedback") : "Teacher Feedback:"}</strong>
                  <p style="margin: 4px 0 0 0; color: #15803d; white-space: pre-wrap;">${escapeHtml(sub.feedback)}</p>
                </div>
              ` : ""}
            </div>
          `;
        
          }} else if (tagName === "cosy-choice" || tagName === "cosy-choice-image") {
          if (mode === "teacher") {
          output += `<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 12px; margin: 16px 0;">${render(child, ctx, fieldKey)}</div>`;
        
          } else {
          output += `<div class="choice-grid">${render(child, ctx, fieldKey)}</div>`;
        
          }} else if (tagName === "cosy-choice-option" || tagName === "cosy-choice-image-option") {
          if (mode === "teacher") {
          output += `<div style="border: 1px solid #cbd5e1; border-radius: 8px; padding: 12px; background: var(--card-bg, white);">${render(child, ctx, fieldKey)}</div>`;
        
          } else {
          const savedOpt = getSavedInput(fieldKey);
          const isSelected = savedOpt === "selected" ? "selected" : "";
          output += `<div class="choice-card ${isSelected}" onclick="this.classList.toggle('selected'); saveStudentInput('${fieldKey}', this.classList.contains('selected') ? 'selected' : '')">${render(child, ctx, fieldKey)}</div>`;
        
          }} else if (tagName === "cosy-pairs") {
          if (mode === "teacher") {
          const pairs = Array.from(child.querySelectorAll("cosy-pair")).map(node => ({
            left: node.getAttribute("left") || "",
            right: node.getAttribute("right") || ""
          })).filter(pair => pair.left && pair.right);
          if (root.CosyLessonMatch && pairs.length) {
            output += root.CosyLessonMatch.renderPairs(pairs, {
              id: child.getAttribute("id") || `${fieldKey}_pairs`,
              language: root.currentStudentLessonLanguage,
              showAnswers: true
            });
          }
        
          } else {
          const pairs = Array.from(child.querySelectorAll("cosy-pair")).map(node => ({
            left: node.getAttribute("left") || "",
            right: node.getAttribute("right") || ""
          })).filter(pair => pair.left && pair.right);
          if (root.CosyLessonMatch && pairs.length) {
            output += root.CosyLessonMatch.renderPairs(pairs, {
              id: child.getAttribute("id") || `${fieldKey}_pairs`,
              language: root.currentStudentLessonLanguage,
              showAnswers: false
            });
          }
        
          }} else if (tagName === "cosy-match") {
          if (mode === "teacher") {
          const items = Array.from(child.querySelectorAll("cosy-match-item")).map(item => ({
            src: item.getAttribute("src") || "",
            alt: item.getAttribute("alt") || "",
            answer: item.getAttribute("answer") || item.getAttribute("word") || ""
          })).filter(item => item.src && item.answer);
          const matchId = child.getAttribute("id") || `${fieldKey}_match`;
          if (root.CosyLessonMatch && items.length) {
            output += root.CosyLessonMatch.render(items, {
              id: matchId,
              language: root.currentStudentLessonLanguage,
              showAnswers: true
            });
          }
        
          } else {
          const items = Array.from(child.querySelectorAll("cosy-match-item")).map(item => ({
            src: item.getAttribute("src") || "",
            alt: item.getAttribute("alt") || "",
            answer: item.getAttribute("answer") || item.getAttribute("word") || ""
          })).filter(item => item.src && item.answer);
          const matchId = child.getAttribute("id") || `${fieldKey}_match`;
          if (root.CosyLessonMatch && items.length) {
            const saved = items.map((_, i) => getSavedInput(`${matchId}_slot_${i}`) || "");
            output += root.CosyLessonMatch.render(items, {
              id: matchId,
              language: root.currentStudentLessonLanguage,
              saved
            });
          }
        
          }} else if (tagName === "cosy-table") {
          if (mode === "teacher") {
          const tableHead = Array.from(child.children).find(k => k.tagName.toLowerCase() === "cosy-table-head");
          const head = tableHead ? Array.from(tableHead.children).map(c => c.textContent.trim()) : [];
          const rows = Array.from(child.children).filter(k => k.tagName.toLowerCase() === "cosy-table-row").map(row =>
            Array.from(row.children).map(cell => {
              if (cell.hasAttribute("gap")) return { gap: cell.getAttribute("gap") || "" };
              const out = { text: cell.textContent.trim() };
              const span = Number(cell.getAttribute("span") || 0);
              if (span > 1) out.span = span;
              return out;
            }));
          const tableId = child.getAttribute("id") || `${fieldKey}_table`;
          if (root.CosyLessonTable && rows.length) {
            output += root.CosyLessonTable.render({
              head,
              rows,
              caption: child.getAttribute("caption") || "",
              hint: child.getAttribute("hint") || "",
              bank: child.getAttribute("bank") !== "none"
            }, {
              id: tableId,
              language: root.currentStudentLessonLanguage,
              showAnswers: true
            });
          }
        
          } else {
          const tableHead = Array.from(child.children).find(k => k.tagName.toLowerCase() === "cosy-table-head");
          const head = tableHead ? Array.from(tableHead.children).map(c => c.textContent.trim()) : [];
          const rows = Array.from(child.children).filter(k => k.tagName.toLowerCase() === "cosy-table-row").map(row =>
            Array.from(row.children).map(cell => {
              if (cell.hasAttribute("gap")) return { gap: cell.getAttribute("gap") || "" };
              const out = { text: cell.textContent.trim() };
              const span = Number(cell.getAttribute("span") || 0);
              if (span > 1) out.span = span;
              return out;
            }));
          const tableId = child.getAttribute("id") || `${fieldKey}_table`;
          const gapCount = rows.reduce((n, row) => n + row.filter(c => c.gap !== undefined).length, 0);
          if (root.CosyLessonTable && rows.length) {
            const saved = Array.from({ length: gapCount }, (_, i) => getSavedInput(`${tableId}_gap_${i}`) || "");
            output += root.CosyLessonTable.render({
              head,
              rows,
              caption: child.getAttribute("caption") || "",
              hint: child.getAttribute("hint") || "",
              bank: child.getAttribute("bank") !== "none"
            }, {
              id: tableId,
              language: root.currentStudentLessonLanguage,
              saved
            });
          }
        
          }} else if (tagName === "cosy-order") {
          // One branch for both views: the widget itself knows how to show the answer.
          const orderItems = Array.from(child.querySelectorAll("cosy-order-item")).map(item => ({
            answer: item.getAttribute("answer") || "",
            words: (item.getAttribute("words") || "").split("|").map(w => w.trim()).filter(Boolean)
          })).filter(item => item.answer);
          const orderId = child.getAttribute("id") || `${fieldKey}_order`;
          if (root.CosyLessonOrder && orderItems.length) {
            const saved = orderItems.map((_, i) => getSavedInput(`${orderId}_item_${i}`) || "");
            output += root.CosyLessonOrder.render({
              id: orderId,
              items: orderItems,
              hint: child.getAttribute("hint") || ""
            }, {
              language: root.currentStudentLessonLanguage,
              saved: mode === "teacher" ? [] : saved,
              showAnswers: mode === "teacher"
            });
          }

          } else if (tagName === "cosy-sort") {
          if (mode === "teacher") {
          const sortBoxes = Array.from(child.querySelectorAll("cosy-sort-box")).map(node => ({
            label: node.getAttribute("label") || "",
            emoji: node.getAttribute("emoji") || ""
          }));
          const sortItems = Array.from(child.querySelectorAll("cosy-sort-item")).map(node => ({
            text: (node.textContent || "").trim(),
            box: Number(node.getAttribute("box"))
          })).filter(item => item.text && Number.isInteger(item.box));
          if (root.CosyLessonMatch && sortBoxes.length && sortItems.length) {
            output += root.CosyLessonMatch.renderSort(sortBoxes, sortItems, {
              id: child.getAttribute("id") || `${fieldKey}_sort`,
              language: root.currentStudentLessonLanguage,
              showAnswers: true
            });
          }
        
          } else {
          const sortBoxes = Array.from(child.querySelectorAll("cosy-sort-box")).map(node => ({
            label: node.getAttribute("label") || "",
            emoji: node.getAttribute("emoji") || ""
          }));
          const sortItems = Array.from(child.querySelectorAll("cosy-sort-item")).map(node => ({
            text: (node.textContent || "").trim(),
            box: Number(node.getAttribute("box"))
          })).filter(item => item.text && Number.isInteger(item.box));
          if (root.CosyLessonMatch && sortBoxes.length && sortItems.length) {
            output += root.CosyLessonMatch.renderSort(sortBoxes, sortItems, {
              id: child.getAttribute("id") || `${fieldKey}_sort`,
              language: root.currentStudentLessonLanguage,
              showAnswers: false
            });
          }
        
          }} else if (tagName === "cosy-image") {
          if (mode === "teacher") {
          const src = root.CosyLessonSkin
            ? root.CosyLessonSkin.safeMediaSrc(child.getAttribute("src") || child.getAttribute("resource-id") || "")
            : "";
          if (src) {
            const alt = child.getAttribute("alt") || "";
            const caption = child.getAttribute("caption") || "";
            output += `<figure class="cosy-img"><img src="${escapeHtml(src)}" loading="lazy" alt="${escapeHtml(alt)}" />` +
              (caption ? `<figcaption>${escapeHtml(caption)}</figcaption>` : "") + `</figure>`;
          }
        
          } else {
          const src = root.CosyLessonSkin
            ? root.CosyLessonSkin.safeMediaSrc(child.getAttribute("src") || child.getAttribute("resource-id") || "")
            : (child.getAttribute("src") || "");
          if (src) {
            const alt = child.getAttribute("alt") || "";
            const caption = child.getAttribute("caption") || "";
            output += `<figure class="cosy-img"><img src="${escapeHtml(src)}" loading="lazy" alt="${escapeHtml(alt)}" />` +
              (caption ? `<figcaption>${escapeHtml(caption)}</figcaption>` : "") + `</figure>`;
          }
        
          }} else if (tagName === "cosy-link") {
          const href = child.getAttribute("href") || "";
          const label = child.getAttribute("label") || child.textContent || href;
          if (/^https:\/\//.test(href)) {
            output += `<p class="cosy-link-row"><a class="cosy-link" href="${escapeHtml(href)}" target="_blank" rel="noopener">${escapeHtml(label)}<span aria-hidden="true"> ↗</span></a></p>`;
          }
        } else if (tagName === "cosy-image-grid") {
          output += `<div class="cosy-img-grid">${render(child, ctx, fieldKey)}</div>`;
        } else if (tagName === "cosy-iframe") {
          const src = child.getAttribute("src") || "";
          if (src.startsWith("https://")) {
            output += `<iframe src="${src}" sandbox="allow-scripts allow-same-origin allow-presentation" allow="fullscreen" style="width: 100%; height: 350px; border: none; border-radius: 8px; margin: 12px 0;"></iframe>`;
          }
        } else {
          output += render(child, ctx, fieldKey);
        }
      }
      return output;
    
  }

  return { render: render };
});
