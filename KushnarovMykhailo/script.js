const DEFAULT_ROWS = 9;
const DEFAULT_COLS = 9;
const DEFAULT_MINES = 10;
const MAX_DISPLAY_VALUE = 999;
const MAX_NEGATIVE_DISPLAY_ABS = 99;
const TIMER_INTERVAL_MS = 1000;

const CELL_TYPE = Object.freeze({
  EMPTY: 'empty',
  MINE: 'mine',
});

const CELL_STATE = Object.freeze({
  CLOSED: 'closed',
  OPENED: 'opened',
  FLAGGED: 'flagged',
});

const GAME_STATUS = Object.freeze({
  PROCESS: 'process',
  WIN: 'win',
  LOSE: 'lose',
});

const NEIGHBOUR_OFFSETS = [
  [-1, -1],
  [-1, 0],
  [-1, 1],
  [0, -1],
  [0, 1],
  [1, -1],
  [1, 0],
  [1, 1],
];

const gameState = {
  rows: DEFAULT_ROWS,
  cols: DEFAULT_COLS,
  minesCount: DEFAULT_MINES,
  status: GAME_STATUS.PROCESS,
  gameTime: 0,
  timerId: null,
};

let board = [];

const boardElement = document.getElementById('game-board');
const flagsCounterElement = document.getElementById('flags-counter');
const timerCounterElement = document.getElementById('timer-counter');
const resetButtonElement = document.getElementById('reset-btn');
const statusBannerElement = document.getElementById('game-status');

function isInsideBoard(row, col, rows, cols) {
  return row >= 0 && row < rows && col >= 0 && col < cols;
}

function generateField(rows, cols, minesCount) {
  const newBoard = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => ({
      type: CELL_TYPE.EMPTY,
      neighborMines: 0,
      state: CELL_STATE.CLOSED,
      exploded: false,
    }))
  );

  const totalCells = rows * cols;
  const targetMines = Math.max(0, Math.min(minesCount, totalCells));
  let placedMines = 0;

  while (placedMines < targetMines) {
    const randomRow = Math.floor(Math.random() * rows);
    const randomCol = Math.floor(Math.random() * cols);

    if (newBoard[randomRow][randomCol].type !== CELL_TYPE.MINE) {
      newBoard[randomRow][randomCol].type = CELL_TYPE.MINE;
      placedMines += 1;
    }
  }

  return newBoard;
}

function countNeighbourMines(targetBoard) {
  const rows = targetBoard.length;
  const cols = rows > 0 ? targetBoard[0].length : 0;

  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      if (targetBoard[row][col].type === CELL_TYPE.MINE) {
        continue;
      }

      let minesAround = 0;

      for (const [dRow, dCol] of NEIGHBOUR_OFFSETS) {
        const nextRow = row + dRow;
        const nextCol = col + dCol;

        if (
          isInsideBoard(nextRow, nextCol, rows, cols) &&
          targetBoard[nextRow][nextCol].type === CELL_TYPE.MINE
        ) {
          minesAround += 1;
        }
      }

      targetBoard[row][col].neighborMines = minesAround;
    }
  }
}

function stopTimer() {
  if (gameState.timerId !== null) {
    clearInterval(gameState.timerId);
    gameState.timerId = null;
  }
}

function startTimer() {
  if (gameState.timerId !== null || gameState.status !== GAME_STATUS.PROCESS) {
    return;
  }

  gameState.timerId = setInterval(() => {
    if (gameState.status !== GAME_STATUS.PROCESS) {
      stopTimer();
      return;
    }

    gameState.gameTime += 1;
    updateTimerDisplay();
  }, TIMER_INTERVAL_MS);
}

function revealAllMines(targetBoard) {
  for (const row of targetBoard) {
    for (const cell of row) {
      if (cell.type === CELL_TYPE.MINE && cell.state === CELL_STATE.CLOSED) {
        cell.state = CELL_STATE.OPENED;
      }
    }
  }
}

function flagRemainingMines(targetBoard) {
  for (const row of targetBoard) {
    for (const cell of row) {
      if (cell.type === CELL_TYPE.MINE && cell.state === CELL_STATE.CLOSED) {
        cell.state = CELL_STATE.FLAGGED;
      }
    }
  }
}

