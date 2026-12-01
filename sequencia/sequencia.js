// Reúne os botões, sons e textos usados pelo jogo.
const pads = [...document.querySelectorAll('.sequence-pad')];
const padSounds = ['sequence-red', 'sequence-green', 'sequence-blue', 'sequence-yellow'];
const status = document.getElementById('sequenceStatus');
const roundLabel = document.getElementById('sequenceRound');
const bestLabel = document.getElementById('sequenceBest');
const startButton = document.getElementById('sequenceStart');
const pauseButton = document.getElementById('pauseButton');
const intro = document.getElementById('sequenceIntro');
const introStartButton = document.getElementById('sequenceIntroStart');
// Guarda a sequência atual, a rodada e o estado de entrada da pessoa.
let pattern = [];
let inputIndex = 0;
let acceptingInput = false;
let round = 0;
let playbackToken = 0;
let gameStarted = false;
let gamePaused = false;
let statusBeforePause = '';
const activeWaits = new Set();
let best = Number(localStorage.getItem('jpppd-sequence-best')) || 0;
bestLabel.textContent = `Maior pontuação: ${best}`;

// Esperas que param e continuam junto com a partida.
function scheduleWait(waiter) {
  if (gamePaused || !activeWaits.has(waiter)) return;
  waiter.started = Date.now();
  waiter.timer = setTimeout(() => {
    activeWaits.delete(waiter);
    waiter.resolve();
  }, waiter.remaining);
}

function wait(ms) {
  return new Promise(resolve => {
    const waiter = { resolve, remaining: ms, started: 0, timer: null };
    activeWaits.add(waiter);
    scheduleWait(waiter);
  });
}

function clearWaits() {
  activeWaits.forEach(waiter => {
    clearTimeout(waiter.timer);
    activeWaits.delete(waiter);
    waiter.resolve();
  });
}

function updatePauseButton() {
  pauseButton.hidden = !gameStarted;
  pauseButton.textContent = gamePaused ? '▶ Continuar' : '⏸ Pausar';
  pauseButton.setAttribute('aria-label', gamePaused ? 'Continuar partida' : 'Pausar partida');
  pauseButton.setAttribute('aria-pressed', String(gamePaused));
}

// Acende um botão por um tempo e toca os sons correspondentes.
async function lightPad(index, duration = 380) {
  window.JPPPDPlaySound?.('sequence-beat');
  window.JPPPDPlaySound?.(padSounds[index]);
  pads[index].classList.add('lit');
  await wait(duration);
  pads[index].classList.remove('lit');
}

// Mostra a sequência atual e só depois permite que a pessoa responda.
async function playPattern(token) {
  acceptingInput = false;
  status.textContent = 'Memorize as cores…';
  await wait(500);
  const noteDuration = Math.max(220, 360 - (round - 1) * 8);
  const rhythmGap = Math.max(100, 160 - (round - 1) * 4);
  for (const pad of pattern) {
    if (token !== playbackToken) return;
    await lightPad(pad, noteDuration);
    await wait(rhythmGap);
  }
  if (token !== playbackToken) return;
  inputIndex = 0;
  acceptingInput = true;
  status.textContent = 'Sua vez: repita a ordem.';
}

// Finaliza a partida, atualiza o recorde local e tenta enviar os pontos.
function endGame() {
  acceptingInput = false;
  gameStarted = false;
  gamePaused = false;
  updatePauseButton();
  playbackToken++;
  window.JPPPDPlaySound?.('sequence-wrong');
  const score = Math.max(0, (round - 1) * 100);
  if (score > best) {
    best = score;
    localStorage.setItem('jpppd-sequence-best', String(best));
    bestLabel.textContent = `Maior pontuação: ${best}`;
  }
  status.textContent = `Fim de jogo. Fase ${round}: ${score} pontos.`;
  startButton.textContent = 'Tentar novamente';
  if (score > 0 && window.JPPPDSubmitScore) window.JPPPDSubmitScore('sequence', score);
}

// Acrescenta um novo sinal e inicia a próxima rodada.
async function nextRound() {
  round++;
  roundLabel.textContent = `Fase: ${round}`;
  pattern.push(Math.floor(Math.random() * pads.length));
  await playPattern(playbackToken);
}

// Limpa o estado da partida e começa uma sequência nova.
function startGame() {
  window.JPPPDPlaySound?.('sequence-start');
  playbackToken++;
  clearWaits();
  gameStarted = true;
  gamePaused = false;
  pads.forEach(pad => { pad.disabled = false; });
  updatePauseButton();
  pattern = [];
  round = 0;
  inputIndex = 0;
  acceptingInput = false;
  startButton.textContent = 'Reiniciar';
  startButton.hidden = false;
  intro.hidden = true;
  nextRound();
}

// Compara cada botão pressionado com o próximo sinal esperado.
pads.forEach((button, index) => button.addEventListener('click', async () => {
  if (gamePaused || !acceptingInput) return;
  acceptingInput = false;
  await lightPad(index, 180);
  if (pattern[inputIndex] !== index) {
    endGame();
    return;
  }
  inputIndex++;
  if (inputIndex === pattern.length) {
    window.JPPPDPlaySound?.('sequence-correct');
    status.textContent = 'Boa! Próxima fase…';
    const token = playbackToken;
    await wait(550);
    if (token !== playbackToken) return;
    nextRound();
  } else {
    acceptingInput = true;
  }
}));

introStartButton.addEventListener('click', startGame);
startButton.addEventListener('click', startGame);
pauseButton.addEventListener('click', () => {
  if (!gameStarted) return;
  gamePaused = !gamePaused;
  if (gamePaused) {
    statusBeforePause = status.textContent;
    activeWaits.forEach(waiter => {
      clearTimeout(waiter.timer);
      waiter.remaining = Math.max(0, waiter.remaining - (Date.now() - waiter.started));
      waiter.timer = null;
    });
    pads.forEach(pad => { pad.disabled = true; });
    status.textContent = 'Pausa.';
  } else {
    pads.forEach(pad => { pad.disabled = false; });
    activeWaits.forEach(scheduleWait);
    status.textContent = statusBeforePause;
  }
  updatePauseButton();
});
