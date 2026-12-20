
import { useEffect, useState, useRef } from 'react'
import {
  Menu as MenuIcon,
  X,
  CalendarDays,
  ChevronDown,
} from 'lucide-react'

import { supabase } from './supabase'
import Calendario from './Calendario.jsx'
import Inicio from './Inicio.jsx'
import Galeria from './Galeria.jsx'
import Contactenos from './Contactenos.jsx'
import Admin from './Admin.jsx'
import { IdiomaProvider, useIdioma } from './i18n.jsx'

import './styles.css'

const limpiar = (t = '') =>
  t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

const urlFoto = (ruta) =>
  supabase.storage.from('gallery').getPublicUrl(ruta).data.publicUrl

function Bandera({ idioma }) {
  const codigo = idioma === 'es' ? 'es' : 'gb'

  return (
    <img
      className="selector-bandera-img"
      src={`https://flagcdn.com/w40/${codigo}.png`}
      srcSet={`https://flagcdn.com/w80/${codigo}.png 2x`}
      alt={idioma === 'es' ? 'Bandera de España' : 'Bandera del Reino Unido'}
    />
  )
}

function AplicacionPublica() {
  const { idioma, cambiarIdioma } = useIdioma()

  const [vista, setVista] = useState(
    window.location.pathname.replace(/\/+$/, '') === '/admin'
      ? 'admin'
      : 'inicio'
  )

  const [fotos, setFotos] = useState([])
  const [menuAbierto, setMenuAbierto] = useState(false)
  const [idiomaAbierto, setIdiomaAbierto] = useState(false)

  const selectorRef = useRef(null)

  const textos = {
    es: {
      menu: [
        ['inicio', 'Inicio'],
        ['calendario', 'Calendario'],
        ['galeria', 'Galería'],
        ['contacto', 'Contáctenos'],
      ],
      reservar: 'Reservar',
      inicio: 'Ir al inicio',
      abrir: 'Abrir menú',
      cerrar: 'Cerrar menú',
      idioma: 'Seleccionar idioma',
      espanol: 'Español',
      ingles: 'Inglés',
    },
    en: {
      menu: [
        ['inicio', 'Home'],
        ['calendario', 'Calendar'],
        ['galeria', 'Gallery'],
        ['contacto', 'Contact'],
      ],
      reservar: 'Book now',
      inicio: 'Go to home',
      abrir: 'Open menu',
      cerrar: 'Close menu',
      idioma: 'Select language',
      espanol: 'Spanish',
      ingles: 'English',
    },
  }[idioma]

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
      setIdiomaAbierto(false)
    }

    window.addEventListener('popstate', manejarHistorial)

    return () => window.removeEventListener('popstate', manejarHistorial)
  }, [])

  // Cerrar el selector al pulsar fuera o presionar Escape.
  useEffect(() => {
    const manejarClickExterior = (evento) => {
      if (
        selectorRef.current &&
        !selectorRef.current.contains(evento.target)
      ) {
        setIdiomaAbierto(false)
      }
    }

    const manejarEscape = (evento) => {
      if (evento.key === 'Escape') {
        setIdiomaAbierto(false)
      }
    }

    document.addEventListener('mousedown', manejarClickExterior)
    document.addEventListener('keydown', manejarEscape)

    return () => {
      document.removeEventListener('mousedown', manejarClickExterior)
      document.removeEventListener('keydown', manejarEscape)
    }
  }, [])

  const seleccionarIdioma = (nuevoIdioma) => {
    cambiarIdioma(nuevoIdioma)
    setIdiomaAbierto(false)
  }

  const ir = (v) => {
    setVista(v)
    setMenuAbierto(false)
    setIdiomaAbierto(false)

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
          aria-label={textos.inicio}
        >
          <img
            src="/logo.webp"
            alt="Casa Mowgly y Aniurka"
          />

          <span className="marca-texto">
            <strong>Casa Mowgly y Aniurka</strong>
            <small>ALOJAMIENTO · VIÑALES, CUBA</small>
          </span>
        </button>

        <div className={`nav-enlaces ${menuAbierto ? 'abierto' : ''}`}>
          {textos.menu.map(([id, texto]) => (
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
            {textos.reservar}
          </button>
        </div>

        <div className="encabezado-acciones">
          {/* Selector desplegable de idioma */}
          <div className="selector-idioma" ref={selectorRef}>
            <button
              type="button"
              className={`selector-idioma-actual ${idiomaAbierto ? 'abierto' : ''}`}
              onClick={() => setIdiomaAbierto((anterior) => !anterior)}
              aria-label={textos.idioma}
              aria-expanded={idiomaAbierto}
              aria-haspopup="true"
            >
              <Bandera idioma={idioma} />

              <span className="selector-codigo">
                {idioma === 'es' ? 'ES' : 'EN'}
              </span>

              <ChevronDown
                size={15}
                className="selector-flecha"
              />
            </button>

            {idiomaAbierto && (
              <div className="selector-idioma-menu">
                <button
                  type="button"
                  className={idioma === 'es' ? 'seleccionado' : ''}
                  onClick={() => seleccionarIdioma('es')}
                >
                  <Bandera idioma="es" />
                  <span>{textos.espanol}</span>
                  {idioma === 'es' && (
                    <span className="selector-check">✓</span>
                  )}
                </button>

                <button
                  type="button"
                  className={idioma === 'en' ? 'seleccionado' : ''}
                  onClick={() => seleccionarIdioma('en')}
                >
                  <Bandera idioma="en" />
                  <span>{textos.ingles}</span>
                  {idioma === 'en' && (
                    <span className="selector-check">✓</span>
                  )}
                </button>
              </div>
            )}
          </div>

          <button
            className="boton-reservar"
            onClick={() => ir('calendario')}
          >
            {textos.reservar}
          </button>
        </div>

        <button
          className="menu-toggle"
          onClick={() => setMenuAbierto(!menuAbierto)}
          aria-label={menuAbierto ? textos.cerrar : textos.abrir}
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

export default function App() {
  return (
    <IdiomaProvider>
      <AplicacionPublica />
    </IdiomaProvider>
  )
}
