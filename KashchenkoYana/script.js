const CELL_TYPE = {
  EMPTY: 'empty',
  MINE: 'mine',
};

const CELL_STATE = {
  CLOSED: 'closed',
  OPENED: 'opened',
  FLAGGED: 'flagged',
};

const GAME_STATUS = {
  PROCESS: 'process',
  WIN: 'win',
  LOSE: 'lose',
};

const BOARD_ROWS = 10;
const BOARD_COLS = 10;
const MINES_COUNT = 15;
const TIMER_INTERVAL_MS = 1000;

const DIRECTIONS = [
  [-1, -1],
  [-1, 0],
  [-1, 1],
  [0, -1],
  [0, 1],
  [1, -1],
  [1, 0],
  [1, 1],
];

const CELL_SYMBOL = {
  FLAG: '⚑',
  MINE: '✱',
};

const STATUS_MESSAGE = {
  [GAME_STATUS.PROCESS]: '',
  [GAME_STATUS.WIN]: 'Перемога! Усі безпечні клітинки відкрито',
  [GAME_STATUS.LOSE]: 'Поразка! Ви натрапили на міну',
};

const gameState = {
  rows: BOARD_ROWS,
  cols: BOARD_COLS,
  minesCount: MINES_COUNT,
  status: GAME_STATUS.PROCESS,
  gameTime: 0,
  timerId: null,
};

let board = [];

const boardElement = document.getElementById('board');
const timerElement = document.getElementById('timer');
const flagsCounterElement = document.getElementById('flags-counter');
const messageElement = document.getElementById('game-message');
const restartButton = document.getElementById('restart-button');

function createCell() {
  return {
    type: CELL_TYPE.EMPTY,
    neighborMines: 0,
    state: CELL_STATE.CLOSED,
  };
}

function isInBounds(field, row, col) {
  return row >= 0 && row < field.length && col >= 0 && col < field[row].length;
}

function getNeighbours(field, row, col) {
  const neighbours = [];

  for (const [directionalRow, directionalCol] of DIRECTIONS) {
    const neighbourRow = row + directionalRow;
    const neighbourCol = col + directionalCol;

    if (isInBounds(field, neighbourRow, neighbourCol)) {
      neighbours.push([neighbourRow, neighbourCol]);
    }
  }

  return neighbours;
}

function countMinesAround(field, row, col) {
  let minesAround = 0;

  for (const [neighbourRow, neighbourCol] of getNeighbours(field, row, col)) {
    if (field[neighbourRow][neighbourCol].type === CELL_TYPE.MINE) {
      minesAround++;
    }
  }

  return minesAround;
}

function countFlags(field) {
  let flagsCount = 0;

  for (const cell of field.flat()) {
    if (cell.state === CELL_STATE.FLAGGED) {
      flagsCount++;
    }
  }

  return flagsCount;
}

function areAllSafeCellsOpened(field) {
  for (const cell of field.flat()) {
    if (cell.type === CELL_TYPE.EMPTY && cell.state !== CELL_STATE.OPENED) {
      return false;
    }
  }

  return true;
}

function generateField(rows, cols, minesCount) {
  const field = [];

  for (let row = 0; row < rows; row++) {
    const cellsRow = [];

    for (let col = 0; col < cols; col++) {
      cellsRow.push(createCell());
    }

    field.push(cellsRow);
  }

  let placedMines = 0;

  while (placedMines < minesCount) {
    const randomRow = Math.floor(Math.random() * rows);
    const randomCol = Math.floor(Math.random() * cols);

    if (field[randomRow][randomCol].type !== CELL_TYPE.MINE) {
      field[randomRow][randomCol].type = CELL_TYPE.MINE;
      placedMines++;
    }
  }

  return field;
}

function countNeighbourMines(field) {
  for (let row = 0; row < field.length; row++) {
    for (let col = 0; col < field[row].length; col++) {
      if (field[row][col].type === CELL_TYPE.EMPTY) {
        field[row][col].neighborMines = countMinesAround(field, row, col);
      }
    }
  }
}

function startTimer(onTick) {
  gameState.timerId = setInterval(() => {
    gameState.gameTime++;
    onTick();
  }, TIMER_INTERVAL_MS);
}

function stopTimer() {
  clearInterval(gameState.timerId);
  gameState.timerId = null;
}

function finishGame(status) {
  gameState.status = status;
  stopTimer();
}

