import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ProfileBrowser} from '../browser.js';
const url='https://www.upwork.com/freelancers/~abc123';
function fixture() {
  let current=url,connected=true,closed=false;
  const page={isClosed:()=>closed,bringToFront:async()=>{},goto:async u=>{current=u;},url:()=>current,content:async()=>'<h1>Sample</h1>'};
  const browser={isConnected:()=>connected,newContext:async()=>({newPage:async()=>page}),close:async()=>{connected=false;}};
  const helper=new ProfileBrowser({launch:async()=>browser});
  return {helper,navigate:u=>{current=u;},closePage:()=>{closed=true;}};
}
test('browser captures the requested profile only after opening',async()=>{
  const {helper}=fixture();
  await assert.rejects(helper.capture(),/Open the profile browser/);
  assert.equal((await helper.open(url)).open,true);
  assert.deepEqual(await helper.capture(),{sourceUrl:url,html:'<h1>Sample</h1>'});
  await helper.close(); assert.equal(helper.status().open,false);
});
test('browser rejects sign-in pages and mismatched profiles',async()=>{
  const {helper,navigate}=fixture(); await helper.open(url);
  navigate('https://www.upwork.com/ab/account-security/login');
  await assert.rejects(helper.capture(),/not on a freelancer profile/);
  navigate('https://www.upwork.com/freelancers/~different');
  await assert.rejects(helper.capture(),/different profile/);
});
test('browser notices when user closes the page',async()=>{
  const {helper,closePage}=fixture(); await helper.open(url); closePage();
  assert.equal(helper.status().open,false);
  await assert.rejects(helper.capture(),/Open the profile browser/);
});
