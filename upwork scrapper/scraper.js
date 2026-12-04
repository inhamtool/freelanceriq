import {platformFor} from './platforms/index.js';
import {ProfileBrowser} from './browser.js';

export async function scrapeProfile(url,options={}) {
  const adapter=platformFor(url);
  const {fetcher=adapter.fetchProfile,browserFactory=()=>{const browser=new ProfileBrowser(undefined,adapter);browser.sessionState=options.sessionState;return browser;}}=options;
  const sourceUrl=adapter.profileUrl(url);
  const onStage=options.onStage || (()=>{});
  let initial;
  try {
    if(options.sessionState && adapter.id==='linkedin')throw new Error('Use the locally connected session.');
    onStage('fetching_profile');
    const html=await fetcher(sourceUrl);
    onStage('parsing_profile');
    initial={html,record:{...adapter.extractProfile(html,sourceUrl),platform:adapter.id,method:'public-fetch'}};
    if(adapter.id!=='upwork' || !Object.values(initial.record.sectionCounts || {}).some(s=>s.reported>s.loaded)) return initial;
    throw new Error('The first page reported additional section records.');
  } catch(directError) {
    const browser=browserFactory();
    try {
      onStage('opening_browser');
      await browser.open(sourceUrl);
      onStage('capturing_profile');
      const {html}=await browser.capture();
      onStage('parsing_profile');
      return {html,record:{...adapter.extractProfile(html,sourceUrl),platform:adapter.id,method:'background-render'}};
    } catch(error) {
      if(initial){
        initial.record.warnings.push('Further pages could not be rendered. Returning the initial captured page.');
        return initial;
      }
      throw Object.assign(new Error(`Automatic extraction could not finish: ${error.message} No new profile data was saved.`,{cause:error}),{code:error.code || 'BACKGROUND_EXTRACTION_FAILED',directErrorCode:directError.code || 'DIRECT_EXTRACTION_FAILED'});
    } finally { await browser.close(); }
  }
}
