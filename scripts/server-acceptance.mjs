import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';
import ws from 'ws';

const url = process.env.VITE_SUPABASE_URL;
const key = process.env.VITE_SUPABASE_ANON_KEY;
assert.ok(url && key, 'Supabase URL and publishable anon key are required');
const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false }, realtime: { transport: ws } });
const adminKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
assert.ok(adminKey, 'Ephemeral service-role key is required for isolated acceptance setup and cleanup');
const admin = createClient(url, adminKey, { auth: { persistSession: false, autoRefreshToken: false }, realtime: { transport: ws } });
const uid = () => crypto.randomUUID();

const { data: auth, error: authError } = await client.auth.signInAnonymously();
assert.ifError(authError);
assert.ok(auth.user?.id && auth.session?.access_token, 'Anonymous sign-in must return a user and access token');

async function call(name, body = {}, requestId = uid()) {
  const { data, error } = await client.functions.invoke(name, {
    body: { ...body, client_request_id: requestId }
  });
  if (!error) return { data, error: null, status: 200 };
  let detail = {};
  try { detail = await error.context?.clone?.().json?.() ?? {}; } catch {}
  return { data: null, error, status: error.context?.status ?? 0, detail };
}
function ok(result, label) {
  assert.ifError(result.error, label + ': ' + JSON.stringify(result.detail));
  assert.ok(result.data, label + ': empty response');
  return result.data;
}
function rejected(result, status, code, label) {
  assert.ok(result.error, label + ': request unexpectedly succeeded');
  assert.equal(result.status, status, label + ': unexpected HTTP status');
  if (code) assert.equal(result.detail?.error, code, label + ': unexpected error code');
}

