import Phaser from 'phaser';
import {BootScene} from './scenes/BootScene';
import {GameScene} from './scenes/GameScene';
import {createPlatformAdapter} from './platform/BridgeAdapter';
import {NetClient} from './net/NetClient';
import type {GameState} from '@mutants/core';
import './style.css';
async function start(){
 const platform=createPlatformAdapter();await platform.init();
 const serverEnabled=import.meta.env.VITE_USE_SERVER==='true';
 let net:NetClient|null=null;let initial:GameState|undefined;
 if(serverEnabled){const url=import.meta.env.VITE_SUPABASE_URL;const key=import.meta.env.VITE_SUPABASE_ANON_KEY;if(!url||!key)throw new Error('Server mode requires VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY');net=new NetClient(url,key);await net.initialize();initial=await net.getState();}
 else initial=(await platform.loadCloud<GameState>('save'))??undefined;
 const e2eMode=new URLSearchParams(window.location.search).has('e2e');const gameScenes=e2eMode?[new GameScene(platform,initial,net)]:[BootScene,new GameScene(platform,initial,net)];
 const game=new Phaser.Game({type:Phaser.AUTO,parent:'game',backgroundColor:'#0d111a',scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH,width:480,height:900},dom:{createContainer:true},scene:gameScenes,render:{antialias:(navigator.hardwareConcurrency??8)>4,pixelArt:false,roundPixels:(navigator.hardwareConcurrency??8)<=4},input:{activePointers:3}});
 platform.setPauseHandler?.((paused:boolean)=>{if(paused)game.scene.pause('GameScene');else game.scene.resume('GameScene');});
 const bridge=(window as any).bridge;if(bridge?.platform?.on&&bridge?.EVENT_NAME){game.sound.mute=bridge.platform.isAudioEnabled===false;bridge.platform.on(bridge.EVENT_NAME.AUDIO_STATE_CHANGED,(enabled:boolean)=>{game.sound.mute=!enabled;});}
}
void start().catch(error=>{console.error('MUTANTS startup failed',error);const root=document.getElementById('game');if(root)root.textContent='Не удалось запустить MUTANTS. Проверьте подключение и перезагрузите страницу. / MUTANTS failed to start. Check your connection and reload.';});
