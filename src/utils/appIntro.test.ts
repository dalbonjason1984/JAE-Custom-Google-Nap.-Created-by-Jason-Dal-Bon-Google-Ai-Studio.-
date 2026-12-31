import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  APP_INTRO_STEPS,
  UPLOADED_MINI_APP_ASSET_PATH,
  getIntroStep,
  getNextIntroStepId,
  loadIntroDismissed,
  saveIntroDismissed,
} from './appIntro';

function createMemoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      return map.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    removeItem(key: string) {
      map.delete(key);
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    },
  };
}

test('APP_INTRO_STEPS covers all 5 workspace modules including uploaded HTML mini-app', () => {
  assert.equal(APP_INTRO_STEPS.length, 5);
  assert.deepEqual(
    APP_INTRO_STEPS.map((s) => s.id),
    ['manual', 'studio', 'smart', 'monitors', 'miniapp'],
  );
  for (const step of APP_INTRO_STEPS) {
    assert.ok(step.enHowToInteract.length > 30);
    assert.ok(step.esHowToInteract.length > 30);
  }
});

test('getIntroStep and getNextIntroStepId cycle cleanly forward and backward', () => {
  assert.equal(getIntroStep('miniapp').order, '05');
  assert.equal(getNextIntroStepId('manual', 'next'), 'studio');
  assert.equal(getNextIntroStepId('miniapp', 'next'), 'manual');
  assert.equal(getNextIntroStepId('manual', 'prev'), 'miniapp');
});

test('intro dismissed persistence defaults to visible (false) and stores flag safely', () => {
  const storage = createMemoryStorage();
  assert.equal(loadIntroDismissed(storage), false);
  saveIntroDismissed(storage, true);
  assert.equal(loadIntroDismissed(storage), true);
  saveIntroDismissed(storage, false);
  assert.equal(loadIntroDismissed(storage), false);
});

test('uploaded HTML mini-app exists under public/ and contains original Google Nap DOM controls', () => {
  const relPublicPath = UPLOADED_MINI_APP_ASSET_PATH.replace(/^\//, '');
  const fullPath = path.join(process.cwd(), 'public', relPublicPath);
  assert.equal(fs.existsSync(fullPath), true);
  const html = fs.readFileSync(fullPath, 'utf8');
  assert.match(html, /Google Nap by JAE Custom/);
  assert.match(html, /id="start"/);
  assert.match(html, /id="pdfspec"/);
});
