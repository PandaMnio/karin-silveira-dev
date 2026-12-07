// Script clássico e síncrono no <head>: aplica o tema escolhido antes da primeira pintura.
// Sem escolha salva, sem armazenamento ou sem JS, vale o tema claro.
(() => {
  const KEY = 'karin-silveira-dev:tema';
  const COLORS = { light: '#f1eee2', dark: '#242522' };
  const root = document.documentElement;
  const meta = document.querySelector('meta[name="theme-color"]');

  const read = () => {
    try {
      return localStorage.getItem(KEY) === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  };

  const save = (theme) => {
    try {
      localStorage.setItem(KEY, theme);
    } catch {
      // Sem armazenamento, a escolha vale até a próxima navegação.
    }
  };

  let button;

  const apply = (theme) => {
    if (theme === 'dark') root.dataset.theme = 'dark';
    else delete root.dataset.theme;
    meta?.setAttribute('content', COLORS[theme]);
    button?.setAttribute('aria-pressed', theme === 'dark');
  };

  apply(read());

  addEventListener('storage', (event) => {
    if (event.key === KEY) apply(read());
  });

  // Ao voltar pelo histórico, a página restaurada pode trazer um tema anterior.
  addEventListener('pageshow', (event) => {
    if (event.persisted) apply(read());
  });

  document.addEventListener('DOMContentLoaded', () => {
    const header = document.querySelector('.site-header');
    if (!header) return;

    button = document.createElement('button');
    button.type = 'button';
    button.className = 'theme-toggle';
    button.title = 'Tema escuro';
    const icon = document.createElement('span');
    icon.className = 'theme-icon';
    icon.setAttribute('aria-hidden', 'true');
    const label = document.createElement('span');
    label.className = 'visually-hidden';
    label.textContent = 'Tema escuro';
    button.append(icon, label);
    button.setAttribute('aria-pressed', root.dataset.theme === 'dark');
    header.append(button);

    button.addEventListener('click', () => {
      const theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
      apply(theme);
      save(theme);
    });
  });
})();
