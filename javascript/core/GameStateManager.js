export const GAME_STATES = Object.freeze({
  MAIN_MENU: "main-menu",
  LEVEL_SELECTION: "level-selection",
  PLAYING: "playing",
  PAUSED: "paused",
  LEVEL_COMPLETED: "level-completed",
  GAME_OVER: "game-over",
});

const TRANSITIONS = Object.freeze({
  [GAME_STATES.MAIN_MENU]: [GAME_STATES.LEVEL_SELECTION],
  [GAME_STATES.LEVEL_SELECTION]: [GAME_STATES.MAIN_MENU, GAME_STATES.PLAYING],
  [GAME_STATES.PLAYING]: [
    GAME_STATES.PAUSED,
    GAME_STATES.LEVEL_COMPLETED,
    GAME_STATES.GAME_OVER,
    GAME_STATES.MAIN_MENU,
  ],
  [GAME_STATES.PAUSED]: [GAME_STATES.PLAYING, GAME_STATES.MAIN_MENU],
  [GAME_STATES.LEVEL_COMPLETED]: [GAME_STATES.PLAYING, GAME_STATES.MAIN_MENU],
  [GAME_STATES.GAME_OVER]: [GAME_STATES.PLAYING, GAME_STATES.MAIN_MENU],
});

export class GameStateManager {
  constructor(initialState, onChange = null) {
    if (!Object.values(GAME_STATES).includes(initialState)) {
      throw new RangeError(`Unknown game state: ${initialState}`);
    }
    this.current = initialState;
    this.onChange = onChange;
  }

  is(state) {
    return this.current === state;
  }

  transition(nextState) {
    if (!Object.values(GAME_STATES).includes(nextState)) {
      throw new RangeError(`Unknown game state: ${nextState}`);
    }
    if (nextState === this.current) return false;
    if (!TRANSITIONS[this.current].includes(nextState)) {
      throw new Error(`Invalid game state transition: ${this.current} -> ${nextState}`);
    }

    const previousState = this.current;
    this.current = nextState;
    this.onChange?.(nextState, previousState);
    return true;
  }
}
