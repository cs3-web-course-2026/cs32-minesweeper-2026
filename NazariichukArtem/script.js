document.addEventListener('DOMContentLoaded', () => {
  const ROWS = 9;
  const COLS = 9;
  const MINES_COUNT = 10;

  const GAME_STATUS = {
    PROCESS: 'process',
    WIN: 'win',
    LOSE: 'lose',
  };

  const CELL_TYPE = {
    EMPTY: 'empty',
    MINE: 'mine',
  };

  const CELL_STATE = {
    CLOSED: 'closed',
    OPENED: 'opened',
    FLAGGED: 'flagged',
  };

  const gameState = {
    rows: ROWS,
    cols: COLS,
    minesCount: MINES_COUNT,
    status: GAME_STATUS.PROCESS,
    gameTime: 0,
    timerId: null,
  };

  let board = [];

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

  function formatTimerDisplay(seconds) {
    const clamped = Math.min(Math.max(seconds, 0), 999);
    return String(clamped).padStart(3, '0');
  }

  function renderTimer() {
    if (!timerElement) return;
    timerElement.innerHTML = `<span class="icon">&#9201;</span> ${formatTimerDisplay(gameState.gameTime)}`;
  }

  function updateMinesCounter() {
    let flagsPlaced = 0;
    for (let row = 0; row < gameState.rows; row++) {
      for (let col = 0; col < gameState.cols; col++) {
        if (board[row][col].state === CELL_STATE.FLAGGED) {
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
      gameState.gameTime += 1;
      renderTimer();
    }, 1000);
  }

  function generateField(rows, cols, minesCount) {
    const generatedBoard = [];
    for (let row = 0; row < rows; row++) {
      generatedBoard[row] = [];
      for (let col = 0; col < cols; col++) {
        generatedBoard[row][col] = {
          type: CELL_TYPE.EMPTY,
          state: CELL_STATE.CLOSED,
          neighborMines: 0,
          exploded: false,
          row,
          col,
        };
      }
    }

    let placed = 0;
    while (placed < minesCount) {
      const row = Math.floor(Math.random() * rows);
      const col = Math.floor(Math.random() * cols);
      if (generatedBoard[row][col].type !== CELL_TYPE.MINE) {
        generatedBoard[row][col].type = CELL_TYPE.MINE;
        placed++;
      }
    }

    countNeighbourMines(generatedBoard, rows, cols);
    return generatedBoard;
  }

  function countNeighbourMines(targetBoard, rows, cols) {
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        if (targetBoard[row][col].type === CELL_TYPE.MINE) continue;

        let count = 0;
        for (let rowOffset = -1; rowOffset <= 1; rowOffset++) {
          for (let colOffset = -1; colOffset <= 1; colOffset++) {
            if (rowOffset === 0 && colOffset === 0) continue;
            const neighborRow = row + rowOffset;
            const neighborCol = col + colOffset;
            if (
              neighborRow >= 0 &&
              neighborRow < rows &&
              neighborCol >= 0 &&
              neighborCol < cols
            ) {
              if (
                targetBoard[neighborRow][neighborCol].type === CELL_TYPE.MINE
              ) {
                count++;
              }
            }
          }
        }
        targetBoard[row][col].neighborMines = count;
      }
    }
  }

  function revealAllMines() {
    for (let row = 0; row < gameState.rows; row++) {
      for (let col = 0; col < gameState.cols; col++) {
        if (board[row][col].type === CELL_TYPE.MINE) {
          board[row][col].state = CELL_STATE.OPENED;
        }
      }
    }
  }

  function openCell(row, col) {
    const cell = board[row][col];
    if (cell.state === CELL_STATE.OPENED || cell.state === CELL_STATE.FLAGGED) {
      return;
    }

    cell.state = CELL_STATE.OPENED;

    if (cell.type === CELL_TYPE.MINE) {
      cell.exploded = true;
      gameState.status = GAME_STATUS.LOSE;
      stopGame();
      return;
    }

    if (cell.neighborMines === 0) {
      for (let rowOffset = -1; rowOffset <= 1; rowOffset++) {
        for (let colOffset = -1; colOffset <= 1; colOffset++) {
          if (rowOffset === 0 && colOffset === 0) continue;
          const neighborRow = row + rowOffset;
          const neighborCol = col + colOffset;
          if (
            neighborRow >= 0 &&
            neighborRow < gameState.rows &&
            neighborCol >= 0 &&
            neighborCol < gameState.cols
          ) {
            if (board[neighborRow][neighborCol].state === CELL_STATE.CLOSED) {
              openCell(neighborRow, neighborCol);
            }
          }
        }
      }
    }
  }

  function toggleFlag(row, col) {
    if (gameState.status !== GAME_STATUS.PROCESS) return;
    const cell = board[row][col];
    if (cell.state === CELL_STATE.OPENED) return;

    if (cell.state === CELL_STATE.CLOSED) {
      cell.state = CELL_STATE.FLAGGED;
    } else if (cell.state === CELL_STATE.FLAGGED) {
      cell.state = CELL_STATE.CLOSED;
    }

    const remaining = updateMinesCounter();
    updateStatus(`Гра триває. Залишилось мін: ${remaining}`);
    renderBoard();
  }

  function checkWinCondition(targetBoard) {
    const rowsCount = targetBoard.length;
    const colsCount = rowsCount > 0 ? targetBoard[0].length : 0;

    for (let row = 0; row < rowsCount; row++) {
      for (let col = 0; col < colsCount; col++) {
        const cell = targetBoard[row][col];
        if (cell.type === CELL_TYPE.EMPTY && cell.state !== CELL_STATE.OPENED) {
          return false;
        }
      }
    }
    return true;
  }

  function handleCellClick(row, col) {
    if (gameState.status !== GAME_STATUS.PROCESS) return;
    const cell = board[row][col];
    if (cell.state === CELL_STATE.OPENED || cell.state === CELL_STATE.FLAGGED) {
      return;
    }

    startTimer();

    if (cell.type === CELL_TYPE.MINE) {
      openCell(row, col);
      revealAllMines();
      updateStatus('Гра закінчена! Ви підірвалися на міні.', GAME_STATUS.LOSE);
      renderBoard();
      return;
    }

    openCell(row, col);

    if (checkWinCondition(board)) {
      gameState.status = GAME_STATUS.WIN;
      stopGame();
      updateStatus(
        `Перемога! Усі безпечні клітинки відкрито за ${gameState.gameTime} с.`,
        GAME_STATUS.WIN,
      );
    }

    renderBoard();
  }

  function handleCellRightClick(row, col) {
    toggleFlag(row, col);
  }

  function renderBoard() {
    const activeElement = document.activeElement;
    const focusedRow =
      activeElement && activeElement.dataset ? activeElement.dataset.row : null;
    const focusedCol =
      activeElement && activeElement.dataset ? activeElement.dataset.col : null;

    gridContainer.innerHTML = '';

    for (let row = 0; row < gameState.rows; row++) {
      for (let col = 0; col < gameState.cols; col++) {
        const cellData = board[row][col];
        const cellButton = document.createElement('button');
        cellButton.type = 'button';
        cellButton.className = 'cell';
        cellButton.dataset.row = String(row);
        cellButton.dataset.col = String(col);

        const positionLabel = `рядок ${row + 1}, колонка ${col + 1}`;

        if (cellData.state === CELL_STATE.CLOSED) {
          cellButton.classList.add(CELL_STATE.CLOSED);
          cellButton.setAttribute(
            'aria-label',
            `Закрита клітинка, ${positionLabel}`,
          );
        } else if (cellData.state === CELL_STATE.FLAGGED) {
          cellButton.classList.add(CELL_STATE.CLOSED, CELL_STATE.FLAGGED);
          cellButton.innerHTML = '&#9873;';
          cellButton.setAttribute(
            'aria-label',
            `Клітинка з прапорцем, ${positionLabel}`,
          );
        } else if (cellData.state === CELL_STATE.OPENED) {
          cellButton.classList.add('open');
          if (cellData.type === CELL_TYPE.MINE) {
            if (cellData.exploded) {
              cellButton.classList.add('mine-exploded');
              cellButton.innerHTML = '&#10038;';
              cellButton.setAttribute(
                'aria-label',
                `Підірвана міна, ${positionLabel}`,
              );
            } else {
              cellButton.classList.add('mine');
              cellButton.innerHTML = '&#9673;';
              cellButton.setAttribute('aria-label', `Міна, ${positionLabel}`);
            }
          } else if (cellData.neighborMines > 0) {
            cellButton.classList.add(`num-${cellData.neighborMines}`);
            cellButton.textContent = String(cellData.neighborMines);
            cellButton.setAttribute(
              'aria-label',
              `Відкрита клітинка, навколо мін: ${cellData.neighborMines}, ${positionLabel}`,
            );
          } else {
            cellButton.setAttribute(
              'aria-label',
              `Відкрита порожня клітинка, ${positionLabel}`,
            );
          }
        }

        cellButton.addEventListener('click', () => handleCellClick(row, col));
        cellButton.addEventListener('contextmenu', (event) => {
          event.preventDefault();
          handleCellRightClick(row, col);
        });

        gridContainer.appendChild(cellButton);

        if (focusedRow === String(row) && focusedCol === String(col)) {
          cellButton.focus();
        }
      }
    }
  }

  function initGame() {
    stopGame();
    gameState.status = GAME_STATUS.PROCESS;
    gameState.gameTime = 0;
    renderTimer();
    board = generateField(gameState.rows, gameState.cols, gameState.minesCount);
    const remaining = updateMinesCounter();
    updateStatus(`Гра триває. Залишилось мін: ${remaining}`);
    renderBoard();
  }

  restartBtn.addEventListener('click', initGame);
  initGame();
});
