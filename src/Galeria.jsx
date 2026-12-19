
import { useEffect, useState } from 'react'
import {
  X,
  ChevronLeft,
  ChevronRight,
  Images,
  Expand,
} from 'lucide-react'

import { supabase } from './supabase'
import './Galeria.css'

const SECCIONES = [
  {
    id: 'terraza compartida',
    nombre: 'Terraza compartida',
    descripcion: 'Disfruta de las vistas y del entorno natural de Viñales.'
  },

  {
    id: 'habitacion',
    nombre: 'Habitación',
    descripcion: 'Un rincón acogedor pensado para tu descanso.'
  },

  {
    id: 'baño',
    nombre: 'Baño',
    descripcion: 'Un espacio cuidado y preparado para tu comodidad.'
  },

  {
    id: 'patio compartido',
    nombre: 'Patio compartido',
    descripcion: 'Un espacio para disfrutar del aire libre y la tranquilidad.'
  },
  {
    id: 'sala compartida',
    nombre: 'Sala compartida',
    descripcion: 'Un espacio cómodo para relajarse y compartir.'
  },
  
]

const limpiar = (texto = '') =>
  texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()

export default function Galeria() {
  const [fotos, setFotos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [seleccionada, setSeleccionada] = useState(null)

  // Cargar las fotografías públicas de Supabase.
  useEffect(() => {
    let activa = true

    const cargarFotos = async () => {
      setCargando(true)
      setError('')

      const { data, error: errorCarga } = await supabase
        .from('gallery_images')
        .select('*')
        .eq('is_visible', true)
        .order('sort_order', { ascending: true })

      if (!activa) return

      if (errorCarga) {
        setError('No se pudieron cargar las fotografías. Inténtelo de nuevo.')
        setFotos([])
      } else {
        setFotos(data || [])
      }

      setCargando(false)
    }

    cargarFotos()

    return () => {
      activa = false
    }
  }, [])

  // Animaciones de aparición al entrar en pantalla.
  useEffect(() => {
    const elementos = document.querySelectorAll(
      '.pagina-galeria [data-galeria-anim]'
    )

    const reducido = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches

    if (reducido || !('IntersectionObserver' in window)) {
      elementos.forEach((elemento) => {
        elemento.setAttribute('data-galeria-visto', '')
      })
      return
    }

    const observador = new IntersectionObserver(
      (entradas) => {
        entradas.forEach((entrada) => {
          if (entrada.isIntersecting) {
            entrada.target.setAttribute('data-galeria-visto', '')
            observador.unobserve(entrada.target)
          }
        })
      },
      {
        threshold: 0.08,
        rootMargin: '0px 0px -35px 0px',
      }
    )

    elementos.forEach((elemento, indice) => {
      elemento.style.transitionDelay = `${Math.min(indice * 70, 350)}ms`
      observador.observe(elemento)
    })

    return () => observador.disconnect()
  }, [fotos, cargando])

  // Obtener la dirección pública de cada fotografía.
  const obtenerUrl = (foto) => {
    if (!foto.storage_path) return ''

    return supabase.storage
      .from('gallery')
      .getPublicUrl(foto.storage_path)
      .data.publicUrl
  }

  // Organizar las fotografías en las secciones fijas.
 const normalizarCategoria = (texto = '') =>
  String(texto)
    .normalize('NFC')
    .trim()
    .replace(/\s+/g, ' ')
    .toLocaleLowerCase('es')

const fotosPorSeccion = (seccion) => {
  const categoriaBuscada = normalizarCategoria(seccion.id)

  return fotos.filter(
    (foto) => normalizarCategoria(foto.category) === categoriaBuscada
  )
}

  // Abrir una fotografía.
  const abrirFoto = (foto, seccion) => {
    setSeleccionada({
      foto,
      seccion,
    })
  }

  // Cerrar el lightbox.
  const cerrarFoto = () => {
    setSeleccionada(null)
  }

  // Navegar entre fotografías de la misma sección.
  const navegarFoto = (direccion) => {
    if (!seleccionada) return

    const lista = fotosPorSeccion(seleccionada.seccion)
    const indice = lista.findIndex(
      (foto) => foto.id === seleccionada.foto.id
    )

    const nuevoIndice =
      (indice + direccion + lista.length) % lista.length

    setSeleccionada({
      foto: lista[nuevoIndice],
      seccion: seleccionada.seccion,
    })
  }

  // Controles de teclado del lightbox.
  useEffect(() => {
    if (!seleccionada) return

    const manejarTeclado = (e) => {
      if (e.key === 'Escape') cerrarFoto()
      if (e.key === 'ArrowRight') navegarFoto(1)
      if (e.key === 'ArrowLeft') navegarFoto(-1)
    }

    document.addEventListener('keydown', manejarTeclado)
    document.body.style.overflow = 'hidden'

    return () => {
      document.removeEventListener('keydown', manejarTeclado)
      document.body.style.overflow = ''
    }
  }, [seleccionada])

  const cantidadTotal = fotos.length

  return (
    <section className="pagina-galeria">

      {/* PRESENTACIÓN */}
      <header className="galeria-intro">
        <span
          className="galeria-sobrelinea"
          data-galeria-anim
        >
          CASA MOWGLY Y ANIURKA
        </span>

        <h1 data-galeria-anim>
          Nuestra galería
        </h1>

        <p data-galeria-anim>
          Cada rincón tiene algo especial. Te invitamos a descubrir
          nuestra casa y los espacios que harán de tu estancia
          una experiencia inolvidable.
        </p>

        {!cargando && !error && (
          <div className="galeria-contador" data-galeria-anim>
            <Images size={17} />
            <span>
              {cantidadTotal} {cantidadTotal === 1 ? 'fotografía' : 'fotografías'}
            </span>
          </div>
        )}
      </header>

      {/* ESTADO DE CARGA */}
      {cargando && (
        <div className="galeria-estado">
          <span className="galeria-spinner" />
          <p>Cargando nuestra galería...</p>
        </div>
      )}

      {/* ERROR */}
      {!cargando && error && (
        <div className="galeria-estado galeria-error">
          <p>{error}</p>
          <button
            className="galeria-reintentar"
            onClick={() => window.location.reload()}
          >
            Volver a intentar
          </button>
        </div>
      )}

      {/* GALERÍA */}
      {!cargando && !error && (
        <>
          {SECCIONES.map((seccion, indice) => {
            const lista = fotosPorSeccion(seccion)

            // No mostrar secciones que todavía no tengan fotografías.
            if (!lista.length) return null

            return (
              <section
                className="galeria-seccion"
                key={seccion.id}
              >
                <div
                  className="galeria-seccion-cabecera"
                  data-galeria-anim
                >
                  <div>
                    <span className="galeria-numero">
                      {String(indice + 1).padStart(2, '0')}
                    </span>

                    <h2>{seccion.nombre}</h2>

                    <p>{seccion.descripcion}</p>
                  </div>

                  <span className="galeria-total">
                    {lista.length} {lista.length === 1 ? 'foto' : 'fotos'}
                  </span>
                </div>

                <div className="galeria-cuadricula">
                  {lista.map((foto, fotoIndice) => {
                    const url = obtenerUrl(foto)

                    return (
                      <button
                        className={`galeria-foto galeria-foto-${fotoIndice % 5}`}
                        key={foto.id}
                        type="button"
                        onClick={() => abrirFoto(foto, seccion)}
                        aria-label={`Ampliar fotografía ${foto.alt_text || foto.caption || seccion.nombre}`}
                        data-galeria-anim
                      >
                        <img
                          src={url}
                          alt={foto.alt_text || foto.caption || seccion.nombre}
                          loading="lazy"
                        />

                        <span className="galeria-foto-overlay">
                          <Expand size={22} />
                        </span>

                        {foto.caption && (
                          <span className="galeria-pie-foto">
                            {foto.caption}
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>
              </section>
            )
          })}

          {cantidadTotal === 0 && (
            <div className="galeria-vacia">
              <Images size={38} strokeWidth={1.3} />
              <h2>Pronto habrá fotografías</h2>
              <p>
                Estamos preparando nuestra galería para mostrarte
                cada rincón de Casa Mowgly y Aniurka.
              </p>
            </div>
          )}
        </>
      )}

      {/* LIGHTBOX */}
      {seleccionada && (
        <div
          className="galeria-lightbox"
          onClick={cerrarFoto}
          role="presentation"
        >
          <button
            className="galeria-cerrar"
            onClick={cerrarFoto}
            aria-label="Cerrar fotografía"
            type="button"
          >
            <X size={25} />
          </button>

          <button
            className="galeria-anterior"
            onClick={(e) => {
              e.stopPropagation()
              navegarFoto(-1)
            }}
            aria-label="Fotografía anterior"
            type="button"
          >
            <ChevronLeft size={32} />
          </button>

          <div
            className="galeria-lightbox-contenido"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={obtenerUrl(seleccionada.foto)}
              alt={
                seleccionada.foto.alt_text ||
                seleccionada.foto.caption ||
                seleccionada.seccion.nombre
              }
            />

            <div className="galeria-lightbox-info">
              <div>
                <span>{seleccionada.seccion.nombre}</span>
                {seleccionada.foto.caption && (
                  <p>{seleccionada.foto.caption}</p>
                )}
              </div>

              <small>
                {fotosPorSeccion(seleccionada.seccion).findIndex(
                  (foto) => foto.id === seleccionada.foto.id
                ) + 1}
                {' / '}
                {fotosPorSeccion(seleccionada.seccion).length}
              </small>
            </div>
          </div>

          <button
            className="galeria-siguiente"
            onClick={(e) => {
              e.stopPropagation()
              navegarFoto(1)
            }}
            aria-label="Fotografía siguiente"
            type="button"
          >
            <ChevronRight size={32} />
         </button>
        </div>
    )}

    </section>
  )
}
