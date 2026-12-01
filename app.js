// Mostra os recordes guardados neste navegador no painel de ranking.

// Usa a mesma semana iniciada na segunda-feira em UTC nos jogos.
function weekKey() {
  const date = new Date();
  const monday = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
  return monday.toISOString().slice(0, 10);
}

// Lê o placar local mesmo se o navegador ainda não tiver pontuações salvas.
function readLocalRanking() {
  try {
    return JSON.parse(localStorage.getItem('j3pd-local-ranking-v1')) || { weekly: [], alltime: [] };
  } catch {
    return { weekly: [], alltime: [] };
  }
}

// Atualiza a lista ao trocar jogo/período ou quando termina uma partida.
function loadRanking() {
  const list = document.getElementById('rankingList');
  const gameSelect = document.getElementById('rankingGame');
  const periodSelect = document.getElementById('rankingPeriod');
  const message = document.getElementById('rankingMessage');
  if (!list || !gameSelect || !periodSelect) return;

  const game = gameSelect.value;
  const period = periodSelect.value;
  const data = readLocalRanking();
  const entries = (period === 'weekly' ? data.weekly : data.alltime)
    .filter(entry => entry.game === game && (period !== 'weekly' || entry.weekKey === weekKey()))
    .sort((a, b) => b.score - a.score)
    .slice(0, period === 'weekly' ? 5 : 10);

  list.replaceChildren();
  if (!entries.length) {
    const empty = document.createElement('li');
    empty.textContent = 'Jogue para registrar a primeira pontuação.';
    list.append(empty);
  } else {
    entries.forEach(entry => {
      const row = document.createElement('li');
      row.textContent = `${entry.username}: ${Number(entry.score).toLocaleString('pt-BR')} pontos`;
      list.append(row);
    });
  }

  if (message) message.textContent = period === 'weekly'
    ? `Semana iniciada em ${weekKey()}.`
    : 'Maiores pontuações deste navegador.';
}

document.getElementById('rankingGame')?.addEventListener('change', loadRanking);
document.getElementById('rankingPeriod')?.addEventListener('change', loadRanking);
window.addEventListener('j3pd-local-ranking-updated', loadRanking);
loadRanking();
