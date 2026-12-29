import { Game } from "./core/Game.js";
import { GAME_STATES, GameStateManager } from "./core/GameStateManager.js";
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

const gameShell = canvas.closest(".game-shell");
const menu = document.querySelector("#main-menu");
const playButton = document.querySelector("#play-button");
const menuReturnButton = document.querySelector("#menu-return");
const gameHud = document.querySelector("#game-hud");
const hudLevel = document.querySelector("#hud-level");
const hudScore = document.querySelector("#hud-score");
const hudDominoCount = document.querySelector("#hud-domino-count");
const hudGameStatus = document.querySelector("#hud-game-status");
const pauseButton = document.querySelector("#pause-button");
const placementToolbar = document.querySelector("#placement-toolbar");
const audioToggle = document.querySelector("#audio-toggle");
const placementTool = document.querySelector("#placement-tool");
const placementStatus = document.querySelector("#placement-status");
const countdownTimer = document.querySelector("#countdown-timer");
const countdownValue = document.querySelector("#countdown-value");
const dialog = document.querySelector("#menu-dialog");
const levelSelectionDialog = document.querySelector("#level-selection-dialog");
const levelOneButton = document.querySelector("#level-one-button");
const levelTwoButton = document.querySelector("#level-two-button");
const levelSelectionBackButton = document.querySelector("#level-selection-back");
const pauseDialog = document.querySelector("#pause-dialog");
const victoryDialog = document.querySelector("#victory-dialog");
const failureDialog = document.querySelector("#failure-dialog");
const dialogCloseButton = document.querySelector("#dialog-close");
const resumeButton = document.querySelector("#resume-button");
const pauseRestartButton = document.querySelector("#pause-restart-button");
const pauseMenuButton = document.querySelector("#pause-menu-button");
const panelContent = document.querySelector("#panel-content");
const nextLevelButton = document.querySelector("#next-level-button");
const replayLevelButton = document.querySelector("#replay-level-button");
const retryLevelButton = document.querySelector("#retry-level-button");
const failureMenuButton = document.querySelector("#failure-menu-button");
const nextLevelMessage = document.querySelector("#next-level-message");
const victoryLevel = document.querySelector("#victory-level");
const victoryTitle = document.querySelector("#victory-title");
const victoryCopy = document.querySelector("#victory-copy");
const victoryDominoCount = document.querySelector("#score-domino-count");
const victoryDominoPoints = document.querySelector("#score-domino-points");
const victoryChainBonus = document.querySelector("#score-chain-bonus");
const victoryTargetBonus = document.querySelector("#score-target-bonus");
const victorySpeedLabel = document.querySelector("#score-speed-label");
const victorySpeedBonus = document.querySelector("#score-speed-bonus");
const victoryFinalScore = document.querySelector("#victory-final-score");
const failureFinalScore = document.querySelector("#failure-final-score");
const panelButtons = document.querySelectorAll("[data-panel]");

