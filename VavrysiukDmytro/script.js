const INITIAL_BOARD = { rows: 8, cols: 8, minesCount: 7 };
const CELL_TYPE = { EMPTY: 'empty', MINE: 'mine' };
const CELL_STATE = { CLOSED: 'closed', OPENED: 'opened', FLAGGED: 'flagged' };
const GAME_STATUS = { PROCESS: 'process', WIN: 'win', LOSE: 'lose' };
const SYMBOL = { FLAG: '⚑', MINE: '✸' };
const CLOCK = { MILLISECONDS_PER_SECOND: 1000, SECONDS_PER_MINUTE: 60 };
const STATUS_TEXT = {
  [GAME_STATUS.PROCESS]: 'Гра триває',
  [GAME_STATUS.WIN]: 'Перемога!',
  [GAME_STATUS.LOSE]: 'Поразка: міна',
};
const ARROW_DIRECTION = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
};

const gameState = {
  ...INITIAL_BOARD,
  status: GAME_STATUS.PROCESS,
  gameTime: 0,
  timerId: null,
};
let board = [];

const boardElement = document.getElementById('board');
const restartButton = document.getElementById('restart');
const flagModeButton = document.getElementById('flag-mode');
const timerElement = document.getElementById('timer');
const flagCounter = document.getElementById('flag-counter');
const statusElement = document.getElementById('game-status');
const boardSizeElement = document.getElementById('board-size');
const mineTotalElement = document.getElementById('mine-total');

// Логічний шар: створення поля та зміна стану, без роботи з DOM.
function getNeighbours(field, row, col) {
  const neighbours = [];

  for (let rowOffset = -1; rowOffset <= 1; rowOffset += 1) {
    for (let colOffset = -1; colOffset <= 1; colOffset += 1) {
      const neighbourRow = row + rowOffset;
      const neighbourCol = col + colOffset;

      if (
        (rowOffset !== 0 || colOffset !== 0) &&
        field[neighbourRow]?.[neighbourCol]
      ) {
        neighbours.push([neighbourRow, neighbourCol]);
      }
    }
  }

  return neighbours;
}

function countNeighbourMines(field) {
  field.forEach((line, row) => {
    line.forEach((cell, col) => {
      if (cell.type === CELL_TYPE.EMPTY) {
        cell.neighborMines = getNeighbours(field, row, col).filter(
          ([neighbourRow, neighbourCol]) =>
            field[neighbourRow][neighbourCol].type === CELL_TYPE.MINE,
        ).length;
      }
    });
  });
}

function generateField(rows, cols, minesCount) {
  const field = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => ({
      type: CELL_TYPE.EMPTY,
      state: CELL_STATE.CLOSED,
      neighborMines: 0,
    })),
  );
  const positions = Array.from({ length: rows * cols }, (_, index) => index);

  // Часткове перемішування: кожну позицію можна обрати лише раз.
  for (let placed = 0; placed < minesCount; placed += 1) {
    const randomIndex =
      placed + Math.floor(Math.random() * (positions.length - placed));
    const position = positions[randomIndex];
    positions[randomIndex] = positions[placed];
    positions[placed] = position;

    field[Math.floor(position / cols)][position % cols].type = CELL_TYPE.MINE;
  }

  countNeighbourMines(field);

  return field;
}

function checkWinCondition(field) {
  return field.every((line) =>
    line.every(
      (cell) =>
        cell.type === CELL_TYPE.MINE || cell.state === CELL_STATE.OPENED,
    ),
  );
}

function revealSafeArea(field, row, col) {
  const cell = field[row][col];
  if (cell.state !== CELL_STATE.CLOSED || cell.type === CELL_TYPE.MINE) {
    return;
  }

  cell.state = CELL_STATE.OPENED;
  if (cell.neighborMines === 0) {
    for (const [neighbourRow, neighbourCol] of getNeighbours(field, row, col)) {
      revealSafeArea(field, neighbourRow, neighbourCol);
    }
  }
}

