import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import App from './App';
import { CrmProvider } from '@/store/CrmStore';
import { UiProvider } from '@/store/UiStore';
import '@/styles/global.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <MotionConfig reducedMotion="user">
        <CrmProvider>
          <UiProvider>
            <App />
          </UiProvider>
        </CrmProvider>
      </MotionConfig>
    </BrowserRouter>
  </React.StrictMode>,
);
