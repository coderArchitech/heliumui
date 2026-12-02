// Server component page; PilotForm is a client component and is server-rendered first (SSR smoke).
import { PilotForm } from '../../../src/PilotForm';

export default function Page() {
  return <PilotForm />;
}
