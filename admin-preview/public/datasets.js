const $ = id => document.getElementById(id);

const hints = {
  linkedin: 'Use linkedin_url (or profile_url) and headline, summary or skills. Add experience, education and certifications when available.',
  upwork: 'Use upwork_url (or profile_url) and headline, overview or skills.',
  fiverr: 'Use gig_url, title and description. Category, tags and package prices improve the benchmark.',
};

function encodedFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',', 2)[1]);
    reader.onerror = () => reject(new Error('The browser could not read this file.'));
    reader.readAsDataURL(file);
  });
}

async function json(path, payload) {
  const response = await fetch(`/dashbord/api/${path}`, {
    ...(payload && {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(payload)}),
    signal: AbortSignal.timeout(70000),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'The request failed.');
  return result;
}

function renderList(id, lines) {
  $(id).replaceChildren(...lines.map(line => {
    const item = document.createElement('li');
    item.textContent = line;
    return item;
  }));
}

export function initializeDatasets(addEvent) {
  const form = $('import-form');
  const input = $('file');
  const platform = $('dataset-platform');
  const review = $('dataset-review');
  const commit = $('commit-dataset');
  const feedback = $('import-feedback');
  const status = $('dataset-job');
  let stagedId;
  let jobRunning = false;

  function resetReview() {
    stagedId = undefined;
    commit.hidden = review.hidden = true;
    $('staged').textContent = '0';
    feedback.textContent = '';
    status.textContent = '';
  }

  platform.addEventListener('change', () => {
    $('dataset-fields').textContent = hints[platform.value] || '';
    resetReview();
  });
  input.addEventListener('change', resetReview);

  form.addEventListener('submit', async event => {
    event.preventDefault();
    const file = input.files[0];
    if (!file || jobRunning) return;
    resetReview();
    const controls = [...form.querySelectorAll('select,input,button')];
    controls.forEach(control => { control.disabled = true; });
    feedback.className = 'feedback';
    feedback.textContent = 'Validating dataset…';
    try {
      if (file.size > 25 * 1024 * 1024) throw new Error('Choose a file no larger than 25 MB.');
      const result = await json('datasets/stage', {filename: file.name, platform: platform.value, data: await encodedFile(file)});
      stagedId = result.id;
      $('dataset-summary').textContent = `${result.destination} · ${result.valid} valid unique records · ${result.duplicates} duplicates in file`;
      renderList('dataset-issues', result.errors);
      renderList('dataset-sample', result.sample.map(row => `${row.title} · ${row.url}`));
      feedback.textContent = stagedId ? 'Ready to import. Existing records will be skipped.' : 'Fix the listed rows and validate again.';
      feedback.className = `feedback ${stagedId ? 'success' : 'error'}`;
      $('staged').textContent = stagedId ? '1' : '0';
      commit.hidden = !stagedId;
      review.hidden = false;
    } catch (error) {
      feedback.className = 'feedback error';
      feedback.textContent = error.message;
    } finally {
      controls.forEach(control => { control.disabled = false; });
    }
  });

  commit.addEventListener('click', async () => {
    if (!stagedId || jobRunning) return;
    if (!confirm('Send the new records to the configured embedding provider and save them in PostgreSQL? Provider charges may apply.')) return;
    jobRunning = true;
    commit.disabled = true;
    const controls = [...form.querySelectorAll('select,input,button')];
    controls.forEach(control => { control.disabled = true; });
    status.className = 'feedback';
    status.textContent = 'Generating vectors and saving the batch…';
    try {
      const job = await json('datasets/import', {id: stagedId});
      let result;
      let failedChecks = 0;
      do {
        await new Promise(resolve => setTimeout(resolve, 2000));
        try {
          result = await json(`dataset-jobs/${job.id}`);
          failedChecks = 0;
          status.textContent = 'Generating vectors and saving the batch…';
        } catch (error) {
          if (++failedChecks >= 5) throw error;
          status.textContent = 'Reconnecting to the import job…';
        }
      } while (!result || result.status === 'running');
      if (result.status === 'failed') throw new Error(result.error);
      status.className = 'feedback success';
      status.textContent = `Imported ${result.inserted} records with vectors. Skipped ${result.skipped} existing records.`;
      addEvent('Benchmark import completed', `${result.filename} · ${result.inserted} new records · ${result.skipped} skipped`);
      stagedId = undefined;
      $('staged').textContent = '0';
      commit.hidden = true;
    } catch (error) {
      status.className = 'feedback error';
      status.textContent = error.message;
    } finally {
      controls.forEach(control => { control.disabled = false; });
      commit.disabled = false;
      jobRunning = false;
    }
  });
}
