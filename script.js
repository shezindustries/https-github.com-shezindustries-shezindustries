
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const nextCanvases = [
  document.getElementById('next1').getContext('2d'),
  document.getElementById('next2').getContext('2d'),
  document.getElementById('next3').getContext('2d')
];

const scoreDisplay = document.getElementById('score-display');
const backButton = document.querySelector('.back-button');
const mobileControls = document.getElementById('mobile-controls');

const COLS = 10;
const ROWS = 20;
const BLOCK_SIZE = 30; // size in px of one block
canvas.width = COLS * BLOCK_SIZE;
canvas.height = ROWS * BLOCK_SIZE;

const COLORS = [
  null,
  '#0ff', // Cyan - I
  '#f80', // Orange - L
  '#08f', // Blue - J
  '#ff0', // Yellow - O
  '#0f0', // Green - S
  '#f00', // Red - Z
  '#a0f'  // Purple - T
];

// Tetromino shapes
const SHAPES = [
  [],
  [[1,1,1,1]], // I
  [[0,2,0],[0,2,0],[2,2,0]], // L
  [[3,0,0],[3,3,3],[0,0,0]], // J
  [[4,4],[4,4]], // O
  [[0,5,5],[5,5,0],[0,0,0]], // S
  [[6,6,0],[0,6,6],[0,0,0]], // Z
  [[0,7,0],[7,7,7],[0,0,0]]  // T
];

// Rotation function for 2D array
function rotate(matrix) {
  const N = matrix.length;
  const result = [];
  for(let i = 0; i < N; i++) {
    result.push([]);
    for(let j = 0; j < N; j++) {
      result[i][j] = matrix[N - j - 1][i];
    }
  }
  return result;
}

class Piece {
  constructor(type) {
    this.type = type;
    this.shape = SHAPES[type];
    this.x = Math.floor(COLS / 2) - Math.ceil(this.shape[0].length / 2);
    this.y = 0;
  }
  rotate() {
    const rotated = rotate(this.shape);
    if (!collides(rotated, this.x, this.y)) {
      this.shape = rotated;
    }
  }
  move(dir) { // dir: -1 left, +1 right
    if (!collides(this.shape, this.x + dir, this.y)) {
      this.x += dir;
    }
  }
  drop() {
    if (!collides(this.shape, this.x, this.y + 1)) {
      this.y++;
      return true;
    }
    return false;
  }
}

let board = [];
function createBoard() {
  board = [];
  for(let r=0; r<ROWS; r++) {
    board.push(new Array(COLS).fill(0));
  }
}

function collides(shape, x, y) {
  for(let r=0; r < shape.length; r++) {
    for(let c=0; c < shape[r].length; c++) {
      if(shape[r][c]) {
        let nx = x + c;
        let ny = y + r;
        if(nx < 0 || nx >= COLS || ny >= ROWS || (ny >= 0 && board[ny][nx])) {
          return true;
        }
      }
    }
  }
  return false;
}

function placePiece() {
  for(let r=0; r < current.shape.length; r++) {
    for(let c=0; c < current.shape[r].length; c++) {
      if(current.shape[r][c]) {
        let nx = current.x + c;
        let ny = current.y + r;
        if(ny >= 0) board[ny][nx] = current.shape[r][c];
      }
    }
  }
}

function clearLines() {
  let lines = 0;
  for(let r=ROWS-1; r>=0; r--) {
    if(board[r].every(cell => cell !== 0)) {
      board.splice(r, 1);
      board.unshift(new Array(COLS).fill(0));
      lines++;
      r++; // check same row again after shifting
    }
  }
  if(lines > 0) {
    score += lines * 100;
    scoreDisplay.textContent = 'Score: ' + score;
  }
}

function drawBlock(x, y, colorIndex, context = ctx, size = BLOCK_SIZE) {
  context.fillStyle = COLORS[colorIndex];
  context.strokeStyle = '#000';
  context.lineWidth = 2;
  context.fillRect(x * size, y * size, size, size);
  context.strokeRect(x * size, y * size, size, size);
}

function drawBoard() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for(let r=0; r < ROWS; r++) {
    for(let c=0; c < COLS; c++) {
      if(board[r][c]) {
        drawBlock(c, r, board[r][c]);
      }
    }
  }
}

