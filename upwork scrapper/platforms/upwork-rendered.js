// Upwork's signed-in card layout often contains the profile without JSON-LD or Nuxt state.
// Restrict each lookup to its owning card so a job title or a project price cannot replace the headline or rate.
export function readRenderedCards($, put) {
  const clean = value => value.replace(/\s+/g, ' ').trim();
  const text = el => clean(el.first().text());
  const root = $('.profile-container').first();
  if (!root.length) return;

  const intro = root.find('section.air3-card-section').filter((_, el) =>
    $(el).find('.air3-line-clamp .text-body.text-pre-line').length > 0
  ).first();
  const headline = intro.find('h3.h4').first();
  if (headline.length) put('title', text(headline), 'html:profile intro heading');
  const rate = text(intro.find('h3.nowrap'));
  if (/^\$[\d,.]+\s*\/\s*hr$/i.test(rate)) put('hourlyRate', rate, 'html:profile intro rate');
  const overview = intro.find('.air3-line-clamp .text-body.text-pre-line').first().text().trim();
  put('overview', overview, 'html:profile intro description');
  const portrait = root.find('img.air3-avatar').first().attr('src');
  if (portrait?.startsWith('https://')) put('profileImageUrl', portrait, 'html:profile avatar');

  const stats = {'total earnings':'totalEarnings','total hours':'totalHours','total jobs':'totalJobs'};
  for (const amount of root.find('aside .stat-amount')) {
    const label = text($(amount).next()).toLowerCase();
    if (Object.hasOwn(stats, label)) put(stats[label], text($(amount)), 'html:sidebar '+label);
  }

  for (const el of root.find('aside h5')) {
    const heading = $(el);
    const body = heading.parent().nextAll();
    const rows = body.filter('ul').children('li');
    switch (text(heading).toLowerCase()) {
      case 'hours per week':
        put('availability', text(body), 'html:Hours per week');
        break;
      case 'languages':
        put('languages', rows.map((_, row) => {
          const language = text($(row).find('strong')).replace(/:$/, '');
          const proficiency = text($(row).find('.text-light'));
          return language ? {language, proficiency} : null;
        }).get(), 'html:Languages list');
        break;
      case 'education':
        put('education', rows.map((_, row) => {
          const school = text($(row).find('strong'));
          const degree = text($(row).find('.text-light'));
          const dates = text($(row).find('.text-light-on-inverse'));
          return school ? {school, degree, dates} : null;
        }).get(), 'html:Education list');
        break;
    }
  }

  const sectionKeys = {'employment history':'employment','other experiences':'otherExperiences','certifications':'certifications'};
  for (const card of root.find('.profile-outer-card')) {
    const label = text($(card).find('h3'));
    const key = sectionKeys[label.toLowerCase()];
    if (!key) continue;
    const entries = $(card).find('h4').map((_, heading) => {
      const title = text($(heading));
      if (!title) return null;
      const row = $(heading).closest(key === 'certifications' ? '.certificate-details-column' : '.air3-card-section');
      const entry = {title};
      if (key === 'certifications') {
        for (const line of row.children('.text-base')) {
          const match = text($(line)).match(/^(provider|issued):\s*(.+)$/i);
          if (match) entry[match[1].toLowerCase()] = match[2];
        }
      } else {
        const dates = text(row.children('.text-light-on-inverse'));
        if (dates) entry.dates = dates;
      }
      const description = row.find(key === 'certifications' ? 'p' : '.air3-line-clamp .text-pre-line').first().text().trim();
      if (description) entry.description = description;
      return entry;
    }).get();
    put(key, entries, 'html:profile card '+label);
  }
}
