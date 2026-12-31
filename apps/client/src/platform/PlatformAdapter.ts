export interface PlayerInfo {id:string;name:string;avatarUrl?:string;}
export interface CatalogItem {id:string;price:string;}
export interface PlatformAdapter {
 init():Promise<void>;getPlayer():Promise<PlayerInfo>;getLanguage?(): 'ru'|'en';gameReady?():void;isRewardedSupported?():boolean;
 showRewarded():Promise<boolean>;showInterstitial():Promise<void>;
 saveCloud<T>(key:string,value:T):Promise<void>;loadCloud<T>(key:string):Promise<T|null>;purchase(id:string):Promise<boolean>;getCatalog():Promise<CatalogItem[]>;leaderboard(score:number):Promise<void>;setPauseHandler?(handler:(paused:boolean)=>void):void;haptic?(kind:'light'|'medium'|'heavy'):void;
}
