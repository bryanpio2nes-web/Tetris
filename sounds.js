(() => {
  // Cada evento tem uma pequena sequência de notas: frequência, atraso, duração, timbre e volume.
  const patterns = {
    move: [[260, 0, .035, 'square', .012]],
    rotate: [[440, 0, .055, 'triangle', .025]],
    drop: [[170, 0, .13, 'triangle', .04]],
    lock: [[220, 0, .07, 'triangle', .025]],
    line: [[660, 0, .1, 'triangle', .035], [880, .07, .14, 'triangle', .035]],
    gameover: [[330, 0, .12, 'triangle', .03], [220, .12, .14, 'triangle', .03], [150, .27, .2, 'triangle', .03]],
    flip: [[520, 0, .055, 'triangle', .025]],
    match: [[660, 0, .09, 'triangle', .035], [880, .08, .12, 'triangle', .035]],
    miss: [[260, 0, .1, 'sine', .025]],
    win: [[523, 0, .12, 'triangle', .035], [659, .1, .12, 'triangle', .035], [784, .2, .12, 'triangle', .035], [1046, .3, .2, 'triangle', .035]],
    'sequence-red': [[262, 0, .22, 'sine', .04]],
    'sequence-green': [[330, 0, .22, 'sine', .04]],
    'sequence-blue': [[392, 0, .22, 'sine', .04]],
    'sequence-yellow': [[523, 0, .22, 'sine', .04]],
    'sequence-beat': [[92, 0, .16, 'sine', .045], [1450, .01, .035, 'triangle', .009]],
    'sequence-start': [[392, 0, .1, 'triangle', .025], [523, .1, .14, 'triangle', .03]],
    'sequence-correct': [[659, 0, .08, 'triangle', .03], [784, .08, .12, 'triangle', .03]],
    'sequence-wrong': [[220, 0, .16, 'triangle', .035], [185, .14, .2, 'triangle', .035]],
  };
  // Reutiliza o contexto de áudio e limita sons repetidos de movimento.
  let context;
  let lastMove = 0;
  let lastRotate = 0;

  // Toca o padrão pedido usando osciladores do navegador, sem arquivos de áudio externos.
  window.JPPPDPlaySound = name => {
    const notes = patterns[name];
    if (!notes) return;
    if (name === 'move' && performance.now() - lastMove < 65) return;
    if (name === 'rotate' && performance.now() - lastRotate < 100) return;
    if (name === 'move') lastMove = performance.now();
    if (name === 'rotate') lastRotate = performance.now();

    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    context ||= new AudioContext();
    if (context.state === 'suspended') context.resume();

    const now = context.currentTime;
    notes.forEach(([frequency, delay, duration, type, volume]) => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const start = now + delay;
      oscillator.type = type;
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(.0001, start);
      gain.gain.exponentialRampToValueAtTime(Math.min(volume * 8, .6), start + .01);
      gain.gain.exponentialRampToValueAtTime(.0001, start + duration);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(start);
      oscillator.stop(start + duration + .01);
    });
  };
})();
