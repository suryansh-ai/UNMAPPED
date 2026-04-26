import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import './index.css'
import { TRPCProvider } from "@/providers/trpc"
import { GoogleProvider } from "@/providers/google"
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <GoogleProvider>
        <TRPCProvider>
          <App />
        </TRPCProvider>
      </GoogleProvider>
    </BrowserRouter>
  </StrictMode>,
)
