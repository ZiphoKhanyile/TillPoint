// /components/table.js
// Generic data-table renderer, reused across inventory/sales/reports pages.
//
// columns: [{ key, label, align: 'left'|'right', render?: (value, row) => htmlString }]
//
// Usage:
//   import { renderTable, statusBadge } from './components/table.js';
//   renderTable(document.getElementById('sales-table'), [
//     { key: 'invoice_number', label: 'Invoice' },
//     { key: 'total', label: 'Total', align: 'right', render: v => formatZAR(v) },
//     { key: 'status', label: 'Status', render: statusBadge },
//   ], rows, { emptyMessage: 'No sales yet today.' });

export function renderTable(container, columns, rows, { emptyMessage = 'No records found.' } = {}) {
  if (!rows || rows.length === 0) {
    container.innerHTML = `<div class="tp-table-empty">${emptyMessage}</div>`;
    return;
  }

  const thead = `
    <thead>
      <tr>${columns.map(c => `<th${c.align === 'right' ? ' style="text-align:right"' : ''}>${c.label}</th>`).join('')}</tr>
    </thead>
  `;

  const tbody = `
    <tbody>
      ${rows.map(row => `
        <tr>
          ${columns.map(c => {
            const raw = row[c.key];
            const value = c.render ? c.render(raw, row) : (raw ?? '');
            const cls = c.align === 'right' ? ' class="cell-num"' : '';
            return `<td${cls}>${value}</td>`;
          }).join('')}
        </tr>
      `).join('')}
    </tbody>
  `;

  container.innerHTML = `<table class="tp-table">${thead}${tbody}</table>`;
}

/** Drop-in `render` function for a status column. */
export function statusBadge(status) {
  const variantMap = {
    completed: 'success', open: 'success', received: 'success', approved: 'success',
    pending: 'warning', draft: 'warning',
    refunded: 'danger', void: 'danger', rejected: 'danger',
    closed: 'neutral', cancelled: 'neutral'
  };
  const variant = variantMap[status] || 'neutral';
  return `<span class="badge badge-${variant}">${status}</span>`;
}
