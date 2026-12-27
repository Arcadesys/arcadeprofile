import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const subscribePage = readFileSync(new URL('../app/(frontend)/subscribe/page.tsx', import.meta.url), 'utf8');

test('subscribe intro explains the first-party request and confirmation', () => {
  assert.match(subscribePage, /confirmation email for your request/i);
  assert.doesNotMatch(subscribePage, /the provider may send another confirmation email/i);
});

// Austen asked on December 26, 2026 for the page to lead with Carl and need only an email address.
test('subscribe needs only an email address, names what the reader joins, and keeps topics optional', () => {
  assert.match(subscribePage, /Read <em>Carl<\/em> free/);
  assert.match(subscribePage, /alt="Cover of Carl by Austen Tucker:/);
  assert.match(subscribePage, /Sign up for new fiction and essays by email/);
  assert.match(subscribePage, /audiences=\{\['all'\]\}/);
  assert.match(subscribePage, /showPreferences/);
  const form = readFileSync(new URL('../app/components/SubscriptionForm.tsx', import.meta.url), 'utf8');
  assert.match(form, /<summary>Choose topics \(optional\)<\/summary>/);
});
