// Last to load: starts the app once everything else is in place.
start(); lastKeys = keysOf(flatAll()); if (!SY.code) { gatherFolk(); if (foldAll()) save(); }
if (!trip() || trip().id !== S.cur) S.cur = (trip() || {}).id || '';
if (TABS.includes(location.hash.slice(1))) S.tab = location.hash.slice(1); else if (trip() && liveDay(trip()) >= 0) S.tab = 'today';
S.trips.filter(mine).forEach(t => { if (endOf(t) >= today_()) { retitle(t, () => {}); applyRates(t); } });   // usual hours and meals for trips made before they existed
draw(); connect();
if (/^#join-/i.test(location.hash)) { joinWith = decodeURIComponent(location.hash.slice(6)); history.replaceState(null, '', location.pathname); open_('join'); }
if ('serviceWorker' in navigator && location.protocol === 'https:' || location.hostname === 'localhost') navigator.serviceWorker.register('sw.js').catch(() => {});
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
checkVersion();
