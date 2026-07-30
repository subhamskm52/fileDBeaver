<script lang="ts">
  import { onMount } from 'svelte';
  import Toolbar from './components/Toolbar.svelte';
  import Sidebar from './components/Sidebar.svelte';
  import TabBar from './components/TabBar.svelte';
  import DataPreview from './components/DataPreview.svelte';
  import WelcomePanel from './components/WelcomePanel.svelte';
  import StatusBar from './components/StatusBar.svelte';
  import { appState } from './lib/app-state.svelte';

  onMount(() => {
    appState.initEngine();
  });
</script>

<div class="app">
  <Toolbar />

  <div class="workspace">
    <Sidebar />

    <main class="main">
      <TabBar />

      <div class="content">
        {#if appState.activeTab && appState.activePreview}
          <DataPreview
            preview={appState.activePreview}
            filePath={appState.activeTab.file.path}
            format={appState.activeTab.file.format}
          />
        {:else}
          <WelcomePanel />
        {/if}
      </div>
    </main>
  </div>

  <StatusBar />
</div>

<style>
  .app {
    display: flex;
    flex-direction: column;
    height: 100vh;
    overflow: hidden;
  }

  .workspace {
    display: flex;
    flex: 1;
    overflow: hidden;
  }

  .main {
    flex: 1;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    min-width: 0;
  }

  .content {
    flex: 1;
    overflow: hidden;
  }
</style>
