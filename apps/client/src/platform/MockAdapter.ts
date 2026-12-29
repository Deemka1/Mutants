import type {PlatformAdapter,PlayerInfo,CatalogItem} from './PlatformAdapter';
export class MockAdapter implements PlatformAdapter {
 async init(){} haptic(_kind:'light'|'medium'|'heavy'){} async getPlayer():Promise<PlayerInfo>{return {id:'local-player',name:'Lab technician'};} getLanguage(){return 'ru' as const;} gameReady(){} isRewardedSupported(){return true;}
 async showRewarded():Promise<boolean>{return window.confirm('Демо-реклама / Demo ad: OK завершает просмотр и выдаёт награду / completes the view and grants the reward.');}
 async showInterstitial():Promise<void>{}
 async saveCloud<T>(key:string,value:T){try{localStorage.setItem(`mutants:${key}`,JSON.stringify(value));}catch{}}
 async loadCloud<T>(key:string):Promise<T|null>{try{const x=localStorage.getItem(`mutants:${key}`);return x?JSON.parse(x) as T:null;}catch{return null;}}
 async purchase(_id:string){return false;} async getCatalog():Promise<CatalogItem[]>{return [];} async leaderboard(_score:number){}
}