if (
  !(gameShell instanceof HTMLElement) ||
  !(menu instanceof HTMLElement) ||
  !(playButton instanceof HTMLButtonElement) ||
  !(menuReturnButton instanceof HTMLButtonElement) ||
  !(gameHud instanceof HTMLElement) ||
  !(hudLevel instanceof HTMLElement) ||
  !(hudScore instanceof HTMLElement) ||
  !(hudDominoCount instanceof HTMLElement) ||
  !(hudGameStatus instanceof HTMLElement) ||
  !(pauseButton instanceof HTMLButtonElement) ||
  !(placementToolbar instanceof HTMLElement) ||
  !(audioToggle instanceof HTMLButtonElement) ||
  !(placementTool instanceof HTMLButtonElement) ||
  !(placementStatus instanceof HTMLElement) ||
  !(countdownTimer instanceof HTMLElement) ||
  !(countdownValue instanceof HTMLElement) ||
  !(dialog instanceof HTMLDialogElement) ||
  !(levelSelectionDialog instanceof HTMLDialogElement) ||
  !(levelOneButton instanceof HTMLButtonElement) ||
  !(levelTwoButton instanceof HTMLButtonElement) ||
  !(levelSelectionBackButton instanceof HTMLButtonElement) ||
  !(pauseDialog instanceof HTMLDialogElement) ||
  !(victoryDialog instanceof HTMLDialogElement) ||
  !(failureDialog instanceof HTMLDialogElement) ||
  !(dialogCloseButton instanceof HTMLButtonElement) ||
  !(resumeButton instanceof HTMLButtonElement) ||
  !(pauseRestartButton instanceof HTMLButtonElement) ||
  !(pauseMenuButton instanceof HTMLButtonElement) ||
  !(nextLevelButton instanceof HTMLButtonElement) ||
  !(replayLevelButton instanceof HTMLButtonElement) ||
  !(retryLevelButton instanceof HTMLButtonElement) ||
  !(failureMenuButton instanceof HTMLButtonElement) ||
  !(nextLevelMessage instanceof HTMLElement) ||
  !(victoryLevel instanceof HTMLElement) ||
  !(victoryTitle instanceof HTMLElement) ||
  !(victoryCopy instanceof HTMLElement) ||
  !(victoryDominoCount instanceof HTMLElement) ||
  !(victoryDominoPoints instanceof HTMLElement) ||
  !(victoryChainBonus instanceof HTMLElement) ||
  !(victoryTargetBonus instanceof HTMLElement) ||
  !(victorySpeedLabel instanceof HTMLElement) ||
  !(victorySpeedBonus instanceof HTMLElement) ||
  !(victoryFinalScore instanceof HTMLElement) ||
  !(failureFinalScore instanceof HTMLElement) ||
  !(panelContent instanceof HTMLElement)
) {
  throw new Error("The game interface is missing a required element.");
}

const gameState = new GameStateManager(GAME_STATES.MAIN_MENU, (nextState) => {
  document.body.dataset.gameState = nextState;
});
document.body.dataset.gameState = gameState.current;

function transitionTo(nextState) {
  gameState.transition(nextState);
}

gameScene.onPlacementStatusChange = ({ active, message }) => {
  placementTool.setAttribute("aria-pressed", String(active));
  placementStatus.textContent = message;
};
gameScene.onHudChange = ({ level, score, dominoCount, dominoLimit, status }) => {
  hudLevel.textContent = `LEVEL ${level}`;
  hudScore.textContent = String(score).padStart(4, "0");
  hudDominoCount.textContent = `${dominoCount} / ${dominoLimit}`;
  hudGameStatus.textContent = status;
};
gameScene.onCountdownChange = (seconds) => {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  const formattedMinutes = String(minutes).padStart(2, "0");
  const formattedSeconds = String(remainingSeconds).padStart(2, "0");
  countdownValue.textContent = `${formattedMinutes}:${formattedSeconds}`;
  countdownTimer.classList.toggle("countdown-timer--urgent", seconds <= 15);
  const spokenTime = [];
  if (minutes > 0) spokenTime.push(`${minutes} ${minutes === 1 ? "minute" : "minutes"}`);
  spokenTime.push(`${remainingSeconds} ${remainingSeconds === 1 ? "second" : "seconds"}`);
  countdownTimer.setAttribute(
    "aria-label",
    `Time remaining: ${spokenTime.join(" and ")}`,
  );
};
function updateAudioToggle() {
  const muted = game.audio.muted;
  const label = muted ? "Unmute audio" : "Mute audio";
  audioToggle.setAttribute("aria-label", label);
  audioToggle.setAttribute("title", label);
  audioToggle.setAttribute("aria-pressed", String(muted));
}
function animateScreenEntry() {
  gameShell.classList.remove("screen-entering");
  void gameShell.offsetWidth;
  gameShell.classList.add("screen-entering");
}
function animateMenuEntry() {
  menu.classList.remove("menu-arriving");
  void menu.offsetWidth;
  menu.classList.add("menu-arriving");
}
gameShell.addEventListener("animationend", (event) => {
  if (event.target === canvas && event.animationName === "gameplay-arrive") {
    gameShell.classList.remove("screen-entering");
  }
});
menu.addEventListener("animationend", (event) => {
  if (event.animationName === "menu-return") menu.classList.remove("menu-arriving");
});
gameScene.onLevelStart = animateScreenEntry;
gameScene.setPlacementStatus(defaultPlacementStatus);
gameScene.notifyHud();
gameScene.onCountdownChange(Math.ceil(gameScene.timeRemaining));
updateAudioToggle();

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

function formatScore(score) {
  return String(score).padStart(4, "0");
}

