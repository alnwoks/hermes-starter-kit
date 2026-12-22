import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { checkChecklist } from './smoke.mjs';

test('the onboarding checklist contains actionable unique steps', () => {
  const fixture = JSON.parse(readFileSync(new URL('./checklist.json', import.meta.url)));
  checkChecklist(fixture);
  assert.ok(fixture.steps.includes('Create a workspace'));
  if (process.env.REQUIRE_FIXTURE_CHANGE === '1') {
    assert.ok(fixture.steps.includes('Verify workspace'));
  }
});