function drawPiece(piece, context = ctx, offsetX=0, offsetY=0, size = BLOCK_SIZE) {
  for(let r=0; r < piece.shape.length; r++) {
    for(let c=0; c < piece.shape[r].length; c++) {
      if(piece.shape[r][c]) {
        context.fillStyle = COLORS[piece.shape[r][c]];
        context.strokeStyle = '#000';
        context.lineWidth = 2;
        context.fillRect((piece.x + c + offsetX) * size, (piece.y + r + offsetY) * size, size, size);
        context.strokeRect((piece.x + c + offsetX) * size, (piece.y + r + offsetY) * size, size, size);
      }
    }
  }
}

function drawUpcoming(piece, ctx) {
  ctx.clearRect(0, 0, 100, 100);
  const size = 20;
  // Center shape in canvas
  let shape = piece.shape;
  let paddingX = Math.floor((5 - shape[0].length) / 2);
  let paddingY = Math.floor((5 - shape.length) / 2);
  for(let r=0; r < shape.length; r++) {
    for(let c=0; c < shape[r].length; c++) {
      if(shape[r][c]) {
        ctx.fillStyle = COLORS[shape[r][c]];
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 1;
        ctx.fillRect((c + paddingX) * size, (r + paddingY) * size, size, size);
        ctx.strokeRect((c + paddingX) * size, (r + paddingY) * size, size, size);
      }
    }
  }
}

// Game variables
let current;
let nextPieces = [];
let score = 0;
let dropCounter = 0;
let dropInterval = 800;
let lastTime = 0;

function createPiece() {
  const type = Math.floor(Math.random() * (SHAPES.length - 1)) + 1;
  return new Piece(type);
}

function spawnPiece() {
  if(nextPieces.length < 3) {
    for(let i = nextPieces.length; i < 3; i++) {
      nextPieces.push(createPiece());
    }
  }
  current = nextPieces.shift();
  nextPieces.push(createPiece());
}

function updateScore() {
  scoreDisplay.textContent = 'Score: ' + score;
}

function gameOver() {
  alert('Game Over! Your score: ' + score);
  createBoard();
  score = 0;
  updateScore();
  spawnPiece();
}

function update(time = 0) {
  const deltaTime = time - lastTime;
  lastTime = time;
  dropCounter += deltaTime;
  if(dropCounter > dropInterval) {
    dropCounter = 0;
    if(!current.drop()) {
      placePiece();
      clearLines();
      spawnPiece();
      if(collides(current.shape, current.x, current.y)) {
        gameOver();
      }
    }
  }

  drawBoard();
  drawPiece(current);

  // Draw upcoming blocks
  for(let i=0; i < 3; i++) {
    drawUpcoming(nextPieces[i], nextCanvases[i]);
  }

  requestAnimationFrame(update);
}

createBoard();
spawnPiece();
updateScore();
update();

// Keyboard controls
document.addEventListener('keydown', e => {
  if(e.repeat) return;
  switch(e.key) {
    case 'ArrowLeft':
      current.move(-1);
      break;
    case 'ArrowRight':
      current.move(1);
      break;
    case 'ArrowUp':
      current.rotate();
      break;
    case 'ArrowDown':
      if(!current.drop()) {
        placePiece();
        clearLines();
        spawnPiece();
        if(collides(current.shape, current.x, current.y)) {
          gameOver();
        }
      }
      break;
    case ' ':
      // Hard drop
      while(current.drop()) {}
      placePiece();
      clearLines();
      spawnPiece();
      if(collides(current.shape, current.x, current.y)) {
        gameOver();
      }
      break;
  }
});

// Mobile controls
document.getElementById('btn-left').addEventListener('touchstart', () => current.move(-1));
document.getElementById('btn-right').addEventListener('touchstart', () => current.move(1));
document.getElementById('btn-rotate').addEventListener('touchstart', () => current.rotate());
document.getElementById('btn-down').addEventListener('touchstart', () => {
  if(!current.drop()) {
    placePiece();
    clearLines();
    spawnPiece();
    if(collides(current.shape, current.x, current.y)) {
      gameOver();
    }
  }
});
document.getElementById('btn-drop').addEventListener('touchstart', () => {
  while(current.drop()) {}
  placePiece();
  clearLines();
  spawnPiece();
  if(collides(current.shape, current.x, current.y)) {
    gameOver();
  }
});

// Back button functionality
backButton.addEventListener('click', () => {
  history.back();
});

// Show or hide mobile controls depending on screen width
function checkMobileControls() {
  if(window.innerWidth <= 1024) {
    mobileControls.style.display = 'flex';
  } else {
    mobileControls.style.display = 'none';
  }
}

// Initial check
checkMobileControls();
// On resize
window.addEventListener('resize', checkMobileControls);
