const status=document.getElementById('status');
const form=document.querySelector('form');
const input=document.getElementById('key');
const disconnect=document.getElementById('disconnect');
document.getElementById('version').textContent='Local connector '+chrome.runtime.getManifest().version;
document.getElementById('reload').onclick=()=>chrome.runtime.reload();

async function check(key,save=false){
  form.hidden=!save && Boolean(key);
  if(!key){status.textContent='This browser has no saved pairing.';return;}
  disconnect.disabled=true;
  document.getElementById('connect').disabled=true;
  try {
    const response=await fetch('http://127.0.0.1:3000/api/extension/check',{
      headers:{'X-Profile-Vault-Key':key},signal:AbortSignal.timeout(4000),
    });
    if(response.status===401){
      form.hidden=false;
      status.textContent='The code does not match this Vault. Copy the current code and try again.';
      return;
    }
    if(!response.ok || !(await response.json()).ok)throw new Error();
    if(save)await chrome.storage.local.set({key});
    input.value='';
    form.hidden=true;
    disconnect.hidden=false;
    status.textContent='Connected. Your pairing is saved in this browser.';
    await chrome.runtime.sendMessage({type:'poll'});
  }catch{
    status.textContent=save?'Start the updated Profile Vault service and try again.':'Pairing saved. The connector will retry automatically when Profile Vault is running.';
  }finally{
    disconnect.disabled=false;
    document.getElementById('connect').disabled=false;
  }
}
form.onsubmit=event=>{
  event.preventDefault();
  const key=input.value.trim();
  if(!/^[a-f0-9]{64}$/.test(key)){status.textContent='Paste the code copied from Profile Vault.';return;}
  check(key,true);
};
disconnect.onclick=async()=>{
  await chrome.storage.local.remove('key');
  disconnect.hidden=true;
  form.hidden=false;
  status.textContent='Disconnected. Pair again to resume captures.';
};
chrome.storage.local.get('key').then(({key})=>{disconnect.hidden=!key;return check(key);});
