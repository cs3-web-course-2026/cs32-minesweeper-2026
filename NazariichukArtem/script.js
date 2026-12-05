document.addEventListener('DOMContentLoaded', () => {
  const ROWS = 9;
  const COLS = 9;
  const MINES_COUNT = 10;

  const gameState = {
    rows: ROWS,
    cols: COLS,
    minesCount: MINES_COUNT,
    status: 'process',
    gameTime: 0,
    timerId: null,
    explodedCell: null,
    board: [],
  };

  const gridContainer = document.querySelector('.game-grid');
  const timerElement = document.querySelector('.timer');
  const counterElement = document.querySelector('.counter');
  const statusElement = document.querySelector('#game-status');
  const restartBtn = document.querySelector('.restart-btn');

  function updateStatus(message, stateClass = '') {
    if (!statusElement) return;
    statusElement.textContent = message;
    statusElement.className = 'game-status';
    if (stateClass) {
      statusElement.classList.add(stateClass);
    }
  }

  function updateMinesCounter() {
    let flagsPlaced = 0;
    for (let r = 0; r < gameState.rows; r++) {
      for (let c = 0; c < gameState.cols; c++) {
        if (gameState.board[r][c].state === 'flagged') {
          flagsPlaced++;
        }
      }
    }
    const remaining = gameState.minesCount - flagsPlaced;
    const formatted =
      remaining < 0
        ? `-${String(Math.abs(remaining)).padStart(2, '0')}`
        : String(remaining).padStart(3, '0');

    counterElement.innerHTML = `<span class="icon">&#9873;</span> ${formatted}`;
    return remaining;
  }

  function stopGame() {
    if (gameState.timerId !== null) {
      clearInterval(gameState.timerId);
      gameState.timerId = null;
    }
  }

  function startTimer() {
    if (gameState.timerId !== null) return;
    gameState.timerId = setInterval(() => {
      gameState.gameTime++;
      if (gameState.gameTime > 999) {
        gameState.gameTime = 999;
      }
      timerElement.innerHTML = `<span class="icon">&#9201;</span> ${String(gameState.gameTime).padStart(3, '0')}`;
    }, 1000);
  }

  function generateField(rows, cols, minesCount) {
    const board = [];
    for (let r = 0; r < rows; r++) {
      board[r] = [];
      for (let c = 0; c < cols; c++) {
        board[r][c] = {
          type: 'empty',
          state: 'closed',
          neighborMines: 0,
          row: r,
          col: c,
        };
      }
    }

    let placed = 0;
    while (placed < minesCount) {
      const r = Math.floor(Math.random() * rows);
      const c = Math.floor(Math.random() * cols);
      if (board[r][c].type !== 'mine') {
        board[r][c].type = 'mine';
        placed++;
      }
    }

    countNeighbourMines(board, rows, cols);
    return board;
  }

  function countNeighbourMines(board, rows, cols) {
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (board[r][c].type === 'mine') continue;

        let count = 0;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (dr === 0 && dc === 0) continue;
            const nr = r + dr;
            const nc = c + dc;
            if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
              if (board[nr][nc].type === 'mine') {
                count++;
              }
            }
          }
        }
        board[r][c].neighborMines = count;
      }
    }
  }

  function revealAllMines() {
    for (let r = 0; r < gameState.rows; r++) {
      for (let c = 0; c < gameState.cols; c++) {
        if (gameState.board[r][c].type === 'mine') {
          gameState.board[r][c].state = 'opened';
        }
      }
    }
  }

  function openCell(row, col) {
    const cell = gameState.board[row][col];
    if (cell.state === 'opened' || cell.state === 'flagged') return;

    cell.state = 'opened';

    if (cell.neighborMines === 0 && cell.type !== 'mine') {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = row + dr;
          const nc = col + dc;
          if (
            nr >= 0 &&
            nr < gameState.rows &&
            nc >= 0 &&
            nc < gameState.cols
          ) {
            if (gameState.board[nr][nc].state === 'closed') {
              openCell(nr, nc);
            }
          }
        }
      }
    }
  }

  function toggleFlag(row, col) {
    if (gameState.status !== 'process') return;
    const cell = gameState.board[row][col];
    if (cell.state === 'opened') return;

    if (cell.state === 'closed') {
      cell.state = 'flagged';
    } else if (cell.state === 'flagged') {
      cell.state = 'closed';
    }

    const remaining = updateMinesCounter();
    updateStatus(`Гра триває. Залишилось мін: ${remaining}`);
    renderBoard();
  }

  function checkWinCondition() {
    for (let r = 0; r < gameState.rows; r++) {
      for (let c = 0; c < gameState.cols; c++) {
        const cell = gameState.board[r][c];
        if (cell.type === 'empty' && cell.state !== 'opened') {
          return false;
        }
      }
    }
    return true;
  }

  function handleCellClick(row, col) {
    if (gameState.status !== 'process') return;
    const cell = gameState.board[row][col];
    if (cell.state === 'opened' || cell.state === 'flagged') return;

    startTimer();

    if (cell.type === 'mine') {
      cell.state = 'opened';
      gameState.status = 'lose';
      gameState.explodedCell = { row, col };
      stopGame();
      revealAllMines();
      updateStatus('Гра закінчена! Ви підірвалися на міні.', 'lose');
      renderBoard();
      return;
    }

    openCell(row, col);

    if (checkWinCondition()) {
      gameState.status = 'win';
      stopGame();
      updateStatus(
        `Перемога! Усі безпечні клітинки відкрито за ${gameState.gameTime} с.`,
        'win',
      );
    }

    renderBoard();
  }

  function handleCellRightClick(row, col) {
    toggleFlag(row, col);
  }

  function renderBoard() {
    const activeEl = document.activeElement;
    const focusedRow =
      activeEl && activeEl.dataset ? activeEl.dataset.row : null;
    const focusedCol =
      activeEl && activeEl.dataset ? activeEl.dataset.col : null;

    gridContainer.innerHTML = '';

    for (let r = 0; r < gameState.rows; r++) {
      for (let c = 0; c < gameState.cols; c++) {
        const cellData = gameState.board[r][c];
        const cellBtn = document.createElement('button');
        cellBtn.type = 'button';
        cellBtn.className = 'cell';
        cellBtn.dataset.row = String(r);
        cellBtn.dataset.col = String(c);

        const posLabel = `рядок ${r + 1}, колонка ${c + 1}`;

        if (cellData.state === 'closed') {
          cellBtn.classList.add('closed');
          cellBtn.setAttribute('aria-label', `Закрита клітинка, ${posLabel}`);
        } else if (cellData.state === 'flagged') {
          cellBtn.classList.add('closed', 'flagged');
          cellBtn.innerHTML = '&#9873;';
          cellBtn.setAttribute(
            'aria-label',
            `Клітинка з прапорцем, ${posLabel}`,
          );
        } else if (cellData.state === 'opened') {
          cellBtn.classList.add('open');
          if (cellData.type === 'mine') {
            const isExploded =
              gameState.explodedCell &&
              gameState.explodedCell.row === r &&
              gameState.explodedCell.col === c;
            if (isExploded) {
              cellBtn.classList.add('mine-exploded');
              cellBtn.innerHTML = '&#10038;';
              cellBtn.setAttribute('aria-label', `Підірвана міна, ${posLabel}`);
            } else {
              cellBtn.classList.add('mine');
              cellBtn.innerHTML = '&#9673;';
              cellBtn.setAttribute('aria-label', `Міна, ${posLabel}`);
            }
          } else if (cellData.neighborMines > 0) {
            cellBtn.classList.add(`num-${cellData.neighborMines}`);
            cellBtn.textContent = String(cellData.neighborMines);
            cellBtn.setAttribute(
              'aria-label',
              `Відкрита клітинка, навколо мін: ${cellData.neighborMines}, ${posLabel}`,
            );
          } else {
            cellBtn.setAttribute(
              'aria-label',
              `Відкрита порожня клітинка, ${posLabel}`,
            );
          }
        }

        cellBtn.addEventListener('click', () => handleCellClick(r, c));
        cellBtn.addEventListener('contextmenu', (e) => {
          e.preventDefault();
          handleCellRightClick(r, c);
        });

        gridContainer.appendChild(cellBtn);

        if (focusedRow === String(r) && focusedCol === String(c)) {
          cellBtn.focus();
        }
      }
    }
  }

  function initGame() {
    stopGame();
    gameState.status = 'process';
    gameState.gameTime = 0;
    gameState.explodedCell = null;
    timerElement.innerHTML = '<span class="icon">&#9201;</span> 000';
    gameState.board = generateField(
      gameState.rows,
      gameState.cols,
      gameState.minesCount,
    );
    const remaining = updateMinesCounter();
    updateStatus(`Гра триває. Залишилось мін: ${remaining}`);
    renderBoard();
  }

  restartBtn.addEventListener('click', initGame);
  initGame();
});
