document.querySelectorAll('[data-copy]').forEach(button => {
  button.hidden = false;
  const label = button.textContent;
  const source = document.getElementById(button.dataset.copy) || button.previousElementSibling;
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(source.textContent);
      button.textContent = 'Copied';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(source);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      button.textContent = 'Text selected for copying';
    }
    setTimeout(() => { button.textContent = label; }, 2200);
  });
});
