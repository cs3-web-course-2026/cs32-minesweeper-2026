* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
  background-color: #e3e8ec;
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  padding: 20px;
}

.game-container {
  background-color: #c0c6ca;
  border: 3px solid;
  border-color: #ffffff #7b8084 #7b8084 #ffffff;
  padding: 12px;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.15);
  display: inline-block;
}

.game-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background-color: #c0c6ca;
  border: 2px solid;
  border-color: #7b8084 #ffffff #ffffff #7b8084;
  padding: 8px 12px;
  margin-bottom: 12px;
}

.status-box {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.status-box .label {
  font-size: 10px;
  font-weight: bold;
  text-transform: uppercase;
  color: #333;
  margin-bottom: 2px;
}

.counter {
  background-color: #000;
  color: #ff0000;
  font-family: 'Courier New', Courier, monospace;
  font-size: 22px;
  font-weight: bold;
  padding: 2px 6px;
  border: 1px solid #7b8084;
  letter-spacing: 2px;
}

.reset-button {
  width: 36px;
  height: 36px;
  font-size: 20px;
  background-color: #c0c6ca;
  border: 2px solid;
  border-color: #ffffff #7b8084 #7b8084 #ffffff;
  cursor: pointer;
  display: flex;
  justify-content: center;
  align-items: center;
  outline: none;
}

.reset-button:active {
  border-color: #7b8084 #ffffff #ffffff #7b8084;
}

.game-board {
  display: grid;
  grid-template-columns: repeat(var(--board-cols, 10), 30px);
  grid-template-rows: repeat(var(--board-rows, 10), 30px);
  gap: 0;
  border: 3px solid;
  border-color: #7b8084 #ffffff #ffffff #7b8084;
  background-color: #7b8084;
}

.cell {
  width: 30px;
  height: 30px;
  background-color: #c0c6ca;
  border: 2px solid;
  border-color: #ffffff #7b8084 #7b8084 #ffffff;
  font-weight: bold;
  font-size: 16px;
  display: flex;
  justify-content: center;
  align-items: center;
  cursor: pointer;
  user-select: none;
}

.cell.revealed {
  background-color: #d1d5d8;
  border: 1px solid #999;
  cursor: default;
}

.cell.mine-exploded {
  background-color: #ff4d4d;
}

.cell.num-1 { color: #0000ff; }
.cell.num-2 { color: #008000; }
.cell.num-3 { color: #ff0000; }
.cell.num-4 { color: #000080; }
.cell.num-5 { color: #800000; }
.cell.num-6 { color: #008080; }
.cell.num-7 { color: #000000; }
.cell.num-8 { color: #808080; }

.game-status {
  margin-top: 10px;
  font-size: 13px;
  font-weight: 600;
  text-align: center;
  color: #222;
  min-height: 18px;
}
