import { onMount, Show } from 'solid-js';
import Toolbar from './components/Toolbar';
import Sidebar from './components/Sidebar';
import TabBar from './components/TabBar';
import DataPreview from './components/DataPreview';
import WelcomePanel from './components/WelcomePanel';
import StatusBar from './components/StatusBar';
import { activeTab, initEngine } from './store';

export default function App() {
  onMount(() => {
    initEngine();
  });

  return (
    <div class="app">
      <Toolbar />
      <div class="workspace">
        <Sidebar />
        <main class="main">
          <TabBar />
          <div class="content">
            <Show when={activeTab()} fallback={<WelcomePanel />}>
              {(tab) => <DataPreview tab={tab()} />}
            </Show>
          </div>
        </main>
      </div>
      <StatusBar />
    </div>
  );
}
