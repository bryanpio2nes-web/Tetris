(() => {
  // Reúne os elementos da janela de conta e controla sua abertura.
  const $ = id => document.getElementById(id);
  const dialog = $('accountDialog');

  // Abre a janela quando a pessoa seleciona o ícone de perfil.
  $('profileButton')?.addEventListener('click', () => {
    if (!dialog.open) dialog.showModal();
  });

  if (location.hash === '#conta' && dialog && !dialog.open) dialog.showModal();

  // Alterna entre entrar e criar conta e atualiza os estados acessíveis das abas.
  const showView = view => {
    $('loginPanel').hidden = view !== 'login';
    $('registerPanel').hidden = view !== 'register';
    $('loginTab').setAttribute('aria-selected', String(view === 'login'));
    $('registerTab').setAttribute('aria-selected', String(view === 'register'));
    $('authMessage').textContent = '';
  };
  $('loginTab')?.addEventListener('click', () => showView('login'));
  $('registerTab')?.addEventListener('click', () => showView('register'));

  // Explica como usar a conta quando o Firebase ainda não foi iniciado.
  ['loginForm', 'registerForm'].forEach(id => $(id)?.addEventListener('submit', event => {
    if (window.JPPPDReady) return;
    event.preventDefault();
    $('authMessage').textContent = 'Abra o projeto pelo servidor local ou pelo site publicado para usar contas.';
  }));

  // Mostra ou oculta a senha sem depender da conexão com o Firebase.
  document.addEventListener('click', event => {
    const button = event.target.closest('[data-password-toggle]');
    if (!button) return;
    const input = document.getElementById(button.dataset.passwordToggle);
    if (!input) return;
    const showing = input.type === 'password';
    input.type = showing ? 'text' : 'password';
    button.textContent = showing ? 'Ocultar' : 'Mostrar';
    button.setAttribute('aria-label', `${showing ? 'Ocultar' : 'Mostrar'} senha`);
    button.setAttribute('aria-pressed', String(showing));
  });
})();
