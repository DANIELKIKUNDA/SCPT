import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { UpdateNotice } from './components/UpdateNotice'
import './styles.css'
import './studio.css'
import './intro.css'
import './welcome.css'
import './editor-polish.css'
import {welcome} from './intro'

welcome(true)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App /><UpdateNotice />
  </StrictMode>
)