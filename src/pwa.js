/* Install is browser-controlled; never claim installation before it happens. */
(function(){
'use strict';let pending=null;
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
function update(){const b=document.getElementById('webInstall');if(b)b.hidden=!pending||standalone();}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();pending=e;update();});window.addEventListener('appinstalled',()=>{pending=null;update();});
window.addEventListener('DOMContentLoaded',()=>{const b=document.getElementById('webInstall');b?.addEventListener('click',async()=>{if(!pending)return;const event=pending;pending=null;update();await event.prompt();});update();if('serviceWorker' in navigator&&isSecureContext)navigator.serviceWorker.register('./sw.js').catch(()=>{document.documentElement.dataset.offline='unavailable'});});
})();
