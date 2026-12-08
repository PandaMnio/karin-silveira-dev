export function menu(container, button, links) {
  const wide = matchMedia('(min-width: 56rem)');
  const toggle = (open) => {
    container.classList.toggle('is-open', open);
    button.setAttribute('aria-expanded', open);
  };
  const isOpen = () => container.classList.contains('is-open');

  toggle(false);
  button.addEventListener('click', () => toggle(!isOpen()));
  links.addEventListener('click', (event) => { if (event.target.closest('a')) toggle(false); });
  container.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && isOpen()) {
      toggle(false);
      button.focus();
    }
  });
  document.addEventListener('pointerdown', (event) => { if (!container.contains(event.target)) toggle(false); });
  container.addEventListener('focusout', (event) => { if (event.relatedTarget && !container.contains(event.relatedTarget)) toggle(false); });
  wide.addEventListener('change', () => toggle(false));
}

const header = document.querySelector('.site-header');
const nav = header?.querySelector('nav');

if (nav) {
  const button = document.createElement('button');
  const icon = document.createElement('span');

  nav.id ||= 'menu-principal';
  button.type = 'button';
  button.className = 'menu-toggle';
  button.setAttribute('aria-controls', nav.id);
  icon.className = 'menu-icon';
  icon.setAttribute('aria-hidden', 'true');
  button.append('Menu', icon);
  nav.before(button);
  header.classList.add('has-menu');
  menu(header, button, nav);
}
