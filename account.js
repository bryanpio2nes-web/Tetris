const $ = id => document.getElementById(id);
// Guarda a janela e o texto de retorno usados pelos formulários de conta.
const dialog = $('accountDialog');
const authMessage = $('authMessage');
let accountView = 'login';

function message(text) {
  authMessage.textContent = text;
}

function openAccount() {
  if (!dialog.open) dialog.showModal();
}

function showAccountView(view) {
  accountView = view;
  $('loginPanel').hidden = view !== 'login';
  $('registerPanel').hidden = view !== 'register';
  $('loginTab').setAttribute('aria-selected', String(view === 'login'));
  $('registerTab').setAttribute('aria-selected', String(view === 'register'));
  message('');
}

// Liga os controles da janela e alterna entre cadastro e login.
$('profileButton').addEventListener('click', openAccount);
if (location.hash === '#conta') openAccount();
$('loginTab').addEventListener('click', () => showAccountView('login'));
$('registerTab').addEventListener('click', () => showAccountView('register'));

function errorMessage(error) {
  // Converte erros comuns do Firebase em mensagens compreensíveis.
  const messages = {
    'auth/invalid-credential': 'E-mail ou senha incorretos.',
    'auth/email-already-in-use': 'Este e-mail já possui uma conta. Tente entrar.',
    'auth/weak-password': 'Use 12 caracteres, uma letra maiúscula, um número e um caractere especial.',
    'auth/operation-not-allowed': 'O acesso por e-mail e senha ainda não está ativado no Firebase.',
    'auth/network-request-failed': 'Sem conexão com o Firebase. Confira sua internet e tente novamente.',
  };
  return messages[error.code] || error.message || 'Não foi possível concluir. Tente novamente.';
}

const firebase = await window.JPPPDReady;