try {
let state = ok(await call('cmd-state'), 'initial state').state;
assert.ok(state.field?.length === 9 && Array.isArray(state.buffer) && Array.isArray(state.mutants), 'Initial board, buffer and mutant collection must exist');
assert.ok(Number.isInteger(state.essence) && Number.isInteger(state.dnaJars), 'Initial resources must exist');

const buyId = uid();
const firstBuy = ok(await call('cmd-buy', { product_id: 'scrap2' }, buyId), 'idempotent purchase');
const replayBuy = ok(await call('cmd-buy', { product_id: 'scrap2' }, buyId), 'purchase replay');
assert.deepEqual(replayBuy, firstBuy, 'Same client_request_id must return the original result');
state = ok(await call('cmd-state'), 'state after purchase').state;
assert.equal(state.essence, 8, 'Replay must not deduct essence twice');
const savedSnapshot = JSON.stringify(state);
const reloaded = ok(await call('cmd-state'), 'reload state').state;
assert.equal(JSON.stringify(reloaded), savedSnapshot, 'State must survive a fresh cmd-state request');

// Live server auto-merge acceptance: controlled pair plus exact replay of one client_request_id.
const autoMergeState = structuredClone(reloaded);
autoMergeState.field = [
  { id: 'acceptance-auto-merge-a', chainId: 'scrap', level: 1, name: 'Металлолом' },
  { id: 'acceptance-auto-merge-b', chainId: 'scrap', level: 1, name: 'Металлолом' },
  null, null, null, null, null, null, null
];
const autoMergeSetup = await admin.from('profiles').update({ state: autoMergeState, updated_at: new Date().toISOString() }).eq('id', auth.user.id);
assert.ifError(autoMergeSetup.error);
const autoMergeRequestId = uid();
const autoMergeFirst = ok(await call('cmd-auto-merge', { min_level: 1, max_level: 1 }, autoMergeRequestId), 'live auto-merge');
assert.equal(autoMergeFirst.result.mergedPairs, 1, 'Auto-merge must combine the available pair');
assert.deepEqual(ok(await call('cmd-auto-merge', { min_level: 1, max_level: 1 }, autoMergeRequestId), 'auto-merge idempotent replay'), autoMergeFirst, 'Same client_request_id must return the original auto-merge result');
state = ok(await call('cmd-state'), 'state after auto-merge replay').state;
assert.equal(state.field.filter(item => item?.chainId === 'scrap' && item.level === 2).length, 1, 'Auto-merge must create exactly one level-2 item');
assert.equal(state.field.filter(item => item?.chainId === 'scrap' && item.level === 1).length, 0, 'Auto-merge must consume both level-1 inputs exactly once');
console.log('acceptance: auto-merge live idempotency passed');

rejected(await call('cmd-lock-mutant', { user_id: uid(), mutant_id: state.mutants[0].id, locked: true }), 403, 'owner_mismatch', 'Forged user_id');
rejected(await call('cmd-disassemble', { mutant_id: 'not-a-real-mutant', confirmed: true }), 400, 'mutant_not_found', 'Unknown mutant');

let battle = null;
for (let i = 0; i < 12; i++) {
  const response = ok(await call('cmd-battle', { enemy: 'normal' }), 'server battle');
  battle = response.result?.battle;
  assert.ok(battle && Number.isInteger(battle.turns) && Array.isArray(battle.log), 'Battle must return a server-computed result');
  if (battle.won) break;
}
const { data: battles, error: battleReadError } = await client.from('battles').select('battle_id,result').eq('user_id', auth.user.id);
assert.ifError(battleReadError);
assert.ok(battles?.length, 'Server battle must be recorded');
const { data: leaderboard, error: leaderboardError } = await client.from('leaderboard').select('wins,score').eq('user_id', auth.user.id).maybeSingle();
assert.ifError(leaderboardError);
assert.ok(leaderboard, 'Battle command must update leaderboard row');

state = ok(await call('cmd-state'), 'state after battle').state;
const firstTwo = state.field.findIndex((item, i) => item?.chainId === 'scrap' && item.level === 1 && state.field.some((other, j) => j !== i && other?.chainId === 'scrap' && other.level === 1));
if (firstTwo >= 0) {
  const other = state.field.findIndex((item, i) => i !== firstTwo && item?.chainId === 'scrap' && item.level === 1);
  ok(await call('cmd-merge', { from: firstTwo, to: other }), 'server merge');
}
state = ok(await call('cmd-state'), 'state after merge').state;
const occupied = state.field.findIndex(Boolean);
assert.ok(occupied >= 0, 'There must be an item to move into the buffer');
ok(await call('cmd-move-buffer', { direction: 'store', cell: occupied }), 'store item in buffer');
state = ok(await call('cmd-state'), 'state after buffer store').state;
assert.ok(state.buffer.length > 0, 'Buffer contents must persist');
ok(await call('cmd-move-buffer', { direction: 'withdraw', index: 0 }), 'withdraw buffer item');
state = ok(await call('cmd-state'), 'state after buffer withdraw').state;
assert.equal(state.buffer.length, 0, 'Withdrawn buffer item must be removed');
const prepared = {
  ...state,
  field: [
    { id: 'acceptance-scrap4-a', chainId: 'scrap', level: 4, name: 'Узел привода' },
    { id: 'acceptance-scrap4-b', chainId: 'scrap', level: 4, name: 'Узел привода' },
    null, null, null, null, null, null, null
  ],
  buffer: [],
  dnaJars: 0,
  essence: Math.max(100, state.essence)
};
const { error: preparedError } = await admin.from('profiles').update({ state: prepared, updated_at: new Date().toISOString() }).eq('id', auth.user.id);
assert.ifError(preparedError);
state = ok(await call('cmd-state'), 'state after controlled DNA setup').state;

const scrap4 = () => state.field.map((item, index) => ({ item, index })).filter(x => x.item?.chainId === 'scrap' && x.item.level === 4);
let highItems = scrap4();
if (highItems.length < 2) {
  for (let i = 0; i < state.buffer.length && highItems.length < 2; i++) {
    const item = state.buffer[i];
    if (item?.chainId === 'scrap' && item.level === 4) {
      ok(await call('cmd-move-buffer', { direction: 'withdraw', index: i }), 'withdraw DNA precursor');
      state = ok(await call('cmd-state'), 'state after precursor withdrawal').state;
      highItems = scrap4();
    }
  }
}
assert.ok(highItems.length >= 2, 'The first battle reward should provide the second level-4 scrap item for onboarding DNA');
ok(await call('cmd-merge', { from: highItems[0].index, to: highItems[1].index }), 'merge DNA precursors');
state = ok(await call('cmd-state'), 'state after DNA merge').state;
assert.ok(state.dnaJars > 0, 'Level-4 merge must produce a DNA jar');

const lab = ok(await call('cmd-lab'), 'first guaranteed lab');
assert.equal(lab.result?.lab?.type, 'mutant', 'First lab run must produce the guaranteed onboarding mutant');
state = lab.state;
assert.ok(state.mutants.length >= 3, 'Lab mutant must persist in the collection');
const talentOwner=state.mutants.find(m=>m.rarity==='Common'&&m.level>=1);assert.ok(talentOwner,'Eligible common mutant required');
const talentResponse=ok(await call('cmd-set-talent',{mutant_id:talentOwner.id,talents:['regeneration']}),'server talent selection');
assert.deepEqual(talentResponse.result.talents,['regeneration']); console.log('acceptance: server talent command passed');state=ok(await call('cmd-state'),'talent reload').state;
assert.ok(state.mutants.find(m=>m.id===talentOwner.id)?.talents.includes('regeneration'),'Talent must persist'); console.log('acceptance: talent persistence passed');
const squadId=uid(),squadResponse=ok(await call('cmd-set-squad',{squad:state.squad,positions:state.positions},squadId),'live squad update');
assert.deepEqual(ok(await call('cmd-set-squad',{squad:state.squad,positions:state.positions},squadId),'squad replay'),squadResponse); console.log('acceptance: squad live idempotency passed');

let completedBattle = false;
for (let i = 0; i < 12; i++) {
  const response = ok(await call('cmd-battle', { enemy: 'normal' }), 'onboarding completion battle');
  if (response.result?.battle?.won) { completedBattle = true; break; }
}
assert.ok(completedBattle, 'A server battle win is required to complete the onboarding quest');
state = ok(await call('cmd-state'), 'state before quest claim').state;
assert.ok(state.questStep >= 6, 'Onboarding quest must be complete before claim');

const claimId = uid();
const claim = ok(await call('cmd-claim-quest', { quest_id: 'onboarding_complete' }, claimId), 'quest claim');
assert.deepEqual(claim.result.reward, { essence: 100, boosters: 1 }, 'Quest reward values must be non-empty and explicit');
const replayClaim = ok(await call('cmd-claim-quest', { quest_id: 'onboarding_complete' }, claimId), 'quest claim replay');
assert.deepEqual(replayClaim, claim, 'Same quest claim request must replay the original reward without duplication');
rejected(await call('cmd-claim-quest', { quest_id: 'onboarding_complete' }), 400, 'quest_already_claimed', 'Second quest claim with a new request id');
state = ok(await call('cmd-state'), 'state after quest claim').state;
assert.ok(state.boosters >= 1 && state.essence >= 100, 'Quest reward must be applied to canonical state');
const accelerateTarget=state.mutants[0],accelerateRequest=uid(),accelerated=ok(await call('cmd-accelerate',{mutant_id:accelerateTarget.id},accelerateRequest),'live accelerate');
assert.ok(accelerated.result.spent>=1);assert.deepEqual(ok(await call('cmd-accelerate',{mutant_id:accelerateTarget.id},accelerateRequest),'accelerate replay'),accelerated); console.log('acceptance: accelerate live idempotency passed');state=ok(await call('cmd-state'),'state after acceleration').state;
const { data: claims, error: claimsError } = await client.from('quest_claims').select('quest_id,reward').eq('user_id', auth.user.id).eq('quest_id', 'onboarding_complete').maybeSingle();
assert.ifError(claimsError);
assert.deepEqual(claims?.reward, { essence: 100, boosters: 1 }, 'Quest reward must be stored in quest_claims');

const bossId='marsh_brute';let bossBattle=null;
for(let i=0;i<12;i++){const response=ok(await call('cmd-battle',{mode:'boss',boss_id:bossId,stage:1}),'live boss stage 1');bossBattle=response.result?.battle;if(bossBattle?.won)break;}
assert.ok(bossBattle?.won,'Boss stage must be won');assert.ok(bossBattle.loot.essence>=18&&bossBattle.loot.essence<=24);assert.ok(bossBattle.loot.items.every(x=>x.level===3));
const bossState=ok(await call('cmd-state'),'boss progression reload').state;assert.equal(bossState.bossProgress?.[bossId],1); console.log('acceptance: boss loot and progression passed');

const target = state.mutants[0];
ok(await call('cmd-lock-mutant', { mutant_id: target.id, locked: true }), 'lock mutant');
rejected(await call('cmd-disassemble', { mutant_id: target.id, confirmed: true }), 400, 'Mutant is locked', 'Locked mutant protection');
ok(await call('cmd-lock-mutant', { mutant_id: target.id, locked: false }), 'unlock mutant');
const beforeEssence = state.essence;
const disassembled = ok(await call('cmd-disassemble', { mutant_id: target.id, confirmed: true }), 'disassemble mutant');
assert.ok(disassembled.result.reward.essence > 0, 'Disassembly must grant essence');
state = ok(await call('cmd-state'), 'state after disassembly').state;
assert.ok(state.essence > beforeEssence, 'Disassembly essence must be persisted');

const beforeShop = state.essence;
const purchase = ok(await call('cmd-buy', { product_id: 'scrap2' }), 'shop purchase');
assert.ok(purchase.result.purchase && purchase.state.essence < beforeShop, 'Shop purchase must deduct essence and grant its item');
const finalState = ok(await call('cmd-state'), 'final state reload').state;
assert.equal(finalState.essence, purchase.state.essence, 'Shop balance must persist');

console.log(JSON.stringify({
  ok: true,
  user_id: auth.user.id,
  checks: ['anonymous-auth','state-reload','buy-idempotency','forged-user-rejected','unknown-mutant-rejected','server-battle','leaderboard','merge','buffer-store-withdraw','dna-lab','talent-selection-persistence','squad-live-idempotency','accelerate-live-idempotency','boss-stage-loot-progression','quest-one-time-reward','quest-claim-persisted','locked-mutant-protection','disassembly-essence','shop-deduct-and-grant'],
  quest_reward: { essence: 100, boosters: 1 }
}, null, 2));
} finally {
  const { error: cleanupError } = await admin.auth.admin.deleteUser(auth.user.id);
  if (cleanupError) throw new Error('Failed to delete live acceptance account ' + auth.user.id + ': ' + cleanupError.message);
  const { data: residue, error: residueError } = await admin.from('profiles').select('id').eq('id', auth.user.id).maybeSingle();
  assert.ifError(residueError);
  assert.equal(residue, null, 'Live acceptance account data must be deleted');
  console.log('acceptance: throwaway account cleanup passed');
}