function updateVictoryScore() {
  const breakdown = gameScene.getScoreBreakdown();
  victoryDominoCount.textContent = `${breakdown.toppledDominoCount} × 10`;
  victoryDominoPoints.textContent = `+${breakdown.dominoPoints}`;
  victoryChainBonus.textContent = `+${breakdown.chainBonus}`;
  victoryTargetBonus.textContent = `+${breakdown.targetBonus}`;
  victorySpeedLabel.textContent = `${breakdown.remainingSeconds}s remaining × 5`;
  victorySpeedBonus.textContent = `+${breakdown.speedBonus}`;
  victoryFinalScore.textContent = formatScore(breakdown.total);
}

gameScene.onLevelComplete = () => {
  transitionTo(GAME_STATES.LEVEL_COMPLETED);
  resetVictoryState();
  updateVictoryScore();
  if (dialog.open) dialog.close();
  placementToolbar.hidden = true;
  gameHud.hidden = false;
  if (!victoryDialog.open) victoryDialog.showModal();
};
gameScene.onLevelFailed = () => {
  transitionTo(GAME_STATES.GAME_OVER);
  placementToolbar.hidden = true;
  gameHud.hidden = false;
  failureFinalScore.textContent = formatScore(gameScene.score);
  retryLevelButton.textContent = `RETRY LEVEL ${gameScene.currentLevel}`;
  if (dialog.open) dialog.close();
  if (victoryDialog.open) victoryDialog.close();
  if (!failureDialog.open) failureDialog.showModal();
  retryLevelButton.focus();
};

function openLevelSelection() {
  if (!gameState.is(GAME_STATES.MAIN_MENU)) return;
  levelSelectionDialog.showModal();
  transitionTo(GAME_STATES.LEVEL_SELECTION);
  levelOneButton.focus();
}

function closeLevelSelection() {
  if (!levelSelectionDialog.open) return;
  levelSelectionDialog.close();
  transitionTo(GAME_STATES.MAIN_MENU);
  playButton.focus();
}

function pauseGame() {
  if (
    !gameState.is(GAME_STATES.PLAYING)
    || !game.running
    || dialog.open
    || pauseDialog.open
    || victoryDialog.open
    || failureDialog.open
  ) return;
  gameScene.cancelInteractions(defaultPlacementStatus);
  if (!game.pause()) return;
  pauseRestartButton.textContent = `RESTART LEVEL ${gameScene.currentLevel}`;
  pauseDialog.showModal();
  transitionTo(GAME_STATES.PAUSED);
  resumeButton.focus();
}

function resumeGame() {
  if (!pauseDialog.open || !gameState.is(GAME_STATES.PAUSED)) return;
  pauseDialog.close();
  if (game.resume()) {
    transitionTo(GAME_STATES.PLAYING);
    pauseButton.focus();
  }
}

function restartPausedLevel() {
  if (!pauseDialog.open || !game.paused || !gameState.is(GAME_STATES.PAUSED)) return;
  pauseDialog.close();
  gameScene.startLevel(gameScene.currentLevel);
  gameHud.hidden = false;
  placementToolbar.hidden = false;
  if (game.resume()) transitionTo(GAME_STATES.PLAYING);
  pauseButton.focus();
}

function showMenu() {
  if (levelSelectionDialog.open) levelSelectionDialog.close();
  if (pauseDialog.open) pauseDialog.close();
  if (victoryDialog.open) victoryDialog.close();
  if (failureDialog.open) failureDialog.close();
  gameScene.cancelInteractions(defaultPlacementStatus);
  game.stop();
  game.audio.stopAll();
  document.body.classList.remove("is-playing");
  menu.hidden = false;
  if (!gameState.is(GAME_STATES.MAIN_MENU)) transitionTo(GAME_STATES.MAIN_MENU);
  animateMenuEntry();
  menuReturnButton.hidden = true;
  gameHud.hidden = true;
  placementToolbar.hidden = true;
  playButton.focus();
}

