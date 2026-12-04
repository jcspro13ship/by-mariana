import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import { ProveedorDatos } from './datos'
import './estilos.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ProveedorDatos>
      <App />
    </ProveedorDatos>
  </React.StrictMode>
)
