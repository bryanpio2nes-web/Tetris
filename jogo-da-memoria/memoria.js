// Define as figuras usadas para formar os pares do jogo.
const symbols = [
  { shape: 'star', icon: '★', name: 'estrela' }, { shape: 'square', icon: '■', name: 'quadrado' },
  { shape: 'circle', icon: '●', name: 'círculo' }, { shape: 'triangle', icon: '▲', name: 'triângulo' },
  { shape: 'diamond', icon: '◆', name: 'losango' }, { shape: 'moon', icon: '☾', name: 'lua' },
  { shape: 'hexagon', icon: '⬢', name: 'hexágono' }, { shape: 'plus', icon: '✚', name: 'cruz' },
];
const boardElement = document.getElementById('memoryBoard');
const movesElement = document.getElementById('moves');
const timerElement = document.getElementById('timer');
const scoreElement = document.getElementById('memoryScore');
const statusElement = document.getElementById('memoryStatus');
const introElement = document.getElementById('memoryIntro');
const gameElement = document.getElementById('memoryGame');
const startButton = document.getElementById('memoryStart');
const pauseButton = document.getElementById('pauseButton');
// Guarda o estado atual do tabuleiro, do cronômetro e da partida.
let cards = [];
let flipped = [];
let moves = 0;
let matched = 0;
let seconds = 0;
let timer = null;
let locked = false;
let finished = false;
let gameStarted = false;
let gamePaused = false;
let clockStarted = false;
let mismatchTimer = null;
let mismatchDeadline = 0;
let mismatchRemaining = 700;
let pendingMismatch = null;

// Embaralha as cartas sem trocar a lista original.
function shuffle(items) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

// Formata o tempo e calcula a pontuação da partida.
function formatTime(value) {
  return `${Math.floor(value / 60)}:${String(value % 60).padStart(2, '0')}`;
}

function scoreNow() {
  return Math.max(0, 1000 - (moves * 28) - (seconds * 3));
}

// Atualiza na tela as tentativas, o tempo e os pontos atuais.
function refreshStats() {
  movesElement.textContent = `Tentativas: ${moves}`;
  timerElement.textContent = `Tempo: ${formatTime(seconds)}`;
  scoreElement.textContent = `Pontos: ${scoreNow()}`;
}

function updatePauseButton() {
  pauseButton.hidden = !gameStarted || finished;
  pauseButton.textContent = gamePaused ? '▶ Continuar' : '⏸ Pausar';
  pauseButton.setAttribute('aria-label', gamePaused ? 'Continuar partida' : 'Pausar partida');
  pauseButton.setAttribute('aria-pressed', String(gamePaused));
}

function startClock() {
  if (clockStarted && !timer && !gamePaused && !finished) {
    timer = setInterval(() => { seconds++; refreshStats(); }, 1000);
  }
}

function hideMismatchedCards() {
  if (!pendingMismatch) return;
  const { first, second } = pendingMismatch;
  first.button.textContent = '◆';
  second.button.textContent = '◆';
  first.button.className = 'memory-card';
  second.button.className = 'memory-card';
  first.button.setAttribute('aria-label', `Carta ${first.index + 1}, fechada`);
  second.button.setAttribute('aria-label', `Carta ${second.index + 1}, fechada`);
  pendingMismatch = null;
  mismatchRemaining = 700;
  mismatchTimer = null;
  locked = false;
}

function scheduleMismatchHide() {
  if (!pendingMismatch || gamePaused || finished) return;
  mismatchDeadline = Date.now() + mismatchRemaining;
  mismatchTimer = setTimeout(hideMismatchedCards, mismatchRemaining);
}

// Encerra a partida, mostra o resultado e tenta enviar a pontuação.
function finishGame() {
  finished = true;
  clearInterval(timer);
  clearTimeout(mismatchTimer);
  updatePauseButton();
  window.JPPPDPlaySound?.('win');
  statusElement.textContent = `Muito bem! Você terminou em ${moves} tentativas e ${formatTime(seconds)}. Recorde desta partida: ${scoreNow()} pontos.`;
  if (window.JPPPDSubmitScore) window.JPPPDSubmitScore('memory', scoreNow());
}

// Vira uma carta e verifica se ela combina com a outra carta aberta.
function reveal(index, button) {
  if (gamePaused || locked || finished || button.classList.contains('matched') || button.classList.contains('revealed')) return;
  if (!clockStarted) {
    clockStarted = true;
    startClock();
  }
  button.textContent = cards[index].icon;
  button.setAttribute('aria-label', `Carta ${index + 1}: ${cards[index].name}`);
  button.classList.add('revealed', `shape-${cards[index].shape}`);
  window.JPPPDPlaySound?.('flip');
  flipped.push({ index, button });
  if (flipped.length < 2) return;

  moves++;
  refreshStats();
  const [first, second] = flipped;
  flipped = [];
  if (cards[first.index].shape === cards[second.index].shape) {
    window.JPPPDPlaySound?.('match');
    first.button.classList.replace('revealed', 'matched');
    second.button.classList.replace('revealed', 'matched');
    matched += 2;
    if (matched === cards.length) finishGame();
    return;
  }
  window.JPPPDPlaySound?.('miss');
  locked = true;
  pendingMismatch = { first, second };
  mismatchRemaining = 700;
  scheduleMismatchHide();
}

// Reinicia os dados e cria um tabuleiro novo com as cartas embaralhadas.
function startGame() {
  clearInterval(timer);
  clearTimeout(mismatchTimer);
  timer = null;
  mismatchTimer = null;
  cards = shuffle([...symbols, ...symbols]);
  flipped = [];
  moves = 0;
  matched = 0;
  seconds = 0;
  locked = false;
  finished = false;
  gameStarted = true;
  gamePaused = false;
  clockStarted = false;
  pendingMismatch = null;
  mismatchRemaining = 700;
  updatePauseButton();
  statusElement.textContent = 'Vire duas cartas para encontrar um par.';
  refreshStats();
  boardElement.replaceChildren(...cards.map((_, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'memory-card';
    button.textContent = '◆';
    button.setAttribute('aria-label', `Carta ${index + 1}, fechada`);
    button.addEventListener('click', () => reveal(index, button));
    return button;
  }));
}

// Esconde as instruções e inicia o jogo quando a pessoa está pronta.
startButton.addEventListener('click', () => {
  introElement.hidden = true;
  gameElement.hidden = false;
  startGame();
});
document.getElementById('memoryRestart').addEventListener('click', startGame);
pauseButton.addEventListener('click', () => {
  if (!gameStarted || finished) return;
  gamePaused = !gamePaused;
  if (gamePaused) {
    clearInterval(timer);
    timer = null;
    clearTimeout(mismatchTimer);
    mismatchTimer = null;
    if (pendingMismatch) mismatchRemaining = Math.max(0, mismatchDeadline - Date.now());
    boardElement.querySelectorAll('button').forEach(button => { button.disabled = true; });
    statusElement.textContent = 'Jogo pausado.';
  } else {
    boardElement.querySelectorAll('button').forEach(button => { button.disabled = false; });
    startClock();
    scheduleMismatchHide();
    statusElement.textContent = 'Vire duas cartas para encontrar um par.';
  }
  updatePauseButton();
});
