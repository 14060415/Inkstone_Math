import React from 'react';
import ReactDOM from 'react-dom/client';
import '@inkstone/ui/tokens.css';
import '@inkstone/ui/base.css';
import '@inkstone/ui/scrollbar.css';
import './styles/app-layout.css';
import './styles/markdown.css';
import App from './App';

ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
        <App />
    </React.StrictMode>
);
