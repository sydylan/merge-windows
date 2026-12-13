// Merge Windows: moves every tab from every other normal window into the
// window you clicked from. Tabs are moved, not reopened, so pages stay loaded
// and logged in. Tab groups move as whole groups, pinned tabs stay pinned,
// and the order of tabs within each window is kept.

async function mergeInto(targetId) {
  const windows = await chrome.windows.getAll({ populate: true, windowTypes: ['normal'] });
  const target = windows.find(w => w.id === targetId);
  if (!target) return 0;

  // Incognito and regular windows can't share tabs, so only merge like with like.
  const sources = windows.filter(w => w.id !== targetId && w.incognito === target.incognito);
  let pinnedInTarget = target.tabs.filter(t => t.pinned).length;
  let moved = 0;

  for (const win of sources) {
    const tabs = [...win.tabs].sort((a, b) => a.index - b.index);

    // 1. Pinned tabs go to the end of the target's pinned strip.
    for (const tab of tabs.filter(t => t.pinned)) {
      try {
        await chrome.tabs.move(tab.id, { windowId: targetId, index: pinnedInTarget });
        await chrome.tabs.update(tab.id, { pinned: true });
        pinnedInTarget++;
        moved++;
      } catch (e) { console.warn('pinned tab not moved', e); }
    }

    // 2. Everything else, in order: runs of loose tabs move together,
    //    tab groups move whole (keeping name, colour, collapsed state).
    let run = [];
    const flush = async () => {
      if (!run.length) return;
      try {
        await chrome.tabs.move(run, { windowId: targetId, index: -1 });
        moved += run.length;
      } catch (e) { console.warn('tabs not moved', e); }
      run = [];
    };
    const groupsDone = new Set();
    for (const tab of tabs.filter(t => !t.pinned)) {
      if (tab.groupId === -1) { run.push(tab.id); continue; }
      if (groupsDone.has(tab.groupId)) continue;
      await flush();
      groupsDone.add(tab.groupId);
      try {
        await chrome.tabGroups.move(tab.groupId, { windowId: targetId, index: -1 });
        moved += tabs.filter(t => t.groupId === tab.groupId).length;
      } catch (e) { console.warn('group not moved', e); }
    }
    await flush();
  }

  await chrome.windows.update(targetId, { focused: true });
  return moved;
}

async function showResult(moved) {
  await chrome.action.setBadgeBackgroundColor({ color: '#1a73e8' });
  await chrome.action.setBadgeText({ text: moved ? `+${moved}` : '0' });
  setTimeout(() => chrome.action.setBadgeText({ text: '' }), 3000);
}

chrome.action.onClicked.addListener(async (tab) => {
  const moved = await mergeInto(tab.windowId);
  await showResult(moved);
});
