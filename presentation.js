const header = document.querySelector('.site-header');
const progress = document.querySelector('.scroll-progress span');
const chapterLinks = Array.from(header.querySelectorAll('a[href^="#"]'));
const chapters = chapterLinks.map((link) => document.getElementById(link.hash.slice(1)));
const presentButton = document.getElementById('present');
const presentLabel = document.getElementById('present-label');
const workflowPlayer = document.getElementById('screen-workflow-player');
let activeIndex = -1;
let animationFrame = 0;

if (workflowPlayer && ['http:', 'https:'].includes(window.location.protocol)) {
  workflowPlayer.src = workflowPlayer.dataset.src;
  workflowPlayer.hidden = false;
}

function updateScrollState() {
  animationFrame = 0;
  const scrollingElement = document.scrollingElement;
  const distance = scrollingElement.scrollHeight - scrollingElement.clientHeight;
  const scrollTop = scrollingElement.scrollTop;
  const atEnd = distance > 0 && distance - scrollTop <= 2;
  const chapterLine = header.getBoundingClientRect().bottom + 12;
  let nextIndex = 0;

  for (const [index, chapter] of chapters.entries()) {
    if (chapter.getBoundingClientRect().top > chapterLine) break;
    nextIndex = index;
  }
  if (atEnd) nextIndex = chapters.length - 1;

  const fraction = distance > 0 ? scrollTop / distance : 0;
  progress.style.setProperty('--progress', Math.min(1, Math.max(0, fraction)));

  if (nextIndex === activeIndex) return;
  chapterLinks[activeIndex]?.removeAttribute('aria-current');
  chapterLinks[nextIndex].setAttribute('aria-current', 'location');
  activeIndex = nextIndex;
}

function scheduleUpdate() {
  if (!animationFrame) animationFrame = requestAnimationFrame(updateScrollState);
}

window.addEventListener('scroll', scheduleUpdate, { passive: true });
window.addEventListener('resize', scheduleUpdate);
window.addEventListener('pageshow', scheduleUpdate);
if ('ResizeObserver' in window) {
  const observer = new ResizeObserver(scheduleUpdate);
  observer.observe(document.querySelector('main'));
}
updateScrollState();

if (document.fullscreenEnabled && document.documentElement.requestFullscreen) {
  presentButton.hidden = false;

  presentButton.addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      presentLabel.textContent = 'Fullscreen unavailable';
    }
  });

  document.addEventListener('fullscreenchange', () => {
    const presenting = Boolean(document.fullscreenElement);
    presentLabel.textContent = presenting ? 'Exit fullscreen' : 'Present';
    presentButton.title = presenting ? 'Exit fullscreen presentation' : 'Open fullscreen presentation';
    scheduleUpdate();
  });

  document.addEventListener('keydown', (event) => {
    if (!document.fullscreenElement || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable]')) return;

    const direction = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (direction !== -1 && direction !== 1) return;

    event.preventDefault();
    const nextIndex = Math.min(chapters.length - 1, Math.max(0, activeIndex + direction));
    chapters[nextIndex].scrollIntoView({ behavior: 'instant', block: 'start' });
  });
}
