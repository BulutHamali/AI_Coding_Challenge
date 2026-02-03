// storage.js
// Simple versioned localStorage helpers with safe parse fallback
(function(){
  const KEY = 'flashcards.app.state.v1';
  const VERSION = 2; // bumped format version for AppState shape

  function safeParse(json) {
    try { return JSON.parse(json); }
    catch (err) { console.warn('storage: parse error', err); return null; }
  }

  function loadState(){
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return null;
      const parsed = safeParse(raw);
      if (!parsed) return null;
      // if already our version, return
      if (typeof parsed.version === 'number' && parsed.version === VERSION) {
        return parsed;
      }

      // Migration: older shape (version 1) stored { state: { decks: [...], cards: {deckId: [{id, question, answer}] }, activeId } }
      const payload = parsed.state || parsed;
      if (!payload) return null;

      // detect old shape
      if (Array.isArray(payload.decks) && payload.cards && (payload.activeId !== undefined)) {
        const migrated = { decks: [], cardsByDeckId: {}, activeDeckId: null, ui: { isModalOpen: false, activeCardIndex: 0 } };
        migrated.decks = payload.decks.map(d => ({ id: String(d.id), name: d.name, createdAt: d.createdAt || Date.now() }));
        Object.keys(payload.cards || {}).forEach(k => {
          const arr = payload.cards[k] || [];
          migrated.cardsByDeckId[String(k)] = arr.map(c => ({ id: String(c.id), front: c.question || '', back: c.answer || '', updatedAt: c.updatedAt || Date.now() }));
        });
        migrated.activeDeckId = payload.activeId ? String(payload.activeId) : (migrated.decks[0]?.id || null);
        return { version: VERSION, state: migrated };
      }

      // if payload already seems close to AppState shape, try to normalize minimally
      if (Array.isArray(payload.decks) && payload.cardsByDeckId) {
        return { version: VERSION, state: payload };
      }
      return null;
    } catch (err) { console.error('storage load failed', err); return null; }
  }

  function saveState(state){
    try {
      const payload = { version: VERSION, state };
      localStorage.setItem(KEY, JSON.stringify(payload));
      return true;
    } catch (err) { console.error('storage save failed', err); return false; }
  }

  // expose globally
  window.loadState = loadState;
  window.saveState = saveState;
})();
