// /components/sidebar.js
// Usage: import { renderSidebar } from './components/sidebar.js';
//        const el = renderSidebar(profile, 'inventory'); // 'inventory' = activeKey

const CASHIER_LINKS = [
  { href: 'pos.html', label: 'POS', key: 'pos' },
  { href: 'till.html', label: 'Till', key: 'till' },
];

const MANAGER_LINKS = [
  { section: 'Sell' },
  { href: 'pos.html', label: 'POS', key: 'pos' },
  { section: 'Stock' },
  { href: 'inventory.html', label: 'Inventory', key: 'inventory' },
  { href: 'purchases.html', label: 'Purchases', key: 'purchases' },
  { href: 'suppliers.html', label: 'Suppliers', key: 'suppliers' },
  { href: 'customers.html', label: 'Customers', key: 'customers' },
  { section: 'Money' },
  { href: 'expenses.html', label: 'Expenses', key: 'expenses' },
  { href: 'reports.html', label: 'Reports', key: 'reports' },
  { section: 'Admin' },
  { href: 'users.html', label: 'Users', key: 'users' },
  { href: 'settings.html', label: 'Settings', key: 'settings' },
  { href: 'migration.html', label: 'Opening Balances / Import', key: 'migration' },
];

export function renderSidebar(profile, activeKey) {
  const links = profile.role === 'manager' ? MANAGER_LINKS : CASHIER_LINKS;

  const items = links.map(item => {
    if (item.section) {
      return `<li class="nav-section-label">${item.section}</li>`;
    }
    const active = item.key === activeKey ? ' active' : '';
    return `<li><a href="${item.href}" class="${active.trim()}">${item.label}</a></li>`;
  }).join('');

  const el = document.createElement('nav');
  el.className = 'sidebar';
  el.setAttribute('aria-label', 'Main navigation');
  el.innerHTML = `
    <div class="sidebar-brand">
      TillPoint
      <small>${profile.role === 'manager' ? 'Manager' : 'Cashier'} view</small>
    </div>
    <ul class="sidebar-nav">${items}</ul>
  `;
  return el;
}
