// /components/toast.js
// Usage: import { showToast } from './components/toast.js';
//        showToast('Sale completed', 'success');
//        showToast('Could not reach the server', 'error');

let stack;

function ensureStack() {
  if (!stack) {
    stack = document.createElement('div');
    stack.className = 'toast-stack';
    document.body.appendChild(stack);
  }
  return stack;
}

export function showToast(message, type = 'default', duration = 3500) {
  const el = document.createElement('div');
  el.className = `toast${type !== 'default' ? ' toast-' + type : ''}`;
  el.textContent = message;
  ensureStack().appendChild(el);

  setTimeout(() => {
    el.style.transition = 'opacity 0.2s ease';
    el.style.opacity = '0';
    setTimeout(() => el.remove(), 200);
  }, duration);
}
