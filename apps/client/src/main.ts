import Phaser from 'phaser';import {BootScene} from './scenes/BootScene';import {GameScene} from './scenes/GameScene';import {createPlatformAdapter} from './platform/BridgeAdapter';import type {GameState} from '@mutants/core';import './style.css';

async function start(){
 const platform=createPlatformAdapter();
 await platform.init();
 const saved=await platform.loadCloud<GameState>('save');
 const initial=saved??undefined;
 const game=new Phaser.Game({type:Phaser.AUTO,parent:'game',backgroundColor:'#0d111a',scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH,width:480,height:900},scene:[BootScene,new GameScene(platform,initial)],render:{antialias:true,pixelArt:false},input:{activePointers:3}});
 const bridge=(window as any).bridge;
 if(bridge?.platform?.on&&bridge?.EVENT_NAME){game.sound.mute=bridge.platform.isAudioEnabled===false;bridge.platform.on(bridge.EVENT_NAME.PAUSE_STATE_CHANGED,(paused:boolean)=>{if(paused)game.scene.pause('GameScene');else game.scene.resume('GameScene');});bridge.platform.on(bridge.EVENT_NAME.AUDIO_STATE_CHANGED,(enabled:boolean)=>{game.sound.mute=!enabled;});}
}
void start().catch(error=>{console.error('MUTANTS startup failed',error);const root=document.getElementById('game');if(root)root.textContent='Не удалось запустить платформенный модуль MUTANTS. Перезагрузите страницу. / MUTANTS platform initialization failed. Please reload.';});
