// Run inside an isolated browser page. Only follow forward pagination buttons inside
// a profile section. LinkedIn, login gates and navigation outside that section are ignored.
export async function collectUpworkPages() {
  const pages = {};
  const limits = {};
  const portfolioItems = [];
  const deadline = Date.now() + 18000;
  const clean = text => text.replace(/\s+/g, ' ').trim();
  const visible = el => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden';
  const sections = {
    workHistory: '[data-test="work-history"],#work-history,.work-history',
    portfolio: '[data-test="portfolio"],#portfolio,.portfolio-section,.portfolio-v2-viewer-shelf',
  };
  for (const [key, selector] of Object.entries(sections)) {
    const root = () => document.querySelector(selector);
    const next = () => [...(root()?.querySelectorAll('button') || [])].find(button => {
      const label = button.getAttribute('aria-label') || button.textContent || '';
      return visible(button) && !button.disabled && button.getAttribute('aria-disabled') !== 'true'
        && (button.dataset.test==='next-page' || /^(next(?: page)?|go to next page)$/i.test(clean(label)));
    });
    if (!next()) continue;
    const cards = () => Array.from(root()?.querySelectorAll('.portfolio-v2-shelf-thumbnail') || [], card => {
      const title=clean(card.querySelector('.mt-3x .no-underline')?.textContent || '');
      const skills=[...new Set(Array.from(card.querySelectorAll('.skill-name'), el=>clean(el.textContent)).filter(Boolean))];
      return {title,skills};
    }).filter(item=>item.title);
    const snapshot = () => {
      const section = root();
      if(key==='portfolio'){
        const items=cards();
        if(items.length)return items.map(item=>item.title).join('\n').slice(0,32000);
      }
      return section ? clean(section.innerText).slice(0,32000) : '';
    };
    const collected = [snapshot()].filter(Boolean);
    if(key==='portfolio')portfolioItems.push(...cards());
    for (let page = 2; next() && page <= 12 && Date.now() < deadline; page++) {
      next().click();
      const waitUntil = Math.min(deadline, Date.now()+2500);
      let current = '';
      while (Date.now()<waitUntil) {
        await new Promise(resolve=>setTimeout(resolve,200));
        current = snapshot();
        if (current && !collected.includes(current) && !root()?.querySelector('[aria-busy="true"]')) {
          await new Promise(resolve=>setTimeout(resolve,250));
          if (snapshot() === current) break;
        }
        current='';
      }
      if (!current || collected.includes(current)) {limits[key]='Page did not settle or repeated';break;}
      collected.push(current);
      if(key==='portfolio')portfolioItems.push(...cards());
    }
    if(next() && !limits[key])limits[key]='Pagination limit reached';
    if(collected.length)pages[key]=collected;
  }
  return {pages,limits,portfolioItems};
}
