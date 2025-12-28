// Facebook Marketplace Bulk Deleter - Content Script

(function() {
  // Prevent multiple injections
  if (window.fbMarketplaceDeleterInjected) {
    return;
  }
  window.fbMarketplaceDeleterInjected = true;

  let isRunning = false;
  let shouldStop = false;
  let deletedCount = 0;
  let targetCount = 0;
  let intervalMs = 3000;

  // Helper function to wait for a specified time
  function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Helper function to wait for an element to appear
  function waitForElement(selector, timeout = 10000, parent = document) {
    return new Promise((resolve, reject) => {
      const startTime = Date.now();

      const check = () => {
        const element = parent.querySelector(selector);
        if (element) {
          resolve(element);
          return;
        }

        if (Date.now() - startTime > timeout) {
          reject(new Error(`Element not found: ${selector}`));
          return;
        }

        requestAnimationFrame(check);
      };

      check();
    });
  }

  // Helper function to find element by text content
  function findElementByText(text, tagName = '*', parent = document) {
    const elements = parent.querySelectorAll(tagName);
    for (const element of elements) {
      if (element.textContent.trim() === text || element.textContent.includes(text)) {
        return element;
      }
    }
    return null;
  }

  // Helper function to find clickable element by text
  function findClickableByText(text, parent = document) {
    // Look for span elements with the text
    const spans = parent.querySelectorAll('span');
    for (const span of spans) {
      if (span.textContent.trim() === text) {
        // Return the closest clickable parent
        const clickable = span.closest('[role="button"], [role="menuitem"], button, a, div[tabindex]');
        if (clickable) return clickable;
        return span;
      }
    }
    return null;
  }

  // Find the "more options" button (three dots) on a listing
  function findMoreOptionsButton() {
    // Strategy 1: Look for aria-label containing "more" or "options"
    const ariaButtons = document.querySelectorAll('[aria-label*="More"], [aria-label*="more"], [aria-label*="Options"], [aria-label*="options"]');
    for (const btn of ariaButtons) {
      // Make sure it's visible and in a listing card context
      if (btn.offsetParent !== null) {
        return btn;
      }
    }

    // Strategy 2: Look for the three-dot icon button in listing cards
    // These are typically SVG icons or divs with specific styling
    const listingCards = document.querySelectorAll('[data-visualcompletion="ignore-dynamic"]');
    for (const card of listingCards) {
      // Look for buttons/clickable elements with role="button" that might be the menu trigger
      const buttons = card.querySelectorAll('[role="button"]');
      for (const btn of buttons) {
        // The three-dot button usually doesn't have text content or has minimal content
        if (btn.textContent.trim() === '' || btn.querySelector('svg') || btn.querySelector('i')) {
          if (btn.offsetParent !== null) {
            return btn;
          }
        }
      }
    }

    // Strategy 3: Use the user-provided selector as fallback
    const userSelector = '#mount_0_0_4b > div > div:nth-child(1) > div > div.x9f619.x1n2onr6.x1ja2u2z > div > div > div.x78zum5.xdt5ytf.x1t2pt76.x1n2onr6.x1ja2u2z.x10cihs4 > div.x9f619.x2lah0s.x1nhvcw1.x1qjc9v5.xozqiw3.x1q0g3np.x78zum5.x1iyjqo2.x1t2pt76.x1n2onr6.x1ja2u2z > div.x9f619.x1n2onr6.x1ja2u2z.xdt5ytf.x193iq5w.xeuugli.x1r8uery.x1iyjqo2.xs83m0k.x78zum5.x1t2pt76 > div > div > div.x1n2onr6.x1ja2u2z.x9f619.x78zum5.xdt5ytf.x2lah0s.xdj266r.x11t971q.xat24cr.xvc5jky.x36rmqc > div > div:nth-child(2) > div > div > div > div > div > div > div > div.x9f619.x1n2onr6.x1ja2u2z.x78zum5.xdt5ytf.x193iq5w.x1l7klhg.x1iyjqo2.xs83m0k.x2lwn1j.xf7dkkf.xv54qhq.x1k70j0n.xzueoph.xzboxd6.x14l7nz5 > div > div > div:nth-child(2) > div > div > div:nth-child(1) > div > div > div > div.x9f619.x1n2onr6.x1ja2u2z.x78zum5.xdt5ytf.x193iq5w.xeuugli.x1r8uery.x1iyjqo2.xs83m0k.x1icxu4v.x25sj25.xexx8yu.x18d9i69 > div > div.x1daaz14 > div > div:nth-child(4) > div > div > div';
    const fallback = document.querySelector(userSelector);
    if (fallback && fallback.offsetParent !== null) {
      return fallback;
    }

    // Strategy 4: Look for any visible button that seems like a menu trigger in the listings area
    const allButtons = document.querySelectorAll('div[role="button"], span[role="button"]');
    for (const btn of allButtons) {
      const rect = btn.getBoundingClientRect();
      // Check if it's a small button (likely icon button) and visible
      if (rect.width > 0 && rect.width < 60 && rect.height > 0 && rect.height < 60) {
        if (btn.offsetParent !== null && btn.querySelector('svg, i, img')) {
          return btn;
        }
      }
    }

    return null;
  }

  // Find the "Delete listing" option in the dropdown menu
  function findDeleteOption() {
    // Strategy 1: Look for menu items with "Delete listing" text
    const deleteByText = findClickableByText('Delete listing');
    if (deleteByText) return deleteByText;

    // Strategy 2: Look for role="menuitem" with delete text
    const menuItems = document.querySelectorAll('[role="menuitem"], [role="option"]');
    for (const item of menuItems) {
      if (item.textContent.toLowerCase().includes('delete listing')) {
        return item;
      }
    }

    // Strategy 3: User-provided selector
    const userSelector = '#mount_0_0_4b > div > div:nth-child(1) > div > div.x9f619.x1n2onr6.x1ja2u2z > div > div > div:nth-child(2) > div > div > div.xu96u03.xm80bdy.x10l6tqk.x13vifvy > div.x1uvtmcs.x4k7w5x.x1h91t0o.x1beo9mf.xaigb6o.x12ejxvf.x3igimt.xarpa2k.xedcshv.x1lytzrv.x1t2pt76.x7ja8zs.x1n2onr6.x1qrby5j.x1jfb8zj > div > div > div > div > div > div > div.x78zum5.xdt5ytf.x1iyjqo2.x1n2onr6 > div > div:nth-child(6) > div.html-div.xdj266r.x14z9mp.xat24cr.x1lziwak.xexx8yu.xyri2b.x18d9i69.x1c1uobl.x6s0dn4.x78zum5.x1q0g3np.x1iyjqo2.x1qughib.xeuugli > div > div > span';
    const fallback = document.querySelector(userSelector);
    if (fallback) {
      const clickable = fallback.closest('[role="menuitem"], [role="button"], div[tabindex]');
      return clickable || fallback;
    }

    // Strategy 4: Look in any visible popup/menu for delete option
    const popups = document.querySelectorAll('[role="menu"], [role="dialog"], [data-visualcompletion="ignore-dynamic"]');
    for (const popup of popups) {
      if (popup.offsetParent !== null) {
        const deleteItem = findClickableByText('Delete listing', popup);
        if (deleteItem) return deleteItem;
      }
    }

    return null;
  }

  // Find the confirm delete button in the modal
  function findConfirmDeleteButton() {
    // Strategy 1: Look for dialog with "Delete" button
    const dialogs = document.querySelectorAll('[role="dialog"]');
    for (const dialog of dialogs) {
      if (dialog.offsetParent !== null) {
        // Look for buttons with "Delete" text
        const buttons = dialog.querySelectorAll('[role="button"], button');
        for (const btn of buttons) {
          const text = btn.textContent.trim();
          if (text === 'Delete') {
            return btn;
          }
        }
      }
    }

    // Strategy 2: Find by text in any visible context
    const deleteByText = findClickableByText('Delete');
    if (deleteByText && deleteByText.textContent.trim() === 'Delete') {
      return deleteByText;
    }

    // Strategy 3: User-provided selector
    const userSelector = '#mount_0_0_4b > div > div:nth-child(1) > div > div:nth-child(5) > div > div > div.x9f619.x1n2onr6.x1ja2u2z > div > div.x1uvtmcs.x4k7w5x.x1h91t0o.x1beo9mf.xaigb6o.x12ejxvf.x3igimt.xarpa2k.xedcshv.x1lytzrv.x1t2pt76.x7ja8zs.x1n2onr6.x1qrby5j.x1jfb8zj > div > div > div > div.x78zum5.xdt5ytf.x1n7qst7 > div.x1yztbdb > div > div:nth-child(2) > div.x1i10hfl.xjbqb8w.x1ejq31n.x18oe1m7.x1sy0etr.xstzfhl.x972fbf.x10w94by.x1qhh985.x14e42zd.x1ypdohk.x3ct3a4.xdj266r.x14z9mp.xat24cr.x1lziwak.xexx8yu.xyri2b.x18d9i69.x1c1uobl.x16tdsg8.x1hl2dhg.xggy1nq.x1fmog5m.xu25z0z.x140muxe.xo1y3bh.x87ps6o.x1lku1pv.x1a2a7pz.x9f619.x3nfvp2.xdt5ytf.xl56j7k.x1n2onr6.xh8yej3 > div';
    const fallback = document.querySelector(userSelector);
    if (fallback && fallback.offsetParent !== null) {
      return fallback;
    }

    // Strategy 4: Look for primary/danger button in visible modal
    const modalButtons = document.querySelectorAll('[role="dialog"] [role="button"]');
    for (const btn of modalButtons) {
      if (btn.offsetParent !== null && btn.textContent.toLowerCase().includes('delete')) {
        return btn;
      }
    }

    return null;
  }

  // Click an element safely
  function clickElement(element) {
    if (!element) return false;

    try {
      // Try native click first
      element.click();
      return true;
    } catch (e) {
      try {
        // Fallback: dispatch mouse events
        const events = ['mousedown', 'mouseup', 'click'];
        events.forEach(eventType => {
          const event = new MouseEvent(eventType, {
            bubbles: true,
            cancelable: true,
            view: window
          });
          element.dispatchEvent(event);
        });
        return true;
      } catch (e2) {
        console.error('Failed to click element:', e2);
        return false;
      }
    }
  }

  // Delete a single listing
  async function deleteSingleListing() {
    console.log('Looking for more options button...');

    // Step 1: Find and click the "..." menu button
    const menuButton = findMoreOptionsButton();
    if (!menuButton) {
      throw new Error('Could not find the menu button (three dots). Make sure you are on the listings page.');
    }

    console.log('Found menu button, clicking...');
    clickElement(menuButton);
    await sleep(1000);

    // Step 2: Find and click "Delete listing"
    console.log('Looking for delete option...');
    const deleteOption = findDeleteOption();
    if (!deleteOption) {
      throw new Error('Could not find "Delete listing" option in the menu.');
    }

    console.log('Found delete option, clicking...');
    clickElement(deleteOption);
    await sleep(1000);

    // Step 3: Find and click the confirm delete button
    console.log('Looking for confirm delete button...');
    const confirmButton = findConfirmDeleteButton();
    if (!confirmButton) {
      throw new Error('Could not find the confirm delete button.');
    }

    console.log('Found confirm button, clicking...');
    clickElement(confirmButton);
    await sleep(1500);

    console.log('Listing deleted successfully!');
    return true;
  }

  // Main deletion loop
  async function runDeletionLoop() {
    deletedCount = 0;

    while (deletedCount < targetCount && !shouldStop) {
      try {
        // Send progress update
        chrome.runtime.sendMessage({
          type: 'progress',
          current: deletedCount + 1,
          total: targetCount
        });

        await deleteSingleListing();
        deletedCount++;

        console.log(`Deleted ${deletedCount}/${targetCount} listings`);

        // Wait for the specified interval before next deletion
        if (deletedCount < targetCount && !shouldStop) {
          console.log(`Waiting ${intervalMs / 1000} seconds before next deletion...`);
          await sleep(intervalMs);
        }
      } catch (error) {
        console.error('Error during deletion:', error);
        chrome.runtime.sendMessage({
          type: 'error',
          message: error.message
        });
        break;
      }
    }

    isRunning = false;

    if (shouldStop) {
      chrome.runtime.sendMessage({
        type: 'stopped',
        count: deletedCount
      });
    } else {
      chrome.runtime.sendMessage({
        type: 'completed',
        count: deletedCount
      });
    }
  }

  // Message listener
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'startDeletion') {
      if (isRunning) {
        chrome.runtime.sendMessage({
          type: 'error',
          message: 'Deletion is already in progress'
        });
        return;
      }

      isRunning = true;
      shouldStop = false;
      targetCount = message.deleteCount;
      intervalMs = message.interval;

      console.log(`Starting deletion: ${targetCount} listings with ${intervalMs}ms interval`);
      runDeletionLoop();
    } else if (message.action === 'stopDeletion') {
      shouldStop = true;
      console.log('Stop requested');
    }
  });

  console.log('Facebook Marketplace Bulk Deleter content script loaded');
})();