function openCell(row, col) {
  const cell = board[row]?.[col];
  if (
    gameState.status !== GAME_STATUS.PROCESS ||
    cell?.state !== CELL_STATE.CLOSED
  ) {
    return false;
  }

  if (cell.type === CELL_TYPE.MINE) {
    cell.state = CELL_STATE.OPENED;
    gameState.status = GAME_STATUS.LOSE;

    return true;
  }

  revealSafeArea(board, row, col);
  if (checkWinCondition(board)) {
    gameState.status = GAME_STATUS.WIN;
  }

  return true;
}

function countFlags(field) {
  return field.flat().filter((cell) => cell.state === CELL_STATE.FLAGGED)
    .length;
}

function toggleFlag(row, col) {
  const cell = board[row]?.[col];
  if (
    !cell ||
    gameState.status !== GAME_STATUS.PROCESS ||
    cell.state === CELL_STATE.OPENED
  ) {
    return false;
  }

  if (cell.state === CELL_STATE.FLAGGED) {
    cell.state = CELL_STATE.CLOSED;

    return true;
  }

  if (countFlags(board) >= gameState.minesCount) {
    return false;
  }

  cell.state = CELL_STATE.FLAGGED;

  return true;
}

// Таймер і перезапуск.
function stopTimer() {
  if (gameState.timerId !== null) {
    clearInterval(gameState.timerId);
    gameState.timerId = null;
  }
}

function startTimer() {
  if (gameState.timerId === null) {
    gameState.timerId = setInterval(() => {
      gameState.gameTime += 1;
      renderTimer();
    }, CLOCK.MILLISECONDS_PER_SECOND);
  }
}

function resetGame() {
  stopTimer();
  gameState.status = GAME_STATUS.PROCESS;
  gameState.gameTime = 0;
  board = generateField(gameState.rows, gameState.cols, gameState.minesCount);
  flagModeButton.setAttribute('aria-pressed', 'false');

  renderBoard();
  renderStatus();
  renderTimer();
}

// Шар відображення: клітинка змінює вигляд, але зберігає свій фокус.
function getCellView(cell, status) {
  const isMine = cell.type === CELL_TYPE.MINE;
  const isFlagged = cell.state === CELL_STATE.FLAGGED;

  if (isMine && cell.state === CELL_STATE.OPENED) {
    return { style: 'hit', symbol: SYMBOL.MINE, label: 'Натиснута міна' };
  }

  if (isFlagged) {
    if (status !== GAME_STATUS.PROCESS && !isMine) {
      return { style: 'wrong', symbol: SYMBOL.FLAG, label: 'Хибний прапорець' };
    }

    return { style: 'flag', symbol: SYMBOL.FLAG, label: 'Позначена прапорцем' };
  }

  if (isMine && status !== GAME_STATUS.PROCESS) {
    return { style: 'mine', symbol: SYMBOL.MINE, label: 'Міна' };
  }

  if (cell.state === CELL_STATE.OPENED) {
    const count = cell.neighborMines;

    return {
      style: count === 0 ? 'empty' : 'number n' + count,
      symbol: count === 0 ? '' : String(count),
      label:
        count === 0
          ? 'Відкрита, без мін поруч'
          : 'Відкрита, мін поруч: ' + count,
    };
  }

  return { style: 'closed', symbol: '', label: 'Закрита' };
}

function getCellButton(row, col) {
  return boardElement.rows[row]?.cells[col]?.firstElementChild;
}

function renderCells() {
  const gameOver = gameState.status !== GAME_STATUS.PROCESS;

  board.forEach((line, row) => {
    line.forEach((cell, col) => {
      const button = getCellButton(row, col);
      const view = getCellView(cell, gameState.status);
      button.className = 'cell-button ' + view.style;
      button.textContent = view.symbol;
      button.setAttribute(
        'aria-label',
        'Рядок ' + (row + 1) + ', стовпець ' + (col + 1) + ': ' + view.label,
      );
      button.setAttribute(
        'aria-disabled',
        String(gameOver || cell.state === CELL_STATE.OPENED),
      );
    });
  });
}

