// Raccourci installable, jeu hors ligne et mises à jour automatiques (seulement sur le site du jeu)
{
const VERSION=8,enLigne=/\.github\.io$|^localhost$/.test(location.hostname),$=i=>document.getElementById(i);
if(enLigne){
  const tete=(rel,href)=>{const l=document.createElement('link');l.rel=rel;l.href=href;document.head.append(l)};
  tete('manifest','manifest.webmanifest');tete('icon','icons/icon-192.png');tete('apple-touch-icon','icons/apple-touch-icon.png');
  const installe=()=>matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches||navigator.standalone===true;
  const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  let invite=null,minuterie=0;
  const dire=t=>{let d=$('racInfo');if(!d){d=document.createElement('div');d.id='racInfo';d.setAttribute('role','status');d.style.cssText='position:fixed;z-index:99;left:50%;top:calc(16px + env(safe-area-inset-top,0px));transform:translateX(-50%);width:max-content;max-width:min(440px,calc(100vw - 32px));padding:12px 18px;border-radius:12px;background:#fff;color:#0c2433;font-weight:600;line-height:1.4;box-shadow:0 8px 30px #0007';document.body.append(d)}d.textContent=t;d.hidden=false;clearTimeout(minuterie);minuterie=setTimeout(()=>d.hidden=true,9000)};
  const b=document.createElement('button');b.type='button';b.className='alt';b.id='bInstaller';b.textContent='Installer le jeu';
  b.onclick=()=>{if(invite){const e=invite;invite=null;e.prompt()}else dire(ios?'Dans Safari, touche Partager, puis « Sur l’écran d’accueil ».':'Ouvre le menu de ton navigateur, puis choisis « Installer l’application » ou « Ajouter à l’écran d’accueil ». Sur ordinateur, utilise Chrome ou Edge.')};
  if(!installe())$('menu').append(b);
  addEventListener('beforeinstallprompt',e=>{e.preventDefault();invite=e});
  addEventListener('appinstalled',()=>{invite=null;b.remove();dire('SpacialEarth est installé.')});
  if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
  navigator.storage?.persist?.().catch(()=>{});
  // nouvelle version : rechargement seulement depuis l'écran d'accueil, jamais en pleine partie
  const libre=()=>{const e=$('accueil');return!!e&&!e.hidden&&e.getClientRects().length>0};
  const verifie=async()=>{try{const r=await fetch('version.json?t='+Date.now(),{cache:'no-store'}),v=(await r.json()).version,k='spacialearth-maj';if(!(v>VERSION)||+(sessionStorage.getItem(k)||0)>=v)return;const va=()=>{if(!libre())return setTimeout(va,3000);sessionStorage.setItem(k,v);dire('Nouvelle version, le jeu se met à jour.');setTimeout(()=>location.reload(),1500)};va()}catch{}};
  setTimeout(verifie,4000);setInterval(verifie,5*60e3);document.addEventListener('visibilitychange',()=>{if(!document.hidden)verifie()});
}
}
