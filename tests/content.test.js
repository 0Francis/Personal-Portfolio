import test from 'node:test';
import assert from 'node:assert/strict';
import { initialContent } from '../assets/js/content.js';
import functionContent from '../netlify/functions/content-default.json' with { type: 'json' };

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
