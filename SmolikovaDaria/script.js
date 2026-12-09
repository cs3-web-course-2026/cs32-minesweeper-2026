// Глобальний стан гри
let board = [];
let rows = 10;
let cols = 10;
let totalMines = 15;
let flagsPlaced = 0;
let gameOver = false;
let gameWon = false;
let firstClick = true;
let timer = 0;
let timerInterval = null;

// Елементи DOM
let boardElement;
let flagCountElement;
let timerElement;
let resetButtonElement;
let statusElement;

document.addEventListener('DOMContentLoaded', () => {
  boardElement = document.querySelector('.game-board');
  flagCountElement = document.getElementById('flag-count');
  timerElement = document.getElementById('timer');
  resetButtonElement = document.querySelector('.reset-button');
  statusElement = document.querySelector('.game-status');

  initGame(10, 10, 15);
  bindEvents();
});

function initGame(r = 10, c = 10, m = 15) {
  rows = r;
  cols = c;
  totalMines = m;
  flagsPlaced = 0;
  gameOver = false;
  gameWon = false;
  firstClick = true;

  stopTimer();
  timer = 0;
  updateTimerDisplay();
  updateFlagDisplay();

  if (statusElement) statusElement.textContent = '';
  if (resetButtonElement) resetButtonElement.textContent = '🙂';

  // Встановлюємо розмір сітки CSS
  boardElement.style.setProperty('--board-cols', cols);
  boardElement.style.setProperty('--board-rows', rows);

  // Створюємо матрицю клітинок
  board = [];
  for (let row = 0; row < rows; row++) {
    const boardRow = [];
    for (let col = 0; col < cols; col++) {
      boardRow.push({
        row,
        col,
        type: 'empty',
        neighborMines: 0,
        isRevealed: false,
        isFlagged: false
      });
    }
    board.push(boardRow);
  }

  renderBoard();
}

function placeMines(initialRow, initialCol) {
  let placed = 0;
  while (placed < totalMines) {
    const r = Math.floor(Math.random() * rows);
    const c = Math.floor(Math.random() * cols);

    // Не ставимо міну на першу відкриту клітинку та її сусідів
    const isInitialArea = Math.abs(r - initialRow) <= 1 && Math.abs(c - initialCol) <= 1;

    if (board[r][c].type !== 'mine' && !isInitialArea) {
      board[r][c].type = 'mine';
      placed++;
    }
  }

  // Обчислюємо кількість мін-сусідів
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (board[r][c].type === 'mine') continue;

      let count = 0;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
            if (board[nr][nc].type === 'mine') count++;
          }
        }
      }
      board[r][c].neighborMines = count;
    }
  }
}

function renderBoard() {
  boardElement.innerHTML = '';

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cellData = board[r][c];
      const cellEl = document.createElement('div');
      cellEl.classList.add('cell');
      cellEl.dataset.row = r;
      cellEl.dataset.col = c;

      if (cellData.isRevealed) {
        cellEl.classList.add('revealed');
        if (cellData.type === 'mine') {
          cellEl.textContent = '💣';
          cellEl.classList.add('mine-exploded');
        } else if (cellData.neighborMines > 0) {
          cellEl.textContent = cellData.neighborMines;
          cellEl.classList.add(`num-${cellData.neighborMines}`);
        }
      } else if (cellData.isFlagged) {
        cellEl.textContent = '🚩';
      }

      boardElement.appendChild(cellEl);
    }
  }
}

function bindEvents() {
  boardElement.addEventListener('click', (e) => {
    const cellEl = e.target.closest('.cell');
    if (!cellEl || gameOver || gameWon) return;

    const r = parseInt(cellEl.dataset.row);
    const c = parseInt(cellEl.dataset.col);

    handleLeftClick(r, c);
  });

  boardElement.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    const cellEl = e.target.closest('.cell');
    if (!cellEl || gameOver || gameWon) return;

    const r = parseInt(cellEl.dataset.row);
    const c = parseInt(cellEl.dataset.col);

    handleRightClick(r, c);
  });

  if (resetButtonElement) {
    resetButtonElement.addEventListener('click', () => {
      initGame(rows, cols, totalMines);
    });
  }
}

function handleLeftClick(r, c) {
  const cell = board[r][c];
  if (cell.isRevealed || cell.isFlagged) return;

  if (firstClick) {
    firstClick = false;
    placeMines(r, c);
    startTimer();
  }

  if (cell.type === 'mine') {
    cell.isRevealed = true;
    handleGameOver(false);
    return;
  }

  openCellRecursive(r, c);
  checkWinCondition();
  renderBoard();
}

function handleRightClick(r, c) {
  const cell = board[r][c];
  if (cell.isRevealed) return;

  if (cell.isFlagged) {
    cell.isFlagged = false;
    flagsPlaced--;
  } else {
    if (flagsPlaced < totalMines) {
      cell.isFlagged = true;
      flagsPlaced++;
    }
  }

  updateFlagDisplay();
  renderBoard();
}

function openCellRecursive(r, c) {
  if (r < 0 || r >= rows || c < 0 || c >= cols) return;
  const cell = board[r][c];
  if (cell.isRevealed || cell.isFlagged || cell.type === 'mine') return;

  cell.isRevealed = true;

  if (cell.neighborMines === 0) {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr !== 0 || dc !== 0) {
          openCellRecursive(r + dr, c + dc);
        }
      }
    }
  }
}

function checkWinCondition() {
  let unrevealedSafeCells = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cell = board[r][c];
      if (cell.type !== 'mine' && !cell.isRevealed) {
        unrevealedSafeCells++;
      }
    }
  }

  if (unrevealedSafeCells === 0) {
    handleGameOver(true);
  }
}

function handleGameOver(isWin) {
  stopTimer();
  gameOver = !isWin;
  gameWon = isWin;

  // Відкриваємо всі міни
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (board[r][c].type === 'mine') {
        board[r][c].isRevealed = true;
      }
    }
  }

  renderBoard();

  if (isWin) {
    if (resetButtonElement) resetButtonElement.textContent = '😎';
    if (statusElement) statusElement.textContent = 'Вітаємо! Ви виграли!';
  } else {
    if (resetButtonElement) resetButtonElement.textContent = '😵';
    if (statusElement) statusElement.textContent = 'Поразка! Ви натрапили на міну.';
  }
}

function startTimer() {
  stopTimer();
  timer = 0;
  timerInterval = setInterval(() => {
    timer++;
    if (timer > 999) timer = 999;
    updateTimerDisplay();
  }, 1000);
}

function stopTimer() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

function updateTimerDisplay() {
  if (timerElement) {
    timerElement.textContent = String(timer).padStart(3, '0');
  }
}

function updateFlagDisplay() {
  if (flagCountElement) {
    const remaining = totalMines - flagsPlaced;
    flagCountElement.textContent = String(Math.max(0, remaining)).padStart(3, '0');
  }
}