import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createClient } from '@supabase/supabase-js';
import ws from 'ws';

const url=process.env.VITE_SUPABASE_URL,anon=process.env.VITE_SUPABASE_ANON_KEY,service=process.env.SUPABASE_SERVICE_ROLE_KEY;
assert.ok(url&&anon&&service,'Supabase anon and ephemeral service-role credentials are required');
const admin=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false},realtime:{transport:ws}});
const id=()=>crypto.randomUUID(),guests=[],clans=[];
async function guest(label){
 const client=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false},realtime:{transport:ws}});
 const auth=await client.auth.signInAnonymously();assert.ifError(auth.error);const uid=auth.data.user.id;
 guests.push({client,uid,label});
 const init=await client.functions.invoke('cmd-state',{body:{}});assert.ifError(init.error);
 const state=structuredClone(init.data.state),base=state.mutants[0];
 const team=Array.from({length:3},(_,i)=>({...structuredClone(base),id:label+'-'+id(),speciesId:['gecko','rat','medic'][i],class:['Warrior','Shooter','Support'][i],rarity:'Common',level:4,xp:0,talents:[],genes:[null,null,null],locked:false}));
 state.mutants=team;state.squad=team.map(x=>x.id);state.positions=['front','middle','back'];state.essence=500;
 const saved=await admin.rpc('sync_game_state',{p_user_id:uid,p_state:state});assert.ifError(saved.error);
 return {client,uid,state,team};
}
async function call(p,name,payload={},requestId=id()){
 const r=await p.client.functions.invoke(name,{body:{...payload,client_request_id:requestId}});
 if(r.error){let detail={};try{detail=await r.error.context?.clone?.().json?.()??{}}catch{}return {error:r.error,detail,status:r.error.context?.status??0};}
 return {data:r.data};
}
function ok(r,label){if(r.error)throw new Error(label+': HTTP '+r.status+' '+JSON.stringify(r.detail??r.error));assert.ok(r.data,label+': no data');return r.data;}
function denied(r,code,label){assert.ok(r.error,label+': expected rejection');const raw=r.detail?.error;const actual=typeof raw==='string'?raw:(raw?.message??r.detail?.message??String(raw));assert.equal(actual,code,label+': unexpected error '+JSON.stringify(r.detail));}
try{
 const gameScene=await readFile(new URL('../apps/client/src/scenes/GameScene.ts',import.meta.url),'utf8');
 assert.ok(gameScene.includes("this.tr('borrowedFrom')+' '+this.borrowOwnerLabel(this.selectedBorrowGrant)"),'mutant card must display borrow owner');
 assert.ok(gameScene.includes("this.selectedBorrowGrant.source==='bourse'?this.tr('borrowSourceBourse'):this.tr('borrowSourceClan')"),'mutant card must display borrow source');
 assert.ok(gameScene.includes("borrowed?this.borrowStatusLabel(borrowed)"),'squad slot must display active borrow status');
 assert.ok(gameScene.includes('await this.refreshBorrowState();'),'battle completion must refresh borrow grants');
 const leader=await guest('clan-leader'),member=await guest('clan-member'),invitee=await guest('clan-invitee');
 const created=ok(await call(leader,'cmd-clan-create',{name:'Acceptance '+id().slice(0,6),tag:'T'+id().slice(0,3).toUpperCase(),type:'open'}),'create clan');
 const clanId=created.result.clan.id;clans.push(clanId);
 ok(await call(member,'cmd-clan-join',{clan_id:clanId}),'join open clan');
 const invited=ok(await call(leader,'cmd-clan-invite',{user_id:invitee.uid}),'invite member');
 ok(await call(invitee,'cmd-clan-respond',{invite_id:invited.result.invite.id,accept:true}),'accept invitation');
 ok(await call(leader,'cmd-clan-promote',{user_id:member.uid,role:'officer'}),'promote officer');
 ok(await call(leader,'cmd-clan-promote',{user_id:member.uid,role:'member'}),'demote member');
 const contributionRequest=id();
 const contrib=ok(await call(member,'cmd-clan-contribute',{essence:25},contributionRequest),'contribute essence');
 const replay=ok(await call(member,'cmd-clan-contribute',{essence:25},contributionRequest),'idempotent contribution replay');
 assert.equal(replay.result.contribution,contrib.result.contribution);
 const memberState=await admin.from('profiles').select('state').eq('id',member.uid).single();assert.ifError(memberState.error);assert.equal(memberState.data.state.essence,475);
 const state=ok(await call(leader,'cmd-clan-state'),'clan state');assert.equal(state.result.members.length,3);assert.ok(state.result.clan.score>=25);
 const board=ok(await call(leader,'cmd-clan-leaderboard'),'clan leaderboard');assert.ok(board.result.leaderboard.some(x=>x.id===clanId));
 ok(await call(leader,'cmd-clan-kick',{user_id:invitee.uid}),'kick member');
 const bossBefore=ok(await call(leader,'cmd-clan-boss-state'),'clan boss state').result;
 for(let i=0;i<3;i++)ok(await call(leader,'cmd-clan-boss-attack'),'clan boss attack '+(i+1));
 denied(await call(leader,'cmd-clan-boss-attack'),'clan_boss_daily_limit','daily attack limit');
 ok(await call(member,'cmd-clan-boss-attack'),'second member boss attack');
 const bossAfter=ok(await call(leader,'cmd-clan-boss-state'),'clan boss after attacks').result;
 assert.ok(bossAfter.cycle.hp_remaining<bossBefore.cycle.hp_remaining,'shared clan HP must decrease');
 const phase=ok(await call(leader,'cmd-clan-boss-claim',{reward_key:'phase_1'}),'leader phase claim');assert.ok(phase.result.reward.essence>=1);const memberPhase=ok(await call(member,'cmd-clan-boss-claim',{reward_key:'phase_1'}),'member phase claim');assert.equal(memberPhase.result.reward.essence,Math.max(1,Math.floor(20*memberPhase.result.share)));
 denied(await call(leader,'cmd-clan-boss-claim',{reward_key:'phase_1'}),'clan_boss_reward_already_claimed','phase claim once');
 const listing=ok(await call(leader,'cmd-bourse-list',{mutant_id:leader.team[0].id,price:100}),'bourse list').result.listing;
 denied(await call(leader,'cmd-bourse-rent',{listing_id:listing.id}),'cannot_rent_own_mutant','cannot rent own mutant');
 denied(await call(leader,'cmd-bourse-list',{mutant_id:leader.team[1].id,price:1001}),'invalid_bourse_price','price upper bound');
 const rent=ok(await call(member,'cmd-bourse-rent',{listing_id:listing.id}),'bourse rent').result;
 assert.equal(rent.paid,100);assert.equal(rent.owner_share,70);
 const activeBorrowState=ok(await call(member,'cmd-bourse-state'),'active borrow state').result;
 const activeGrant=(activeBorrowState.grants??[]).find(x=>x.id===rent.grant.id);
 assert.ok(activeGrant,'new borrow_grant must be returned to renter');assert.equal(activeGrant.consumed,false);assert.equal(activeGrant.owner_id,leader.uid);assert.equal(activeGrant.source,'bourse');
 assert.ok(activeGrant.owner_name,'borrow grant must expose owner name for the mutant card');
 const arenaDenied=await call(member,'cmd-arena-battle',{borrow_grant_id:rent.grant.id});denied(arenaDenied,'arena_borrowed_mutant_forbidden','arena must reject borrow grant');
 const memberProfile=await admin.from('profiles').select('state').eq('id',member.uid).single();assert.ifError(memberProfile.error);const twoOwn=structuredClone(memberProfile.data.state);twoOwn.squad=[member.team[0].id,member.team[1].id,null];twoOwn.positions=['front','middle','back'];const twoOwnSave=await admin.rpc('sync_game_state',{p_user_id:member.uid,p_state:twoOwn});assert.ifError(twoOwnSave.error);
 const battle=ok(await call(member,'cmd-battle',{enemy:'normal',borrow_grant_id:rent.grant.id,borrow_slot:2}),'PvE borrowed battle');
 assert.equal(battle.result.borrowed.owner_id,leader.uid);assert.equal(battle.result.borrowed.slot,2);
 const grant=await admin.from('borrow_grants').select('consumed').eq('id',rent.grant.id).single();assert.ifError(grant.error);assert.equal(grant.data.consumed,true);const afterBorrowState=ok(await call(member,'cmd-bourse-state'),'borrow state after battle').result;assert.ok(!(afterBorrowState.grants??[]).some(x=>x.id===rent.grant.id&&!x.consumed),'consumed grant must disappear from active borrow status');denied(await call(member,'cmd-battle',{enemy:'normal',borrow_grant_id:rent.grant.id,borrow_slot:2}),'borrow_grant_invalid','grant cannot be reused');
 const ownerAfter=await admin.from('profiles').select('state').eq('id',leader.uid).single();assert.ifError(ownerAfter.error);assert.ok(ownerAfter.data.state.essence>=570,'owner fixed share reward should be credited');
 denied(await call(leader,'cmd-bourse-list',{mutant_id:leader.team[0].id,price:100}),'bourse_mutant_cooldown','mutant cooldown after rental');
 ok(await call(leader,'cmd-bourse-unlist',{listing_id:listing.id}),'bourse unlist');
 const listing2=ok(await call(leader,'cmd-bourse-list',{mutant_id:leader.team[1].id,price:20}),'second bourse listing').result.listing;
 const listing3=ok(await call(leader,'cmd-bourse-list',{mutant_id:leader.team[2].id,price:20}),'third bourse listing').result.listing;
 const rent2=ok(await call(member,'cmd-bourse-rent',{listing_id:listing2.id}),'second daily rental');
 const rent3=ok(await call(member,'cmd-bourse-rent',{listing_id:listing3.id}),'third daily rental');
 const bossBattle=ok(await call(member,'cmd-battle',{mode:'boss',boss_id:'marsh_brute',stage:1,borrow_grant_id:rent2.result.grant.id,borrow_slot:2}),'boss stage borrowed battle');assert.equal(bossBattle.result.borrowed.source,'bourse');const bossGrant=await admin.from('borrow_grants').select('consumed').eq('id',rent2.result.grant.id).single();assert.ifError(bossGrant.error);assert.equal(bossGrant.data.consumed,true);
 const extraListing=ok(await call(invitee,'cmd-bourse-list',{mutant_id:invitee.team[0].id,price:10}),'fourth listing by second owner').result.listing;
 denied(await call(member,'cmd-bourse-rent',{listing_id:extraListing.id}),'bourse_daily_limit','daily rent limit');
 const leaderProfile=await admin.from('profiles').select('state').eq('id',leader.uid).single();assert.ifError(leaderProfile.error);const leaderState=structuredClone(leaderProfile.data.state);const extraMutant={...structuredClone(leader.team[0]),id:'clan-extra-'+id(),locked:false};const extraMutant2={...structuredClone(leader.team[0]),id:'clan-extra-'+id(),locked:false};leaderState.mutants.push(extraMutant,extraMutant2);const extraSaved=await admin.rpc('sync_game_state',{p_user_id:leader.uid,p_state:leaderState});assert.ifError(extraSaved.error);
 const clanRequest=ok(await call(member,'cmd-clan-borrow-request',{owner_id:leader.uid,mutant_id:extraMutant.id}),'clan borrow request').result.request;
 const clanGrant=ok(await call(leader,'cmd-clan-borrow-approve',{request_id:clanRequest.id}),'approve clan borrow').result.grant;
 const clanAttack=ok(await call(member,'cmd-clan-boss-attack',{borrow_grant_id:clanGrant.id,borrow_slot:2}),'clan boss borrowed attack');
 assert.equal(clanAttack.result.borrowed.source,'clan');
 const clanGrantRow=await admin.from('borrow_grants').select('consumed').eq('id',clanGrant.id).single();assert.ifError(clanGrantRow.error);assert.equal(clanGrantRow.data.consumed,true);
 const secondClanReq=ok(await call(member,'cmd-clan-borrow-request',{owner_id:leader.uid,mutant_id:extraMutant2.id}),'second clan borrow request').result.request;denied(await call(leader,'cmd-clan-borrow-approve',{request_id:secondClanReq.id}),'clan_borrow_daily_limit','clan borrow daily limit');
 const ownerMember=await admin.from('clan_members').select('contribution').eq('clan_id',clanId).eq('user_id',leader.uid).single();assert.ifError(ownerMember.error);assert.ok(ownerMember.data.contribution>=1);
 ok(await call(member,'cmd-clan-leave'),'leave clan');
 console.log('social acceptance: clans, roles, contribution, shared boss HP/limit/claim, bourse, one-use PvE borrow, owner reward and arena rejection passed');
}finally{
 const guestIds=guests.map(p=>p.uid);
 if(guestIds.length){const orphanClans=await admin.from('clans').delete().in('leader_id',guestIds);if(orphanClans.error)throw new Error('Orphan clan cleanup failed: '+JSON.stringify(orphanClans.error));}
 for(const clanId of clans){const d=await admin.from('clans').delete().eq('id',clanId);if(d.error)throw new Error('Clan cleanup failed: '+JSON.stringify(d.error));}
 const cleanupErrors=[];
 for(const p of guests){const {error}=await admin.auth.admin.deleteUser(p.uid);if(error)cleanupErrors.push({id:p.uid,label:p.label,error:JSON.stringify(error)});const q=await admin.from('profiles').select('id').eq('id',p.uid).maybeSingle();if(q.error||q.data)cleanupErrors.push({id:p.uid,label:p.label,profileRemaining:!!q.data,queryError:q.error?.message});}
 if(cleanupErrors.length)throw new Error('Throwaway cleanup failed: '+JSON.stringify(cleanupErrors));
 console.log('social acceptance: throwaway account cleanup passed');
}
