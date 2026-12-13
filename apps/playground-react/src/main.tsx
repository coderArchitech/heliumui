import '@heliumui/tokens/all.css';
import '@heliumui/ui/styles/global.css';
import './styles.css';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { DataGridScenario } from './DataGridScenario';
import { DateForm } from './DateForm';
import { OrderForm } from './OrderForm';
import { Overlays } from './Overlays';
import { PilotForm } from './PilotForm';
import { SettingsForm } from './SettingsForm';

/** One page per scenario, picked by path (no router). */
const routes: Record<string, () => React.JSX.Element> = {
  '/scenarios/pilot-form': PilotForm,
  '/scenarios/settings-form': SettingsForm,
  '/scenarios/overlays': Overlays,
  '/scenarios/data-grid': DataGridScenario,
  '/scenarios/date-form': DateForm,
  '/scenarios/order-form': OrderForm,
};

function Index() {
  return (
    <>
      <h1>React playground</h1>
      <ul>
        <li>
          <a href="/scenarios/pilot-form">Pilot form</a>
        </li>
        <li>
          <a href="/scenarios/settings-form">Settings form</a>
        </li>
        <li>
          <a href="/scenarios/overlays">Overlays</a>
        </li>
        <li>
          <a href="/scenarios/data-grid">Data grid</a>
        </li>
        <li>
          <a href="/scenarios/date-form">Date form</a>
        </li>
        <li>
          <a href="/scenarios/order-form">Order form</a>
        </li>
      </ul>
    </>
  );
}

const Page = routes[location.pathname.replace(/\/$/, '')] ?? Index;
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Page />
  </StrictMode>,
);
