const format = new Intl.NumberFormat('en-US');
const limit = 12;
const platforms = [
  {
    key: 'upwork', name: 'Upwork', title: 'Upwork example library',
    description: () => 'Synthetic profiles for writing guidance. Counts reflect the imported dataset.',
  },
  {
    key: 'fiverr', name: 'Fiverr', title: 'Fiverr gig library',
    description: data => format.format(data.vector_count) + ' gigs ready for similarity search. ' +
      format.format(data.uncategorized_count) + ' gigs listed as uncategorized.',
  },
  {
    key: 'linkedin', name: 'LinkedIn', title: 'LinkedIn example library',
    description: () => 'Synthetic profiles for writing guidance. Personal LinkedIn captures are excluded.',
  },
];

function text(tag, value) {
  const node = document.createElement(tag);
  node.textContent = value;
  return node;
}

function createLibrary({key, name, title, description}) {
  const root = document.getElementById('library-template').content.firstElementChild.cloneNode(true);
  root.dataset.platform = key;
  const find = selector => root.querySelector(selector);
  const gigs = key === 'fiverr';
  const unit = gigs ? 'Gigs' : 'Examples';
  const detail = gigs ? 'subcategory' : 'subskill';
  const plural = gigs ? 'subcategories' : 'subskills';
  const category = find('select');
  const chart = find('.example-chart');
  const more = find('.library-more');
  const status = find('.library-status');
  const content = find('.library-content');
  const heading = find('h2');
  heading.id = key + '-title';
  heading.textContent = title;
  root.setAttribute('aria-labelledby', heading.id);
  category.setAttribute('aria-label', name + ' category');
  find('.unit-label').textContent = unit;
  find('.detail-label').textContent = gigs ? 'Subcategories' : 'Subskills';
  status.textContent = 'Loading ' + name + ' data…';
  document.getElementById('libraries').append(root);

  let categories = [];
  let expanded = false;

  function drawChart() {
    const active = categories.find(item => item.name === category.value);
    const rows = active ? active.subskills : categories;
    const largest = Math.max(1, ...rows.map(item => item.count));
    find('.library-heading').textContent = active
      ? format.format(active.count) + ' ' + unit.toLowerCase() + ' by ' + detail
      : unit + ' by category';
    const sample = gigs ? 'gig title' : 'headline';
    find('.library-help').textContent = active
      ? 'Open a ' + detail + ' to read a sample ' + sample + '.'
      : 'Choose a category to explore ' + plural + ' and sample ' + sample + 's.';

    const visible = expanded ? rows : rows.slice(0, limit);
    chart.replaceChildren(...visible.map(row => {
      const item = document.createElement('li');
      const label = document.createElement(active ? 'summary' : 'button');
      const bar = document.createElement('progress');
      bar.max = largest;
      bar.value = row.count;
      bar.setAttribute('aria-hidden', 'true');
      label.append(text('span', row.name), text('span', format.format(row.count)), bar);
      if (active) {
        const details = document.createElement('details');
        details.append(label, text('blockquote', row.example ? '“' + row.example + '”' : 'Sample unavailable.'));
        item.append(details);
      } else {
        label.type = 'button';
        label.addEventListener('click', () => {
          category.value = row.name;
          expanded = false;
          drawChart();
          category.focus();
        });
        item.append(label);
      }
      return item;
    }));
    more.hidden = rows.length <= limit;
    more.setAttribute('aria-expanded', String(expanded));
    more.textContent = expanded ? 'Show fewer' : 'Show all ' + rows.length + ' ' + (active ? plural : 'categories');
  }

  category.addEventListener('change', () => {
    expanded = false;
    drawChart();
  });
  more.addEventListener('click', () => {
    expanded = !expanded;
    drawChart();
    if (!expanded) category.focus();
  });

  return async function refresh() {
    try {
      const response = await fetch('/dashbord/api/' + key, {signal: AbortSignal.timeout(9500)});
      if (!response.ok) throw new Error('Library unavailable');
      const data = await response.json();
      categories = data.categories;
      find('.library-description').textContent = description(data);
      find('.example-count').textContent = format.format(data.total);
      find('.category-count').textContent = format.format(data.category_count ?? categories.length);
      find('.subskill-count').textContent = format.format(data.subskill_count);
      status.textContent = data.total ? '' : 'No ' + name + ' ' + unit.toLowerCase() + ' have been imported yet.';
      content.hidden = !data.total;
      const selection = category.value;
      const sorted = [...categories].sort((a,b) => a.name.localeCompare(b.name));
      category.replaceChildren(new Option('All categories', ''), ...sorted.map(row => new Option(row.name, row.name)));
      if (categories.some(row => row.name === selection)) category.value = selection;
      else if (selection) expanded = false;
      drawChart();
    } catch {
      content.hidden = true;
      find('.library-description').textContent = '';
      for (const count of root.querySelectorAll('dd')) count.textContent = '—';
      status.textContent = name + ' ' + unit.toLowerCase() + ' are temporarily unavailable. Use Refresh data to try again.';
    }
  };
}

const refreshers = platforms.map(createLibrary);
export function refreshLibraries() {
  return Promise.all(refreshers.map(refresh => refresh()));
}
