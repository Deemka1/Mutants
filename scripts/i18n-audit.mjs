import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';

const source = await readFile('apps/client/src/i18n/dictionaries.ts', 'utf8');
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
const moduleUrl = 'data:text/javascript;base64,' + Buffer.from(compiled).toString('base64');
const { dict } = await import(moduleUrl);
const ru = Object.keys(dict.ru).sort();
const en = Object.keys(dict.en).sort();
assert.deepEqual(ru, en, 'RU and EN dictionary keys must match exactly');
for (const key of ru) {
  assert.equal(typeof dict.ru[key], 'string', 'RU value must be text: ' + key);
  assert.ok(dict.ru[key].trim(), 'RU value must not be empty: ' + key);
  assert.equal(typeof dict.en[key], 'string', 'EN value must be text: ' + key);
  assert.ok(dict.en[key].trim(), 'EN value must not be empty: ' + key);
}
const scene = await readFile('apps/client/src/scenes/GameScene.ts', 'utf8');
for (const key of ['season','clanBossShort','claimAvailable','noClaimableRewards','noActiveSeason','loadingData','noClan','attacksLeft','noCycle','noAffordableShop','borrowedFrom','borrowSourceBourse','borrowSourceClan','borrowedNeedsTwoSlots','speciesCollected','seasonClaimLocked','serverUnavailable','serverDataError','coachBattleTitle','coachBattleBody']) {
  assert.ok(scene.includes("this.tr('" + key + "')") || source.includes(key + ':'), 'Missing RU/EN coverage for ' + key);
}
console.log('RU/EN audit passed: ' + ru.length + ' matching non-empty dictionary keys; TZ9 labels are localized.');
