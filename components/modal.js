// /components/modal.js
// Usage:
//   import { openModal, confirmModal } from './components/modal.js';
//
//   openModal({
//     title: 'Add product',
//     bodyHTML: '<div class="field"><label>Name</label><input id="m-name" /></div>',
//     onConfirm: async () => {
//       const name = document.getElementById('m-name').value;
//       // ...save it
//     }
//   });
//
//   const ok = await confirmModal('Approve this refund?', { danger: false });

export function openModal({ title, bodyHTML, confirmLabel = 'Save', cancelLabel = 'Cancel', onConfirm, hideFooter = false }) {
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';

  backdrop.innerHTML = `
    <div class="modal-box" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div class="modal-header">
        <h3 id="modal-title">${title}</h3>
        <button class="modal-close" type="button" aria-label="Close">&times;</button>
      </div>
      <div class="modal-body">${bodyHTML}</div>
      ${hideFooter ? '' : `
        <div class="modal-footer">
          <button class="btn btn-secondary" type="button" data-action="cancel">${cancelLabel}</button>
          <button class="btn btn-primary" type="button" data-action="confirm">${confirmLabel}</button>
        </div>
      `}
    </div>
  `;

  document.body.appendChild(backdrop);

  const close = () => backdrop.remove();

  backdrop.querySelector('.modal-close').addEventListener('click', close);
  backdrop.addEventListener('click', (e) => { if (e.target === backdrop) close(); });
  document.addEventListener('keydown', function onKey(e) {
    if (e.key === 'Escape') { close(); document.removeEventListener('keydown', onKey); }
  });

  const confirmBtn = backdrop.querySelector('[data-action="confirm"]');
  const cancelBtn = backdrop.querySelector('[data-action="cancel"]');
  if (cancelBtn) cancelBtn.addEventListener('click', close);

  if (confirmBtn && onConfirm) {
    confirmBtn.addEventListener('click', async () => {
      confirmBtn.disabled = true;
      try {
        await onConfirm(backdrop);
        close();
      } catch (err) {
        confirmBtn.disabled = false;
        throw err;
      }
    });
  }

  return { close, element: backdrop };
}

/** Simple yes/no confirmation. Resolves to true/false. */
export function confirmModal(message, { confirmLabel = 'Confirm', danger = false } = {}) {
  return new Promise((resolve) => {
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `
      <div class="modal-box" style="max-width:380px" role="dialog" aria-modal="true">
        <div class="modal-body" style="padding-top:24px">${message}</div>
        <div class="modal-footer">
          <button class="btn btn-secondary" type="button" data-action="cancel">Cancel</button>
          <button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" type="button" data-action="confirm">${confirmLabel}</button>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);
    const finish = (result) => { backdrop.remove(); resolve(result); };
    backdrop.querySelector('[data-action="cancel"]').addEventListener('click', () => finish(false));
    backdrop.querySelector('[data-action="confirm"]').addEventListener('click', () => finish(true));
    backdrop.addEventListener('click', (e) => { if (e.target === backdrop) finish(false); });
  });
}
