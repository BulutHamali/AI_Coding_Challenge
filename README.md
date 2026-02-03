# Flashcards App — Accessibility & Study Mode Lab

This repository contains a small Flashcards web app (HTML/CSS/JS) built during the lab. It includes:

- Card create/edit/delete with delegated events
- 3D flip animation for cards
- Accessible empty-states, ARIA enhancements, and keyboard support
- Simple persistence helpers (`storage.js`) with versioning and migration
- A headless a11y audit script (`run_a11y.js`) that uses Puppeteer + axe-core

## Quick start

1. Open `index.html` in your browser to run the app locally (no build step required).
2. Optional: run the automated accessibility audit (requires Node.js + npm):

```bash
npm install
node run_a11y.js
```

The audit script will serve the folder, open the page headlessly, run axe-core, and print results.


## Reflection 

- Where AI saved time:
  - The AI rapidly scaffolded UI changes, modal helpers, delegated event wiring, and CSS flip styles. That saved hours of repetitive DOM-manipulation and CSS tuning, letting me focus on accessibility and correct state management.

- One AI bug I identified and how I fixed it:
  - Bug: The AI initially produced a broken `app.js` where parts of the `state` object were split and nested incorrectly, causing syntax errors and runtime failures.
  - Fix: I replaced the broken file with a clean, consolidated implementation, then refactored the state into a consistent `AppState` model (`decks`, `cardsByDeckId`, `activeDeckId`, `ui`) and updated all references. This fixed runtime errors and made migration straightforward.

- A code snippet I refactored for clarity (before → after):

  Before (original ad-hoc state):
  ```js
  const state = {
    decks: [ { id: 1, name: 'Spanish' }, ... ],
    activeId: 1,
    cards: { 1: [ { id:1, question:'Q', answer:'A' } ] }
  };
  ```

  After (AppState model used for clarity and persistence):
  ```js
  const state = {
    decks: [{ id: '1', name:'Spanish', createdAt: 123 }],
    cardsByDeckId: { '1': [{ id:'1', front:'Q', back:'A', updatedAt: 123 }] },
    activeDeckId: '1',
    ui: { isModalOpen:false, activeCardIndex:0 }
  };
  ```

- One accessibility improvement I added:
  - Added accessible empty-state components with descriptive copy and focusable CTAs, added `role="button"` and `aria-pressed` to flip-able card elements, keyboard handlers for Enter/Space, and `aria-live` regions for dynamic match counts so screen reader users know when search results change.

- What prompt changes improved AI output:
  - Being explicit about the desired data model (AppState) and listing required features (delegated events, accessible empty states, versioned storage) produced much cleaner, focused code.
  - Asking the AI to produce small, testable steps and to use a todo/list approach reduced large, error-prone edits and made the refactor iterative and verifiable.

