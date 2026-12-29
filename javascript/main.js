import { Game } from "./core/Game.js";
import { GameScene } from "./scenes/GameScene.js";

const canvas = document.querySelector("#game-canvas");
const defaultPlacementStatus =
  "Level 1: Add dominoes toward the target, then press Space to test the starter row.";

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
const victoryDialog = document.querySelector("#victory-dialog");
const dialogCloseButton = document.querySelector("#dialog-close");
const panelContent = document.querySelector("#panel-content");
const nextLevelButton = document.querySelector("#next-level-button");
const replayLevelButton = document.querySelector("#replay-level-button");
const nextLevelMessage = document.querySelector("#next-level-message");
const victoryLevel = document.querySelector("#victory-level");
const victoryTitle = document.querySelector("#victory-title");
const victoryCopy = document.querySelector("#victory-copy");
const panelButtons = document.querySelectorAll("[data-panel]");

if (
  !(menu instanceof HTMLElement) ||
  !(playButton instanceof HTMLButtonElement) ||
  !(menuReturnButton instanceof HTMLButtonElement) ||
  !(placementToolbar instanceof HTMLElement) ||
  !(placementTool instanceof HTMLButtonElement) ||
  !(placementStatus instanceof HTMLElement) ||
  !(dialog instanceof HTMLDialogElement) ||
  !(victoryDialog instanceof HTMLDialogElement) ||
  !(dialogCloseButton instanceof HTMLButtonElement) ||
  !(nextLevelButton instanceof HTMLButtonElement) ||
  !(replayLevelButton instanceof HTMLButtonElement) ||
  !(nextLevelMessage instanceof HTMLElement) ||
  !(victoryLevel instanceof HTMLElement) ||
  !(victoryTitle instanceof HTMLElement) ||
  !(victoryCopy instanceof HTMLElement) ||
  !(panelContent instanceof HTMLElement)
) {
  throw new Error("The game interface is missing a required element.");
}

gameScene.onPlacementStatusChange = ({ active, message }) => {
  placementTool.setAttribute("aria-pressed", String(active));
  placementStatus.textContent = message;
};
gameScene.setPlacementStatus(defaultPlacementStatus);

function resetVictoryState() {
  const isLevelTwo = gameScene.currentLevel === 2;
  victoryLevel.textContent = `LEVEL ${gameScene.currentLevel} COMPLETE`;
  victoryTitle.textContent = isLevelTwo ? "RELAY STABILIZED" : "TARGET REACHED";
  victoryCopy.textContent = isLevelTwo
    ? "You timed the shifting relay and powered the target. Ready for another run?"
    : "Your domino chain powered up the reactor. Ready for another run?";
  nextLevelButton.disabled = false;
  nextLevelButton.textContent = "NEXT LEVEL";
  replayLevelButton.textContent = `REPLAY LEVEL ${gameScene.currentLevel}`;
  nextLevelMessage.hidden = true;
}

gameScene.onLevelComplete = () => {
  resetVictoryState();
  if (dialog.open) dialog.close();
  placementToolbar.hidden = true;
  if (!victoryDialog.open) victoryDialog.showModal();
};

function showMenu() {
  if (victoryDialog.open) victoryDialog.close();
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
  if (victoryDialog.open) victoryDialog.close();
  gameScene.startLevel(1);
  resetVictoryState();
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
nextLevelButton.addEventListener("click", () => {
  if (gameScene.advanceToNextLevel()) {
    victoryDialog.close();
    resetVictoryState();
    placementToolbar.hidden = false;
    placementTool.focus();
    return;
  }

  nextLevelButton.disabled = true;
  nextLevelButton.textContent = `LEVEL ${gameScene.currentLevel + 1} COMING SOON`;
  nextLevelMessage.textContent =
    `Level ${gameScene.currentLevel + 1} is coming soon. Replay Level ${gameScene.currentLevel} to try again.`;
  nextLevelMessage.hidden = false;
  replayLevelButton.focus();
});
replayLevelButton.addEventListener("click", () => {
  victoryDialog.close();
  resetVictoryState();
  gameScene.resetWorld();
  placementToolbar.hidden = false;
  placementTool.focus();
});
panelButtons.forEach((button) => {
  button.addEventListener("click", () => openPanel(button.dataset.panel));
});

dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
});

victoryDialog.addEventListener("click", (event) => {
  if (event.target === victoryDialog) victoryDialog.close();
});

window.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !dialog.open && !victoryDialog.open && menu.hidden) {
    event.preventDefault();
    showMenu();
  }
});

window.addEventListener("pagehide", () => game.destroy(), { once: true });
