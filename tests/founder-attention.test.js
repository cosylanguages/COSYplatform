'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

global.window = {};
require('../shared/js/founder-attention.js');
const { computeFounderAttention, render, mount } = global.window.CosyFounderAttention;

const ROOT = path.join(__dirname, '..');

function translate(key, params = {}) {
  const map = {
    'founder.attention.kicker': 'Needs a founder',
    'founder.attention.title': 'What needs a founder',
    'founder.attention.hint': 'Decisions and reports that cannot wait.',
    'founder.attention.items': `${params.count} items`,
    'founder.attention.itemsOne': '1 item',
    'founder.attention.accessTitle': `${params.count} course access requests`,
    'founder.attention.accessTitleOne': '1 course access request',
    'founder.attention.reviewAccess': 'Review',
    'founder.attention.approve': 'Approve',
    'founder.attention.decline': 'Decline',
    'founder.attention.requested': `Requested ${params.date}`,
    'founder.attention.moreRequests': `+ ${params.count} more requests`,
    'founder.attention.urgentTitle': `${params.count} urgent safeguarding reports`,
    'founder.attention.urgentTitleOne': '1 urgent safeguarding report',
    'founder.attention.openTitle': `${params.count} reports to triage`,
    'founder.attention.openTitleOne': '1 report to triage',
    'founder.attention.openQueue': 'Open queue',
    'founder.attention.allClear': 'All clear',
    'founder.attention.allClearHint': 'Nothing needs a founder right now.'
  };
  return map[key] || key;
}

const profiles = new Map([
  ['s1', { display_name: 'Mina' }],
  ['s2', { display_name: 'Marco' }],
  ['t1', { display_name: 'Giulia' }]
]);
const courses = new Map([
  ['c1', { title: 'Italian B1' }],
  ['c2', { title: 'English A2' }]
]);
const reportNames = new Map([
  ['s1', 'Mina'],
  ['s2', 'Marco'],
  ['t1', 'Giulia']
]);

function attention(overrides = {}) {
  return computeFounderAttention({
    requests: [],
    reports: [],
    ...overrides
  });
}

test('pending access requests are kept and resolved ones are not', () => {
  const state = attention({
    requests: [
      { request_id: 'r1', student_id: 's1', course_id: 'c1', status: 'pending', created_at: '2026-12-01T10:00:00Z' },
      { request_id: 'r2', student_id: 's2', course_id: 'c2', status: 'pending', created_at: '2026-11-30T10:00:00Z' },
      { request_id: 'r3', student_id: 's1', course_id: 'c1', status: 'approved', created_at: '2026-11-29T10:00:00Z' }
    ]
  });
  assert.equal(state.requests.length, 2);
  assert.equal(state.requests[0].request_id, 'r2');
  assert.equal(state.total, 2);
});

test('urgent and ordinary open reports are separated, resolved ones are ignored', () => {
  const state = attention({
    reports: [
      { report_id: 'r1', status: 'open', priority: 'urgent', reporter_id: 's1', target_user_id: 't1' },
      { report_id: 'r2', status: 'triaged', priority: 'high', reporter_id: 's2', target_user_id: 't1' },
      { report_id: 'r3', status: 'resolved', priority: 'urgent', reporter_id: 's1', target_user_id: 't1' }
    ]
  });
  assert.equal(state.urgent.length, 1);
  assert.equal(state.other.length, 1);
  assert.equal(state.total, 2);
});

test('the all-clear state is positive and needs no data', () => {
  const html = render(attention(), translate, { profiles, courses, reportNames });
  assert.match(html, /Needs a founder/);
  assert.match(html, /All clear/);
  assert.match(html, /Nothing needs a founder right now/);
});

test('the mixed state names the people and links to the queues', () => {
  const html = render(attention({
    requests: [
      { request_id: 'r1', student_id: 's1', course_id: 'c1', status: 'pending' },
      { request_id: 'r2', student_id: 's2', course_id: 'c2', status: 'pending' }
    ],
    reports: [
      { report_id: 'r3', status: 'open', priority: 'urgent', reporter_id: 's1', target_user_id: 't1' },
      { report_id: 'r4', status: 'open', priority: 'high', reporter_id: 's2', target_user_id: 't1' }
    ]
  }), translate, { profiles, courses, reportNames });

  assert.match(html, /2 course access requests/);
  assert.match(html, /Mina · Italian B1/);
  assert.match(html, /1 urgent safeguarding report/);
  assert.match(html, /Mina → Giulia/);
  assert.match(html, /1 report to triage/);
  assert.match(html, /Marco → Giulia/);
  assert.match(html, /href="#access-requests-container"/);
  assert.match(html, /href="#moderation-reports-section"/);
  assert.match(html, /4 items/);
});

test('mount unhides the container and renders into it', () => {
  const container = { hidden: true, innerHTML: '' };
  mount({
    container,
    requests: [{ request_id: 'r1', student_id: 's1', course_id: 'c1', status: 'pending' }],
    profiles,
    courses,
    reports: [],
    reportNames,
    translate
  });
  assert.equal(container.hidden, false);
  assert.match(container.innerHTML, /1 course access request/);
  assert.match(container.innerHTML, /Mina · Italian B1/);
});

