import * as upwork from '../extractor.js';
import * as linkedin from './linkedin.js';
export const platforms={
  upwork:{...upwork,id:'upwork',label:'Upwork',readySelector:'[data-test="identity-name"], h1[itemprop="name"], [data-test="profile-overview"]'},
  linkedin:{...linkedin,id:'linkedin',label:'LinkedIn',readySelector:'.top-card-layout__title, h1.text-heading-xlarge'}
};
export function platformFor(input) {
  let hostname;try{hostname=new URL(input).hostname;}catch{throw new Error('Enter a valid HTTPS Upwork or LinkedIn profile URL.');}
  const adapter=['linkedin.com','www.linkedin.com'].includes(hostname)?platforms.linkedin:platforms.upwork;
  adapter.profileUrl(input);return adapter;
}
