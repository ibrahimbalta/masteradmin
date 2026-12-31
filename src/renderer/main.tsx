import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { MobileApp } from './mobile/MobileApp';
import { ensureMobileApi, isMobileRuntime } from './mobile/mobileApi';
import './styles.css';
import './mobile/mobile.css';

const mobileMode = isMobileRuntime();
if (mobileMode) {
  ensureMobileApi();
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {mobileMode ? <MobileApp /> : <App />}
  </StrictMode>,
);
