import { firebaseConfig, firebaseConfigured } from './firebase-config.js';

// Usa os módulos oficiais do Firebase carregados sob demanda.
const sdk = 'https://www.gstatic.com/firebasejs/13.4.0/';

window.JPPPDReady = (async () => {
  // Interrompe a configuração se os dados públicos do app não estiverem preenchidos.
  if (!firebaseConfigured) {
    window.JPPPD = { configured: false };
    return window.JPPPD;
  }
  try {
    // Inicializa o app e o serviço de autenticação.
    const [appSdk, authSdk] = await Promise.all([
      import(`${sdk}firebase-app.js`),
      import(`${sdk}firebase-auth.js`),
    ]);
    const app = appSdk.initializeApp(firebaseConfig);
    const auth = authSdk.getAuth(app);
    const client = window.JPPPD = { configured: true, auth, authSdk };

    // Carrega banco e funções separadamente para manter o login disponível sem o ranking.
    try {
      const [firestoreSdk, functionsSdk] = await Promise.all([
        import(`${sdk}firebase-firestore.js`),
        import(`${sdk}firebase-functions.js`),
      ]);
      const db = firestoreSdk.getFirestore(app);
      const functions = functionsSdk.getFunctions(app, 'southamerica-east1');
      Object.assign(client, {
        db, firestoreSdk,
        // Mantém uma lista privada de nomes para a página administrativa.
        saveAccountProfile: username => {
          const user = auth.currentUser;
          if (!user) throw new Error('Entre na sua conta para salvar o perfil.');
          return firestoreSdk.setDoc(
            firestoreSdk.doc(db, 'accountDirectory', user.uid),
            { uid: user.uid, username: String(username).trim(), updatedAt: firestoreSdk.serverTimestamp() },
          );
        },
        submitScore: async (game, score) => {
          if (!auth.currentUser) throw new Error('Entre em uma conta verificada para salvar seus pontos.');
          await auth.currentUser.getIdToken(true);
          return functionsSdk.httpsCallable(functions, 'submitScore')({ game, score });
        },
        claimUsername: username => functionsSdk.httpsCallable(functions, 'claimUsername')({ username }),
        deleteAccount: () => functionsSdk.httpsCallable(functions, 'deleteOwnAccount')({}),
      });
    } catch (error) {
      console.warn('O login funciona; os recursos do ranking ainda não estão disponíveis.', error);
    }
    return window.JPPPD;
  } catch (error) {
    window.JPPPD = { configured: false, error };
    console.error('Não foi possível iniciar o Firebase.', error);
    return window.JPPPD;
  }
})();

const LOCAL_RANKING_KEY = 'j3pd-local-ranking-v1';

// Identifica a conta atual ou este navegador para guardar recordes separados.
function localRankingPlayer() {
  const user = window.JPPPD?.auth?.currentUser;
  if (user) return { id: `user:${user.uid}`, username: user.displayName || 'Jogador' };

  let id = localStorage.getItem('j3pd-local-player-id');
  if (!id) {
    id = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    localStorage.setItem('j3pd-local-player-id', id);
  }
  return { id: `browser:${id}`, username: 'Você' };
}

// Salva a melhor pontuação da pessoa para o período semanal e o geral.
function saveLocalScore(game, value) {
  const score = Math.floor(Number(value));
  if (!['tetris', 'memory', 'sequence'].includes(game) || !Number.isSafeInteger(score) || score <= 0) return false;

  try {
    const data = JSON.parse(localStorage.getItem(LOCAL_RANKING_KEY) || '{}');
    const weekly = Array.isArray(data.weekly) ? data.weekly : [];
    const alltime = Array.isArray(data.alltime) ? data.alltime : [];
    const player = localRankingPlayer();
    const monday = new Date();
    monday.setUTCHours(0, 0, 0, 0);
    monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
    const weekKey = monday.toISOString().slice(0, 10);
    const savedAt = new Date().toISOString();

    function updateBest(entries, week = '') {
      const current = entries.find(entry => entry.game === game && entry.playerId === player.id && (!week || entry.weekKey === week));
      if (current) {
        current.score = Math.max(current.score, score);
        current.username = player.username;
        current.savedAt = savedAt;
      } else {
        entries.push({ game, playerId: player.id, username: player.username, score, savedAt, ...(week ? { weekKey: week } : {}) });
      }
    }

    updateBest(weekly, weekKey);
    updateBest(alltime);
    localStorage.setItem(LOCAL_RANKING_KEY, JSON.stringify({ weekly, alltime }));
    window.dispatchEvent(new Event('j3pd-local-ranking-updated'));
    return true;
  } catch (error) {
    console.warn('Não foi possível salvar a pontuação neste navegador.', error);
    return false;
  }
}

window.JPPPDSubmitScore = (game, score) => {
  // Mantém o placar local e avisa a interface do resultado.
  const status = document.getElementById('saveStatus');
  const sequenceStatus = document.getElementById('sequenceStatus');
  const saved = saveLocalScore(game, score);
  if (status) status.textContent = saved ? 'Pontuação salva neste navegador.' : 'Não foi possível salvar a pontuação neste navegador.';
  if (sequenceStatus) sequenceStatus.textContent += saved ? ' Pontuação salva neste navegador.' : ' Não foi possível salvar a pontuação.';
};