function checkWin(targetBoard, minesCount) {
  const rows = targetBoard.length;
  const cols = rows > 0 ? targetBoard[0].length : 0;
  const safeCellsTotal = rows * cols - minesCount;
  let openedSafeCells = 0;

  for (const row of targetBoard) {
    for (const cell of row) {
      if (cell.type === CELL_TYPE.EMPTY && cell.state === CELL_STATE.OPENED) {
        openedSafeCells += 1;
      }
    }
  }

  return openedSafeCells === safeCellsTotal;
}

function openCell(row, col) {
  if (!isInsideBoard(row, col, gameState.rows, gameState.cols)) {
    return;
  }

  if (gameState.status !== GAME_STATUS.PROCESS) {
    return;
  }

  const cell = board[row][col];

  if (cell.state === CELL_STATE.OPENED || cell.state === CELL_STATE.FLAGGED) {
    return;
  }

  if (cell.type === CELL_TYPE.MINE) {
    cell.state = CELL_STATE.OPENED;
    cell.exploded = true;
    gameState.status = GAME_STATUS.LOSE;
    revealAllMines(board);
    stopTimer();
    return;
  }

  cell.state = CELL_STATE.OPENED;

  if (cell.neighborMines === 0) {
    for (const [dRow, dCol] of NEIGHBOUR_OFFSETS) {
      openCell(row + dRow, col + dCol);
    }
  }

  if (
    gameState.status === GAME_STATUS.PROCESS &&
    checkWin(board, gameState.minesCount)
  ) {
    gameState.status = GAME_STATUS.WIN;
    flagRemainingMines(board);
    stopTimer();
  }
}

function toggleFlag(row, col) {
  if (!isInsideBoard(row, col, gameState.rows, gameState.cols)) {
    return;
  }

  if (gameState.status !== GAME_STATUS.PROCESS) {
    return;
  }

  const cell = board[row][col];

  if (cell.state === CELL_STATE.OPENED) {
    return;
  }

  cell.state =
    cell.state === CELL_STATE.CLOSED ? CELL_STATE.FLAGGED : CELL_STATE.CLOSED;
}

function countFlaggedCells(targetBoard) {
  let flags = 0;

  for (const row of targetBoard) {
    for (const cell of row) {
      if (cell.state === CELL_STATE.FLAGGED) {
        flags += 1;
      }
    }
  }

  return flags;
}

function formatCounterValue(value) {
  if (value < 0) {
    const absText = String(
      Math.min(Math.abs(value), MAX_NEGATIVE_DISPLAY_ABS)
    ).padStart(2, '0');
    return `-${absText}`;
  }

  return String(Math.min(value, MAX_DISPLAY_VALUE)).padStart(3, '0');
}

function updateFlagsDisplay() {
  const remainingFlags = gameState.minesCount - countFlaggedCells(board);
  flagsCounterElement.textContent = formatCounterValue(remainingFlags);
  flagsCounterElement.setAttribute(
    'aria-label',
    `Залишилось прапорців: ${remainingFlags}`
  );
}

function updateTimerDisplay() {
  timerCounterElement.textContent = formatCounterValue(gameState.gameTime);
  timerCounterElement.setAttribute(
    'aria-label',
    `Час гри у секундах: ${gameState.gameTime}`
  );
}

function updateResetButton() {
  if (gameState.status === GAME_STATUS.WIN) {
    resetButtonElement.textContent = '😎';
    resetButtonElement.setAttribute('aria-label', 'Перемога! Почати нову гру');
    return;
  }

  if (gameState.status === GAME_STATUS.LOSE) {
    resetButtonElement.textContent = '😵';
    resetButtonElement.setAttribute('aria-label', 'Поразка! Почати нову гру');
    return;
  }

  resetButtonElement.textContent = '🙂';
  resetButtonElement.setAttribute('aria-label', 'Почати нову гру');
}

function updateStatusBanner() {
  statusBannerElement.className = 'game-status';
  statusBannerElement.textContent = '';

  if (gameState.status === GAME_STATUS.WIN) {
    statusBannerElement.classList.add('game-status-win');
    statusBannerElement.textContent = `Перемога! Усі міни знайдено за ${gameState.gameTime} с.`;
    return;
  }

  if (gameState.status === GAME_STATUS.LOSE) {
    statusBannerElement.classList.add('game-status-lose');
    statusBannerElement.textContent = 'Гру закінчено! Ви натрапили на міну.';
  }
}

