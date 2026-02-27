const startBtn = document.getElementById('start');

startBtn.addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  if (!tab?.id) {
    window.close();
    return;
  }

  await chrome.tabs.sendMessage(tab.id, { type: 'START_CAPTURE' });
  window.close();
});
