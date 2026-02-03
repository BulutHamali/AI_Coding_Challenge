// Accessible modal + in-memory deck & card CRUD + study mode
(() => {
  // AppState: decks, cardsByDeckId, activeDeckId, ui
  const state = {
    decks: [
      { id: '1', name: 'Spanish — Basics', createdAt: Date.now() },
      { id: '2', name: 'Science', createdAt: Date.now() },
      { id: '3', name: 'History', createdAt: Date.now() }
    ],
    cardsByDeckId: {
      '1': [
        { id: '1-1', front: 'How do you say "hello" in Spanish?', back: 'Hola', updatedAt: Date.now() },
        { id: '1-2', front: 'How do you say "thank you" in Spanish?', back: 'Gracias', updatedAt: Date.now() },
        { id: '1-3', front: 'What is the Spanish word for "please"?', back: 'Por favor', updatedAt: Date.now() },
        { id: '1-4', front: 'How do you ask "How are you?" in Spanish?', back: '¿Cómo estás?', updatedAt: Date.now() },
        { id: '1-5', front: 'What is the Spanish number for "five"?', back: 'Cinco', updatedAt: Date.now() }
      ],
      '2': [
        { id: '2-1', front: 'What is the chemical symbol for water?', back: 'H2O', updatedAt: Date.now() },
        { id: '2-2', front: 'What planet is known as the Red Planet?', back: 'Mars', updatedAt: Date.now() },
        { id: '2-3', front: 'What force keeps us on the ground?', back: 'Gravity', updatedAt: Date.now() },
        { id: '2-4', front: 'What gas do plants produce during photosynthesis?', back: 'Oxygen', updatedAt: Date.now() },
        { id: '2-5', front: 'What is the center of an atom called?', back: 'Nucleus', updatedAt: Date.now() }
      ],
      '3': [
        { id: '3-1', front: 'Who was the first President of the United States?', back: 'George Washington', updatedAt: Date.now() },
        { id: '3-2', front: 'In which year did World War II end?', back: '1945', updatedAt: Date.now() },
        { id: '3-3', front: 'What ancient civilization built the pyramids?', back: 'The Egyptians', updatedAt: Date.now() },
        { id: '3-4', front: 'Who wrote the Declaration of Independence?', back: 'Thomas Jefferson', updatedAt: Date.now() },
        { id: '3-5', front: 'What was the name of the ship on which the Pilgrims traveled to North America in 1620?', back: 'The Mayflower', updatedAt: Date.now() }
      ]
    },
    activeDeckId: '1',
    ui: { isModalOpen: false, activeCardIndex: 0 }
  };

  // load persisted state if available (storage.js exposes loadState)
  try {
    if (typeof loadState === 'function') {
      const persisted = loadState();
      if (persisted && persisted.state) {
        const s = persisted.state;
        // if it's already AppState shape
        if (Array.isArray(s.decks) && s.cardsByDeckId) {
          state.decks = s.decks;
          state.cardsByDeckId = s.cardsByDeckId;
          state.activeDeckId = s.activeDeckId || state.decks[0]?.id || null;
          state.ui = s.ui || state.ui;
        }
      }
    }
  } catch (err) {
    console.warn('Could not load persisted state', err);
  }

  // debounce helper
  function debounce(fn, wait) {
    let t = null;
    return function(...args){ clearTimeout(t); t = setTimeout(()=> fn.apply(this, args), wait); };
  }

  // schedule save to localStorage (debounced)
  const scheduleSave = (typeof saveState === 'function') ? debounce(() => {
    try { saveState({ decks: state.decks, cardsByDeckId: state.cardsByDeckId, activeDeckId: state.activeDeckId, ui: state.ui }); }
    catch (e) { console.warn('save failed', e); }
  }, 500) : () => {};

  // Search state and helper
  const searchInput = document.getElementById('card-search');
  const searchCountEl = document.getElementById('search-count');
  let currentFilter = '';
  const applyFilter = (list) => {
    if (!currentFilter) return list;
    const q = currentFilter.toLowerCase();
    return list.filter(c => (c.front||'').toLowerCase().includes(q) || (c.back||'').toLowerCase().includes(q));
  };

  // Elements
  const decksEl = document.getElementById('decks');
  const newDeckBtn = document.getElementById('new-deck');
  const cardsList = document.getElementById('cards-list');
  const addCardBtn = document.getElementById('add-card');
  const cardArea = document.querySelector('.card-area');

  // Deck modal
  const modalOverlay = document.getElementById('modal');
  const modalForm = document.getElementById('modal-form');
  const modalTitle = document.getElementById('modal-title');
  const modalName = document.getElementById('deck-name');
  const modalId = document.getElementById('modal-id');
  const modalCancel = document.getElementById('modal-cancel');

  // Card modal
  const cardModalOverlay = document.getElementById('card-modal');
  const cardModalForm = document.getElementById('card-modal-form');
  const cardModalTitle = document.getElementById('card-modal-title');
  const cardQuestion = document.getElementById('card-question');
  const cardAnswer = document.getElementById('card-answer');
  const cardModalId = document.getElementById('card-modal-id');
  const cardModalCancel = document.getElementById('card-modal-cancel');

  let lastFocused = null;

  function escapeHtml(str) { return String(str||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

  function renderDecks() {
    decksEl.innerHTML = '';
    if (!state.decks.length) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.innerHTML = `
        <svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M3 6h18v2H3V6zm2 4h14v8a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V10z"/></svg>
        <div class="lead">No decks yet</div>
        <p>Create a deck to get started with flashcards.</p>
        <button class="btn" id="empty-create-deck">Create Deck</button>
      `;
      decksEl.appendChild(empty);
      const emptyBtn = document.getElementById('empty-create-deck');
      if (emptyBtn) emptyBtn.addEventListener('click', () => openModal('create'));
      return;
    }

    state.decks.forEach(deck => {
      const li = document.createElement('li');
      li.className = 'deck';
      li.style.display = 'flex';
      li.style.alignItems = 'center';
      li.style.gap = '8px';

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'deck-btn';
      btn.textContent = deck.name;
      btn.dataset.id = deck.id;
      btn.setAttribute('aria-pressed', String(deck.id === state.activeDeckId));
      if (deck.id === state.activeDeckId) btn.classList.add('active');
      btn.addEventListener('click', () => { state.activeDeckId = deck.id; renderDecks(); renderCards(); });

      const tools = document.createElement('div');
      tools.style.display = 'flex';
      tools.style.gap = '6px';
      tools.style.marginLeft = 'auto';

      const edit = document.createElement('button');
      edit.type = 'button'; edit.className = 'btn ghost'; edit.textContent = 'Edit';
      edit.setAttribute('aria-label', `Edit deck ${deck.name}`);
      edit.addEventListener('click', (e) => { e.stopPropagation(); openModal('edit', deck.id); });

      const del = document.createElement('button');
      del.type = 'button'; del.className = 'btn ghost'; del.textContent = 'Delete';
      del.setAttribute('aria-label', `Delete deck ${deck.name}`);
      del.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!confirm(`Delete deck "${deck.name}"?`)) return;
        state.decks = state.decks.filter(d => d.id !== deck.id);
        delete state.cardsByDeckId[deck.id];
        if (state.activeDeckId === deck.id) state.activeDeckId = state.decks[0]?.id || null;
        renderDecks(); renderCards(); scheduleSave();
      });

      const study = document.createElement('button');
      study.type = 'button'; study.className = 'btn ghost'; study.textContent = 'Study';
      study.setAttribute('aria-label', `Study deck ${deck.name}`);
      study.addEventListener('click', (e) => { e.stopPropagation(); enterStudyMode(deck.id); });

      tools.appendChild(study);
      tools.appendChild(edit);
      tools.appendChild(del);

      li.appendChild(btn);
      li.appendChild(tools);
      decksEl.appendChild(li);
    });
  }

  function renderCards() {
    if (!cardsList) return;
    const cards = (state.cardsByDeckId[state.activeDeckId] || []).slice();
    // apply search filter
    const filtered = applyFilter(cards);
    cardsList.innerHTML = '';
    if (!cards.length) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.innerHTML = `
        <svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M12 2a2 2 0 0 0-2 2v6H6a2 2 0 0 0-2 2v6h16v-6a2 2 0 0 0-2-2h-4V4a2 2 0 0 0-2-2z"/></svg>
        <div class="lead">No cards in this deck</div>
        <p>Add cards to the deck to study. Cards appear here and can be flipped.</p>
        <button class="btn" id="empty-add-card">Add Card</button>
      `;
      cardsList.appendChild(empty);
      const emptyBtn = document.getElementById('empty-add-card');
      if (emptyBtn) emptyBtn.addEventListener('click', () => openCardModal('create'));
      if (searchCountEl) searchCountEl.textContent = '';
      return;
    }

    // show count of matches
    if (searchCountEl) searchCountEl.textContent = `${filtered.length}/${cards.length}`;

    if (!filtered.length) {
      const noMatch = document.createElement('div');
      noMatch.className = 'empty-state';
      noMatch.innerHTML = `
        <svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M21 21l-4.35-4.35"/></svg>
        <div class="lead">No matches</div>
        <p>No cards match your search. Clear the search to see all cards.</p>
      `;
      cardsList.appendChild(noMatch);
      return;
    }

    filtered.forEach(card => {
      const li = document.createElement('li');
      li.style.listStyle = 'none';
      const article = document.createElement('article');
      article.className = 'card';
      article.dataset.id = card.id;
      article.tabIndex = 0;
      article.setAttribute('role', 'button');
      article.setAttribute('aria-pressed', 'false');
      article.setAttribute('aria-label', `Card: ${card.front}`);
      article.innerHTML = `
        <div class="card-inner">
          <div class="card-front card-face">${escapeHtml(card.front)}</div>
          <div class="card-back card-face">${escapeHtml(card.back)}</div>
        </div>
        <div class="card-tools">
          <button class="btn ghost btn-edit" data-action="edit" aria-label="Edit card">Edit</button>
          <button class="btn ghost btn-delete" data-action="delete" aria-label="Delete card">Delete</button>
        </div>
      `;
      li.appendChild(article);
      cardsList.appendChild(li);
    });
  }

  // Modal helpers (deck)
  function openModal(mode='create', id){
    lastFocused = document.activeElement;
    modalOverlay.setAttribute('aria-hidden','false'); modalOverlay.style.display='flex'; document.body.style.overflow='hidden';
    if (mode==='create'){ modalTitle.textContent='New Deck'; modalName.value=''; modalId.value=''; }
    else { const deck = state.decks.find(d=>d.id===id); modalTitle.textContent='Edit Deck'; modalName.value=deck?deck.name:''; modalId.value=deck?deck.id:''; }
    setTimeout(()=>modalName.focus(),0);
    window.addEventListener('keydown', modalKeyDown);
    modalOverlay.addEventListener('click', overlayClick);
  }
  function closeModal(){ modalOverlay.setAttribute('aria-hidden','true'); modalOverlay.style.display='none'; document.body.style.overflow=''; window.removeEventListener('keydown', modalKeyDown); modalOverlay.removeEventListener('click', overlayClick); if(lastFocused && lastFocused.focus) lastFocused.focus(); }
  function overlayClick(e){ if (e.target===modalOverlay) closeModal(); }
  function modalKeyDown(e){ if (e.key==='Escape') closeModal(); if (e.key==='Tab') trapFocus(e, modalOverlay); }

  modalCancel.addEventListener('click', () => closeModal());
  modalForm.addEventListener('submit', (e) => {
    e.preventDefault(); const name = modalName.value.trim(); if (!name) return; const id = modalId.value ? String(modalId.value) : null;
    if (id){ const d = state.decks.find(x=>x.id===id); if (d) d.name = name; }
    else { const newDeck={ id: String(Date.now()), name, createdAt: Date.now() }; state.decks.push(newDeck); state.cardsByDeckId[newDeck.id]=[]; state.activeDeckId=newDeck.id; }
    renderDecks(); renderCards(); scheduleSave(); closeModal();
  });

  // Card modal helpers
  function openCardModal(mode='create', id){ lastFocused = document.activeElement; cardModalOverlay.setAttribute('aria-hidden','false'); cardModalOverlay.style.display='flex'; document.body.style.overflow='hidden';
    if (mode==='create'){ cardModalTitle.textContent='New Card'; cardQuestion.value=''; cardAnswer.value=''; cardModalId.value=''; }
    else { const card = (state.cardsByDeckId[state.activeDeckId]||[]).find(c=>c.id===String(id)); cardModalTitle.textContent='Edit Card'; cardQuestion.value=card?card.front:''; cardAnswer.value=card?card.back:''; cardModalId.value=card?card.id:''; }
    setTimeout(()=>cardQuestion.focus(),0); window.addEventListener('keydown', cardModalKeyDown); cardModalOverlay.addEventListener('click', cardOverlayClick);
  }
  function closeCardModal(){ cardModalOverlay.setAttribute('aria-hidden','true'); cardModalOverlay.style.display='none'; document.body.style.overflow=''; window.removeEventListener('keydown', cardModalKeyDown); cardModalOverlay.removeEventListener('click', cardOverlayClick); if(lastFocused && lastFocused.focus) lastFocused.focus(); }
  function cardOverlayClick(e){ if (e.target===cardModalOverlay) closeCardModal(); }
  function cardModalKeyDown(e){ if (e.key==='Escape') closeCardModal(); if (e.key==='Tab') trapFocus(e, cardModalOverlay); }

  cardModalCancel.addEventListener('click', () => closeCardModal());

  cardModalForm.addEventListener('submit', (e) => {
    e.preventDefault(); const q = cardQuestion.value.trim(); const a = cardAnswer.value.trim(); if (!q || !a) return; const id = cardModalId.value ? String(cardModalId.value) : null; const list = state.cardsByDeckId[state.activeDeckId] = state.cardsByDeckId[state.activeDeckId] || [];
    if (id){ const c = list.find(x=>x.id===id); if (c) { c.front=q; c.back=a; c.updatedAt = Date.now(); } }
    else { list.push({ id: String(Date.now()), front:q, back:a, updatedAt: Date.now() }); }
    renderCards(); scheduleSave(); closeCardModal();
  });

  addCardBtn.addEventListener('click', () => openCardModal('create'));

  // Delegated events for cards: flip, edit, delete
  if (cardsList) {
    // wire search input (debounced)
    if (searchInput) {
      const onSearch = debounce((e) => {
        currentFilter = (e.target.value || '').trim();
        renderCards();
      }, 300);
      searchInput.addEventListener('input', onSearch);
    }
    cardsList.addEventListener('click', (e) => {
      const actionEl = e.target.closest('[data-action]');
      const cardEl = e.target.closest('.card');
      if (!cardEl) return;
      const id = String(cardEl.dataset.id);
      if (actionEl) {
        const action = actionEl.dataset.action;
        if (action === 'edit') openCardModal('edit', id);
        else if (action === 'delete') { if (!confirm('Delete this card?')) return; state.cardsByDeckId[state.activeDeckId] = (state.cardsByDeckId[state.activeDeckId]||[]).filter(c=>c.id!==String(id)); renderCards(); scheduleSave(); }
        return;
      }
      const flipped = cardEl.classList.toggle('is-flipped');
      cardEl.setAttribute('aria-pressed', flipped ? 'true' : 'false');
      // schedule save (UI-only flip state isn't persisted to model here)
      scheduleSave();
    });

    cardsList.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        const cardEl = e.target.closest('.card');
        if (cardEl) {
          e.preventDefault();
          const flipped = cardEl.classList.toggle('is-flipped');
          cardEl.setAttribute('aria-pressed', flipped ? 'true' : 'false');
          scheduleSave();
        }
      }
    });
  }

  function trapFocus(e, container){
    if (e.key !== 'Tab') return;
    const focusable = container.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
    const nodes = Array.from(focusable).filter(n => n.offsetParent !== null);
    if (!nodes.length) return;
    const first = nodes[0], last = nodes[nodes.length-1];
    if (e.shiftKey && document.activeElement === first){ e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last){ e.preventDefault(); first.focus(); }
  }

  // Study mode implementation
  // Initializes index, renders current card, handles keyboard shortcuts, and cleans up listeners on exit.
  function enterStudyMode(deckId) {
    const deckCards = (state.cardsByDeckId[deckId] || []).slice();
    if (!deckCards.length) { alert('No cards in this deck.'); return; }

    // preserve original content so we can restore
    const originalInner = cardArea.innerHTML;
    cardArea.classList.add('study-mode');

    let idx = 0;
    let flipped = false;

    // build study UI
    cardArea.innerHTML = '';
    const studyWrap = document.createElement('div');
    studyWrap.style.display = 'flex';
    studyWrap.style.flexDirection = 'column';
    studyWrap.style.alignItems = 'center';
    studyWrap.style.justifyContent = 'center';
    studyWrap.style.gap = '12px';

    const stage = document.createElement('article');
    stage.className = 'card';
    stage.style.width = 'min(720px,100%)';
    stage.style.height = '320px';
    stage.innerHTML = `
      <div class="card-inner">
        <div class="card-front card-face"></div>
        <div class="card-back card-face"></div>
      </div>
    `;
    stage.setAttribute('role', 'region');
    stage.setAttribute('aria-live', 'polite');
    stage.setAttribute('aria-label', 'Study card');

    const controls = document.createElement('div');
    controls.style.display='flex'; controls.style.gap='8px'; controls.style.marginTop='8px';

    const prevBtn = document.createElement('button'); prevBtn.className='btn ghost'; prevBtn.textContent='Prev'; prevBtn.setAttribute('aria-label','Previous card');
    const flipBtn = document.createElement('button'); flipBtn.className='btn'; flipBtn.textContent='Flip'; flipBtn.setAttribute('aria-label','Flip card');
    const nextBtn = document.createElement('button'); nextBtn.className='btn ghost'; nextBtn.textContent='Next'; nextBtn.setAttribute('aria-label','Next card');
    const exitBtn = document.createElement('button'); exitBtn.className='btn ghost'; exitBtn.textContent='Exit'; exitBtn.setAttribute('aria-label','Exit study mode');

    controls.appendChild(prevBtn); controls.appendChild(flipBtn); controls.appendChild(nextBtn); controls.appendChild(exitBtn);
    studyWrap.appendChild(stage); studyWrap.appendChild(controls);
    cardArea.appendChild(studyWrap);

    const inner = stage.querySelector('.card-inner');
    const front = stage.querySelector('.card-front');
    const back = stage.querySelector('.card-back');

    function render() {
      const c = deckCards[idx];
      front.textContent = c.front;
      back.textContent = c.back;
      if (flipped) stage.classList.add('is-flipped'); else stage.classList.remove('is-flipped');
    }

    function next() { idx = (idx + 1) % deckCards.length; flipped = false; render(); }
    function prev() { idx = (idx - 1 + deckCards.length) % deckCards.length; flipped = false; render(); }
    function toggleFlip() { flipped = !flipped; render(); }

    // keyboard handlers
    function onKey(e){
      if (e.key === 'ArrowRight') next();
      else if (e.key === 'ArrowLeft') prev();
      else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); toggleFlip(); }
      else if (e.key === 'Escape') { exit(); }
    }

    // attach handlers
    prevBtn.addEventListener('click', prev);
    nextBtn.addEventListener('click', next);
    flipBtn.addEventListener('click', toggleFlip);
    exitBtn.addEventListener('click', exit);
    window.addEventListener('keydown', onKey);

    render();

    // cleanup and restore
    function exit(){
      window.removeEventListener('keydown', onKey);
      prevBtn.removeEventListener('click', prev);
      nextBtn.removeEventListener('click', next);
      flipBtn.removeEventListener('click', toggleFlip);
      exitBtn.removeEventListener('click', exit);
      cardArea.classList.remove('study-mode');
      cardArea.innerHTML = originalInner;
      renderCards();
    }

    // return a function to allow programmatic exit if needed
    return exit;
  }

  // expose globally for convenience
  window.enterStudyMode = enterStudyMode;

  // Wire new deck button
  newDeckBtn.addEventListener('click', () => openModal('create'));

  // initial render
  renderDecks(); renderCards();

})();
