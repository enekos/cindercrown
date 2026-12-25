// Request the root so dialogs, the rotation screen and the touch controls
// all stay in the same fullscreen tree.
export function fullscreenControls(resize:()=>void) {
  const root=document.documentElement;
  const help=document.querySelector<HTMLDialogElement>('#fullscreenHelp')!;
  const buttons=document.querySelectorAll<HTMLButtonElement>('[data-fullscreen]');
  const mobile=matchMedia('(pointer:coarse)');
  const installed=matchMedia('(display-mode:standalone)');
  const immersive=matchMedia('(display-mode:fullscreen)');
  const supported=()=>document.fullscreenEnabled && !!root.requestFullscreen;
  const active=()=>!!document.fullscreenElement;
  let auto=true;
  let pending=false;
  try { auto=localStorage.getItem('cc.fullscreen')!=='off'; } catch { /* Optional preference. */ }

  function sync() {
    const on=active();
    for (const button of buttons) {
      const title=on ? 'Exit fullscreen' : 'Fullscreen';
      button.hidden=!on && (immersive.matches || (!supported() && installed.matches));
      button.setAttribute('aria-pressed',String(on));
      button.title=title;
      button.setAttribute('aria-label',title);
      if (button.id==='rotateFull') button.textContent=title;
    }
  }

  function explain() {
    const apple=/iPhone|iPad|iPod/.test(navigator.userAgent) ||
      (navigator.platform==='MacIntel' && navigator.maxTouchPoints>1);
    document.querySelector('#displayHelp')!.textContent=apple
      ? 'Open the game in Safari. Tap Share, then Add to Home Screen. Turn on Open as Web App if offered. Tap Add and launch Cindercrown from its icon.'
      : 'Open the game directly in Chrome and tap Fullscreen again. If the browser blocks it, try Menu → Add to Home screen → Install, then open the game from its icon.';
    if (!help.open) help.showModal();
  }

  async function toggle(manual:boolean) {
    if (pending) return;
    if (!manual && (!auto || !mobile.matches || !supported() || active() || immersive.matches ||
        navigator.userActivation?.isActive===false)) return;
    pending=true;
    try {
      if (active()) await document.exitFullscreen();
      else if (supported()) await root.requestFullscreen({navigationUI:'hide'});
      else if (manual) explain();
    } catch {
      // A refused automatic request must never prevent the run starting.
      if (manual && !active()) explain();
    } finally {
      pending=false;
      sync();
    }
  }
  for (const button of buttons) button.addEventListener('click',()=>void toggle(true));
  document.addEventListener('fullscreenchange',()=>{
    auto=active();
    try { localStorage.setItem('cc.fullscreen',auto?'on':'off'); } catch { /* Private browsing. */ }
    sync();
    requestAnimationFrame(resize);
  });
  immersive.addEventListener('change',sync);
  sync();
  return {enter:()=>void toggle(false),help};
}
