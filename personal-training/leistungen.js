const root = document.documentElement;
const themeButton = document.querySelector('.leistung-theme');
const themeColor = document.querySelector('meta[name="theme-color"]');

themeButton.hidden = false;
themeButton.addEventListener('click', () => {
  const dark = root.dataset.leistungsdesign !== 'dark';
  root.dataset.leistungsdesign = dark ? 'dark' : 'light';
  themeButton.setAttribute('aria-pressed', String(dark));
  themeColor.content = dark ? '#0b0b0b' : '#f4f4f2';
});

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const klein = matchMedia('(max-width: 759px)');
const bild = document.querySelector('.leistung-einstieg .seiten-bild img');
let pendingFrame = 0;
let sichtbar = true;

// Das Heldenbild zoomt beim Scrollen leicht heraus. Nur am Bild selbst setzen (nicht am Wurzelelement),
// nur solange es im Bild ist, und am Handy gar nicht: sonst ruckelt das Scrollen.
function updatePhoto() {
  pendingFrame = 0;
  if (!bild) return;
  if (klein.matches || reducedMotion.matches) { bild.style.transform = ''; return; }
  const distance = Math.min(320, innerHeight * 0.42);
  const progress = Math.min(1, Math.max(0, scrollY / distance));
  bild.style.transform = 'scale(' + (1.13 - progress * 0.13).toFixed(4) + ')';
}

function schedulePhotoUpdate() {
  if (sichtbar && !pendingFrame) pendingFrame = requestAnimationFrame(updatePhoto);
}

if (bild && 'IntersectionObserver' in window) {
  new IntersectionObserver((eintraege) => { sichtbar = eintraege[0].isIntersecting; }).observe(bild);
}
addEventListener('scroll', schedulePhotoUpdate, { passive: true });
addEventListener('resize', schedulePhotoUpdate, { passive: true });
reducedMotion.addEventListener('change', schedulePhotoUpdate);
klein.addEventListener('change', schedulePhotoUpdate);
updatePhoto();
