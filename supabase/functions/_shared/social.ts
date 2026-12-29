import { createClient } from "npm:@supabase/supabase-js@2";
import { simulateBattle, type GameState, type Mutant, type Position } from "../../../packages/core/src/index.ts";
import bossData from "../../../data/clan_boss.json" with { type: "json" };
import bourseData from "../../../data/bourse.json" with { type: "json" };

const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info","Access-Control-Allow-Methods":"POST, OPTIONS"};
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json"}});
const env=(k:string)=>{const v=Deno.env.get(k);if(!v)throw Error("missing_"+k.toLowerCase());return v;};
const makeAdmin=()=>createClient(env("SUPABASE_URL"),env("SUPABASE_SERVICE_ROLE_KEY"),{auth:{persistSession:false,autoRefreshToken:false}});
const id=()=>crypto.randomUUID();
const fail=(e:any)=>{if(e)throw e;};
async function auth(req:Request){const token=(req.headers.get("Authorization")??"").replace(/^Bearer\s+/i,"");if(!token)throw Error("unauthorized");const client=createClient(env("SUPABASE_URL"),env("SUPABASE_ANON_KEY"),{auth:{persistSession:false,autoRefreshToken:false},global:{headers:{Authorization:"Bearer "+token}}});const {data,error}=await client.auth.getUser(token);if(error||!data.user)throw Error("unauthorized");return data.user.id;}
async function profile(db:any,uid:string):Promise<GameState>{const {data,error}=await db.from("profiles").select("state").eq("id",uid).single();fail(error);if(!data?.state)throw Error("profile_missing");return data.state as GameState;}
async function saveProfile(db:any,uid:string,s:GameState){const {error}=await db.rpc("sync_game_state",{p_user_id:uid,p_state:s});fail(error);}
async function membership(db:any,uid:string){const {data,error}=await db.from("clan_members").select("clan_id,role,contribution,clans(*)").eq("user_id",uid).maybeSingle();fail(error);if(!data)throw Error("clan_membership_required");return data;}
async function role(db:any,uid:string,clanId:string,roles:string[]){const {data,error}=await db.from("clan_members").select("role").eq("clan_id",clanId).eq("user_id",uid).maybeSingle();fail(error);if(!data||!roles.includes(data.role))throw Error("clan_permission_denied");return data.role;}
async function runIdempotent(db:any,uid:string,cmd:string,body:any,fn:()=>Promise<any>){
 const rid=String(body.client_request_id??"");if(rid.length<8||rid.length>128)throw Error("invalid_client_request_id");
 const {data:old,error:qerr}=await db.from("social_operations").select("status,result").eq("user_id",uid).eq("client_request_id",rid).maybeSingle();fail(qerr);
 if(old?.status==="completed")return old.result;if(old?.status==="processing")throw Error("request_in_progress");if(old?.status==="failed")throw Error("request_already_failed");
 const {error:insertError}=await db.from("social_operations").insert({user_id:uid,client_request_id:rid,command:cmd,status:"processing"});if(insertError){const {data}=await db.from("social_operations").select("status,result").eq("user_id",uid).eq("client_request_id",rid).maybeSingle();if(data?.status==="completed")return data.result;throw Error("request_in_progress");}
 try{const result=await fn();const {error}=await db.from("social_operations").update({status:"completed",result,updated_at:new Date().toISOString()}).eq("user_id",uid).eq("client_request_id",rid).eq("status","processing");fail(error);return result;}
 catch(e){await db.from("social_operations").update({status:"failed",result:{error:String(e)},updated_at:new Date().toISOString()}).eq("user_id",uid).eq("client_request_id",rid);throw e;}
}
async function findClan(db:any,body:any){const key=String(body.clan_id??"");const {data,error}=await db.from("clans").select("*").eq("id",key).maybeSingle();fail(error);if(!data)throw Error("clan_not_found");return data;}
async function getCycle(db:any,clan:any){
 let cycle:any=null;if(clan.boss_cycle_id){const q=await db.from("clan_boss_cycles").select("*").eq("id",clan.boss_cycle_id).maybeSingle();fail(q.error);cycle=q.data;}
 if(!cycle||new Date(cycle.ends_at).getTime()<=Date.now()){
  const start=new Date();const end=new Date(start.getTime()+bossData.cycleDays*86400000);
  const q=await db.from("clan_boss_cycles").insert({clan_id:clan.id,starts_at:start.toISOString(),ends_at:end.toISOString(),hp_total:bossData.boss.hp,hp_remaining:bossData.boss.hp,phase:1}).select("*").single();fail(q.error);cycle=q.data;
  const u=await db.from("clans").update({boss_cycle_id:cycle.id}).eq("id",clan.id);fail(u.error);
 }
 return cycle;
}
async function prepareBorrow(db:any,uid:string,grantId:string,allowed:string[]){
 const {data:g,error}=await db.from("borrow_grants").select("*").eq("id",grantId).eq("borrower_id",uid).eq("consumed",false).maybeSingle();fail(error);if(!g)throw Error("borrow_grant_invalid");
 if(g.owner_id===uid)throw Error("borrow_owner_mismatch");if(!allowed.includes(g.source))throw Error("borrow_source_not_allowed");
 const owner=await profile(db,g.owner_id);const mutant=owner.mutants.find((m:any)=>m.id===g.mutant_id);if(!mutant||mutant.locked)throw Error("borrow_mutant_unavailable");
 return {grant:g,mutant:structuredClone(mutant)};
}
async function consumeBorrow(db:any,g:any){
 const {data:updated,error}=await db.from("borrow_grants").update({consumed:true,consumed_at:new Date().toISOString()}).eq("id",g.id).eq("consumed",false).select("id").maybeSingle();fail(error);if(!updated)throw Error("borrow_grant_already_consumed");
 if(g.owner_reward_essence>0){const s=await profile(db,g.owner_id);s.essence+=g.owner_reward_essence;await saveProfile(db,g.owner_id,s);}
 if(g.listing_id){const until=new Date(Date.now()+bourseData.mutantCooldownHours*3600000).toISOString();const u=await db.from("bourse_listings").update({status:"active",cooldown_until:until}).eq("id",g.listing_id);fail(u.error);const cd=await db.from("bourse_mutant_cooldowns").upsert({owner_id:g.owner_id,mutant_id:g.mutant_id,cooldown_until:until},{onConflict:"owner_id,mutant_id"});fail(cd.error);}
 if(g.source==="clan"&&g.clan_id){const m=await db.from("clan_members").select("contribution").eq("clan_id",g.clan_id).eq("user_id",g.owner_id).maybeSingle();if(!m.error&&m.data){await db.from("clan_members").update({contribution:Number(m.data.contribution)+1}).eq("clan_id",g.clan_id).eq("user_id",g.owner_id);const c=await db.from("clans").select("score").eq("id",g.clan_id).single();if(!c.error)await db.from("clans").update({score:Number(c.data.score)+1}).eq("id",g.clan_id);}}
}
function teamFrom(state:GameState,borrowed?:Mutant,slot=2){const ids=state.squad.filter(Boolean) as string[];if(ids.length!==3||new Set(ids).size!==3)throw Error("invalid_squad");const units=state.squad.map((mid,i)=>{const m=borrowed&&i===slot?borrowed:state.mutants.find(x=>x.id===mid);if(!m)throw Error("invalid_squad_member");return {mutant:m,position:state.positions[i] as Position};});return units;}
function phaseFor(cycle:any){const ratio=cycle.hp_remaining/Math.max(1,cycle.hp_total);return ratio<=.33?3:ratio<=.66?2:1;}
async function dispatch(cmd:string,db:any,uid:string,b:any){
 if(cmd==="cmd-clan-create"){
  const name=String(b.name??"").trim(),tag=String(b.tag??"").trim().toUpperCase(),type=String(b.type??"open");if(name.length<3||name.length>24||!/^[A-Z0-9]{2,5}$/.test(tag)||!["open","closed","invite"].includes(type))throw Error("invalid_clan_details");
  const existing=await db.from("clan_members").select("clan_id").eq("user_id",uid).maybeSingle();fail(existing.error);if(existing.data)throw Error("already_in_clan");
  const c=await db.from("clans").insert({name,tag,emblem:String(b.emblem??"☣").slice(0,12),type,leader_id:uid,owner_user_id:uid,score:0}).select("*").single();fail(c.error);
  const m=await db.from("clan_members").insert({clan_id:c.data.id,user_id:uid,role:"leader",contribution:0});fail(m.error);return {clan:c.data};
 }
 if(cmd==="cmd-clan-join"){
  const c=await findClan(db,b);const already=await db.from("clan_members").select("clan_id").eq("user_id",uid).maybeSingle();fail(already.error);if(already.data)throw Error("already_in_clan");
  if(c.type==="closed"){const q=await db.from("clan_requests").insert({clan_id:c.id,user_id:uid}).select("*").single();fail(q.error);return {request:q.data,status:"requested"};}
  if(c.type==="invite"){const q=await db.from("clan_invites").select("*").eq("clan_id",c.id).eq("user_id",uid).eq("status","accepted").maybeSingle();fail(q.error);if(!q.data)throw Error("clan_invite_required");}
  const m=await db.from("clan_members").insert({clan_id:c.id,user_id:uid,role:"member"});fail(m.error);return {joined:true,clan_id:c.id};
 }
 if(cmd==="cmd-clan-leave"){
  const m=await membership(db,uid),c=m.clans;if(m.role==="leader"){const q=await db.from("clan_members").select("user_id,role,joined_at").eq("clan_id",m.clan_id).neq("user_id",uid).order("role",{ascending:true}).order("joined_at",{ascending:true}).limit(1).maybeSingle();fail(q.error);if(q.data){await db.from("clan_members").update({role:"leader"}).eq("clan_id",m.clan_id).eq("user_id",q.data.user_id);await db.from("clans").update({leader_id:q.data.user_id,owner_user_id:q.data.user_id}).eq("id",m.clan_id);}else{await db.from("clans").delete().eq("id",m.clan_id);return {left:true,clan_deleted:true};}}
  const d=await db.from("clan_members").delete().eq("clan_id",m.clan_id).eq("user_id",uid);fail(d.error);return {left:true};
 }
 if(cmd==="cmd-clan-invite"){
  const m=await membership(db,uid);await role(db,uid,m.clan_id,["leader","officer"]);const target=String(b.user_id??"");if(!target||target===uid)throw Error("invalid_invite_target");
  const q=await db.from("clan_invites").insert({clan_id:m.clan_id,user_id:target}).select("*").single();fail(q.error);return {invite:q.data};
 }
 if(cmd==="cmd-clan-respond"){
  const inviteId=String(b.invite_id??""),requestId=String(b.request_id??""),accept=b.accept===true;
  if(inviteId){const q=await db.from("clan_invites").select("*").eq("id",inviteId).eq("user_id",uid).eq("status","pending").maybeSingle();fail(q.error);if(!q.data)throw Error("clan_invite_not_found");if(accept){const ex=await db.from("clan_members").select("user_id").eq("user_id",uid).maybeSingle();fail(ex.error);if(ex.data)throw Error("already_in_clan");const c=await db.from("clans").select("type").eq("id",q.data.clan_id).single();fail(c.error);const ins=await db.from("clan_members").insert({clan_id:q.data.clan_id,user_id:uid,role:"member"});fail(ins.error);}const u=await db.from("clan_invites").update({status:accept?"accepted":"declined",responded_at:new Date().toISOString()}).eq("id",inviteId);fail(u.error);return {responded:true,accepted:accept};}
  if(requestId){const q=await db.from("clan_requests").select("*").eq("id",requestId).eq("status","pending").maybeSingle();fail(q.error);if(!q.data)throw Error("clan_request_not_found");await role(db,uid,q.data.clan_id,["leader","officer"]);if(accept){const ins=await db.from("clan_members").insert({clan_id:q.data.clan_id,user_id:q.data.user_id,role:"member"});fail(ins.error);}const u=await db.from("clan_requests").update({status:accept?"accepted":"declined",responded_at:new Date().toISOString()}).eq("id",requestId);fail(u.error);return {responded:true,accepted:accept};}
  throw Error("clan_response_target_required");
 }
 if(cmd==="cmd-clan-kick"){
  const m=await membership(db,uid);await role(db,uid,m.clan_id,["leader","officer"]);const target=String(b.user_id??"");const t=await db.from("clan_members").select("role").eq("clan_id",m.clan_id).eq("user_id",target).maybeSingle();fail(t.error);if(!t.data||target===uid||t.data.role==="leader"||(m.role==="officer"&&t.data.role==="officer"))throw Error("clan_kick_forbidden");const q=await db.from("clan_members").delete().eq("clan_id",m.clan_id).eq("user_id",target);fail(q.error);return {kicked:true};
 }
 if(cmd==="cmd-clan-promote"){
  const m=await membership(db,uid);if(m.role!=="leader")throw Error("clan_permission_denied");const target=String(b.user_id??""),newRole=String(b.role??"officer");if(!["officer","member","leader"].includes(newRole))throw Error("invalid_clan_role");const t=await db.from("clan_members").select("role").eq("clan_id",m.clan_id).eq("user_id",target).maybeSingle();fail(t.error);if(!t.data)throw Error("clan_member_not_found");if(newRole==="leader"){await db.from("clan_members").update({role:"officer"}).eq("clan_id",m.clan_id).eq("user_id",uid);await db.from("clan_members").update({role:"leader"}).eq("clan_id",m.clan_id).eq("user_id",target);await db.from("clans").update({leader_id:target,owner_user_id:target}).eq("id",m.clan_id);}else{const u=await db.from("clan_members").update({role:newRole}).eq("clan_id",m.clan_id).eq("user_id",target);fail(u.error);}return {user_id:target,role:newRole};
 }
 if(cmd==="cmd-clan-inbox"){const q=await db.from("clan_invites").select("id,clan_id,created_at,clans(name,tag,emblem)").eq("user_id",uid).eq("status","pending").order("created_at",{ascending:false});fail(q.error);return {invites:q.data};}
 if(cmd==="cmd-clan-state"){
  const m=await membership(db,uid);const [members,invites,requests,clan]=await Promise.all([db.from("clan_members").select("user_id,role,joined_at,contribution").eq("clan_id",m.clan_id).order("contribution",{ascending:false}),db.from("clan_invites").select("*").eq("clan_id",m.clan_id).eq("status","pending"),db.from("clan_requests").select("*").eq("clan_id",m.clan_id).eq("status","pending"),db.from("clans").select("*").eq("id",m.clan_id).single()]);fail(members.error);fail(invites.error);fail(requests.error);fail(clan.error);return {clan:clan.data,members:members.data,invites:invites.data,requests:requests.data};
 }
 if(cmd==="cmd-clan-leaderboard"){const q=await db.from("clans").select("id,name,tag,emblem,score").order("score",{ascending:false}).limit(100);fail(q.error);return {leaderboard:q.data};}
 if(cmd==="cmd-clan-contribute"){
  const m=await membership(db,uid);const amount=Number(b.essence);if(!Number.isInteger(amount)||amount<1||amount>5000)throw Error("invalid_contribution_amount");const s=await profile(db,uid);if(s.essence<amount)throw Error("insufficient_essence");s.essence-=amount;await saveProfile(db,uid,s);
  const u=await db.from("clan_members").update({contribution:m.contribution+amount}).eq("clan_id",m.clan_id).eq("user_id",uid);fail(u.error);const c=await db.from("clans").update({score:m.clans.score+amount}).eq("id",m.clan_id);fail(c.error);return {contributed:amount,contribution:m.contribution+amount,score:m.clans.score+amount,state:s};
 }
 if(cmd==="cmd-clan-boss-state"){
  const m=await membership(db,uid),cycle=await getCycle(db,m.clans);const [mine,attacks,total]=await Promise.all([db.from("clan_boss_contributions").select("damage").eq("cycle_id",cycle.id).eq("user_id",uid).maybeSingle(),db.from("clan_boss_attacks").select("id",{count:"exact",head:true}).eq("cycle_id",cycle.id).eq("user_id",uid).gte("created_at",new Date(new Date().setHours(0,0,0,0)).toISOString()),db.from("clan_boss_contributions").select("damage").eq("cycle_id",cycle.id)]);fail(mine.error);fail(attacks.error);fail(total.error);return {boss:bossData.boss,cycle,my_damage:mine.data?.damage??0,attacks_today:attacks.count??0,attacks_remaining:Math.max(0,bossData.dailyAttackLimit-(attacks.count??0)),total_damage:(total.data??[]).reduce((a:any,x:any)=>a+Number(x.damage),0)};
 }
 if(cmd==="cmd-clan-boss-attack"){
  const m=await membership(db,uid),cycle=await getCycle(db,m.clans);const start=new Date();start.setHours(0,0,0,0);const count=await db.from("clan_boss_attacks").select("id",{count:"exact",head:true}).eq("cycle_id",cycle.id).eq("user_id",uid).gte("created_at",start.toISOString());fail(count.error);if((count.count??0)>=bossData.dailyAttackLimit)throw Error("clan_boss_daily_limit");
  const s=await profile(db,uid);let borrowed:any=null;let grant:any=null;const slot=Number(b.borrow_slot??2);if(b.borrow_grant_id){if(!Number.isInteger(slot)||slot<0||slot>2)throw Error("invalid_borrow_slot");const p=await prepareBorrow(db,uid,String(b.borrow_grant_id),["bourse","clan"]);borrowed=p.mutant;grant=p.grant;}
  const team=teamFrom(s,borrowed,slot);const seed=id();const battle=simulateBattle(team,"boss",seed,{name:bossData.boss.name.en,hpMultiplier:3.1,attackMultiplier:1.25});const damage=Math.max(1,Math.min(Number(cycle.hp_remaining),battle.log.reduce((n:any,e:any)=>n+Math.max(0,Number(e.damage??0)),0)));
  const hp=Math.max(0,Number(cycle.hp_remaining)-damage),phase=phaseFor({...cycle,hp_remaining:hp});const u=await db.from("clan_boss_cycles").update({hp_remaining:hp,phase,defeated_at:hp===0?new Date().toISOString():null}).eq("id",cycle.id).eq("hp_remaining",cycle.hp_remaining);fail(u.error);
  const a=await db.from("clan_boss_attacks").insert({cycle_id:cycle.id,clan_id:m.clan_id,user_id:uid,damage,seed,log:battle.log,client_request_id:String(b.client_request_id)});fail(a.error);
  const old=await db.from("clan_boss_contributions").select("damage").eq("cycle_id",cycle.id).eq("user_id",uid).maybeSingle();fail(old.error);const sum=Number(old.data?.damage??0)+damage;const co=await db.from("clan_boss_contributions").upsert({cycle_id:cycle.id,user_id:uid,damage:sum,updated_at:new Date().toISOString()},{onConflict:"cycle_id,user_id"});fail(co.error);
  const clanScore=await db.from("clans").update({score:Number(m.clans.score)+damage}).eq("id",m.clan_id);fail(clanScore.error);if(grant)await consumeBorrow(db,grant);
  return {battle,cycle:{...cycle,hp_remaining:hp,phase,defeated_at:hp===0?new Date().toISOString():cycle.defeated_at},damage,hp_remaining:hp,phase,defeated:hp===0,contribution:sum,borrowed:borrowed?{mutant_id:borrowed.id,owner_id:grant.owner_id,source:grant.source}:null};
 }
 if(cmd==="cmd-clan-boss-claim"){
  const m=await membership(db,uid),cycle=await getCycle(db,m.clans);const mine=await db.from("clan_boss_contributions").select("damage").eq("cycle_id",cycle.id).eq("user_id",uid).maybeSingle();fail(mine.error);const myDamage=Number(mine.data?.damage??0);if(myDamage<1)throw Error("clan_boss_no_contribution");
  const total=await db.from("clan_boss_contributions").select("damage").eq("cycle_id",cycle.id);fail(total.error);const all=(total.data??[]).reduce((n:any,x:any)=>n+Number(x.damage),0);const share=myDamage/Math.max(1,all);const requested=String(b.reward_key??"phase_1");const phase=Number(requested.replace("phase_",""));const kill=requested==="kill_chest";if(!kill&&(!Number.isInteger(phase)||phase<1||phase>3||cycle.phase<phase))throw Error("clan_boss_phase_locked");if(kill&&Number(cycle.hp_remaining)>0)throw Error("clan_boss_not_defeated");
  const rewardBase=kill?bossData.boss.killChest:bossData.boss.phaseRewards.find((x:any)=>x.phase===phase);if(!rewardBase)throw Error("clan_boss_reward_missing");const reward={essence:Math.max(1,Math.floor(Number(rewardBase.essence??0)*share)),geneFragments:kill?Math.max(1,Math.floor(Number(rewardBase.geneFragments??0)*share)):0};
  const prior=await db.from("clan_boss_claims").select("reward_key").eq("cycle_id",cycle.id).eq("user_id",uid).eq("reward_key",requested).maybeSingle();fail(prior.error);if(prior.data)throw Error("clan_boss_reward_already_claimed");const claim=await db.from("clan_boss_claims").insert({cycle_id:cycle.id,user_id:uid,reward_key:requested,reward});fail(claim.error);const s=await profile(db,uid);s.essence+=reward.essence;s.geneFragments+=reward.geneFragments;await saveProfile(db,uid,s);return {reward,reward_key:requested,share,contribution:myDamage};
 }
 if(cmd==="cmd-bourse-list"){
  const s=await profile(db,uid),mid=String(b.mutant_id??""),m=s.mutants.find(x=>x.id===mid);if(!m)throw Error("mutant_not_found");if(m.locked)throw Error("mutant_locked");const price=Number(b.price);if(!Number.isInteger(price)||price<bourseData.minPrice||price>bourseData.maxPrice)throw Error("invalid_bourse_price");const cd=await db.from("bourse_mutant_cooldowns").select("cooldown_until").eq("owner_id",uid).eq("mutant_id",mid).maybeSingle();fail(cd.error);if(cd.data&&new Date(cd.data.cooldown_until).getTime()>Date.now())throw Error("bourse_mutant_cooldown");const q=await db.from("bourse_listings").insert({owner_id:uid,mutant_id:mid,price,status:"active"}).select("*").single();fail(q.error);return {listing:q.data};
 }
 if(cmd==="cmd-bourse-unlist"){
  const q=await db.from("bourse_listings").update({status:"removed"}).eq("id",String(b.listing_id??"")).eq("owner_id",uid).eq("status","active").select("id").maybeSingle();fail(q.error);if(!q.data)throw Error("bourse_listing_not_found");return {unlisted:true};
 }
 if(cmd==="cmd-bourse-state"){
  const [listings,mine,grants]=await Promise.all([db.from("bourse_listings").select("id,owner_id,mutant_id,price,created_at").eq("status","active").neq("owner_id",uid).order("created_at",{ascending:false}).limit(100),db.from("bourse_listings").select("*").eq("owner_id",uid).order("created_at",{ascending:false}),db.from("borrow_grants").select("id,owner_id,mutant_id,source,consumed,created_at").eq("borrower_id",uid).order("created_at",{ascending:false}).limit(20)]);fail(listings.error);fail(mine.error);fail(grants.error);return {listings:listings.data,mine:mine.data,grants:grants.data};
 }
 if(cmd==="cmd-bourse-rent"){
  const listingId=String(b.listing_id??"");const q=await db.from("bourse_listings").select("*").eq("id",listingId).eq("status","active").maybeSingle();fail(q.error);if(!q.data)throw Error("bourse_listing_unavailable");if(q.data.cooldown_until&&new Date(q.data.cooldown_until).getTime()>Date.now())throw Error("bourse_mutant_cooldown");if(q.data.owner_id===uid)throw Error("cannot_rent_own_mutant");const s=await profile(db,uid);if(s.essence<q.data.price)throw Error("insufficient_essence");const day=new Date().toISOString().slice(0,10);const l=await db.from("borrow_daily_limits").select("*").eq("borrower_id",uid).eq("day",day).maybeSingle();fail(l.error);if((l.data?.bourse_count??0)>=bourseData.dailyRentLimit)throw Error("bourse_daily_limit");const cd=await db.from("bourse_mutant_cooldowns").select("cooldown_until").eq("owner_id",q.data.owner_id).eq("mutant_id",q.data.mutant_id).maybeSingle();fail(cd.error);if(cd.data&&new Date(cd.data.cooldown_until).getTime()>Date.now())throw Error("bourse_mutant_cooldown");const owner=await profile(db,q.data.owner_id);if(!owner.mutants.some((x:any)=>x.id===q.data.mutant_id&&!x.locked))throw Error("borrow_mutant_unavailable");s.essence-=q.data.price;await saveProfile(db,uid,s);const share=Math.floor(q.data.price*bourseData.ownerSharePercent/100);const grant=await db.from("borrow_grants").insert({borrower_id:uid,owner_id:q.data.owner_id,mutant_id:q.data.mutant_id,source:"bourse",battle_use:1,owner_reward_essence:share,listing_id:listingId}).select("*").single();fail(grant.error);const upd=await db.from("bourse_listings").update({status:"rented",rented_at:new Date().toISOString()}).eq("id",listingId).eq("status","active");fail(upd.error);const lim=await db.from("borrow_daily_limits").upsert({borrower_id:uid,day,bourse_count:(l.data?.bourse_count??0)+1,clan_count:l.data?.clan_count??0},{onConflict:"borrower_id,day"});fail(lim.error);return {grant:grant.data,paid:q.data.price,owner_share:share,state:s};
 }
 if(cmd==="cmd-clan-borrow-request"){
  const m=await membership(db,uid),owner=String(b.owner_id??""),mid=String(b.mutant_id??"");if(owner===uid)throw Error("cannot_borrow_own_mutant");const om=await db.from("clan_members").select("clan_id").eq("clan_id",m.clan_id).eq("user_id",owner).maybeSingle();fail(om.error);if(!om.data)throw Error("borrow_owner_not_in_clan");const os=await profile(db,owner);if(!os.mutants.some((x:any)=>x.id===mid&&!x.locked))throw Error("borrow_mutant_unavailable");const q=await db.from("clan_borrow_requests").insert({clan_id:m.clan_id,borrower_id:uid,owner_id:owner,mutant_id:mid}).select("*").single();fail(q.error);return {request:q.data};
 }
 if(cmd==="cmd-clan-borrow-approve"){
  const req=await db.from("clan_borrow_requests").select("*").eq("id",String(b.request_id??"")).eq("owner_id",uid).eq("status","pending").maybeSingle();fail(req.error);if(!req.data)throw Error("clan_borrow_request_not_found");const day=new Date().toISOString().slice(0,10);const l=await db.from("borrow_daily_limits").select("*").eq("borrower_id",req.data.borrower_id).eq("day",day).maybeSingle();fail(l.error);if((l.data?.clan_count??0)>=bourseData.clanBorrowDailyLimit)throw Error("clan_borrow_daily_limit");const owner=await profile(db,uid);if(!owner.mutants.some((x:any)=>x.id===req.data.mutant_id&&!x.locked))throw Error("borrow_mutant_unavailable");const grant=await db.from("borrow_grants").insert({borrower_id:req.data.borrower_id,owner_id:uid,mutant_id:req.data.mutant_id,source:"clan",battle_use:1,owner_reward_essence:0,clan_id:req.data.clan_id}).select("*").single();fail(grant.error);const up=await db.from("clan_borrow_requests").update({status:"approved",resolved_at:new Date().toISOString(),grant_id:grant.data.id}).eq("id",req.data.id);fail(up.error);const lim=await db.from("borrow_daily_limits").upsert({borrower_id:req.data.borrower_id,day,bourse_count:l.data?.bourse_count??0,clan_count:(l.data?.clan_count??0)+1},{onConflict:"borrower_id,day"});fail(lim.error);return {grant:grant.data};
 }
 throw Error("unknown_social_command");
}
export async function handleSocial(cmd:string,req:Request){if(req.method==="OPTIONS")return new Response("ok",{headers:cors});if(req.method!=="POST")return json({error:"method_not_allowed"},405);try{const uid=await auth(req);const body=await req.json().catch(()=>({}));if(body.user_id!==undefined&&body.user_id!==uid)return json({error:"owner_mismatch"},403);const db=makeAdmin();const result=await runIdempotent(db,uid,cmd,body,()=>dispatch(cmd,db,uid,body));return json({state:result.state??await profile(db,uid),result});}catch(e){const msg=e instanceof Error?e.message:String(e);return json({error:msg},msg==="unauthorized"?401:400);}}
