import { initializeDatasets } from './datasets.js';
import { refreshLibraries } from './libraries.js';
import { initializeUsers, refreshAccountTotals } from './users.js';

const $ = id => document.getElementById(id);
const events = [];
const views = { overview: 'Overview', datasets: 'Dataset intake', users: 'Users', health: 'System health', activity: 'Activity' };
const number = new Intl.NumberFormat();

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function showView() {
  const name = location.hash.slice(1);
  const view = Object.hasOwn(views, name) ? name : 'overview';
  for (const key of Object.keys(views)) {
    $(key).hidden = key !== view;
    const link = document.querySelector(`[data-view="${key}"]`);
    if (key === view) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  $('crumb').textContent = views[view];
  if (view === 'users') refreshAccountTotals();
}
window.addEventListener('hashchange', showView);
showView();

function addEvent(title, detail) {
  events.unshift({ title, detail, time: new Date() });
  events.splice(50);
  for (const [id, max] of [['recent', 5], ['activity-list', 50]]) {
    $(id).replaceChildren(...events.slice(0, max).map(event => {
      const item = element('li');
      const body = element('div');
      body.append(element('strong', event.title), element('p', event.detail));
      const time = element('time', event.time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      time.dateTime = event.time.toISOString();
      item.append(body, time);
      return item;
    }));
  }
}

function renderHealth({ services, checkedAt }) {
  const online = services.filter(service => service.status === 'online').length;
  const engine = services.find(service => service.port === 8000);
  const vault = services.find(service => service.port === 3000);
  $('online').textContent = `${online} / ${services.length}`;
  $('indexed').textContent = engine?.connected && engine.indexed !== null ? number.format(engine.indexed) : '—';
  $('vault').textContent = vault.status === 'online' ? (vault.busy ? 'Capturing' : 'Ready') : 'Offline';
  $('last-checked').textContent = `Checked ${new Date(checkedAt).toLocaleTimeString()}`;
  $('database').textContent = engine?.status === 'offline' ? 'Database connection status unavailable.' :
    engine?.connected ? 'FastAPI database connected.' : 'FastAPI reports that the database is disconnected.';
  const healthy = online === services.length;
  $('system-status').textContent = healthy ? 'All services online' : 'Service attention needed';
  $('system-status').className = `status ${healthy ? 'online' : 'degraded'}`;
  $('service-list').replaceChildren(...services.map(service => {
    const row = element('div', undefined, 'service');
    const label = element('div');
    label.append(element('strong', service.name), element('small', `Local port ${service.port}`));
    row.append(label, element('span', service.latency == null ? '—' : `${service.latency} ms`, 'response-time'),
      element('span', service.status, `status ${service.status}`));
    return row;
  }));
  const maxLatency = Math.max(1, ...services.map(service => service.latency ?? 0));
  $('latencies').replaceChildren(...services.map(service => {
    const row = element('div', undefined, 'latency');
    const label = element('div');
    label.append(element('span', service.name), element('span', service.latency == null ? 'Unavailable' : `${service.latency} ms`));
    const bar = document.createElement('progress');
    bar.max = maxLatency;
    bar.value = service.latency ?? 0;
    bar.setAttribute('aria-label', `${service.name} response time`);
    row.append(label, bar);
    return row;
  }));
  addEvent('Service check completed', `${online} of ${services.length} services online.`);
}

async function refresh() {
  const button = $('refresh');
  button.disabled = true;
  button.textContent = 'Checking…';
  const libraries = refreshLibraries();
  try {
    const response = await fetch('/dashbord/api/overview', { signal: AbortSignal.timeout(5000) });
    if (!response.ok) throw new Error('Health endpoint unavailable');
    renderHealth(await response.json());
  } catch {
    $('last-checked').textContent = 'Health check failed';
    $('system-status').textContent = 'Health check unavailable';
    $('system-status').className = 'status offline';
    $('latencies').replaceChildren(element('p', 'Health data unavailable. Try refreshing.', 'empty'));
    $('service-list').replaceChildren(element('p', 'Health data unavailable. Try refreshing.', 'empty'));
    $('database').textContent = '';
    $('online').textContent = $('indexed').textContent = $('vault').textContent = '—';
    addEvent('Service check failed', 'Could not reach the dashboard API.');
  } finally {
    await libraries;
    button.disabled = false;
    button.textContent = 'Refresh data';
  }
}

$('refresh').addEventListener('click', () => {
  refresh();
  if (location.hash === '#users') refreshAccountTotals();
});
initializeUsers(addEvent);
initializeDatasets(addEvent);
addEvent('Control Center opened', 'Local workspace ready.');
refresh();
