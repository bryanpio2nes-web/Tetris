// Recolhe e reabre os atalhos do menu lateral.
const sidebarToggle = document.getElementById('sidebarToggle');

sidebarToggle?.addEventListener('click', () => {
  const expanded = sidebarToggle.getAttribute('aria-expanded') === 'true';
  document.body.classList.toggle('sidebar-collapsed', expanded);
  sidebarToggle.setAttribute('aria-expanded', String(!expanded));
  const label = expanded ? 'Expandir menu lateral' : 'Recolher menu lateral';
  sidebarToggle.setAttribute('aria-label', label);
  sidebarToggle.title = label;
});
