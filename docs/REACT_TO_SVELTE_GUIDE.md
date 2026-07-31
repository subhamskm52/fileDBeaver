# Svelte 5 Guide for React & Next.js Developers

If you are coming from a **React** or **Next.js** background, this guide will help you understand the Svelte 5 codebase instantly by translating concepts you already know into Svelte equivalents.

---

## Cheat Sheet: React vs Svelte 5

| Feature / Concept | React / Next.js | Svelte 5 (This Project) |
| :--- | :--- | :--- |
| **Component Syntax** | JSX / TSX (`.jsx` / `.tsx`) | `.svelte` single-file components |
| **State** | `const [count, setCount] = useState(0)` | `let count = $state(0)` |
| **Computed / Memo** | `const double = useMemo(() => count * 2, [count])` | `let double = $derived(count * 2)` |
| **Component Props** | `function MyComponent({ tab, title })` | `let { tab, title }: Props = $props()` |
| **Component Lifecycle** | `useEffect(() => { ... }, [])` | `onMount(() => { ... })` |
| **Event Handlers** | `onClick={handleClick}` | `onclick={handleClick}` |
| **Conditional Rendering** | `{isReady ? <Table /> : <Spinner />}` | `{#if isReady} <Table /> {:else} <Spinner /> {/if}` |
| **List Rendering** | `{items.map(item => <Item key={item.id} />)}` | `{#each items as item (item.id)} <Item /> {/each}` |
| **Global State** | Context API / Redux / Zustand | Class instance with `$state` runes (`appState`) |
| **Scoped Styles** | CSS Modules / Styled-Components / Tailwind | Built-in `<style>` block (automatically scoped) |

---

## Detailed Comparisons

### 1. Component Structure
In React, components are functions returning JSX:

```tsx
// React
import React, { useState } from 'react';

export default function Counter({ initialCount = 0 }) {
  const [count, setCount] = useState(initialCount);

  return (
    <div className="card">
      <p>Count: {count}</p>
      <button onClick={() => setCount(count + 1)}>Increment</button>
    </div>
  );
}
```

In Svelte, components use `.svelte` single-file format with `<script>`, markup, and `<style>`:

```svelte
<!-- Svelte 5 -->
<script lang="ts">
  interface Props {
    initialCount?: number;
  }

  let { initialCount = 0 }: Props = $props();
  let count = $state(initialCount);
</script>

<div class="card">
  <p>Count: {count}</p>
  <button onclick={() => count++}>Increment</button>
</div>

<style>
  /* CSS in this block is scoped ONLY to this component automatically */
  .card {
    padding: 16px;
    background: #1e1e1e;
  }
</style>
```

---

### 2. State & Reactivity (Svelte 5 Runes)

In React, state updates require setter functions (`setCount(prev => prev + 1)`), and computed state requires `useMemo`.

In **Svelte 5**, state is declared with **Runes** (special compiler keywords starting with `$`).

#### State (`$state`)
```ts
// Declare reactive state
let filterText = $state('');

// Re-assigning or mutating directly triggers fine-grained UI updates!
filterText = 'sales';
```

#### Derived State (`$derived` / `$derived.by`)
Like `useMemo` in React, but automatic (no dependency array needed):

```ts
// Automatically re-calculates whenever filterText or rows change
let filteredRows = $derived.by(() => {
  if (!filterText.trim()) return rows;
  return rows.filter(r => r.name.includes(filterText));
});
```

---

### 3. Global State Management (`app-state.svelte.ts`)

In Next.js or React, global state typically uses Context API, Redux Toolkit, or Zustand.

In Svelte 5, you can create a simple TypeScript class exported as a singleton instance. Properties marked with `$state` inside the class are globally reactive throughout all components!

```ts
// src/lib/app-state.svelte.ts
import { listImportedFiles } from './memfs-store';
import type { ImportedFile } from './types';

class AppState {
  // Global reactive state
  files = $state<ImportedFile[]>([]);
  activeTabId = $state<string | null>(null);

  // Derived property
  activeTab = $derived(this.tabs.find((t) => t.id === this.activeTabId) ?? null);

  // Method to update state
  async importFiles(fileList: File[]) {
    // ...
  }
}

// Export singleton used everywhere
export const appState = new AppState();
```

Inside any component, you just import `appState` and use it directly:

```svelte
<script lang="ts">
  import { appState } from '../lib/app-state.svelte';
</script>

<button onclick={() => appState.openNewQueryConsole()}>
  Tabs open: {appState.tabs.length}
</button>
```

---

### 4. Template Control Flow

#### Conditionals (`{#if}`)
```svelte
{#if appState.activeTab}
  <DataPreview tab={appState.activeTab} />
{:else}
  <WelcomePanel />
{/if}
```

#### Loops (`{#each}`)
Note the key parameter `(tbl.name)` inside parentheses, equivalent to `key={tbl.name}` in React:

```svelte
<ul>
  {#each appState.dbTables as tbl (tbl.name)}
    <li>{tbl.name} ({tbl.rowCount} rows)</li>
  {/each}
</ul>
```

---

### 5. Styles are Scoped by Default
In Svelte, CSS inside `<style>` tags automatically receives unique hash classes during build time. Styles defined inside [`DataPreview.svelte`](file:///Users/subham/CLionProjects/FileDbeaver/src/components/DataPreview.svelte) will **never leak** to [`Sidebar.svelte`](file:///Users/subham/CLionProjects/FileDbeaver/src/components/Sidebar.svelte) or any other component.
