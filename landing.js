// All specimens are present in the HTML and readable without JavaScript.
document.querySelectorAll('[data-tabs]').forEach(group => {
  const list = group.querySelector(':scope > [data-tablist], :scope > .controls > [data-tablist]');
  const tabs = Array.from(list.querySelectorAll('button[aria-controls]'));
  const panels = tabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')));

  function select(index) {
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-selected', String(i === index));
      tab.tabIndex = i === index ? 0 : -1;
      panels[i].hidden = i !== index;
    });
  }

  list.setAttribute('role', 'tablist');
  tabs.forEach((tab, i) => {
    tab.setAttribute('role', 'tab');
    panels[i].setAttribute('role', 'tabpanel');
    panels[i].setAttribute('aria-labelledby', tab.id);
    tab.addEventListener('click', () => select(i));
    tab.addEventListener('keydown', event => {
      const last = tabs.length - 1;
      const next = {ArrowRight: (i + 1) % tabs.length, ArrowLeft: (i + last) % tabs.length,
                    ArrowDown: (i + 1) % tabs.length, ArrowUp: (i + last) % tabs.length,
                    Home: 0, End: last}[event.key];
      if (next === undefined) return;
      event.preventDefault();
      select(next);
      tabs[next].focus();
    });
  });
  select(0);
  group.classList.add('enhanced');
});

const viewer = document.querySelector('#figure-viewer');
const viewerImage = viewer.querySelector('img');
const imageArea = viewer.querySelector('.dialog-image');
const sizeButton = viewer.querySelector('[data-size]');

function setImageSize(large) {
  imageArea.classList.toggle('zoomed', large);
  sizeButton.textContent = large ? 'Fit to screen' : 'Actual size';
  sizeButton.setAttribute('aria-pressed', String(large));
}

document.querySelectorAll('[data-figure]').forEach(link => {
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || !viewer.showModal) return;
    event.preventDefault();
    viewer.querySelector('h2').textContent = link.dataset.title;
    viewer.querySelector('.caption').textContent = link.dataset.caption;
    viewerImage.src = link.href;
    viewerImage.alt = link.dataset.description;
    setImageSize(false);
    viewer.showModal();
    viewer.querySelector('[data-close]').focus();
    imageArea.scrollTo(0, 0);
  });
});
sizeButton.addEventListener('click', () => setImageSize(!imageArea.classList.contains('zoomed')));
viewer.querySelector('[data-close]').addEventListener('click', () => viewer.close());
viewer.addEventListener('click', event => {
  if (event.target !== viewer) return;
  const bounds = viewer.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right ||
      event.clientY < bounds.top || event.clientY > bounds.bottom) viewer.close();
});

document.querySelector('[data-one-word]').addEventListener('click', () => {
  document.getElementById('tab-one-word').click();
  document.getElementById('tab-one-word-P001').click();
});
