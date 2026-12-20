import { useEffect, useState } from 'react'
import {
  X,
  ChevronLeft,
  ChevronRight,
  Images,
  Expand,
} from 'lucide-react'

import { supabase } from './supabase'
import { useIdioma } from './i18n.jsx'
import './Galeria.css'

const SECCIONES = [
  {
    id: 'terraza compartida',
    es: {
      nombre: 'Terraza compartida',
      descripcion: 'Disfruta de las vistas y del entorno natural de Viñales.'
    },
    en: {
      nombre: 'Shared terrace',
      descripcion: 'Enjoy the views and natural surroundings of Viñales.'
    }
  },
  {
    id: 'habitacion',
    es: {
      nombre: 'Habitación',
      descripcion: 'Un rincón acogedor pensado para tu descanso.'
    },
    en: {
      nombre: 'Bedroom',
      descripcion: 'A cozy space designed for your comfort and rest.'
    }
  },
  {
    id: 'baño',
    es: {
      nombre: 'Baño',
      descripcion: 'Un espacio cuidado y preparado para tu comodidad.'
    },
    en: {
      nombre: 'Bathroom',
      descripcion: 'A well-kept space prepared for your comfort.'
    }
  },
  {
    id: 'patio compartido',
    es: {
      nombre: 'Patio compartido',
      descripcion: 'Un espacio para disfrutar del aire libre y la tranquilidad.'
    },
    en: {
      nombre: 'Shared patio',
      descripcion: 'A place to enjoy the outdoors and peaceful surroundings.'
    }
  },
  {
    id: 'sala compartida',
    es: {
      nombre: 'Sala compartida',
      descripcion: 'Un espacio cómodo para relajarse y compartir.'
    },
    en: {
      nombre: 'Shared living room',
      descripcion: 'A comfortable space to relax and spend time together.'
    }
  },
]

const normalizarCategoria = (texto = '') =>
  String(texto)
    .normalize('NFC')
    .trim()
    .replace(/\s+/g, ' ')
    .toLocaleLowerCase('es')

