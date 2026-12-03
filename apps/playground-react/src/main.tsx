import '@heliumui/tokens/all.css';
import '@heliumui/ui/styles/global.css';
import './styles.css';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { PilotForm } from './PilotForm';

/** One page per scenario, picked by path (no router). */
const routes: Record<string, () => React.JSX.Element> = {
  '/scenarios/pilot-form': PilotForm,
};

function Index() {
  return (
    <>
      <h1>React playground</h1>
      <ul>
        <li>
          <a href="/scenarios/pilot-form">Pilot form</a>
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
