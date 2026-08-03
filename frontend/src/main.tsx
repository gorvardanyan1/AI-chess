import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
// Imported for its side effect: i18next must be initialised before any
// component calls useTranslation during the first render.
import './i18n/config';
import './styles/index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
