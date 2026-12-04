const status=document.getElementById('status');
document.getElementById('version').textContent='This browser is running connector '+chrome.runtime.getManifest().version+'.';
document.getElementById('reload').onclick=()=>chrome.runtime.reload();
document.getElementById('connect').onclick=async()=>{
  const key=document.getElementById('key').value.trim();
  if(!/^[a-f0-9]{64}$/.test(key)){status.textContent='Paste the pairing code copied from the local app.';return;}
  await chrome.storage.local.set({key});document.getElementById('key').value='';
  const result=await chrome.runtime.sendMessage({type:'poll'});status.textContent=result?.error||'Connected. Keep this browser open; profile requests run in an inactive tab.';
};
document.getElementById('disconnect').onclick=async()=>{await chrome.storage.local.remove('key');status.textContent='Disconnected. No further requests will be accepted.';};
chrome.storage.local.get('key').then(({key})=>{status.textContent=key?'Pairing code saved in this browser profile.':'This browser profile needs its own pairing code. Open Profile Vault here, copy the code, paste it above, and click Connect.';});