test('the visual preview loads the real module and renders every state', () => {
  const html = fs.readFileSync(path.join(ROOT, 'prototypes', 'founder-attention-preview.html'), 'utf8');
  assert.match(html, /shared\/js\/founder-attention\.js/);
  assert.match(html, /shared\/css\/founder-attention\.css/);
  assert.match(html, /id="mixed-preview"/);
  assert.match(html, /id="clear-preview"/);
  assert.match(html, /id="mobile-preview"/);
  assert.match(html, /CosyFounderAttention\.mount/);
  assert.doesNotMatch(html, /\bproto\./);
});

test('founder.html mounts the queue by default with an off switch', () => {
  const html = fs.readFileSync(path.join(ROOT, 'founder.html'), 'utf8');
  assert.match(html, /shared\/js\/founder-attention\.js/);
  assert.match(html, /shared\/css\/founder-attention\.css/);
  assert.match(html, /id="founder-attention"/);
  assert.match(html, /const FOUNDER_ATTENTION_ENABLED = new URLSearchParams\(window\.location\.search\)\.get\('founderAttention'\) !== '0'/);
  assert.equal((html.match(/CosyFounderAttention\.mount/g) || []).length, 1);
  assert.match(html, /requests: state\.requests/);
  assert.match(html, /reports: window\.founderModerationReports/);
});

const twoRequests = () => attention({
  requests: [
    { request_id: 'r1', student_id: 's1', course_id: 'c1', status: 'pending', created_at: '2026-12-01T10:00:00Z' },
    { request_id: 'r2', student_id: 's2', course_id: 'c2', status: 'pending', created_at: '2026-12-02T10:00:00Z' }
  ]
});

test('with handlers the queue decides each request in place', () => {
  const html = render(twoRequests(), translate, {
    profiles, courses, reportNames,
    actions: { approve: () => {}, decline: () => {} }
  });

  assert.match(html, /data-request-approve="r1"/);
  assert.match(html, /data-request-decline="r2"/);
  assert.match(html, /Mina · Italian B1/);
  assert.match(html, /Marco · English A2/);
  assert.match(html, /Approve/);
  assert.match(html, /Decline/);
  // The per-request rows replace the summary row.
  assert.doesNotMatch(html, /2 course access requests/);
});

test('without handlers the queue keeps the summary link', () => {
  const html = render(twoRequests(), translate, { profiles, courses, reportNames });
  assert.match(html, /2 course access requests/);
  assert.match(html, /href="#access-requests-container"/);
  assert.doesNotMatch(html, /data-request-approve/);
});

test('a long list decides the first three and links the rest', () => {
  const requests = [1, 2, 3, 4, 5].map(n => ({
    request_id: `r${n}`, student_id: 's1', course_id: 'c1', status: 'pending', created_at: '2026-12-01T10:00:00Z'
  }));
  const html = render(attention({ requests }), translate, {
    profiles, courses, reportNames,
    actions: { approve: () => {}, decline: () => {} }
  });

  assert.equal((html.match(/data-request-approve/g) || []).length, 3);
  assert.match(html, /\+ 2 more requests/);
  assert.match(html, /href="#access-requests-container"/);
});

test('the buttons call the page handlers with the request id', () => {
  const listeners = [];
  const container = {
    hidden: true,
    innerHTML: '',
    dataset: {},
    addEventListener: (type, handler) => listeners.push({ type, handler })
  };
  const calls = [];
  mount({
    container,
    requests: [{ request_id: 'r1', student_id: 's1', course_id: 'c1', status: 'pending' }],
    profiles, courses, reports: [], reportNames, translate,
    actions: { approve: id => calls.push(['approve', id]), decline: id => calls.push(['decline', id]) }
  });

  assert.equal(listeners.length, 1);
  const click = listeners[0].handler;
  const approveButton = {
    hasAttribute: name => name === 'data-request-approve',
    getAttribute: name => (name === 'data-request-approve' ? 'r1' : null)
  };
  click({ target: { closest: () => approveButton }, preventDefault() {} });
  assert.deepEqual(calls, [['approve', 'r1']]);

  const declineButton = {
    hasAttribute: name => name === 'data-request-decline',
    getAttribute: name => (name === 'data-request-decline' ? 'r1' : null)
  };
  click({ target: { closest: () => declineButton }, preventDefault() {} });
  assert.deepEqual(calls, [['approve', 'r1'], ['decline', 'r1']]);

  // A click elsewhere in the card does nothing.
  click({ target: { closest: () => null }, preventDefault() {} });
  assert.equal(calls.length, 2);
});

test('founder.html hands its own handlers to the queue and ships the copy', () => {
  const html = fs.readFileSync(path.join(ROOT, 'founder.html'), 'utf8');
  assert.match(html, /approve: id => approveCourseAccessRequest\(id\)/);
  assert.match(html, /decline: id => declineCourseAccessRequest\(id\)/);

  const keys = [
    'founder.attention.approve',
    'founder.attention.decline',
    'founder.attention.requested',
    'founder.attention.moreRequests'
  ];
  for (const locale of ['en', 'fr', 'it', 'ru', 'el']) {
    const dictionary = JSON.parse(fs.readFileSync(path.join(ROOT, 'shared', 'i18n', `${locale}.json`), 'utf8'));
    for (const key of keys) assert.ok(dictionary[key], `${locale}.json includes ${key}`);
  }
});
