const body = document.body;
// Restaura as preferências salvas para tema, texto e cores.
const themeButton = document.querySelector('.theme-button');
if (localStorage.getItem('theme') === 'dark') body.classList.add('dark-theme');
if (location.hash === '#conta') document.getElementById('accountDialog')?.showModal();

// Mantém o rótulo do botão de tema sincronizado com o tema atual.
function updateThemeButton() {
  if (!themeButton) return;
  const dark = body.classList.contains('dark-theme');
  themeButton.textContent = dark ? '☀' : '☾';
  themeButton.setAttribute('aria-label', dark ? 'Ativar modo diurno' : 'Ativar modo noturno');
}
updateThemeButton();
themeButton?.addEventListener('click', () => {
  body.classList.toggle('dark-theme');
  localStorage.setItem('theme', body.classList.contains('dark-theme') ? 'dark' : 'light');
  updateThemeButton();
});

// Cria controles de acessibilidade nas páginas que não têm uma barra própria.
let toolbar = document.querySelector('.home-header-actions');
if (!toolbar) {
  toolbar = document.createElement('div');
  toolbar.className = 'access-toolbar';
  toolbar.innerHTML = '<button id="fontDown" type="button" aria-label="Diminuir tamanho das letras">A−</button><button id="fontUp" type="button" aria-label="Aumentar tamanho das letras">A+</button><button id="colorblindToggle" type="button" aria-pressed="false">Daltonismo</button>';
  body.prepend(toolbar);
}

// Aplica e salva o tamanho de texto escolhido pela pessoa.
let fontScale = Number(localStorage.getItem('fontScale')) || 1;
fontScale = Math.max(.85, Math.min(2, fontScale));
document.documentElement.style.fontSize = `${16 * fontScale}px`;

document.getElementById('fontDown')?.addEventListener('click', () => {
  fontScale = Math.max(.85, Math.round((fontScale - .1) * 10) / 10);
  document.documentElement.style.fontSize = `${16 * fontScale}px`;
  localStorage.setItem('fontScale', fontScale);
});
document.getElementById('fontUp')?.addEventListener('click', () => {
  fontScale = Math.min(2, Math.round((fontScale + .1) * 10) / 10);
  document.documentElement.style.fontSize = `${16 * fontScale}px`;
  localStorage.setItem('fontScale', fontScale);
});

// Reúne três paletas adaptadas e mantém as cores originais como estado final do ciclo.
const colorblindButton = document.getElementById('colorblindToggle');
const colorModes = {
  normal: { label: 'Cores normais', styles: {}, pieces: {} },
  protanopia: {
    label: 'Protanopia',
    styles: {
      '--pad-red': '#d55e00', '--pad-green': '#009e73', '--pad-blue': '#0072b2', '--pad-yellow': '#f0e442',
      '--memory-star': '#f0e442', '--memory-square': '#0072b2', '--memory-circle': '#d55e00', '--memory-triangle': '#009e73', '--memory-check': '#56b4e9',
      '--memory-diamond': '#e69f00', '--memory-moon': '#cc79a7', '--memory-hexagon': '#56b4e9', '--memory-plus': '#999999',
      '--piece-i': '#56b4e9', '--piece-j': '#0072b2', '--piece-l': '#e69f00', '--piece-o': '#f0e442', '--piece-s': '#009e73', '--piece-z': '#cc79a7', '--piece-t': '#882255',
      '--tile-tetris-bg': '#0072b2', '--tile-tetris-border': '#004c78', '--tile-tetris-ink': '#003d60',
      '--tile-memory-bg': '#009e73', '--tile-memory-border': '#00684d', '--tile-memory-ink': '#00583f',
      '--tile-sequence-bg': '#d55e00', '--tile-sequence-border': '#8e3e00', '--tile-sequence-ink': '#5b2600',
    },
    pieces: makePiecePalette([
      ['#00d9ff', '#007f99', '#56b4e9', '#2874a0'], ['#2962ff', '#123b9e', '#0072b2', '#004c78'],
      ['#ff8a00', '#a84f00', '#e69f00', '#9b6b00'], ['#ffd600', '#917400', '#f0e442', '#998d00'],
      ['#00d084', '#007a4d', '#009e73', '#00684d'], ['#ff3b5c', '#a51e38', '#cc79a7', '#87496b'],
      ['#b24bff', '#6921a8', '#882255', '#4f1231'],
    ]),
  },
  deuteranopia: {
    label: 'Deuteranopia',
    styles: {
      '--pad-red': '#0072b2', '--pad-green': '#e69f00', '--pad-blue': '#56b4e9', '--pad-yellow': '#f0e442',
      '--memory-star': '#e69f00', '--memory-square': '#56b4e9', '--memory-circle': '#cc79a7', '--memory-triangle': '#009e73', '--memory-check': '#0072b2',
      '--memory-diamond': '#f0e442', '--memory-moon': '#b5628b', '--memory-hexagon': '#0072b2', '--memory-plus': '#d55e00',
      '--piece-i': '#56b4e9', '--piece-j': '#0072b2', '--piece-l': '#d55e00', '--piece-o': '#f0e442', '--piece-s': '#009e73', '--piece-z': '#cc79a7', '--piece-t': '#e69f00',
      '--tile-tetris-bg': '#56b4e9', '--tile-tetris-border': '#2874a0', '--tile-tetris-ink': '#12364a',
      '--tile-memory-bg': '#009e73', '--tile-memory-border': '#00684d', '--tile-memory-ink': '#00412f',
      '--tile-sequence-bg': '#cc79a7', '--tile-sequence-border': '#87496b', '--tile-sequence-ink': '#4f1231',
    },
    pieces: makePiecePalette([
      ['#00d9ff', '#007f99', '#56b4e9', '#2874a0'], ['#2962ff', '#123b9e', '#0072b2', '#004c78'],
      ['#ff8a00', '#a84f00', '#d55e00', '#8e3e00'], ['#ffd600', '#917400', '#f0e442', '#998d00'],
      ['#00d084', '#007a4d', '#009e73', '#00684d'], ['#ff3b5c', '#a51e38', '#cc79a7', '#87496b'],
      ['#b24bff', '#6921a8', '#e69f00', '#9b6b00'],
    ]),
  },
  tritanopia: {
    label: 'Tritanopia',
    styles: {
      '--pad-red': '#cc79a7', '--pad-green': '#009e73', '--pad-blue': '#e69f00', '--pad-yellow': '#f0e442',
      '--memory-star': '#e69f00', '--memory-square': '#cc79a7', '--memory-circle': '#d55e00', '--memory-triangle': '#009e73', '--memory-check': '#cc79a7',
      '--memory-diamond': '#f0e442', '--memory-moon': '#b5628b', '--memory-hexagon': '#0072b2', '--memory-plus': '#56b4e9',
      '--piece-i': '#009e73', '--piece-j': '#cc79a7', '--piece-l': '#d55e00', '--piece-o': '#f0e442', '--piece-s': '#56b4e9', '--piece-z': '#e69f00', '--piece-t': '#0072b2',
      '--tile-tetris-bg': '#cc79a7', '--tile-tetris-border': '#87496b', '--tile-tetris-ink': '#4f1231',
      '--tile-memory-bg': '#009e73', '--tile-memory-border': '#00684d', '--tile-memory-ink': '#00412f',
      '--tile-sequence-bg': '#e69f00', '--tile-sequence-border': '#9b6b00', '--tile-sequence-ink': '#5c3f00',
    },
    pieces: makePiecePalette([
      ['#00d9ff', '#007f99', '#009e73', '#00684d'], ['#2962ff', '#123b9e', '#cc79a7', '#87496b'],
      ['#ff8a00', '#a84f00', '#d55e00', '#8e3e00'], ['#ffd600', '#917400', '#f0e442', '#998d00'],
      ['#00d084', '#007a4d', '#56b4e9', '#2874a0'], ['#ff3b5c', '#a51e38', '#e69f00', '#9b6b00'],
      ['#b24bff', '#6921a8', '#0072b2', '#004c78'],
    ]),
  },
};
const colorModeOrder = ['normal', 'protanopia', 'deuteranopia', 'tritanopia'];
const colorModeFromUrl = new URLSearchParams(location.search).get('colorMode');
let colorMode = colorModes[colorModeFromUrl] ? colorModeFromUrl : localStorage.getItem('colorMode');
if (!colorModes[colorMode]) colorMode = localStorage.getItem('colorblind') === 'true' ? 'protanopia' : 'normal';

