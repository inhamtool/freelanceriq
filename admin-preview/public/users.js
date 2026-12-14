const $ = id => document.getElementById(id);
const date = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });
const number = new Intl.NumberFormat();
const key = 'freelanceriq-admin-sandbox-users';
const roles = { user: 'User', analyst: 'Analyst', admin: 'Administrator' };
let loadingTotals = false;

export async function refreshAccountTotals() {
  if (loadingTotals) return;
  loadingTotals = true;
  $('account-status').textContent = 'Checking account totals…';
  try {
    const response = await fetch('/dashbord/api/accounts', { signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error('Account totals unavailable.');
    const result = await response.json();
    for (const field of ['total', 'enabled', 'restricted', 'new7']) {
      $(`accounts-${field}`).textContent = number.format(result[field]);
    }
    $('accounts-month').textContent = `${number.format(result.new30)} in the last 30 days`;
    $('account-status').textContent = 'Read-only totals from the app database';
  } catch {
    $('account-status').textContent = 'Account totals unavailable. Try refreshing.';
    for (const field of ['total', 'enabled', 'restricted', 'new7']) $(`accounts-${field}`).textContent = '—';
    $('accounts-month').textContent = '30-day total unavailable';
  } finally {
    loadingTotals = false;
  }
}

export function initializeUsers(addEvent) {
  let users = [];
  try {
    const saved = JSON.parse(localStorage.getItem(key) || '[]');
    if (Array.isArray(saved)) users = saved;
  } catch {
    $('user-feedback').textContent = 'Saved sandbox accounts could not be loaded.';
  }
  let editedId;
  const editor = $('user-editor');

  function save(next, title, user) {
    localStorage.setItem(key, JSON.stringify(next));
    users = next;
    addEvent(title, user.name);
    render();
  }

  function text(tag, value) {
    const item = document.createElement(tag);
    item.textContent = value;
    return item;
  }

  function action(label, callback) {
    const button = text('button', label);
    button.type = 'button';
    button.onclick = () => {
      try { callback(); }
      catch { $('user-feedback').textContent = 'Browser storage could not save the change.'; }
    };
    return button;
  }

  function openEditor(user) {
    editedId = user?.id;
    $('user-editor-title').textContent = user ? 'Edit test account' : 'Add test account';
    $('user-name').value = user?.name || '';
    $('user-email').value = user?.email || '';
    $('user-role').value = user?.role || 'user';
    $('user-form-error').textContent = '';
    editor.showModal();
  }

  function replace(user) {
    return users.map(entry => entry.id === user.id ? user : entry);
  }

  function render() {
    const query = $('user-search').value.trim().toLowerCase();
    const status = $('user-filter').value;
    const enabled = users.filter(user => user.enabled).length;
    const accessed = users.filter(user => Date.now() - Date.parse(user.lastAccess) <= 7 * 86400000).length;
    $('sandbox-summary').textContent = `${users.length} total · ${enabled} enabled · ${users.length - enabled} restricted · ${accessed} tested access in 7 days`;
    const visible = users.filter(user =>
      (status === 'all' || user.enabled === (status === 'enabled')) &&
      `${user.name} ${user.email}`.toLowerCase().includes(query)
    );
    $('users-list').replaceChildren(...visible.map(user => {
      const row = document.createElement('article');
      row.className = 'account-row';
      const identity = document.createElement('div');
      identity.append(text('strong', user.name), text('small', user.email));
      const details = document.createElement('div');
      const badge = text('span', user.enabled ? 'Enabled' : 'Restricted');
      badge.className = `status ${user.enabled ? 'online' : 'offline'}`;
      details.append(text('strong', roles[user.role] || 'User'), text('small', `Created ${date.format(new Date(user.created))}`),
        text('small', user.lastAccess ? `Last test access ${date.format(new Date(user.lastAccess))}` : 'No test access recorded'));
      const actions = document.createElement('div');
      actions.className = 'account-actions';
      actions.append(action('Edit', () => openEditor(user)), action(user.enabled ? 'Restrict' : 'Restore access', () => {
        const next = { ...user, enabled: !user.enabled };
        if (!confirm(`${user.enabled ? 'Restrict' : 'Restore'} sandbox access for ${user.name}?`)) return;
        save(replace(next), next.enabled ? 'Sandbox access restored' : 'Sandbox account restricted', next);
        $('user-feedback').textContent = next.enabled ? 'Test access restored.' : 'Test access restricted.';
      }), action('Test access', () => {
        if (!user.enabled) {
          addEvent('Sandbox access denied', user.name);
          $('user-feedback').textContent = `Access denied for ${user.name}.`;
          return;
        }
        const next = { ...user, lastAccess: new Date().toISOString() };
        save(replace(next), 'Sandbox access allowed', next);
        $('user-feedback').textContent = `Access allowed for ${user.name}.`;
      }));
      row.append(identity, details, badge, actions);
      return row;
    }));
    if (!visible.length) $('users-list').append(text('p', users.length ? 'No test accounts match your filters.' : 'No test accounts yet.'));
  }

  $('add-user').onclick = () => openEditor();
  $('cancel-user').onclick = () => editor.close();
  $('user-search').addEventListener('input', render);
  $('user-filter').addEventListener('change', render);
  $('user-form').addEventListener('submit', event => {
    event.preventDefault();
    const name = $('user-name').value.trim();
    const email = $('user-email').value.trim().toLowerCase();
    const role = $('user-role').value;
    const error = $('user-form-error');
    if (!name || !email || !Object.hasOwn(roles, role)) {
      error.textContent = 'Enter a valid name, email, and role.';
      return;
    }
    if (users.some(user => user.id !== editedId && user.email === email)) {
      error.textContent = 'A test account already uses that email.';
      return;
    }
    const existing = users.find(user => user.id === editedId);
    const user = {
      ...(existing || { id: crypto.randomUUID(), created: new Date().toISOString(), enabled: true }),
      name, email, role,
    };
    try {
      save(existing ? replace(user) : [user, ...users], existing ? 'Sandbox account edited' : 'Sandbox account added', user);
      $('user-feedback').textContent = existing ? 'Test account updated.' : 'Test account created.';
      editor.close();
    } catch {
      error.textContent = 'Browser storage could not save the account.';
    }
  });
  render();
}
