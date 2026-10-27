import test from 'node:test';
import assert from 'node:assert/strict';
import { initialContent } from '../assets/js/content.js';
import functionContent from '../netlify/functions/content-default.json' with { type: 'json' };
import { restoreMissingExperience } from '../netlify/functions/content-migrations.js';

test('browser and function fallback content stay synchronized', () => {
  assert.deepEqual(functionContent, initialContent);
});

test('content collections have unique stable IDs', () => {
  for (const collection of Object.values(initialContent)) {
    const ids = collection.map(item => item.id);
    assert.equal(new Set(ids).size, ids.length);
    assert.ok(ids.every(Boolean));
  }
});

test('public posts have the fields used by the blog renderer', () => {
  for (const post of initialContent.posts) {
    assert.match(post.date, /^\d{4}-\d{2}-\d{2}$/);
    for (const field of ['title', 'category', 'excerpt', 'body']) assert.ok(post[field]);
    assert.equal(typeof post.published, 'boolean');
  }
});

test('projects include all fields required by the editor and portfolio', () => {
  for (const project of initialContent.projects) {
    for (const field of ['title', 'year', 'type', 'description', 'tools', 'featured']) assert.ok(field in project);
  }
});

test('experience migration restores missing CV entries without replacing edited entries', () => {
  const customRole = { ...initialContent.experience[0], description: 'Updated in the studio.' };
  const restored = restoreMissingExperience({ experience: [customRole], projects: [], posts: [] }, initialContent);
  assert.equal(restored.experience.length, initialContent.experience.length);
  assert.equal(restored.experience[0].description, 'Updated in the studio.');
  assert.deepEqual(restored.experience.slice(1), initialContent.experience.slice(1));
});

test('CV experience includes employment and student leadership roles', () => {
  assert.deepEqual(initialContent.experience.map(item => item.id), [
    'barqata', 'airtel', 'strathmore-labs', 'future-interns',
    'strathmore-business-club', 'strathmore-computer-engineering'
  ]);
  assert.ok(initialContent.experience.every(item => item.role && item.company && item.period && item.location && item.description));
});