function renderBoard() {
  boardElement.replaceChildren();
  const tableBody = boardElement.createTBody();

  board.forEach((line, row) => {
    const tableRow = tableBody.insertRow();
    line.forEach((cell, col) => {
      const tableCell = tableRow.insertCell();
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.row = row;
      button.dataset.col = col;
      tableCell.className = 'tile';
      tableCell.append(button);
    });
  });

  renderCells();
}

function formatCount(value) {
  return String(value).padStart(2, '0');
}

function renderTimer() {
  const minutes = Math.floor(gameState.gameTime / CLOCK.SECONDS_PER_MINUTE);
  const seconds = gameState.gameTime % CLOCK.SECONDS_PER_MINUTE;
  timerElement.textContent = formatCount(minutes) + ':' + formatCount(seconds);
}

function renderStatus() {
  const status = gameState.status;
  const flagsRemaining = gameState.minesCount - countFlags(board);
  const flagsText = formatCount(flagsRemaining);
  if (flagCounter.textContent !== flagsText) {
    flagCounter.textContent = flagsText;
  }
  if (statusElement.dataset.status !== status) {
    statusElement.dataset.status = status;
    statusElement.textContent = STATUS_TEXT[status];
  }
}

// Єдині обробники подій для всіх кнопок ігрового поля.
function getCellCoordinates(event) {
  const target = event.target;
  if (!target.matches('button.cell-button')) {
    return null;
  }

  return [Number(target.dataset.row), Number(target.dataset.col)];
}

function handleFlagAction(row, col) {
  if (toggleFlag(row, col)) {
    renderCells();
    renderStatus();
  }
}

function handleBoardClick(event) {
  const coordinates = getCellCoordinates(event);
  if (!coordinates) {
    return;
  }

  const [row, col] = coordinates;
  if (flagModeButton.getAttribute('aria-pressed') === 'true') {
    handleFlagAction(row, col);

    return;
  }

  if (!openCell(row, col)) {
    return;
  }

  if (gameState.status === GAME_STATUS.PROCESS) {
    startTimer();
  } else {
    stopTimer();
  }

  renderCells();
  renderStatus();
}

function handleContextMenu(event) {
  const coordinates = getCellCoordinates(event);
  if (coordinates) {
    event.preventDefault();
    handleFlagAction(...coordinates);
  }
}

function handleBoardKeydown(event) {
  const coordinates = getCellCoordinates(event);
  if (!coordinates) {
    return;
  }

  const [row, col] = coordinates;
  if (
    !event.ctrlKey &&
    !event.metaKey &&
    !event.altKey &&
    event.code === 'KeyF'
  ) {
    event.preventDefault();
    if (!event.repeat) {
      handleFlagAction(row, col);
    }

    return;
  }

  if (Object.hasOwn(ARROW_DIRECTION, event.key)) {
    event.preventDefault();
    const [rowOffset, colOffset] = ARROW_DIRECTION[event.key];
    getCellButton(row + rowOffset, col + colOffset)?.focus();
  }
}

function toggleFlagMode() {
  const modeActive = flagModeButton.getAttribute('aria-pressed') === 'true';
  flagModeButton.setAttribute('aria-pressed', String(!modeActive));
}

boardSizeElement.textContent =
  gameState.rows + ' × ' + gameState.cols + ' клітинок';
mineTotalElement.textContent =
  formatCount(gameState.minesCount) + ' мін на полі';
boardElement.setAttribute(
  'aria-label',
  'Ігрове поле: ' +
    gameState.rows +
    ' рядків і ' +
    gameState.cols +
    ' стовпців',
);
boardElement.addEventListener('click', handleBoardClick);
boardElement.addEventListener('contextmenu', handleContextMenu);
boardElement.addEventListener('keydown', handleBoardKeydown);
restartButton.addEventListener('click', resetGame);
flagModeButton.addEventListener('click', toggleFlagMode);
resetGame();
