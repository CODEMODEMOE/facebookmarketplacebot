document.addEventListener('DOMContentLoaded', () => {
  const deleteCountInput = document.getElementById('deleteCount');
  const intervalInput = document.getElementById('interval');
  const startBtn = document.getElementById('startBtn');
  const stopBtn = document.getElementById('stopBtn');
  const statusDiv = document.getElementById('status');
  const progressDiv = document.getElementById('progress');

  let isRunning = false;

  function updateStatus(message, type = '') {
    statusDiv.textContent = message;
    statusDiv.className = 'status active';
    if (type) {
      statusDiv.classList.add(type);
    }
  }

  function updateProgress(current, total) {
    progressDiv.textContent = `Progress: ${current} / ${total} listings deleted`;
  }

  function setRunningState(running) {
    isRunning = running;
    startBtn.disabled = running;
    stopBtn.disabled = !running;
    deleteCountInput.disabled = running;
    intervalInput.disabled = running;
  }

  startBtn.addEventListener('click', async () => {
    const deleteCount = parseInt(deleteCountInput.value, 10);
    const interval = parseInt(intervalInput.value, 10);

    if (isNaN(deleteCount) || deleteCount < 1) {
      updateStatus('Please enter a valid number of listings to delete', 'error');
      return;
    }

    if (isNaN(interval) || interval < 1) {
      updateStatus('Please enter a valid interval (minimum 1 second)', 'error');
      return;
    }

    // Get the active tab
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    if (!tab.url || !tab.url.includes('facebook.com/marketplace')) {
      updateStatus('Please navigate to Facebook Marketplace first', 'error');
      return;
    }

    setRunningState(true);
    updateStatus('Starting deletion process...', 'running');
    updateProgress(0, deleteCount);

    try {
      // Inject the content script
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ['content.js']
      });

      // Send message to start deletion
      chrome.tabs.sendMessage(tab.id, {
        action: 'startDeletion',
        deleteCount: deleteCount,
        interval: interval * 1000 // Convert to milliseconds
      });
    } catch (error) {
      updateStatus(`Error: ${error.message}`, 'error');
      setRunningState(false);
    }
  });

  stopBtn.addEventListener('click', async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    try {
      chrome.tabs.sendMessage(tab.id, { action: 'stopDeletion' });
      updateStatus('Stopping...', 'running');
    } catch (error) {
      updateStatus('Error stopping deletion', 'error');
    }
  });

  // Listen for messages from content script
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    switch (message.type) {
      case 'progress':
        updateProgress(message.current, message.total);
        updateStatus(`Deleting listing ${message.current} of ${message.total}...`, 'running');
        break;
      case 'completed':
        updateStatus(`Successfully deleted ${message.count} listings!`, 'success');
        setRunningState(false);
        break;
      case 'stopped':
        updateStatus(`Stopped. Deleted ${message.count} listings.`, 'success');
        setRunningState(false);
        break;
      case 'error':
        updateStatus(`Error: ${message.message}`, 'error');
        setRunningState(false);
        break;
    }
  });
});