function makePiecePalette(entries) {
  return Object.fromEntries(entries.flatMap(([base, oldShade, newBase, newShade]) => [[base, newBase], [oldShade, newShade]]));
}

// Leva a paleta escolhida junto com os links entre páginas do próprio site.
function syncColorModeLinks() {
  document.querySelectorAll('a[href]').forEach(link => {
    const destination = new URL(link.href, location.href);
    if (destination.protocol !== location.protocol || (location.protocol !== 'file:' && destination.origin !== location.origin)) return;
    destination.searchParams.set('colorMode', colorMode);
    link.href = destination.href;
  });
}

// Aplica a paleta ao site e guarda o modo escolhido entre páginas e visitas.
function applyColorMode(save = false) {
  const mode = colorModes[colorMode];
  body.dataset.colorMode = colorMode;
  body.classList.toggle('colorblind-mode', colorMode !== 'normal');
  for (const key of Object.keys(colorModes.protanopia.styles)) body.style.removeProperty(key);
  Object.entries(mode.styles).forEach(([key, value]) => body.style.setProperty(key, value));
  window.dispatchEvent(new Event('j3pd-color-mode-change'));
  syncColorModeLinks();
  if (save) {
    localStorage.setItem('colorMode', colorMode);
    localStorage.setItem('colorblind', String(colorMode !== 'normal'));
  }
}

function updateColorblindButton() {
  if (!colorblindButton) return;
  const modeIndex = colorModeOrder.indexOf(colorMode);
  const currentLabel = colorModes[colorMode].label;
  const nextLabel = colorModes[colorModeOrder[(modeIndex + 1) % colorModeOrder.length]].label;
  const active = colorMode !== 'normal';
  colorblindButton.textContent = active ? currentLabel : 'Daltonismo';
  colorblindButton.setAttribute('aria-pressed', String(active));
  colorblindButton.setAttribute('aria-label', `Modo atual: ${currentLabel}. Próximo modo: ${nextLabel}.`);
  colorblindButton.title = `Modo atual: ${currentLabel}. Clique para alternar para ${nextLabel}.`;
}
applyColorMode();
updateColorblindButton();
colorblindButton?.addEventListener('click', () => {
  const nextIndex = (colorModeOrder.indexOf(colorMode) + 1) % colorModeOrder.length;
  colorMode = colorModeOrder[nextIndex];
  applyColorMode(true);
  updateColorblindButton();
});

// Remapeia blocos do Tetris conforme o modo de cores selecionado.
window.JPPPDColorblindColor = color => colorModes[colorMode].pieces[color.toLowerCase()] || color;