function startGame(level) {
  if (!gameState.is(GAME_STATES.LEVEL_SELECTION)) return;
  levelSelectionDialog.close();
  if (dialog.open) dialog.close();
  if (victoryDialog.open) victoryDialog.close();
  if (failureDialog.open) failureDialog.close();
  gameScene.startLevel(level);
  transitionTo(GAME_STATES.PLAYING);
  resetVictoryState();
  menu.hidden = true;
  menuReturnButton.hidden = false;
  gameHud.hidden = false;
  placementToolbar.hidden = false;
  document.body.classList.add("is-playing");
  game.audio.startMusic();
  game.start();
  menuReturnButton.focus();
}

function openPanel(name) {
  const template = document.querySelector(`#${name}-template`);
  if (!(template instanceof HTMLTemplateElement)) {
    throw new Error(`The "${name}" panel template was not found.`);
  }

  dialog.classList.toggle("tutorial-dialog", name === "instructions");
  panelContent.replaceChildren(template.content.cloneNode(true));
  dialog.showModal();

  const muteToggle = panelContent.querySelector("#mute-toggle");
  if (muteToggle instanceof HTMLInputElement) {
    muteToggle.checked = game.audio.muted;
    muteToggle.addEventListener("change", () => {
      game.audio.muted = muteToggle.checked;
      updateAudioToggle();
    });
  }

  const volumeSlider = panelContent.querySelector("#volume-slider");
  const volumeValue = panelContent.querySelector("#volume-value");
  if (volumeSlider instanceof HTMLInputElement && volumeValue instanceof HTMLOutputElement) {
    volumeSlider.value = String(game.audio.volume);
    const initialVolume = `${Math.round(game.audio.volume * 100)}%`;
    volumeValue.value = initialVolume;
    volumeValue.textContent = initialVolume;
    volumeSlider.addEventListener("input", () => {
      game.audio.volume = Number(volumeSlider.value);
      const currentVolume = `${Math.round(game.audio.volume * 100)}%`;
      volumeValue.value = currentVolume;
      volumeValue.textContent = currentVolume;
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

playButton.addEventListener("click", openLevelSelection);
levelOneButton.addEventListener("click", () => startGame(1));
levelTwoButton.addEventListener("click", () => startGame(2));
levelSelectionBackButton.addEventListener("click", closeLevelSelection);
menuReturnButton.addEventListener("click", showMenu);
audioToggle.addEventListener("click", () => {
  game.audio.muted = !game.audio.muted;
  updateAudioToggle();
});
placementTool.addEventListener("click", () => gameScene.togglePlacementMode());
pauseButton.addEventListener("click", pauseGame);
resumeButton.addEventListener("click", resumeGame);
pauseRestartButton.addEventListener("click", restartPausedLevel);
pauseMenuButton.addEventListener("click", showMenu);
dialogCloseButton.addEventListener("click", () => dialog.close());
nextLevelButton.addEventListener("click", () => {
  if (gameScene.advanceToNextLevel()) {
    victoryDialog.close();
    transitionTo(GAME_STATES.PLAYING);
    resetVictoryState();
    gameHud.hidden = false;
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
  gameScene.startLevel(gameScene.currentLevel);
  transitionTo(GAME_STATES.PLAYING);
  gameHud.hidden = false;
  placementToolbar.hidden = false;
  placementTool.focus();
});
retryLevelButton.addEventListener("click", () => {
  failureDialog.close();
  gameScene.startLevel(gameScene.currentLevel);
  transitionTo(GAME_STATES.PLAYING);
  gameHud.hidden = false;
  placementToolbar.hidden = false;
  placementTool.focus();
});
failureMenuButton.addEventListener("click", showMenu);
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
  if (failureDialog.open) {
    if (event.key === "Escape") event.preventDefault();
    return;
  }
  if (levelSelectionDialog.open) {
    if (event.key === "Escape") {
      event.preventDefault();
      closeLevelSelection();
    }
    return;
  }
  if (pauseDialog.open) {
    if (event.key === "Escape") {
      event.preventDefault();
      resumeGame();
    }
    return;
  }
  if (
    event.key === "Escape"
    && !dialog.open
    && !victoryDialog.open
    && menu.hidden
  ) {
    event.preventDefault();
    pauseGame();
  }
});

pauseDialog.addEventListener("cancel", (event) => {
  event.preventDefault();
  resumeGame();
});

levelSelectionDialog.addEventListener("cancel", (event) => {
  event.preventDefault();
  closeLevelSelection();
});

window.addEventListener("pagehide", () => game.destroy(), { once: true });
