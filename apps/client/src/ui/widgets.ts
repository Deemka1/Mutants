import Phaser from 'phaser';
import { theme, type ButtonVariant, type MutantRarity } from './theme';

const color = (value: string) => Phaser.Display.Color.HexStringToColor(value).color;

export function panel(scene: Phaser.Scene, x: number, y: number, width: number, height: number) {
  const g = scene.add.graphics();
  g.fillStyle(color(theme.shadow.color), theme.shadow.alpha)
    .fillRoundedRect(x + theme.shadow.x, y + theme.shadow.y, width, height, theme.radius.panel);
  g.fillStyle(color(theme.color.panel), 1)
    .lineStyle(theme.border.panel, color(theme.color.stroke), 1)
    .fillRoundedRect(x, y, width, height, theme.radius.panel)
    .strokeRoundedRect(x, y, width, height, theme.radius.panel);
  return g;
}

export function button(scene: Phaser.Scene, x: number, y: number, width: number, height: number,
  label: string, onClick: () => void, variant: ButtonVariant = 'primary') {
  const disabled = variant === 'disabled';
  const fill = variant === 'primary' ? theme.color.primary
    : variant === 'secondary' ? theme.color.secondary
    : variant === 'ghost' ? theme.color.bg2 : variant === 'violet' ? theme.color.violet : variant === 'disabled' ? '#596174' : theme.color.panel;
  const ink = variant === 'primary' ? theme.color.bg : theme.color.text;
  const g = scene.add.graphics();
  g.fillStyle(color(theme.shadow.color), theme.shadow.alpha * .7).fillRoundedRect(x + 2, y + 3, width, height, theme.radius.control);
  g.fillStyle(color(fill), 1).lineStyle(theme.border.control, color(theme.color.stroke), 1)
    .fillRoundedRect(x, y, width, height, theme.radius.control).strokeRoundedRect(x, y, width, height, theme.radius.control);
  const text = scene.add.text(x + width / 2, y + height / 2, label, {
    fontFamily: 'Trebuchet MS, system-ui, sans-serif', fontSize: '13px', fontStyle: 'bold',
    color: ink, align: 'center', wordWrap: { width: width - 12 },
  }).setOrigin(.5);
  if (!disabled) {
    g.setInteractive(new Phaser.Geom.Rectangle(x, y, width, height), Phaser.Geom.Rectangle.Contains).on('pointerdown', onClick);
    text.setInteractive({ useHandCursor: true }).on('pointerdown', onClick);
  }
  return { bg: g, tx: text };
}

export function chip(scene: Phaser.Scene, x: number, y: number, label: string, accent = theme.color.secondary) {
  const width = Math.max(64, label.length * 7 + 24);
  panel(scene, x, y, width, 28);
  scene.add.circle(x + 13, y + 14, 4, color(accent));
  return scene.add.text(x + 23, y + 7, label, { fontSize: '11px', color: theme.color.text, fontStyle: 'bold' });
}

export function progressBar(scene: Phaser.Scene, x: number, y: number, width: number, value: number, max: number, accent = theme.color.success) {
  const pct = max > 0 ? Phaser.Math.Clamp(value / max, 0, 1) : 0;
  scene.add.graphics().fillStyle(color(theme.color.bg), 1).fillRoundedRect(x, y, width, 8, 4);
  return scene.add.graphics().fillStyle(color(accent), 1).fillRoundedRect(x, y, width * pct, 8, 4);
}

export function badge(scene: Phaser.Scene, x: number, y: number, label: string, accent = theme.color.danger) {
  const radius = 10;
  scene.add.circle(x, y, radius, color(accent)).setStrokeStyle(1, color(theme.color.stroke));
  return scene.add.text(x, y, label, { fontSize: '9px', color: theme.color.text, fontStyle: 'bold' }).setOrigin(.5);
}

export function tabBar(scene: Phaser.Scene, x: number, y: number, width: number, height: number, active = false) {
  const g = scene.add.graphics();
  g.fillStyle(color(active ? theme.color.panel : theme.color.bg2), 1)
    .lineStyle(2, color(active ? theme.color.secondary : theme.color.stroke), 1)
    .fillRoundedRect(x, y, width, height, theme.radius.control)
    .strokeRoundedRect(x, y, width, height, theme.radius.control);
  return g;
}

export function cardFrame(scene: Phaser.Scene, x: number, y: number, width: number, height: number, rarity: string) {
  const accent = theme.rarity[rarity as MutantRarity] ?? theme.rarity.Common;
  const g = scene.add.graphics();
  g.fillStyle(color(theme.color.panel), 1).lineStyle(3, color(accent), 1)
    .fillRoundedRect(x, y, width, height, theme.radius.panel)
    .strokeRoundedRect(x, y, width, height, theme.radius.panel);
  return g;
}