function openCell(row, col) {
  const cell = board[row][col];

  if (gameState.status !== GAME_STATUS.PROCESS) {
    return;
  }

  if (cell.state !== CELL_STATE.CLOSED) {
    return;
  }

  cell.state = CELL_STATE.OPENED;

  if (cell.type === CELL_TYPE.MINE) {
    finishGame(GAME_STATUS.LOSE);

    return;
  }

  if (cell.neighborMines === 0) {
    for (const [neighbourRow, neighbourCol] of getNeighbours(board, row, col)) {
      openCell(neighbourRow, neighbourCol);
    }
  }

  if (areAllSafeCellsOpened(board)) {
    finishGame(GAME_STATUS.WIN);
  }
}

function getFlagsLeft() {
  return gameState.minesCount - countFlags(board);
}

function toggleFlag(row, col) {
  const cell = board[row][col];

  if (gameState.status !== GAME_STATUS.PROCESS) {
    return;
  }

  if (cell.state === CELL_STATE.FLAGGED) {
    cell.state = CELL_STATE.CLOSED;

    return;
  }

  if (cell.state === CELL_STATE.CLOSED && getFlagsLeft() > 0) {
    cell.state = CELL_STATE.FLAGGED;
  }
}

function createCellButton(cell, row, col) {
  const button = document.createElement('button');
  const isMineShown =
    cell.type === CELL_TYPE.MINE && gameState.status === GAME_STATUS.LOSE;
  let description = 'закрита';

  button.type = 'button';
  button.className = 'cell';
  button.dataset.row = row;
  button.dataset.col = col;

  if (cell.state === CELL_STATE.FLAGGED) {
    button.classList.add(CELL_STATE.FLAGGED);
    button.textContent = CELL_SYMBOL.FLAG;
    description = 'прапорець';
  } else if (isMineShown) {
    button.classList.add(CELL_STATE.OPENED, CELL_TYPE.MINE);
    button.textContent = CELL_SYMBOL.MINE;
    description = 'міна';
  } else if (cell.state === CELL_STATE.OPENED) {
    button.classList.add(CELL_STATE.OPENED);
    description = 'відкрита';

    if (cell.neighborMines > 0) {
      button.classList.add(`number-${cell.neighborMines}`);
      button.textContent = cell.neighborMines;
      description = `мін поруч: ${cell.neighborMines}`;
    }
  }

  button.setAttribute(
    'aria-label',
    `Рядок ${row + 1}, стовпець ${col + 1}, ${description}`,
  );

  return button;
}

function renderBoard() {
  boardElement.innerHTML = '';
  boardElement.style.setProperty('--board-columns', gameState.cols);

  for (let row = 0; row < gameState.rows; row++) {
    for (let col = 0; col < gameState.cols; col++) {
      boardElement.append(createCellButton(board[row][col], row, col));
    }
  }
}

function renderInfo() {
  timerElement.textContent = gameState.gameTime;
  flagsCounterElement.textContent = getFlagsLeft();
  messageElement.textContent = STATUS_MESSAGE[gameState.status];
  messageElement.className = `game-message ${gameState.status}`;
}

function render() {
  renderBoard();
  renderInfo();
}

function focusCell(row, col) {
  const cellIndex = row * gameState.cols + col;

  boardElement.children[cellIndex].focus();
}

function startGame() {
  stopTimer();
  gameState.status = GAME_STATUS.PROCESS;
  gameState.gameTime = 0;
  board = generateField(gameState.rows, gameState.cols, gameState.minesCount);
  countNeighbourMines(board);
  render();
}

function getCellPosition(event) {
  const cellButton = event.target.closest('.cell');

  if (!cellButton) {
    return null;
  }

  return [Number(cellButton.dataset.row), Number(cellButton.dataset.col)];
}

function handleCellClick(event) {
  const position = getCellPosition(event);

  if (!position) {
    return;
  }

  const [row, col] = position;
  const canStartTimer =
    gameState.timerId === null &&
    gameState.status === GAME_STATUS.PROCESS &&
    board[row][col].state === CELL_STATE.CLOSED;

  if (canStartTimer) {
    startTimer(renderInfo);
  }

  openCell(row, col);
  render();
  focusCell(row, col);
}

function handleCellRightClick(event) {
  event.preventDefault();

  const position = getCellPosition(event);

  if (!position) {
    return;
  }

  const [row, col] = position;

  toggleFlag(row, col);
  render();
  focusCell(row, col);
}

boardElement.addEventListener('click', handleCellClick);
boardElement.addEventListener('contextmenu', handleCellRightClick);
restartButton.addEventListener('click', startGame);

startGame();
