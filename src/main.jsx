// SPDX-License-Identifier: MIT

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import Modal from 'react-modal';
import log from 'loglevel';

import { UiContextProvider } from '@bastl-react/UiContext';
import { StudioContextProvider } from './StudioContext';
import App from './App.jsx';
import './main.scss';

log.setLevel('info');
Modal.setAppElement('#root');

createRoot(document.getElementById('root')).render(
    <StrictMode>
        <UiContextProvider>
            <StudioContextProvider>
                <App />
            </StudioContextProvider>
        </UiContextProvider>
    </StrictMode>
);
