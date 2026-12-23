import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { loadTexturePack } from './engine/texturePack';

void loadTexturePack();

createRoot(document.getElementById('root')!).render(<App />);
