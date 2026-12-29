import { Game } from "./core/Game.js";
import { GameScene } from "./scenes/GameScene.js";

const canvas = document.querySelector("#game-canvas");
const defaultPlacementStatus =
  "Click a domino to topple it, or drag it to reposition. Space starts the floor row; R resets.";

if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error('Required canvas "#game-canvas" was not found.');
}

const game = new Game(canvas);
const gameScene = new GameScene();
game.scenes.change(gameScene);

const menu = document.querySelector("#main-menu");
const playButton = document.querySelector("#play-button");
const menuReturnButton = document.querySelector("#menu-return");
const placementToolbar = document.querySelector("#placement-toolbar");
const placementTool = document.querySelector("#placement-tool");
const placementStatus = document.querySelector("#placement-status");
const dialog = document.querySelector("#menu-dialog");
const dialogCloseButton = document.querySelector("#dialog-close");
const panelContent = document.querySelector("#panel-content");
const panelButtons = document.querySelectorAll("[data-panel]");

if (
  !(menu instanceof HTMLElement) ||
  !(playButton instanceof HTMLButtonElement) ||
  !(menuReturnButton instanceof HTMLButtonElement) ||
  !(placementToolbar instanceof HTMLElement) ||
  !(placementTool instanceof HTMLButtonElement) ||
  !(placementStatus instanceof HTMLElement) ||
  !(dialog instanceof HTMLDialogElement) ||
  !(dialogCloseButton instanceof HTMLButtonElement) ||
  !(panelContent instanceof HTMLElement)
) {
  throw new Error("The main menu is missing a required element.");
}

gameScene.onPlacementStatusChange = ({ active, message }) => {
  placementTool.setAttribute("aria-pressed", String(active));
  placementStatus.textContent = message;
};
gameScene.setPlacementStatus(defaultPlacementStatus);

function showMenu() {
  gameScene.cancelInteractions(defaultPlacementStatus);
  game.stop();
  game.audio.stopAll();
  document.body.classList.remove("is-playing");
  menu.hidden = false;
  menuReturnButton.hidden = true;
  placementToolbar.hidden = true;
  playButton.focus();
}

function startGame() {
  if (dialog.open) dialog.close();
  gameScene.cancelInteractions(defaultPlacementStatus);
  menu.hidden = true;
  menuReturnButton.hidden = false;
  placementToolbar.hidden = false;
  document.body.classList.add("is-playing");
  game.start();
  menuReturnButton.focus();
}

function openPanel(name) {
  const template = document.querySelector(`#${name}-template`);
  if (!(template instanceof HTMLTemplateElement)) {
    throw new Error(`The "${name}" panel template was not found.`);
  }

  panelContent.replaceChildren(template.content.cloneNode(true));
  dialog.showModal();

  const soundToggle = panelContent.querySelector("#sound-toggle");
  if (soundToggle instanceof HTMLInputElement) {
    soundToggle.checked = !game.audio.muted;
    soundToggle.addEventListener("change", () => {
      game.audio.muted = !soundToggle.checked;
    });
  }

  const motionToggle = panelContent.querySelector("#motion-toggle");
  if (motionToggle instanceof HTMLInputElement) {
    motionToggle.checked = !document.body.classList.contains("reduced-motion");
    motionToggle.addEventListener("change", () => {
      document.body.classList.toggle("reduced-motion", !motionToggle.checked);
    });
  }

  dialogCloseButton.focus();
}

playButton.addEventListener("click", startGame);
menuReturnButton.addEventListener("click", showMenu);
placementTool.addEventListener("click", () => gameScene.togglePlacementMode());
dialogCloseButton.addEventListener("click", () => dialog.close());
panelButtons.forEach((button) => {
  button.addEventListener("click", () => openPanel(button.dataset.panel));
});

dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
});

window.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !dialog.open && menu.hidden) {
    event.preventDefault();
    showMenu();
  }
});

window.addEventListener("pagehide", () => game.destroy(), { once: true });
