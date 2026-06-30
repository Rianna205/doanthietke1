import { useState, useEffect, useCallback } from 'react';
import './App.css';

const BOARD_SIZE = 5;

export default function App() {
  const SIZE = BOARD_SIZE * BOARD_SIZE;
  const [history, setHistory] = useState([Array(SIZE).fill(null)]);
  const [currentMove, setCurrentMove] = useState(0);
  const [mode, setMode] = useState(null); // 'pvp' hoặc 'pve'
  const [scores, setScores] = useState({ X: 0, O: 0 });

  const xIsNext = currentMove % 2 === 0;
  const currentSquares = history[currentMove];
  const winner = calculateWinner(currentSquares);
  const winningSquares = winner ? winner.winCells : [];
  const isAITurn = mode === 'pve' && !xIsNext && !winner;

  const handlePlay = useCallback((nextSquares) => {
    const nextHistory = [...history.slice(0, currentMove + 1), nextSquares];
    setHistory(nextHistory);
    setCurrentMove(nextHistory.length - 1);

    // Kiểm tra thắng sau nước đi này
    const result = calculateWinner(nextSquares);
    if (result) {
      setScores(prev => ({ ...prev, [result.player]: prev[result.player] + 1 }));
    }
  }, [currentMove, history]);

// AI tự động đánh sau khi người chơi đánh xong
  useEffect(() => {
    if (!isAITurn) return;
    const timer = setTimeout(() => {
      const aiMove = getAIMove(currentSquares);
      if (aiMove !== -1) {
        const nextSquares = currentSquares.slice();
        nextSquares[aiMove] = 'O';
        handlePlay(nextSquares);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [isAITurn, currentMove, currentSquares, handlePlay]);

  function resetGame() {
    setHistory([Array(SIZE).fill(null)]);
    setCurrentMove(0);
  }

  function jumpTo(move) {
    setCurrentMove(move);
  }

  // Màn hình chọn chế độ
  if (!mode) {
    return (
      <div className="game">
        <h1>🎮 Cờ Caro</h1>
        <div className="mode-select">
          <p>Chọn chế độ chơi:</p>
          <button className="mode-btn" onClick={() => setMode('pvp')}>
            👥 Người vs Người
          </button>
          <button className="mode-btn" onClick={() => setMode('pve')}>
            🤖 Người vs Máy
          </button>
        </div>
      </div>
    );
  }

  const moves = history.map((_, move) => (
    <li key={move}>
      <button
        className={move === currentMove ? 'current-move' : ''}
        onClick={() => jumpTo(move)}
      >
        {move === 0 ? '🏁 Bắt đầu' : `Nước #${move}`}
      </button>
    </li>
  ));

  return (
    <div className="game">
      <h1>🎮 Cờ Caro</h1>

      {/* Hiển thị chế độ */}
      <div className="mode-badge">
        {mode === 'pvp' ? '👥 Người vs Người' : '🤖 Người vs Máy'}
      </div>
      {/* Bảng điểm */}
      <div className="scoreboard">
        <span className="score-x">X: {scores.X} điểm</span>
        <span className="score-o">O: {scores.O} điểm</span>
      </div>

      <div className="game-layout">
        <div className="game-board">
          <Board
            squares={currentSquares}
            onPlay={handlePlay}
            xIsNext={xIsNext}
            winningSquares={winningSquares}
            disabled={isAITurn}
          />
          <div className="controls">
            <button className="ctrl-btn" onClick={resetGame}>🔄 Chơi lại</button>
            <button className="ctrl-btn" onClick={() => { setMode(null); resetGame(); }}>
              🏠 Đổi chế độ
            </button>
          </div>
        </div>
        <div className="game-info">
          <h3>Lịch sử nước đi</h3>
          <ol>{moves}</ol>
        </div>
      </div>
    </div>
  );
}

function Board({ squares, onPlay, xIsNext, winningSquares, disabled }) {
  function handleClick(i) {
    // Nếu ô đã có quân hoặc đã có người thắng thì bỏ qua
     if (disabled || squares[i] || calculateWinner(squares)) return;

    const nextSquares = squares.slice(); // tạo bản sao
    nextSquares[i] = xIsNext ? 'X' : 'O';
    onPlay(nextSquares);
  }

  const winner = calculateWinner(squares);
  let status;
  if (winner) {
    status = '🏆 Người thắng: ' + winner.player;
  } else if (squares.every(Boolean)) {
    status = '🤝 Hòa!';
  } else {
    status = 'Lượt của: ' + (xIsNext ? 'X' : 'O');
  }

  // Render bàn cờ 10x10 bằng vòng lặp
  const rows = [];
  for (let r = 0; r < BOARD_SIZE; r++) {
    const cols = [];
    for (let c = 0; c < BOARD_SIZE; c++) {
      const index = r * BOARD_SIZE + c;
      cols.push(
        <Square
          key={index}
          value={squares[index]}
          onSquareClick={() => handleClick(index)}
          isWinning={winningSquares && winningSquares.includes(index)}
        />
      );
    }
    rows.push(<div key={r} className="board-row">{cols}</div>);
  }

  return (
    <div>
      <div className="status">{status}</div>
      {rows}
    </div>
  );
}

function Square({ value, onSquareClick, isWinning }) {
  return (
    <button
      type="button"
      className={`square ${isWinning ? 'winning' : ''}`}
      onClick={onSquareClick}
    >
      {value}
    </button>
  );
}

function calculateWinner(squares) {
  const directions = [
    [1, 0],   // ngang
    [0, 1],   // dọc
    [1, 1],   // chéo chính
    [1, -1],  // chéo phụ
  ];

  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const index = r * BOARD_SIZE + c;
      const player = squares[index];
      if (!player) continue;

      for (let [dr, dc] of directions) {
        const winCells = [index];

        for (let step = 1; step < 4; step++) {
          const nr = r + dr * step;
          const nc = c + dc * step;
          if (nr < 0 || nr >= BOARD_SIZE || nc < 0 || nc >= BOARD_SIZE) break;
          const ni = nr * BOARD_SIZE + nc;
          if (squares[ni] !== player) break;
          winCells.push(ni);
        }

        if (winCells.length === 4) {
          return { player, winCells };
        }
      }
    }
  }
  return null;
}
function getAIMove(squares) {
  const size = BOARD_SIZE;

  // Đánh giá điểm cho 1 ô trống
  function scorePosition(sq, index, symbol) {
    const temp = sq.slice();
    temp[index] = symbol;
    const result = calculateWinner(temp);
    if (result) return 10000; // thắng ngay

    const directions = [[1,0],[0,1],[1,1],[1,-1]];
    let score = 0;
    const r = Math.floor(index / size);
    const c = index % size;

    for (let [dr, dc] of directions) {
      let count = 1;
      let open = 0;
      // đếm theo chiều thuận
      for (let s = 1; s < 5; s++) {
        const nr = r + dr*s, nc = c + dc*s;
        if (nr<0||nr>=size||nc<0||nc>=size) break;
        const ni = nr*size+nc;
        if (temp[ni] === symbol) count++;
        else { if (temp[ni] === null) open++; break; }
      }
      // đếm theo chiều ngược
      for (let s = 1; s < 5; s++) {
        const nr = r - dr*s, nc = c - dc*s;
        if (nr<0||nr>=size||nc<0||nc>=size) break;
        const ni = nr*size+nc;
        if (temp[ni] === symbol) count++;
        else { if (temp[ni] === null) open++; break; }
      }
      if (count >= 4) score += 1000;
      else if (count === 3 && open > 0) score += 100;
      else if (count === 2 && open > 0) score += 10;
      else score += count;
    }
    return score;
  }

  const aiSymbol = 'O';
  const playerSymbol = 'X';

  let bestScore = -1;
  let bestMove = -1;

  for (let i = 0; i < squares.length; i++) {
    if (squares[i]) continue;

    // Ưu tiên 1: AI thắng ngay
    const attackScore = scorePosition(squares, i, aiSymbol);
    if (attackScore >= 10000) return i;

    // Ưu tiên 2: Chặn người chơi
    const defendScore = scorePosition(squares, i, playerSymbol);
    if (defendScore >= 10000) return i;

    // Ưu tiên 3: Chọn ô điểm cao nhất
    const totalScore = attackScore * 1.1 + defendScore;
    if (totalScore > bestScore) {
      bestScore = totalScore;
      bestMove = i;
    }
  }

  return bestMove;
}