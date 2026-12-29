
import arena from "../../../data/arena.json" with {type:"json"};
import shop from "../../../data/arena_shop.json" with {type:"json"};
import {createInitialState,simulateBattle,speciesData,type GameState,type Mutant,type Position} from "../../../packages/core/src/index.ts";
const league=(n:number)=>[...arena.leagues].reverse().find(x=>n>=x.min)?.id??"scrap";
const power=(team:any[])=>Math.max(1,Math.round(team.reduce((v,x)=>{const m=x.mutant as Mutant,d=speciesData(m.speciesId),r=({Common:1,Uncommon:1.12,Rare:1.28,Epic:1.48,Legendary:1.72,Mythic:2} as any)[m.rarity]??1;return v+((d?.baseHp??40)*.45+(d?.baseAttack??10)*2.1+m.level*4)*r+m.talents.length*5},0)));
const id=()=>crypto.randomUUID();
async function load(admin:any,uid:string):Promise<GameState>{const {data,error}=await admin.from("profiles").select("state").eq("id",uid).maybeSingle();if(error)throw error;if(data?.state)return data.state;const s=createInitialState("mutants-"+uid);const {error:e}=await admin.rpc("initialize_game_state",{p_user_id:uid,p_state:s});if(e)throw e;return s;}
async function activeSeason(admin:any){const {data,error}=await admin.from("seasons").select("id,ends_at,status").eq("active",true).maybeSingle();if(error)throw error;if(!data)throw Error("arena_season_missing");return data;}
async function getArena(admin:any,uid:string,sid:string){const {data,error}=await admin.from("arena_state").select("*").eq("user_id",uid).maybeSingle();if(error)throw error;if(data)return data;const {data:created,error:e}=await admin.from("arena_state").insert({user_id:uid,season_id:sid}).select("*").single();if(e)throw e;return created;}
function teamOf(s:GameState){const ids=s.squad.filter(Boolean) as string[];if(ids.length!==3||new Set(ids).size!==3)throw Error("arena_requires_three_mutants");return ids.map((x,i)=>{const m=s.mutants.find(y=>y.id===x);if(!m)throw Error("arena_invalid_squad");if((m as any).borrowed||(m as any).borrowedFrom||m.id.startsWith("borrowed-"))throw Error("arena_borrowed_mutant_forbidden");return {mutant:m,position:s.positions[i] as Position}});}
async function reserve(admin:any,uid:string,rid:string,cmd:string){const q=await admin.from("operations").select("status,result").eq("user_id",uid).eq("client_request_id",rid).maybeSingle();if(q.error)throw q.error;if(q.data?.status==="completed")return q.data.result;if(q.data?.status==="processing")throw Error("request_in_progress");const ins=await admin.from("operations").insert({user_id:uid,client_request_id:rid,command:cmd,status:"processing"});if(ins.error){const q2=await admin.from("operations").select("status,result").eq("user_id",uid).eq("client_request_id",rid).maybeSingle();if(q2.data?.status==="completed")return q2.data.result;throw Error("request_in_progress");}return null;}
async function finish(admin:any,uid:string,rid:string,response:any){const {error}=await admin.from("operations").update({status:"completed",result:response,updated_at:new Date().toISOString()}).eq("user_id",uid).eq("client_request_id",rid).eq("status","processing");if(error)throw error;}
export async function handleArenaCommand(cmd:string,admin:any,uid:string,body:Record<string,unknown>){
 const rid=String(body.client_request_id??"");if(rid.length<8||rid.length>128)throw Error("invalid_client_request_id");
 const replay=await reserve(admin,uid,rid,cmd);if(replay)return replay;
 try{
  let state=await load(admin,uid);const season=await activeSeason(admin);let a=await getArena(admin,uid,season.id),result:any={};
  if(cmd==="cmd-arena-set-defense"){const team=teamOf(state),p=power(team);const {error}=await admin.from("arena_defense").upsert({user_id:uid,team,power:p,updated_at:new Date().toISOString()},{onConflict:"user_id"});if(error)throw error;result={defense:{team,power:p},arena_state:a};}
  else if(cmd==="cmd-arena-matchmake"){
   const own=await admin.from("arena_defense").select("power").eq("user_id",uid).maybeSingle();if(own.error)throw own.error;if(!own.data)throw Error("arena_set_defense_first");
   const [ss,ds]=await Promise.all([admin.from("arena_state").select("user_id,trophies").eq("season_id",season.id).neq("user_id",uid),admin.from("arena_defense").select("user_id,team,power").neq("user_id",uid)]);if(ss.error)throw ss.error;if(ds.error)throw ds.error;
   const by=new Map((ss.data??[]).map((x:any)=>[x.user_id,x]));const eligible=(ds.data??[]).map((d:any)=>({...d,a:by.get(d.user_id)})).filter((d:any)=>d.a&&Math.abs(d.a.trophies-a.trophies)<=arena.matchmaking.trophyWindow&&d.power>=own.data.power*arena.matchmaking.powerMinRatio&&d.power<=own.data.power*arena.matchmaking.powerMaxRatio).sort((x:any,y:any)=>Math.abs(x.a.trophies-a.trophies)-Math.abs(y.a.trophies-a.trophies));
   let defender:any,isBot=false;if(eligible.length){const d=eligible[0];defender={user_id:d.user_id,team:d.team,power:d.power,name:"Игрок арены",trophies:d.a.trophies};}else{const b=arena.bots.reduce((best:any,x:any)=>Math.abs(x.power-own.data.power)<Math.abs(best.power-own.data.power)?x:best,arena.bots[0]);defender={user_id:null,team:b.team,power:b.power,name:b.name,bot_id:b.id};isBot=true;}
   const mid=id(),seed=id(),preview={team:defender.team,power:defender.power,name:defender.name,bot_id:defender.bot_id??null,is_bot:isBot,trophies:defender.trophies??null};
   const {error}=await admin.from("arena_matches").insert({id:mid,attacker:uid,defender:defender.user_id,seed,log:[],result:{preview,team:defender.team},status:"pending",is_bot:isBot,season_id:season.id,client_request_id:rid});if(error)throw error;result={match:{id:mid,seed,preview},arena_state:a};
  }else if(cmd==="cmd-arena-battle"){
   const mid=String(body.match_id??"");const q=await admin.from("arena_matches").select("*").eq("id",mid).eq("attacker",uid).eq("status","pending").maybeSingle();if(q.error)throw q.error;if(!q.data)throw Error("arena_match_not_found");if(q.data.season_id!==season.id)throw Error("arena_match_season_expired");
   const attackers=teamOf(state),defenders=q.data.result?.team;if(!Array.isArray(defenders)||defenders.length!==3)throw Error("arena_defense_snapshot_missing");
   const battle=simulateBattle(attackers,"boss",q.data.seed,undefined,defenders),won=Boolean(battle.won),td=won?arena.trophies.win:-arena.trophies.loss,kd=won?arena.rewards.win.tokens:arena.rewards.loss.tokens;
   const trophies=Math.max(0,a.trophies+td),tokens=a.tokens+kd;a={...a,trophies,league:league(trophies),tokens,wins:a.wins+(won?1:0),losses:a.losses+(won?0:1),updated_at:new Date().toISOString()};
   const powerNow=power(attackers);const us=await admin.from("arena_state").upsert(a,{onConflict:"user_id"});if(us.error)throw us.error;
   const lb=await admin.from("arena_leaderboard").upsert({user_id:uid,season_id:season.id,trophies,wins:a.wins,power:powerNow,updated_at:new Date().toISOString()},{onConflict:"user_id,season_id"});if(lb.error)throw lb.error;
   if(won)state.essence+=arena.rewards.win.essence;const sync=await admin.rpc("sync_game_state",{p_user_id:uid,p_state:state});if(sync.error)throw sync.error;
   const final={won,turns:battle.turns,log:battle.log,loot:{items:[],essence:won?arena.rewards.win.essence:0},trophies_delta:td,tokens_delta:kd,arena_state:a,defender_snapshot:defenders};
   const upd=await admin.from("arena_matches").update({log:battle.log,result:final,trophies_delta:td,tokens_delta:kd,status:"completed"}).eq("id",mid).eq("status","pending");if(upd.error)throw upd.error;result={battle:final,arena_state:a,match_id:mid};
  }else if(cmd==="cmd-arena-shop"){
   const p=shop.find(x=>x.id===String(body.product_id??""));if(!p)throw Error("arena_shop_product_unknown");if(a.tokens<p.cost)throw Error("arena_tokens_insufficient");a={...a,tokens:a.tokens-p.cost,updated_at:new Date().toISOString()};
   const r=p.reward as any;if(r.type==="dna")state.dnaJars+=r.amount;else if(r.type==="geneGuarantee")(state as any).geneGuarantees=((state as any).geneGuarantees??0)+r.amount;else if(r.type==="geneFragments")state.geneFragments+=r.amount;else if(r.type==="cosmetic")(state as any).cosmetics=[...new Set([...(state as any).cosmetics??[],r.id])];
   const u=await admin.from("arena_state").upsert(a,{onConflict:"user_id"});if(u.error)throw u.error;const s=await admin.rpc("sync_game_state",{p_user_id:uid,p_state:state});if(s.error)throw s.error;result={purchase:{product_id:p.id,cost:p.cost,reward:r},arena_state:a};
  }else if(cmd==="cmd-season-claim"){
   const q=await admin.from("seasons").select("id").eq("status","closed").order("ends_at",{ascending:false}).limit(1);if(q.error)throw q.error;const closed=q.data?.[0];if(!closed)throw Error("season_reward_not_ready");
   const rr=await admin.from("arena_season_results").select("place,reward").eq("user_id",uid).eq("season_id",closed.id).maybeSingle();if(rr.error)throw rr.error;if(!rr.data)throw Error("season_reward_not_found");
   const reward=rr.data.reward??{};const claim=await admin.from("arena_season_claims").insert({user_id:uid,season_id:closed.id,reward});if(claim.error){if(claim.error.code==="23505")throw Error("season_already_claimed");throw claim.error;}
   a={...a,tokens:a.tokens+Number(reward.tokens??0)};state.essence+=Number(reward.essence??0);const u=await admin.from("arena_state").upsert(a,{onConflict:"user_id"});if(u.error)throw u.error;const s=await admin.rpc("sync_game_state",{p_user_id:uid,p_state:state});if(s.error)throw s.error;result={claim:{season_id:closed.id,place:rr.data.place,reward},arena_state:a};
  }else throw Error("unknown_arena_command");
  const response={state,result};await finish(admin,uid,rid,response);return response;
 }catch(e){await admin.from("operations").update({status:"failed",result:{error:String(e instanceof Error?e.message:e)},updated_at:new Date().toISOString()}).eq("user_id",uid).eq("client_request_id",rid).eq("status","processing");throw e;}
}