function buildCellView(cell, row, col) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'cell';
  button.dataset.row = String(row);
  button.dataset.col = String(col);

  const positionLabel = `Рядок ${row + 1}, стовпець ${col + 1}`;
  const isLost = gameState.status === GAME_STATUS.LOSE;

  if (cell.state === CELL_STATE.FLAGGED) {
    if (isLost && cell.type !== CELL_TYPE.MINE) {
      button.classList.add('cell-wrong-flag');
      button.textContent = '✕';
      button.setAttribute('aria-label', `${positionLabel}: помилковий прапорець`);
    } else {
      button.classList.add('cell-flagged');
      button.textContent = '🚩';
      button.setAttribute('aria-label', `${positionLabel}: прапорець`);
    }
    return button;
  }

  if (cell.state === CELL_STATE.CLOSED) {
    button.setAttribute('aria-label', `${positionLabel}: закрита клітинка`);
    return button;
  }

  if (cell.type === CELL_TYPE.MINE) {
    if (isLost && cell.exploded) {
      button.classList.add('cell-exploded');
      button.textContent = '💥';
      button.setAttribute('aria-label', `${positionLabel}: підірвана міна`);
    } else {
      button.classList.add('cell-mine');
      button.textContent = '💣';
      button.setAttribute('aria-label', `${positionLabel}: міна`);
    }
    return button;
  }

  button.classList.add('cell-open');

  if (cell.neighborMines > 0) {
    button.classList.add(`cell-n${cell.neighborMines}`);
    button.textContent = String(cell.neighborMines);
    button.setAttribute(
      'aria-label',
      `${positionLabel}: мін навколо ${cell.neighborMines}`
    );
  } else {
    button.setAttribute('aria-label', `${positionLabel}: порожня клітинка`);
  }

  return button;
}

function renderBoard() {
  const activeElement = document.activeElement;
  const wasBoardFocused =
    activeElement !== null &&
    boardElement.contains(activeElement) &&
    activeElement.classList.contains('cell');
  const focusedRow = wasBoardFocused ? activeElement.dataset.row : null;
  const focusedCol = wasBoardFocused ? activeElement.dataset.col : null;
  let replacementButton = null;

  boardElement.style.setProperty('--rows', String(gameState.rows));
  boardElement.style.setProperty('--cols', String(gameState.cols));

  const fragment = document.createDocumentFragment();

  for (let row = 0; row < gameState.rows; row += 1) {
    for (let col = 0; col < gameState.cols; col += 1) {
      const cellButton = buildCellView(board[row][col], row, col);

      if (
        wasBoardFocused &&
        String(row) === focusedRow &&
        String(col) === focusedCol
      ) {
        replacementButton = cellButton;
      }

      cellButton.addEventListener('click', () => {
        handleCellClick(row, col);
      });

      cellButton.addEventListener('contextmenu', (event) => {
        event.preventDefault();
        handleCellRightClick(row, col);
      });

      fragment.appendChild(cellButton);
    }
  }

  boardElement.replaceChildren(fragment);

  if (replacementButton !== null) {
    replacementButton.focus();
  }
}

function renderGame() {
  renderBoard();
  updateFlagsDisplay();
  updateTimerDisplay();
  updateResetButton();
  updateStatusBanner();
}

function handleCellClick(row, col) {
  if (gameState.status !== GAME_STATUS.PROCESS) {
    return;
  }

  const targetCell = board[row][col];
  if (targetCell.state !== CELL_STATE.CLOSED) {
    return;
  }

  openCell(row, col);

  if (gameState.status === GAME_STATUS.PROCESS) {
    startTimer();
  }

  renderGame();
}

function handleCellRightClick(row, col) {
  if (gameState.status !== GAME_STATUS.PROCESS) {
    return;
  }

  const targetCell = board[row][col];
  if (targetCell.state === CELL_STATE.OPENED) {
    return;
  }

  toggleFlag(row, col);

  if (gameState.status === GAME_STATUS.PROCESS) {
    startTimer();
  }

  renderGame();
}

function initGame() {
  stopTimer();
  gameState.status = GAME_STATUS.PROCESS;
  gameState.gameTime = 0;
  board = generateField(gameState.rows, gameState.cols, gameState.minesCount);
  countNeighbourMines(board);
  renderGame();
}

resetButtonElement.addEventListener('click', initGame);
document.addEventListener('DOMContentLoaded', initGame);