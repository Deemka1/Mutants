import type {BattleLogEntry,BattleResult} from './types.ts';
export interface PlaybackEvent extends BattleLogEntry {delayMs:number}
export function buildBattlePlayback(result:BattleResult,speed:1|2=1,skip=false){return {events:skip?[]:result.log.map(entry=>({...entry,delayMs:Math.max(0,Number(entry.timingMs??450))/speed})),summary:{won:result.won,turns:result.turns,loot:result.loot},skipped:skip};}
