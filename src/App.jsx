
import { useEffect, useState } from 'react'
import { Menu as MenuIcon, X, CalendarDays } from 'lucide-react'

import { supabase } from './supabase'
import Calendario from './Calendario.jsx'
import Inicio from './Inicio.jsx'
import Galeria from './Galeria.jsx'
import Contactenos from './Contactenos.jsx'
import Admin from './Admin.jsx'

import './styles.css'

const MENU = [
  ['inicio', 'Inicio'],
  ['calendario', 'Calendario'],
  ['galeria', 'Galería'],
  ['contacto', 'Contáctenos'],
]

const limpiar = (t = '') =>
  t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

const urlFoto = (ruta) =>
  supabase.storage.from('gallery').getPublicUrl(ruta).data.publicUrl

export default function App() {
  const [vista, setVista] = useState(
    window.location.pathname.replace(/\/+$/, '') === '/admin'
      ? 'admin'
      : 'inicio'
  )

  const [fotos, setFotos] = useState([])
  const [menuAbierto, setMenuAbierto] = useState(false)

  const cargarFotos = async () => {
    const { data, error } = await supabase
      .from('gallery_images')
      .select('*')
      .eq('is_visible', true)
      .order('sort_order')

    if (!error) setFotos(data || [])
  }

  useEffect(() => {
    cargarFotos()

    const manejarHistorial = () => {
      const ruta = window.location.pathname.replace(/\/+$/, '')
      setVista(ruta === '/admin' ? 'admin' : 'inicio')
      setMenuAbierto(false)
    }

    window.addEventListener('popstate', manejarHistorial)

    return () => window.removeEventListener('popstate', manejarHistorial)
  }, [])

  const ir = (v) => {
    setVista(v)
    setMenuAbierto(false)

    const ruta = v === 'admin' ? '/admin' : '/'

    if (window.location.pathname !== ruta) {
      window.history.pushState({}, '', ruta)
    }

    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const salirAdmin = async () => {
    await cargarFotos()
    ir('inicio')
  }

  if (vista === 'admin') {
    return (
      <div className="app">
        <Admin onExit={salirAdmin} />
      </div>
    )
  }

  return (
    <div className="app">
      <nav className="encabezado">
        <button
          className="marca"
          onClick={() => ir('inicio')}
          aria-label="Ir al inicio"
        >
          <img src="/logo.png" alt="Logotipo de Casa Mowgly y Aniurka" />

          <span className="marca-texto">
            <strong>Casa Mowgly y Aniurka</strong>
            <small>ALOJAMIENTO · VIÑALES, CUBA</small>
          </span>
        </button>

        <div className={`nav-enlaces ${menuAbierto ? 'abierto' : ''}`}>
          {MENU.map(([id, texto]) => (
            <button
              key={id}
              className={vista === id ? 'activo' : ''}
              onClick={() => ir(id)}
            >
              {texto}
            </button>
          ))}

          <button
            className="reserva-movil"
            onClick={() => ir('calendario')}
          >
            <CalendarDays size={17} />
            Reservar
          </button>
        </div>

        <button
          className="boton-reservar"
          onClick={() => ir('calendario')}
        >
          Reservar
        </button>

        <button
          className="menu-toggle"
          onClick={() => setMenuAbierto(!menuAbierto)}
          aria-label={menuAbierto ? 'Cerrar menú' : 'Abrir menú'}
          aria-expanded={menuAbierto}
        >
          {menuAbierto ? <X size={23} /> : <MenuIcon size={23} />}
        </button>
      </nav>

      <main className={vista === 'calendario' ? 'vista-calendario' : vista}>
        {vista === 'inicio' && (
          <Inicio
            fotos={fotos}
            ir={ir}
            urlFoto={urlFoto}
            limpiar={limpiar}
          />
        )}

        {vista === 'calendario' && <Calendario />}

        {vista === 'galeria' && <Galeria />}

        {vista === 'contacto' && <Contactenos />}
      </main>
    </div>
  )
}