export default function Galeria() {
  const { idioma } = useIdioma()
  const ingles = idioma === 'en'

  const t = ingles
    ? {
        titulo: 'Our gallery',
        intro: 'Every corner has something special. We invite you to discover our home and the spaces that will make your stay unforgettable.',
        photo: 'photo',
        photos: 'photos',
        loading: 'Loading our gallery...',
        error: 'We could not load the photographs. Please try again.',
        retry: 'Try again',
        emptyTitle: 'Photos coming soon',
        emptyText: 'We are preparing our gallery to show you every corner of Casa Mowgly y Aniurka.',
        close: 'Close photo',
        previous: 'Previous photo',
        next: 'Next photo',
        enlarge: 'Enlarge photo',
      }
    : {
        titulo: 'Nuestra galería',
        intro: 'Cada rincón tiene algo especial. Te invitamos a descubrir nuestra casa y los espacios que harán de tu estancia una experiencia inolvidable.',
        photo: 'foto',
        photos: 'fotos',
        loading: 'Cargando nuestra galería...',
        error: 'No se pudieron cargar las fotografías. Inténtelo de nuevo.',
        retry: 'Volver a intentar',
        emptyTitle: 'Pronto habrá fotografías',
        emptyText: 'Estamos preparando nuestra galería para mostrarte cada rincón de Casa Mowgly y Aniurka.',
        close: 'Cerrar fotografía',
        previous: 'Fotografía anterior',
        next: 'Fotografía siguiente',
        enlarge: 'Ampliar fotografía',
      }

  const [fotos, setFotos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [seleccionada, setSeleccionada] = useState(null)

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
        setError(t.error)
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
  }, [fotos, cargando, idioma])

  const obtenerUrl = (foto) => {
    if (!foto.storage_path) return ''

    return supabase.storage
      .from('gallery')
      .getPublicUrl(foto.storage_path)
      .data.publicUrl
  }

  const textoFoto = (foto, campo) => {
    if (ingles) {
      const traducido = campo === 'caption'
        ? foto.caption_en
        : foto.alt_text_en

      if (traducido?.trim()) return traducido
    }

    return foto[campo] || ''
  }

  const fotosPorSeccion = (seccion) => {
    const categoriaBuscada = normalizarCategoria(seccion.id)

    return fotos.filter(
      (foto) => normalizarCategoria(foto.category) === categoriaBuscada
    )
  }

  const abrirFoto = (foto, seccion) => {
    setSeleccionada({ foto, seccion })
  }

  const cerrarFoto = () => {
    setSeleccionada(null)
  }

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

  const seccionActual = (seccion) =>
    ingles ? seccion.en : seccion.es

  const fotoSeleccionada = seleccionada?.foto
  const seccionSeleccionada = seleccionada
    ? seccionActual(seleccionada.seccion)
    : null

  return (
    <section className="pagina-galeria">
      <header className="galeria-intro">
        <span className="galeria-sobrelinea" data-galeria-anim>
          CASA MOWGLY Y ANIURKA
        </span>

        <h1 data-galeria-anim>{t.titulo}</h1>

        <p data-galeria-anim>{t.intro}</p>

        {!cargando && !error && (
          <div className="galeria-contador" data-galeria-anim>
            <Images size={17} />
            <span>
              {cantidadTotal}{' '}
              {cantidadTotal === 1 ? t.photo : t.photos}
            </span>
          </div>
        )}
      </header>

      {cargando && (
        <div className="galeria-estado">
          <span className="galeria-spinner" />
          <p>{t.loading}</p>
        </div>
      )}

      {!cargando && error && (
        <div className="galeria-estado galeria-error">
          <p>{error}</p>
          <button
            className="galeria-reintentar"
            onClick={() => window.location.reload()}
          >
            {t.retry}
          </button>
        </div>
      )}

      {!cargando && !error && (
        <>
          {SECCIONES.map((seccion, indice) => {
            const lista = fotosPorSeccion(seccion)
            const textos = seccionActual(seccion)

            if (!lista.length) return null

            return (
              <section className="galeria-seccion" key={seccion.id}>
                <div
                  className="galeria-seccion-cabecera"
                  data-galeria-anim
                >
                  <div>
                    <span className="galeria-numero">
                      {String(indice + 1).padStart(2, '0')}
                    </span>

                    <h2>{textos.nombre}</h2>
                    <p>{textos.descripcion}</p>
                  </div>

                  <span className="galeria-total">
                    {lista.length}{' '}
                    {lista.length === 1 ? t.photo : t.photos}
                  </span>
                </div>

                <div className="galeria-cuadricula">
                  {lista.map((foto, fotoIndice) => {
                    const url = obtenerUrl(foto)
                    const caption = textoFoto(foto, 'caption')
                    const alt = textoFoto(foto, 'alt_text') ||
                      caption ||
                      textos.nombre

                    return (
                      <button
                        className={`galeria-foto galeria-foto-${fotoIndice % 5}`}
                        key={foto.id}
                        type="button"
                        onClick={() => abrirFoto(foto, seccion)}
                        aria-label={`${t.enlarge}: ${alt}`}
                        data-galeria-anim
                      >
                        <img
                          src={url}
                          alt={alt}
                          loading="lazy"
                        />

                        <span className="galeria-foto-overlay">
                          <Expand size={22} />
                        </span>

                        {caption && (
                          <span className="galeria-pie-foto">
                            {caption}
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
              <h2>{t.emptyTitle}</h2>
              <p>{t.emptyText}</p>
            </div>
          )}
        </>
      )}

      {seleccionada && (
        <div
          className="galeria-lightbox"
          onClick={cerrarFoto}
          role="presentation"
        >
          <button
            className="galeria-cerrar"
            onClick={cerrarFoto}
            aria-label={t.close}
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
            aria-label={t.previous}
            type="button"
          >
            <ChevronLeft size={32} />
          </button>

          <div
            className="galeria-lightbox-contenido"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={obtenerUrl(fotoSeleccionada)}
              alt={
                textoFoto(fotoSeleccionada, 'alt_text') ||
                textoFoto(fotoSeleccionada, 'caption') ||
                seccionSeleccionada.nombre
              }
            />

            <div className="galeria-lightbox-info">
              <div>
                <span>{seccionSeleccionada.nombre}</span>

                {textoFoto(fotoSeleccionada, 'caption') && (
                  <p>{textoFoto(fotoSeleccionada, 'caption')}</p>
                )}
              </div>

              <small>
                {fotosPorSeccion(seleccionada.seccion).findIndex(
                  (foto) => foto.id === fotoSeleccionada.id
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
            aria-label={t.next}
            type="button"
          >
            <ChevronRight size={32} />
          </button>
        </div>
      )}
    </section>
  )
}