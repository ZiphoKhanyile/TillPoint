// /components/navbar.js
// Usage:
//   import { mountAppShell } from './components/navbar.js';
//   const content = await mountAppShell({ profile, pageTitle: 'Inventory', activeKey: 'inventory' });
//   content.innerHTML = '<div class="panel">...</div>';

import { signOut } from '../lib/supabase.js';

export function renderTopbar(profile, pageTitle) {
  const el = document.createElement('header');
  el.className = 'topbar';
  el.innerHTML = `
    <div class="topbar-title">${pageTitle}</div>
    <div class="topbar-user">
      <span>${profile.full_name}</span>
      <span class="user-role-badge">${profile.role}</span>
      <button class="btn-logout" type="button">Log out</button>
    </div>
  `;
  el.querySelector('.btn-logout').addEventListener('click', () => signOut());
  return el;
}

/**
 * Assembles the full app shell (sidebar + topbar + content mount point)
 * into document.body and returns the element to render page content into.
 * Call this once, right after requireAuth() resolves.
 */
export async function mountAppShell({ profile, pageTitle, activeKey }) {
  const { renderSidebar } = await import('./sidebar.js');

  const shell = document.createElement('div');
  shell.className = 'app-shell';

  const sidebar = renderSidebar(profile, activeKey);

  const main = document.createElement('div');
  main.className = 'app-main';

  const topbar = renderTopbar(profile, pageTitle);

  const content = document.createElement('main');
  content.className = 'app-content';
  content.id = 'app-content';

  main.appendChild(topbar);
  main.appendChild(content);
  shell.appendChild(sidebar);
  shell.appendChild(main);

  document.body.innerHTML = '';
  document.body.appendChild(shell);

  return content;
}
