import assert from 'node:assert/strict';

export function checkChecklist({ steps }) {
  assert.ok(Array.isArray(steps) && steps.length >= 3 && steps.length <= 10);
  assert.ok(steps.every(step => typeof step === 'string' && step.trim() && step.length <= 100));
  assert.equal(new Set(steps).size, steps.length);
}

export async function checkRunningApp() {
  const response = await fetch('http://127.0.0.1:8080/checklist', { signal: AbortSignal.timeout(3000) });
  assert.equal(response.status, 200);
  const checklist = await response.json();
  checkChecklist(checklist);
  if (process.env.REQUIRE_FIXTURE_CHANGE === '1') {
    assert.ok(checklist.steps.includes('Verify workspace'));
  }
}

if (process.argv[1]?.endsWith('/smoke.mjs')) {
  await checkRunningApp();
}
