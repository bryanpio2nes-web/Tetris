(() => {
  const $ = id => document.getElementById(id);
  const status = $('adminStatus');
  const accountList = $('accountList');
  const moderationPanel = $('moderationPanel');
  const prohibitedTermsList = $('prohibitedTermsList');

  // Mostra mensagens gerais de acesso na página administrativa.
  function showStatus(text) {
    status.textContent = text;
  }

  // Mostra a lista fixa de termos só depois de confirmar o papel de admin.
  function showProhibitedTerms() {
    const terms = window.J3PDProhibitedTerms || [];
    prohibitedTermsList.replaceChildren();
    terms.forEach(term => {
      const item = document.createElement('li');
      item.textContent = term;
      prohibitedTermsList.append(item);
    });
    moderationPanel.hidden = false;
  }

  // Carrega a lista de nomes depois de confirmar o papel de admin.
  async function loadAccounts(db, firestoreSdk) {
    const listStatus = $('accountsStatus');
    try {
      const { collection, getDocs, limit, orderBy, query } = firestoreSdk;
      const accounts = await getDocs(query(collection(db, 'accountDirectory'), orderBy('username'), limit(100)));
      accountList.replaceChildren();
      if (accounts.empty) {
        listStatus.textContent = 'Ainda não há contas cadastradas.';
        return;
      }
      listStatus.textContent = 'Contas cadastradas';
      accounts.forEach(account => {
        const row = document.createElement('li');
        row.textContent = account.data().username || 'Sem nome de jogador';
        accountList.append(row);
      });
    } catch (error) {
      console.error('Não foi possível carregar as contas.', error);
      listStatus.textContent = 'Não foi possível carregar as contas.';
    }
  }

  // Só consulta os dados quando a conta tem e-mail confirmado e papel admin.
  function connectFirebase() {
    if (!window.JPPPDReady) {
      showStatus('Para consultar os dados, abra o site por um servidor web.');
      return;
    }
    window.JPPPDReady.then(client => {
      if (!client?.configured || !client.db) {
        showStatus('Não foi possível conectar ao Firebase.');
        return;
      }
      const { auth, authSdk, db, firestoreSdk } = client;
      authSdk.onAuthStateChanged(auth, async user => {
        accountList.replaceChildren();
        moderationPanel.hidden = true;
        prohibitedTermsList.replaceChildren();
        if (!user || !user.emailVerified) {
          showStatus('Entre com uma conta administradora confirmada.');
          return;
        }
        try {
          const token = await authSdk.getIdTokenResult(user);
          if (token.claims.admin !== true) {
            showStatus('Sua conta não tem permissão para ver esta área.');
            return;
          }
          showStatus('Acesso administrativo confirmado.');
          showProhibitedTerms();
          await loadAccounts(db, firestoreSdk);
        } catch (error) {
          console.error('Não foi possível verificar o acesso administrativo.', error);
          showStatus('Não foi possível verificar o acesso administrativo.');
        }
      });
    }).catch(error => {
      console.error('Não foi possível iniciar o Firebase.', error);
      showStatus('Não foi possível conectar ao Firebase.');
    });
  }

  // Aguarda os módulos normais do Firebase sem bloquear os controles da página.
  if (document.readyState === 'complete') connectFirebase();
  else window.addEventListener('load', connectFirebase, { once: true });
})();
