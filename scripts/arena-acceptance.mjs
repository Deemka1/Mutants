
import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';
import ws from 'ws';

const url=process.env.VITE_SUPABASE_URL,anon=process.env.VITE_SUPABASE_ANON_KEY,service=process.env.SUPABASE_SERVICE_ROLE_KEY;
assert.ok(url&&anon&&service,'Supabase anon and ephemeral service-role credentials are required');
const admin=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false},realtime:{transport:ws}});
const id=()=>crypto.randomUUID();
const guests=[];let fixtureSeasonId=null;
async function guest(label){
 const client=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false},realtime:{transport:ws}});
 const auth=await client.auth.signInAnonymously();assert.ifError(auth.error);assert.ok(auth.data.user?.id);
 guests.push({client,uid:auth.data.user.id,label});
 const init=await client.functions.invoke('cmd-state',{body:{}});assert.ifError(init.error);
 const state=init.data.state,base=state.mutants[0];
 const team=Array.from({length:3},(_,i)=>({...structuredClone(base),id:label+'-'+id(),speciesId:'gecko',class:'Warrior',rarity:'Common',level:3,xp:0,talents:[],genes:[null,null,null]}));
 state.mutants=team;state.squad=team.map(x=>x.id);state.positions=['front','middle','back'];
 const update=await admin.from('profiles').update({state,updated_at:new Date().toISOString()}).eq('id',auth.data.user.id);assert.ifError(update.error);
 return {client,uid:auth.data.user.id,state,team};
}
async function call(p,name,payload={}){const r=await p.client.functions.invoke(name,{body:{...payload,client_request_id:id()}});if(r.error){let d={};try{d=await r.error.context?.clone?.().json?.()??{}}catch{};return {error:r.error,detail:d,status:r.error.context?.status??0};}return {data:r.data};}
function ok(r,label){assert.ifError(r.error,label+': '+JSON.stringify(r.detail));assert.ok(r.data,label+': no response');return r.data;}
try{
 const weak=await guest('arena-weak'),strong=await guest('arena-strong');
 const seasonQ=await admin.from('seasons').select('id').eq('active',true).single();assert.ifError(seasonQ.error);
 const sid=seasonQ.data.id;
 for(const p of [weak,strong]){const r=ok(await call(p,'cmd-arena-set-defense'),'set defense');assert.equal(r.result.defense.team.length,3);}
 const trophies=90000;
 for(const p of [weak,strong]){const q=await admin.from('arena_state').update({trophies,season_id:sid}).eq('user_id',p.uid);assert.ifError(q.error);}
 const loaded=ok(await call(weak,'cmd-arena-state'),'arena state hydration');assert.equal(loaded.result.arena_state.trophies,90000);assert.ok(loaded.result.defense);
 // Equal calculated power and trophies force the live opponent into the search window.
 let preview=ok(await call(weak,'cmd-arena-matchmake'),'live matchmake').result.match;
 assert.equal(preview.preview.is_bot,false,'A compatible live defense must be preferred to bots');
 const savedSnapshot=preview.preview.team;
 // A later defense update must not rewrite the match's stored snapshot.
 const strongerState=structuredClone(strong.state);strongerState.mutants.forEach(m=>{m.speciesId='golem';m.class='Warrior';m.level=1;});
 strongerState.squad=strongerState.mutants.map(m=>m.id);
 const upd=await admin.from('profiles').update({state:strongerState}).eq('id',strong.uid);assert.ifError(upd.error);
 ok(await call(strong,'cmd-arena-set-defense'),'replace defender defense');
 const match=ok(await call(weak,'cmd-arena-battle',{match_id:preview.id}),'arena battle');
 assert.deepEqual(match.result.battle.defender_snapshot,savedSnapshot,'Battle must use the saved defense snapshot');
 const b=match.result.battle;assert.equal(b.tokens_delta,b.won?12:3);assert.equal(b.trophies_delta,b.won?20:-5);
 const matchRow=await admin.from('arena_matches').select('status,log,result').eq('id',preview.id).single();assert.ifError(matchRow.error);assert.equal(matchRow.data.status,'completed');assert.deepEqual(matchRow.data.log,b.log);
 const arenaAfter=await admin.from('arena_state').select('trophies,tokens,wins,losses').eq('user_id',weak.uid).single();assert.ifError(arenaAfter.error);assert.equal(arenaAfter.data.trophies,90000+b.trophies_delta);assert.equal(arenaAfter.data.tokens,b.tokens_delta);
 const leaderboard=await admin.from('arena_leaderboard').select('trophies,wins').eq('user_id',weak.uid).eq('season_id',sid).single();assert.ifError(leaderboard.error);assert.equal(leaderboard.data.trophies,arenaAfter.data.trophies);assert.equal(leaderboard.data.wins,arenaAfter.data.wins);
 console.log('arena acceptance: live match, defense snapshot and result/trophy/token update passed');
 // Keep the live case above unchanged; move only the throwaway strong account out of the weak bot search window.
 const moveStrong=await admin.from('arena_state').update({trophies:1_000_000_000}).eq('user_id',strong.uid);assert.ifError(moveStrong.error);
 // Bot isolation: weak stays in the <=600 bot band, uses int4-safe power, and equal-power strong is moved out of the search window.
 const far=await admin.from('arena_state').update({trophies:600}).eq('user_id',weak.uid);assert.ifError(far.error);
 const isolated=await admin.from('profiles').select('state').eq('id',weak.uid).single();assert.ifError(isolated.error);
 const isolatedState=structuredClone(isolated.data.state);isolatedState.mutants.forEach(m=>{m.level=1_000_000;});
 const isolatedSave=await admin.from('profiles').update({state:isolatedState,updated_at:new Date().toISOString()}).eq('id',weak.uid);assert.ifError(isolatedSave.error);
 ok(await call(weak,'cmd-arena-set-defense'),'isolated bot-only defense');
 const botMatch=ok(await call(weak,'cmd-arena-matchmake'),'bot fallback').result.match;
 assert.equal(botMatch.preview.is_bot,true,`Expected isolated bot fallback, got live opponent: ${JSON.stringify({is_bot:botMatch.preview.is_bot,bot_id:botMatch.preview.bot_id,power:botMatch.preview.power,trophies:botMatch.preview.trophies})}`);assert.ok(botMatch.preview.bot_id);assert.equal(botMatch.preview.team.length,3);
 const botBattle=ok(await call(weak,'cmd-arena-battle',{match_id:botMatch.id}),'bot battle');assert.equal(botBattle.result.battle.defender_snapshot.length,3);assert.ok(botBattle.result.battle.log.length>0);
 console.log('arena acceptance: low-league bot fallback and server battle passed');
 // Shop purchase debits arena tokens and grants the configured DNA reward.
 const tokens=await admin.from('arena_state').update({tokens:1000}).eq('user_id',weak.uid);assert.ifError(tokens.error);
 const before=await admin.from('profiles').select('state').eq('id',weak.uid).single();assert.ifError(before.error);
 const dnaBefore=before.data.state.highTierDna??0;
 const purchase=ok(await call(weak,'cmd-arena-shop',{product_id:'high_dna'}),'arena shop high DNA');
 assert.equal(purchase.result.purchase.reward.type,'highTierDna');assert.equal(purchase.state.highTierDna,dnaBefore+1);
 const guarantee=ok(await call(weak,'cmd-arena-shop',{product_id:'gene_guarantee'}),'arena shop gene guarantee');
 assert.equal(guarantee.result.purchase.reward.type,'geneGuarantee');assert.equal(guarantee.state.geneGuarantees,1);
 const fragments=ok(await call(weak,'cmd-arena-shop',{product_id:'gene_fragments'}),'arena shop gene fragments');
 assert.equal(fragments.result.purchase.reward.type,'geneFragments');assert.equal(fragments.state.geneFragments,10);
 const cosmetic=ok(await call(weak,'cmd-arena-shop',{product_id:'arena_skin'}),'arena shop cosmetic');
 assert.equal(cosmetic.result.purchase.reward.type,'cosmetic');assert.ok(cosmetic.state.cosmetics.includes('arena_camouflage'));
 const finalTokens=await admin.from('arena_state').select('tokens').eq('user_id',weak.uid).single();assert.ifError(finalTokens.error);assert.equal(finalTokens.data.tokens,535);
 console.log('arena acceptance: all four token shop products debit and grant correctly');
 // Borrowed units are explicitly rejected for arena defense.
 const borrowed=structuredClone(purchase.state);borrowed.mutants[0].borrowed=true;
 const borrowedUpdate=await admin.from('profiles').update({state:borrowed}).eq('id',weak.uid);assert.ifError(borrowedUpdate.error);
 const denied=await call(weak,'cmd-arena-set-defense');assert.ok(denied.error);assert.equal(denied.detail.error,'arena_borrowed_mutant_forbidden');
 console.log('arena acceptance: borrowed mutant rejection passed');
 // One-time season claim is verified with an isolated closed season fixture.
 const testSeason=await admin.from('seasons').insert({slug:'arena-acceptance-'+id(),name:'Arena acceptance fixture',starts_at:new Date(Date.now()-86400000).toISOString(),ends_at:new Date(Date.now()-1000).toISOString(),active:false,status:'closed'}).select('id').single();assert.ifError(testSeason.error);
 const fixtureSeason=testSeason.data.id;fixtureSeasonId=fixtureSeason;
 const resultInsert=await admin.from('arena_season_results').insert({user_id:weak.uid,season_id:fixtureSeason,trophies:990000,place:1,reward:{tokens:25,essence:10}});assert.ifError(resultInsert.error);
 const claim=ok(await call(weak,'cmd-season-claim'),'season claim');assert.equal(claim.result.claim.reward.tokens,25);
 const repeated=await call(weak,'cmd-season-claim');assert.ok(repeated.error);assert.equal(repeated.detail.error,'season_already_claimed');
 const deleteSeason=await admin.from('seasons').delete().eq('id',fixtureSeason);assert.ifError(deleteSeason.error);
 console.log('arena acceptance: one-time season claim passed');
 const activeBefore=await admin.from('seasons').select('id,ends_at,status').eq('active',true).single();assert.ifError(activeBefore.error);
 const rollover=await admin.rpc('test_arena_season_rollover');assert.ifError(rollover.error);assert.equal(rollover.data.tested,true);assert.equal(rollover.data.rolled_over,true);assert.equal(rollover.data.rolled_back,true);
 const activeAfter=await admin.from('seasons').select('id,ends_at,status').eq('active',true).single();assert.ifError(activeAfter.error);assert.deepEqual(activeAfter.data,activeBefore.data);
 console.log('arena acceptance: season rollover logic passed in rollback-isolated transaction');
}finally{
 if(fixtureSeasonId){const cleanupSeason=await admin.from('seasons').delete().eq('id',fixtureSeasonId);if(cleanupSeason.error)throw new Error('Failed to remove arena acceptance season fixture: '+cleanupSeason.error.message);}
 for(const p of guests){const {error}=await admin.auth.admin.deleteUser(p.uid);if(error)throw new Error('Failed to clean arena acceptance user '+p.uid+': '+error.message);const check=await admin.from('profiles').select('id').eq('id',p.uid).maybeSingle();assert.ifError(check.error);assert.equal(check.data,null);}
 console.log('arena acceptance: throwaway account cleanup passed');
}
