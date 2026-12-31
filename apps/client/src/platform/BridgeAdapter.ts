import type {PlatformAdapter,PlayerInfo,CatalogItem} from './PlatformAdapter';
import {MockAdapter} from './MockAdapter';
declare global {interface Window {bridge?:any;ysdk?:any;YaGames?:{init?:()=>Promise<any>};}}
/** Playgama Bridge adapter. Rewards are granted only after the SDK emits `rewarded`. */
export class BridgeAdapter implements PlatformAdapter {
 private pauseHandler:((paused:boolean)=>void)|null=null;
 private yandexPlayer:any=null;
 private get bridge(){return window.bridge;}
 setPauseHandler(handler:(paused:boolean)=>void){this.pauseHandler=handler;}
 haptic(kind:'light'|'medium'|'heavy'){if(typeof navigator!=='undefined'&&'vibrate' in navigator)navigator.vibrate(kind==='light'?12:kind==='medium'?24:42);}
 async init(){if(this.bridge){await this.bridge.initialize();this.bridge.platform?.on?.(this.bridge.EVENT_NAME.PAUSE_STATE_CHANGED,(paused:boolean)=>this.pauseHandler?.(paused));return;}try{if(window.ysdk?.getPlayer){this.yandexPlayer=await window.ysdk.getPlayer();return;}if(window.YaGames?.init){const sdk=await window.YaGames.init();window.ysdk=sdk;this.yandexPlayer=await sdk.getPlayer();return;}}catch(error){console.warn('Yandex player initialization failed; using browser fallback.',error);}console.warn('Playgama Bridge unavailable; running browser fallback adapter.');}
 getLanguage(){return String(this.bridge?.platform?.language??navigator.language??'ru').toLowerCase().startsWith('ru')?'ru':'en';}
 gameReady(){this.bridge?.setGameLoadingProgress?.(100);this.bridge?.platform?.sendMessage?.('game_ready');}
 isRewardedSupported(){return Boolean(this.bridge?.advertisement?.isRewardedSupported);}
 async getPlayer():Promise<PlayerInfo>{const p=this.bridge?.player??this.yandexPlayer??window.ysdk?.player;let avatarUrl=p?.photo??p?.avatarUrl??p?.avatar??null;if(!avatarUrl&&typeof p?.getPhoto==='function'){try{avatarUrl=await p.getPhoto('medium');}catch{/* Avatar is optional; initials remain the fallback. */}}if(typeof avatarUrl!=='string'||!/^https:\/\//i.test(avatarUrl))avatarUrl=undefined;return {id:String(p?.id??p?.uniqueID??'guest'),name:String(p?.name??p?.publicName??p?.getName?.()??'Player'),...(avatarUrl?{avatarUrl}:{})};}
 async showRewarded():Promise<boolean>{const ad=this.bridge?.advertisement;if(!ad?.isRewardedSupported)return false;return new Promise(resolve=>{let settled=false;const finish=(value:boolean)=>{if(settled)return;settled=true;ad.off?.(this.bridge.EVENT_NAME.REWARDED_STATE_CHANGED,onState);this.pauseHandler?.(false);resolve(value);};const onState=(state:string)=>{if(state==='rewarded')finish(true);else if(state==='closed'||state==='failed')finish(false);};this.pauseHandler?.(true);ad.on(this.bridge.EVENT_NAME.REWARDED_STATE_CHANGED,onState);try{ad.showRewarded('mutants_bonus');}catch{finish(false);}});}
 async showInterstitial(){if(this.bridge?.advertisement?.isInterstitialSupported)await this.bridge.advertisement.showInterstitial();}
 async saveCloud<T>(key:string,value:T){await this.bridge.storage.set([key],[JSON.stringify(value)]);}
 async loadCloud<T>(key:string):Promise<T|null>{const values=await this.bridge.storage.get([key]);const raw=values?.[0];if(!raw)return null;try{return JSON.parse(raw) as T;}catch{return null;}}
 async purchase(id:string){if(!this.bridge?.payments?.isSupported)return false;try{const purchase=await this.bridge.payments.purchase(id);return Boolean(purchase?.id);}catch{return false;}}
 async getCatalog():Promise<CatalogItem[]>{if(!this.bridge?.payments?.isSupported)return [];try{return (await this.bridge.payments.getCatalog()).map((x:any)=>({id:String(x.id),price:String(x.price)}));}catch{return [];}}
 async leaderboard(score:number){if(this.bridge?.leaderboards?.type&&this.bridge.leaderboards.type!=='not_available'){try{await this.bridge.leaderboards.setScore('mutants_wins',score);}catch{/* Leaderboard is optional on the current host. */}}}
}
export function createPlatformAdapter():PlatformAdapter {return import.meta.env.PROD?new BridgeAdapter():new MockAdapter();}
