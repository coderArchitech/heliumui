// Server component page; SettingsForm is a client component and is server-rendered first.
import { SettingsForm } from '../../../src/SettingsForm';

export default function Page() {
  return <SettingsForm />;
}
