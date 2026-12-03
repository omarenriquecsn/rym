import React from 'react';
import { AppRoutes } from './app/AppRoutes';

/**
 * Componente raíz: delega el enrutado a `AppRoutes`.
 */
function App(): React.JSX.Element {
  return <AppRoutes />;
}

export default App;