// Mantém os formulários utilizáveis e explica quando o Firebase não está pronto.
if (!firebase?.configured) {
  message(firebase?.error ? 'Não foi possível conectar ao Firebase. Confira a conexão e tente novamente.' : 'O Firebase ainda não está configurado para criar contas.');
  $('registerForm').addEventListener('submit', event => {
    event.preventDefault();
    message(firebase?.error ? 'Não foi possível conectar ao Firebase. Confira a conexão e tente novamente.' : 'Configure o Firebase para criar sua conta.');
  });
  $('loginForm').addEventListener('submit', event => {
    event.preventDefault();
    message(firebase?.error ? 'Não foi possível conectar ao Firebase. Confira a conexão e tente novamente.' : 'Configure o Firebase para entrar.');
  });
  $('resetPassword').addEventListener('click', () => message('Configure o Firebase para recuperar sua senha.'));
} else {
  const { auth, authSdk } = firebase;

  // Valida os dados e cria uma conta que precisa confirmar o e-mail.
  $('registerForm').addEventListener('submit', async event => {
    event.preventDefault();
    const name = $('registerName').value.trim();
    const email = $('registerEmail').value.trim();
    const password = $('registerPassword').value;
    if (!/^[\p{L}\p{N}_-]{3,20}$/u.test(name)) {
      message('Use de 3 a 20 letras, números, _ ou - no nome de jogador.');
      return;
    }
    if (window.J3PDTextIsAllowed && !window.J3PDTextIsAllowed(name)) {
      message('Esse nome contém um termo que não pode ser usado.');
      return;
    }
    if (!/^(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9\s]).{12,128}$/.test(password)) {
      message('A senha precisa ter no mínimo 12 caracteres, uma letra maiúscula, um número e um caractere especial.');
      return;
    }
    const submit = event.submitter;
    if (submit) submit.disabled = true;
    message('Criando sua conta…');
    try {
      const credential = await authSdk.createUserWithEmailAndPassword(auth, email, password);
      await authSdk.updateProfile(credential.user, { displayName: name });
      await authSdk.sendEmailVerification(credential.user);
      await authSdk.signOut(auth);
      message('Conta criada! Confirme o link enviado ao seu e-mail e depois entre com ele.');
      event.target.reset();
      showAccountView('login');
      message('Conta criada! Confirme o link enviado ao seu e-mail e depois entre com ele.');
    } catch (error) {
      message(errorMessage(error));
    } finally {
      if (submit) submit.disabled = false;
    }
  });

  // Entra na conta, exige e-mail confirmado e tenta conectar o perfil ao ranking.
  $('loginForm').addEventListener('submit', async event => {
    event.preventDefault();
    const submit = event.submitter;
    if (submit) submit.disabled = true;
    message('Entrando…');
    try {
      const email = $('loginIdentifier').value.trim();
      const password = $('loginPassword').value;
      const credential = await authSdk.signInWithEmailAndPassword(auth, email, password);
      await authSdk.reload(credential.user);
      if (!credential.user.emailVerified) {
        await authSdk.sendEmailVerification(credential.user);
        await authSdk.signOut(auth);
        throw new Error('Confirme o link enviado ao seu e-mail antes de entrar. Enviamos outro link.');
      }
      await credential.user.getIdToken(true);
      let profileSaved = false;
      try {
        await firebase.claimUsername(credential.user.displayName || 'Jogador');
        profileSaved = true;
      } catch (error) {
        console.warn('Não foi possível salvar o perfil no Firestore.', error);
      }
      try {
        if (firebase.saveAccountProfile) {
          await firebase.saveAccountProfile(credential.user.displayName || 'Jogador');
          profileSaved = true;
        }
      } catch (error) {
        console.warn('Não foi possível atualizar a lista de contas.', error);
      }
      $('accountStatus').textContent = `Conectado como ${credential.user.displayName || credential.user.email}.`;
      message(profileSaved ? 'Login realizado. Conta sincronizada para a área administrativa.' : 'Login realizado. A conta ainda não foi sincronizada para a área administrativa.');
      dialog.close();
    } catch (error) {
      message(errorMessage(error));
    } finally {
      if (submit) submit.disabled = false;
    }
  });

  // Envia pelo Firebase um link para redefinir a senha.
  $('resetPassword').addEventListener('click', async () => {
    const identifier = $('loginIdentifier').value.trim();
    if (!identifier.includes('@')) return message('Digite seu e-mail no campo de login para receber o link.');
    try {
      await authSdk.sendPasswordResetEmail(auth, identifier);
      message('Link de redefinição enviado para seu e-mail.');
    } catch (error) {
      message(errorMessage(error));
    }
  });

  // Atualiza a janela de conta e mostra a área administrativa apenas para admins.
  $('signOut').addEventListener('click', async () => {
    if (!window.confirm('Tem certeza que quer sair da sua conta?')) return;
    try {
      await authSdk.signOut(auth);
    } catch (error) {
      message(errorMessage(error));
    }
  });

  // Abre e cancela a edição do nome que aparece no perfil e no ranking.
  $('editName').addEventListener('click', () => {
    const user = auth.currentUser;
    if (!user) return;
    $('newDisplayName').value = user.displayName || '';
    $('editNameForm').hidden = false;
    $('newDisplayName').focus();
  });
  $('cancelEditName').addEventListener('click', () => {
    $('editNameForm').reset();
    $('editNameForm').hidden = true;
    message('');
  });
  $('editNameForm').addEventListener('submit', async event => {
    event.preventDefault();
    const user = auth.currentUser;
    const name = $('newDisplayName').value.trim();
    const submit = event.submitter;
    if (!user) return message('Entre na sua conta para mudar o nome.');
    if (!/^[\p{L}\p{N}_-]{3,20}$/u.test(name)) {
      message('Use de 3 a 20 letras, números, _ ou - no nome.');
      return;
    }
    if (window.J3PDTextIsAllowed && !window.J3PDTextIsAllowed(name)) {
      message('Esse nome contém um termo que não pode ser usado.');
      return;
    }
    if (submit) submit.disabled = true;
    message('Salvando nome…');
    const oldName = user.displayName || 'Jogador';
    let syncedWithRanking = false;
    try {
      if (firebase.claimUsername) {
        try {
          await firebase.claimUsername(name);
          syncedWithRanking = true;
        } catch (error) {
          const serverUnavailable = ['functions/not-found', 'functions/unavailable', 'functions/internal', 'functions/unknown'];
          if (!serverUnavailable.includes(error.code)) throw error;
        }
      }
      try {
        await authSdk.updateProfile(user, { displayName: name });
      } catch (error) {
        if (syncedWithRanking && firebase.claimUsername) await firebase.claimUsername(oldName);
        throw error;
      }
      let directorySaved = false;
      try {
        if (firebase.saveAccountProfile) {
          await firebase.saveAccountProfile(name);
          directorySaved = true;
        }
      } catch (error) {
        console.warn('Não foi possível atualizar o nome na lista de contas.', error);
      }
      $('profileName').textContent = name;
      $('accountStatus').textContent = `Conectado como ${name}.`;
      $('editNameForm').hidden = true;
      $('editNameForm').reset();
      message(syncedWithRanking
        ? 'Nome atualizado e sincronizado com o ranking.'
        : directorySaved
          ? 'Nome atualizado e salvo na lista de contas.'
          : 'Nome atualizado no perfil. A lista de contas ainda não foi sincronizada.');
    } catch (error) {
      message(error.code === 'functions/already-exists'
        ? 'Esse nome já está sendo usado.'
        : errorMessage(error));
    } finally {
      if (submit) submit.disabled = false;
    }
  });

  // Confirma, revalida a senha e pede ao servidor para apagar a conta e seus dados.
  $('deleteAccount').addEventListener('click', async () => {
    const user = auth.currentUser;
    if (!user) return message('Entre na sua conta para excluí-la.');
    if (!window.confirm('Tem certeza? Você estará excluindo sua conta permanentemente, incluindo suas pontuações salvas.')) return;
    if (!firebase.deleteAccount) {
      message('A exclusão segura ainda não está disponível no Firebase. Nenhum dado foi apagado.');
      return;
    }

    const password = window.prompt('Para confirmar sua identidade, digite sua senha atual. Ela não será salva.');
    if (password === null) return;
    try {
      const credential = authSdk.EmailAuthProvider.credential(user.email, password);
      await authSdk.reauthenticateWithCredential(user, credential);
      await user.getIdToken(true);
      await firebase.deleteAccount();
      await authSdk.signOut(auth);
      dialog.close();
      message('Conta e dados excluídos permanentemente.');
    } catch (error) {
      const text = error.code === 'functions/not-found'
        ? 'A exclusão segura ainda não está publicada no Firebase. Nenhum dado foi apagado.'
        : error.code === 'auth/invalid-credential' || error.code === 'auth/wrong-password'
          ? 'A senha não confere. A conta continua ativa.'
          : error.code === 'functions/failed-precondition'
            ? 'Entre novamente na sua conta e tente excluir de novo.'
            : errorMessage(error);
      message(text);
    }
  });

  authSdk.onAuthStateChanged(auth, async user => {
    $('signOut').hidden = !user;
    $('profilePanel').hidden = !user;
    $('accountTabs').hidden = Boolean(user);
    $('loginPanel').hidden = Boolean(user) || accountView !== 'login';
    $('registerPanel').hidden = Boolean(user) || accountView !== 'register';
    const adminLinks = ['adminLink', 'sidebarAdminLink', 'homeAdminLink']
      .map(id => $(id))
      .filter(Boolean);
    adminLinks.forEach(link => { link.hidden = true; });
    if (!user) return;
    $('profileName').textContent = user.displayName || 'Jogador';
    $('newDisplayName').value = user.displayName || '';
    $('accountStatus').textContent = user.emailVerified
      ? `Conectado como ${user.displayName || user.email}.`
      : `Confirme o link enviado para ${user.email}.`;
    if (user.emailVerified) {
      if (firebase.saveAccountProfile) {
        try {
          await firebase.saveAccountProfile(user.displayName || 'Jogador');
        } catch (error) {
          console.warn('Não foi possível atualizar a lista de contas.', error);
        }
      }
      try {
        const token = await authSdk.getIdTokenResult(user);
        adminLinks.forEach(link => { link.hidden = token.claims.admin !== true; });
      } catch {
        adminLinks.forEach(link => { link.hidden = true; });
      }
    }
  });
}
