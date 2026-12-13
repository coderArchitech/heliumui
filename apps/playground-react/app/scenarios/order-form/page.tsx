// Server component page; OrderForm is a client component and is server-rendered first.
import { OrderForm } from '../../../src/OrderForm';

export default function Page() {
  return <OrderForm />;
}
