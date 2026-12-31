import { createClient } from "npm:@supabase/supabase-js@2";
import { handleArenaCommand } from "./arena.ts";
import {
  createInitialState, mergeItems, withdrawBufferItem, storeLoot, runLab,
  simulateBattle, disassemble, buyShopItem, addBattleXp, accelerateLevel, createItem, rollBossLoot, BOSSES, validateTalentSelection,
  type GameState, type Mutant, type EnemyType, type Position
} from "../../../packages/core/src/index.ts";

const ONBOARDING_REWARD = { essence: 100, boosters: 1 } as const;
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
function env(name: string) { const value = Deno.env.get(name); if (!value) throw new Error("Missing server environment: " + name); return value; }
function clients(token: string) {
  const url = env("SUPABASE_URL");
  const anon = env("SUPABASE_ANON_KEY");
  const service = env("SUPABASE_SERVICE_ROLE_KEY");
  const auth = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false }, global: { headers: { Authorization: "Bearer " + token } } });
  const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
  return { auth, admin };
}
async function authenticate(req: Request) {
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token) throw new Error("unauthorized");
  const { auth, admin } = clients(token);
  const { data, error } = await auth.auth.getUser(token);
  if (error || !data.user) throw new Error("unauthorized");
  return { userId: data.user.id, admin };
}
async function loadState(admin: ReturnType<typeof clients>["admin"], userId: string): Promise<GameState> {
  const { data, error } = await admin.from("profiles").select("state").eq("id", userId).maybeSingle();
  if (error) throw error;
  if (data?.state) return data.state as GameState;
  const initial = createInitialState("mutants-" + userId);
  const { error: initError } = await admin.rpc("initialize_game_state", { p_user_id: userId, p_state: initial });
  if (initError) throw initError;
  await admin.from("account_identities").upsert({ user_id: userId, provider: "guest" }, { onConflict: "user_id,provider", ignoreDuplicates: true });
  return initial;
}
function cloneState(state: GameState): GameState { return structuredClone(state); }
function requireInt(value: unknown, min: number, max: number, label: string): number {
  if (!Number.isInteger(value) || Number(value) < min || Number(value) > max) throw new Error("invalid_" + label);
  return Number(value);
}
async function execute(command: string, state: GameState, body: Record<string, unknown>, userId: string) {
  const next = cloneState(state);
  let result: Record<string, unknown> = {};
  if (command === "cmd-auto-merge") {
    const minLevel = requireInt(body.min_level ?? 1, 1, 4, "min_level");
    const maxLevel = requireInt(body.max_level ?? 4, minLevel, 4, "max_level");
    let mergedPairs = 0;
    let createdItems = 0;
    let dnaJars = 0;
    // Deterministic field-order scan: repeat until no eligible pair remains.
    for (let level = minLevel; level <= maxLevel; level++) {
      let changed = true;
      while (changed) {
        changed = false;
        outer: for (let from = 0; from < next.field.length; from++) {
          const a = next.field[from];
          if (!a || a.level !== level) continue;
          for (let to = from + 1; to < next.field.length; to++) {
            const b = next.field[to];
            if (!b || b.level !== level || b.chainId !== a.chainId) continue;
            const merged = mergeItems(next.field, from, to);
            next.field = merged.field;
            dnaJars += merged.dnaJars;
            if (merged.created) createdItems++;
            mergedPairs++;
            changed = true;
            break outer;
          }
        }
      }
    }
    next.dnaJars += dnaJars;
    if (dnaJars) next.questStep = Math.max(next.questStep, 3);
    result = { mergedPairs, createdItems, dnaJars, minLevel, maxLevel };
  } else if (command === "cmd-merge") {
    const from = requireInt(body.from, 0, 8, "from_cell");
    const to = requireInt(body.to, 0, 8, "to_cell");
    const merged = mergeItems(next.field, from, to);
    next.field = merged.field; next.dnaJars += merged.dnaJars;
    if (merged.dnaJars) next.questStep = Math.max(next.questStep, 3); else next.questStep = Math.max(next.questStep, next.questStep >= 5 ? 6 : 2);
    result = { created: merged.created, dnaJars: merged.dnaJars };
  } else if (command === "cmd-move-buffer") {
    const direction = body.direction;
    if (direction === "withdraw") {
      const index = requireInt(body.index, 0, Math.max(0, next.buffer.length - 1), "buffer_index");
      const moved = withdrawBufferItem(next.field, next.buffer, index);
      if (!moved.ok) throw new Error("buffer_move_not_possible");
      next.field = moved.field; next.buffer = moved.buffer;
    } else if (direction === "store") {
      const cell = requireInt(body.cell, 0, 8, "cell");
      const item = next.field[cell];
      if (!item) throw new Error("empty_cell");
      next.field[cell] = null; next.buffer.push(item);
    } else throw new Error("invalid_direction");
    result = { bufferSize: next.buffer.length };
  } else if (command === "cmd-lab") {
    if (next.dnaJars < 1 || next.essence < 5) throw new Error("insufficient_lab_resources");
    next.dnaJars--; next.essence -= 5;
    const seed = crypto.randomUUID();
    const lab = runLab(seed, next.labAttempts, next.pity, next.labAttempts === 0 ? { mutantChance: 1, pityLimit: 4 } : undefined);
    next.labAttempts++; next.pity = lab.pity;
    if (lab.type === "mutant" && lab.mutant) {
      next.mutants.push(lab.mutant);
      const slot = next.squad.findIndex(x => x === null);
      if (slot >= 0) next.squad[slot] = lab.mutant.id;
      next.questStep = Math.max(next.questStep, 5);
    } else if (lab.resource) {
      if (lab.resource.type === "essence") next.essence += lab.resource.amount;
      else next.geneFragments += lab.resource.amount;
    }
    result = { lab };
  } else if (command === "cmd-battle") {
    const mode=body.mode==="boss"?"boss":"standard",enemy=body.enemy??"normal";
    let boss:any=null,bossStage=0,stageConfig:any=null;
    if(mode==="boss"){boss=BOSSES.find(x=>x.id===String(body.boss_id??""));if(!boss)throw new Error("invalid_boss");bossStage=requireInt(body.stage,1,boss.stages.length,"boss_stage");if(bossStage!==(next.bossProgress?.[boss.id]??0)+1)throw new Error("boss_stage_locked");stageConfig=boss.stages.find(x=>x.stage===bossStage);}
    else if(!["normal","elite"].includes(String(enemy)))throw new Error("invalid_enemy");
    const borrowed=body.borrowed_mutant as Mutant|undefined;const borrowSlot=Number(body.borrow_slot??2);
    let units:{mutant:Mutant;position:Position}[];
    if(borrowed){
      if(!Number.isInteger(borrowSlot)||borrowSlot<0||borrowSlot>2)throw new Error("invalid_borrow_slot");
      if(next.squad.includes(borrowed.id))throw new Error("borrow_duplicate_mutant");
      const ownCount=next.squad.filter(Boolean).length;
      if(ownCount<2||ownCount>3||(ownCount===2&&next.squad[borrowSlot]!==null))throw new Error("borrow_requires_two_owned_slots");
      units=next.squad.map((id,i)=>({mutant:i===borrowSlot?borrowed:next.mutants.find(m=>m.id===id),position:next.positions[i] as Position})).filter(x=>x.mutant) as {mutant:Mutant;position:Position}[];
    }else{
      units=next.squad.map((id,i)=>({mutant:next.mutants.find(m=>m.id===id),position:next.positions[i] as Position})).filter(x=>x.mutant) as {mutant:Mutant;position:Position}[];
      if(units.length===2&&next.mutants.length<3)units.push({mutant:{id:"tutorial-helper",speciesId:"medic",name:"Tutorial Drone",class:"Support",rarity:"Common",level:1,xp:0,genes:[null,null,null],talents:["healer"]},position:"middle"});
    }
    if(units.length!==3||new Set(units.map(x=>x.mutant.id)).size!==3)throw new Error("invalid_squad");
    const seed=crypto.randomUUID(),bossConfig=boss?{name:boss.name.ru,hpMultiplier:boss.stats.hpMultiplier*stageConfig.hpMultiplier,attackMultiplier:boss.stats.attackMultiplier*stageConfig.attackMultiplier,ability:boss.ability}:undefined;
    const battle=simulateBattle(units,mode==="boss"?"boss":enemy as EnemyType,seed,bossConfig);
    if(battle.won){next.battleWins++;if(boss){battle.loot=rollBossLoot(boss,bossStage,seed);next.bossProgress={...(next.bossProgress??{}),[boss.id]:bossStage};}
      const drops=[...battle.loot.items];if(next.battleWins===1&&!boss)drops.push(createItem("scrap",4,"first-contract-reward"));
      const placed=storeLoot(next.field,next.buffer,drops);next.field=placed.field;next.buffer=placed.buffer;next.essence+=battle.loot.essence;
      for(const id of next.squad){const mutant=next.mutants.find(m=>m.id===id);if(mutant)Object.assign(mutant,addBattleXp(mutant,boss?60:enemy==="elite"?30:20));}
      next.questStep=Math.max(next.questStep,next.questStep>=5?6:2);
    }
    result={battle,seed,enemy:mode==="boss"?"boss":enemy,mode,boss_id:boss?.id??null,stage:bossStage||null,borrowed:body.borrowed_mutant?{mutant_id:(body.borrowed_mutant as Mutant).id,owner_id:body.borrow_owner_id,source:body.borrow_source,slot:borrowSlot}:null};return {next,result};
  } else if (command === "cmd-disassemble") {
    const id = String(body.mutant_id ?? "");
    const mutant = next.mutants.find(m => m.id === id);
    if (!mutant) throw new Error("mutant_not_found");
    const high = mutant.rarity === "Legendary" || mutant.rarity === "Mythic";
    const reward = disassemble(mutant, high ? body.confirmed === true : true, crypto.randomUUID());
    if (!reward) throw new Error("disassembly_cancelled");
    next.essence += reward.essence; next.geneFragments += reward.geneFragments;
    next.mutants = next.mutants.filter(m => m.id !== id);
    next.squad = next.squad.map(x => x === id ? null : x);
    result = { reward };
  } else if (command === "cmd-buy") {
    const purchase = buyShopItem(String(body.product_id ?? ""), next.essence);
    next.essence = purchase.essence;
    if (purchase.item) {
      const placed = storeLoot(next.field, next.buffer, [purchase.item]);
      next.field = placed.field; next.buffer = placed.buffer;
    }
    if (purchase.booster) next.boosters += purchase.booster;
    result = { purchase };
  } else if (command === "cmd-set-talent") {
 const mutant=next.mutants.find(m=>m.id===String(body.mutant_id??""));if(!mutant)throw new Error("mutant_not_found");
 mutant.talents=validateTalentSelection(mutant,body.talents);result={mutant_id:mutant.id,talents:mutant.talents};
 } else if (command === "cmd-set-squad") {
    const squad = body.squad;
    const positions = body.positions;
    if (!Array.isArray(squad) || squad.length !== 3 || !Array.isArray(positions) || positions.length !== 3) throw new Error("invalid_squad");
    const selected = squad.filter((x): x is string => typeof x === "string");
    if (new Set(selected).size !== selected.length || selected.some(id => !next.mutants.some(m => m.id === id))) throw new Error("invalid_squad_member");
    if (positions.some(x => !["front","middle","back"].includes(String(x)))) throw new Error("invalid_position");
    next.squad = squad as (string|null)[];
    next.positions = positions as Position[];
    result = { squad: next.squad, positions: next.positions };
  } else if (command === "cmd-lock-mutant") {
    const mutant = next.mutants.find(m => m.id === String(body.mutant_id ?? ""));
    if (!mutant) throw new Error("mutant_not_found");
    if (typeof body.locked !== "boolean") throw new Error("invalid_lock_state");
    mutant.locked = body.locked;
    result = { mutant_id: mutant.id, locked: mutant.locked };
  } else if (command === "cmd-accelerate") {
    const mutant = next.mutants.find(m => m.id === String(body.mutant_id ?? ""));
    if (!mutant) throw new Error("mutant_not_found");
    if (next.boosters < 1) throw new Error("insufficient_boosters");
    const accelerated = accelerateLevel(mutant, next.boosters);
    Object.assign(mutant, accelerated.mutant);
    next.boosters -= accelerated.spent;
    result = { mutant, spent: accelerated.spent };
  } else if (command === "cmd-claim-quest") {
    const questId = String(body.quest_id ?? "");
    if (questId !== "onboarding_complete" || next.questStep < 6) throw new Error("quest_not_completed");
    const claims = (next as GameState & { claimedQuests?: string[] }).claimedQuests ?? [];
    if (claims.includes(questId)) throw new Error("quest_already_claimed");
    (next as GameState & { claimedQuests?: string[] }).claimedQuests = [...claims, questId];
    next.essence += ONBOARDING_REWARD.essence;
    next.boosters += ONBOARDING_REWARD.boosters;
    result = { quest_id: questId, reward: ONBOARDING_REWARD };
  } else throw new Error("unknown_command");
  return { next, result };
}
export async function handle(command: string, req: Request): Promise<Response> {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  try {
    const { userId, admin } = await authenticate(req);
    const body = await req.json().catch(() => ({})) as Record<string, unknown>;
    if (body.user_id !== undefined && body.user_id !== userId) return json({ error: "owner_mismatch" }, 403);
    if (command.startsWith("cmd-arena-") || command === "cmd-season-claim") return json(await handleArenaCommand(command, admin, userId, body));
    if (command === "cmd-state") {
      const state = await loadState(admin, userId);
      return json({ state });
    }
    const requestId = String(body.client_request_id ?? "");
    if (requestId.length < 8 || requestId.length > 128) return json({ error: "invalid_client_request_id" }, 400);
    const existing = await admin.from("operations").select("status,result").eq("user_id", userId).eq("client_request_id", requestId).maybeSingle();
    if (existing.error) throw existing.error;
    if (existing.data?.status === "completed") return json(existing.data.result);
    if (existing.data?.status === "processing") return json({ error: "request_in_progress" }, 409);
    const { error: reserveError } = await admin.from("operations").insert({ user_id: userId, client_request_id: requestId, command, status: "processing" });
    if (reserveError) {
      const duplicate = await admin.from("operations").select("status,result").eq("user_id", userId).eq("client_request_id", requestId).maybeSingle();
      if (duplicate.data?.status === "completed") return json(duplicate.data.result);
      if (duplicate.data?.status === "processing") return json({ error: "request_in_progress" }, 409);
      throw reserveError;
    }
    try {
      const current = await loadState(admin, userId);
      let commandBody={...body,client_request_id:requestId};delete commandBody.borrowed_mutant;delete commandBody.borrow_owner_id;delete commandBody.borrow_source;
      let borrowGrantId:string|null=null;
      if(command==="cmd-battle"&&body.borrow_grant_id){
        if(body.mode!=="boss"&&body.mode!==undefined&&body.mode!=="standard")throw new Error("borrow_source_not_allowed");
        borrowGrantId=String(body.borrow_grant_id);
        const grant=await admin.from("borrow_grants").select("*").eq("id",borrowGrantId).eq("borrower_id",userId).eq("consumed",false).maybeSingle();
        if(grant.error)throw grant.error;if(!grant.data||grant.data.owner_id===userId||!["bourse","clan"].includes(grant.data.source))throw new Error("borrow_grant_invalid");
        const ownerState=await loadState(admin,grant.data.owner_id);const borrowed=ownerState.mutants.find(m=>m.id===grant.data.mutant_id);
        if(!borrowed||borrowed.locked)throw new Error("borrow_mutant_unavailable");
        commandBody={...commandBody,borrowed_mutant:borrowed,borrow_owner_id:grant.data.owner_id,borrow_source:grant.data.source};
      }
      const applied = await execute(command, current, commandBody, userId);
      const response = { state: applied.next, result: applied.result };
      const { error: commitError } = await admin.rpc(borrowGrantId?"commit_game_operation_with_borrow":"commit_game_operation", { p_user_id: userId, p_client_request_id: requestId, p_state: applied.next, p_result: response, ...(borrowGrantId?{p_borrow_grant_id:borrowGrantId}:{}) });
      if (commitError) throw commitError;
      return json(response);
    } catch (error) {
      await admin.from("operations").update({ status: "failed", result: { error: String(error instanceof Error ? error.message : error) }, updated_at: new Date().toISOString() }).eq("user_id", userId).eq("client_request_id", requestId).eq("status", "processing");
      throw error;
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const status = message === "unauthorized" ? 401 : message.startsWith("invalid_") ? 400 : 400;
    return json({ error: message }, status);
  }
}
