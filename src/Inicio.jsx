
import { useLayoutEffect, useEffect, useState, useRef } from 'react'

import {
  BedDouble, Mountain, Sun, MapPin, Sprout, Footprints,
  AirVent, Droplet, WashingMachine, Wind, Tv, Fence, Car, X,
  ChevronLeft, ChevronRight, Star, Send
} from 'lucide-react'

import {
  CONTACTO, RESUMEN, DETALLE, SERVICIOS,
  ESPACIOS, EXPERIENCIAS, COMODIDADES, CONTENIDO_EN
} from './contenido'

import { supabase } from './supabase'
import { useIdioma } from './i18n'
import './Inicio.css'

const ICONOS = {
  cama: BedDouble,
  monte: Mountain,
  sol: Sun,
  lugar: MapPin,
  tabaco: Sprout,
  pasos: Footprints,
  aire: AirVent,
  agua: Droplet,
  lavadora: WashingMachine,
  secadora: Wind,
  tv: Tv,
  patio: Fence,
  auto: Car
}

const CATEGORIAS_FOTOS = {
  patio: 'patio compartido',
  terraza: 'terraza compartida',
  habitacion: 'habitacion',
  bano: 'baño'
}

const normalizarCategoria = (texto = '') =>
  String(texto)
    .normalize('NFC')
    .trim()
    .replace(/\s+/g, ' ')
    .toLocaleLowerCase('es')

const Icono = ({ n, size = 27 }) => {
  const I = ICONOS[n]
  return I ? <I size={size} strokeWidth={1.5} aria-hidden="true" /> : null
}

const Franja = ({ fondo = '', children }) => (
  <section className={`franja ${fondo}`}>
    <div className="ancho">{children}</div>
  </section>
)

const TEXTOS = {
  es: {
    bienvenida: 'BIENVENIDOS A VIÑALES · PINAR DEL RÍO, CUBA',
    disponibilidad: 'Consultar disponibilidad',
    sobrelinea: 'UN REFUGIO EN VIÑALES',
    descripcion: 'Disfruta de la tranquilidad, la naturaleza y la hospitalidad de Viñales en un espacio pensado para descansar y descubrir el encanto de nuestra tierra.',
    habitacion: '1 habitación',
    terraza: 'Terraza',
    ubicacion: 'Viñales, Cuba',
    sello: 'Tu estancia en Viñales',
    desconectar: 'UN LUGAR PARA DESCONECTAR',
    alojamiento: 'Conoce nuestro alojamiento',
    detalleHabitacion: 'Una habitación y dos camas',
    terrazaVistas: 'Terraza con vistas',
    aguaCaliente: 'Agua caliente',
    descubrirCasa: 'Descubrir la casa',
    rincones: 'CADA RINCÓN TIENE SU ENCANTO',
    espacios: 'Nuestros espacios',
    espaciosTexto: 'Conoce los rincones que harán de tu estancia un momento especial.',
    comodidadesSobrelinea: 'TODO LO NECESARIO PARA DESCANSAR',
    comodidades: 'Comodidades y servicios',
    comodidadesTexto: 'Hemos preparado la casa para que disfrutes de una estancia cómoda y tranquila.',
    todasComodidades: 'Ver todas las comodidades',
    naturaleza: 'NATURALEZA, CULTURA Y TRADICIÓN',
    descubre: 'Descubre Viñales',
    descubreTexto: 'Un destino para disfrutar sin prisas, rodeado de paisajes extraordinarios y tradiciones cubanas.',
    carrusel: 'Galería de paisajes de Viñales',
    paisaje: 'Paisaje de Viñales',
    paisajeAnterior: 'Paisaje anterior',
    paisajeSiguiente: 'Paisaje siguiente',
    verPaisaje: 'Ver paisaje',
    encanto: 'El encanto natural de Viñales',
    cerca: 'ESTAMOS CERCA DE TODO LO ESENCIAL',
    encuentranos: 'Encuéntranos en Viñales',
    ubicacionTexto: 'A unos cinco minutos del centro de Viñales, en un entorno donde comienza la naturaleza y puedes acercarte a las vegas de tabaco y los senderos de montaña.',
    ubicacionEspecial: 'Una ubicación especial',
    naturalezaAlcance: 'Naturaleza a tu alcance',
    naturalezaDetalle: 'Disfruta del paisaje de los mogotes, las vegas de tabaco y los caminos rurales de la zona.',
    cercaCentro: 'Cerca del centro',
    centroDetalle: 'El centro de Viñales se encuentra aproximadamente a cinco minutos.',
    resenasSobrelinea: 'OPINIONES DE NUESTROS HUÉSPEDES',
    resenasTitulo: 'Lo que dicen de nosotros',
    resenasTexto: 'Cada experiencia es especial. Conoce las opiniones de quienes nos han visitado.',
    sinResenas: 'Todavía no hay reseñas. ¡Sé el primero en compartir tu experiencia!',
    escribirResena: 'Comparte tu experiencia',
    nombre: 'Tu nombre',
    nombrePlaceholder: 'Escribe tu nombre',
    valoracion: 'Tu valoración',
    comentario: 'Tu comentario',
    comentarioPlaceholder: 'Cuéntanos cómo fue tu estancia...',
    publicar: 'Publicar reseña',
    publicando: 'Publicando...',
    resenaExito: '¡Gracias! Tu reseña se ha publicado correctamente.',
    resenaError: 'No se pudo publicar la reseña. Inténtalo de nuevo.',
    nombreError: 'El nombre debe tener entre 2 y 60 caracteres.',
    comentarioError: 'El comentario debe tener entre 10 y 1000 caracteres.',
    seleccionEstrellas: 'Selecciona una valoración.',
    promedio: 'Valoración media',
    opiniones: 'reseñas',
    estrella: 'estrella',
    estrellas: 'estrellas',
    escapada: 'TU ESCAPADA COMIENZA AQUÍ',
    invitacion: 'Ven a descubrir Viñales con nosotros',
    invitacionTexto: 'Consulta las fechas disponibles y empieza a preparar tu estancia en Casa Mowgly y Aniurka.',
    pieDescripcion: 'Un refugio de tranquilidad en Viñales, Cuba.',
    cerrar: 'Cerrar',
    cerrarVentana: 'Cerrar ventana',
    espacioTitulo: 'Acerca de nuestro espacio',
    espacioSubtitulo: 'Un refugio de tranquilidad en el corazón de Viñales.',
    serviciosTitulo: 'Todas las comodidades',
    serviciosSubtitulo: 'Descubre los detalles y servicios disponibles durante tu estancia.',
    navegacion: [
      ['inicio', 'Inicio'],
      ['calendario', 'Calendario'],
      ['galeria', 'Galería'],
      ['contacto', 'Contáctenos']
    ]
  },
  en: {
    bienvenida: 'WELCOME TO VIÑALES · PINAR DEL RÍO, CUBA',
    disponibilidad: 'Check availability',
    sobrelinea: 'A HIDEAWAY IN VIÑALES',
    descripcion: 'Enjoy the peace, nature and hospitality of Viñales in a place designed for relaxing and discovering the charm of our region.',
    habitacion: '1 bedroom',
    terraza: 'Terrace',
    ubicacion: 'Viñales, Cuba',
    sello: 'Your stay in Viñales',
    desconectar: 'A PLACE TO UNWIND',
    alojamiento: 'Discover our accommodation',
    detalleHabitacion: 'One bedroom and two beds',
    terrazaVistas: 'Terrace with a view',
    aguaCaliente: 'Hot water',
    descubrirCasa: 'Discover the house',
    rincones: 'EVERY CORNER HAS ITS OWN CHARM',
    espacios: 'Our spaces',
    espaciosTexto: 'Explore the spaces that will make your stay special.',
    comodidadesSobrelinea: 'EVERYTHING YOU NEED TO RELAX',
    comodidades: 'Amenities and services',
    comodidadesTexto: 'We have prepared the house so you can enjoy a comfortable and relaxing stay.',
    todasComodidades: 'View all amenities',
    naturaleza: 'NATURE, CULTURE AND TRADITION',
    descubre: 'Discover Viñales',
    descubreTexto: 'A destination to enjoy at your own pace, surrounded by extraordinary landscapes and Cuban traditions.',
    carrusel: 'Viñales landscape gallery',
    paisaje: 'Viñales landscape',
    paisajeAnterior: 'Previous landscape',
    paisajeSiguiente: 'Next landscape',
    verPaisaje: 'View landscape',
    encanto: 'The natural beauty of Viñales',
    cerca: 'CLOSE TO EVERYTHING THAT MATTERS',
    encuentranos: 'Find us in Viñales',
    ubicacionTexto: 'About five minutes from the center of Viñales, in a setting where nature begins, with easy access to tobacco farms and mountain trails.',
    ubicacionEspecial: 'A special location',
    naturalezaAlcance: 'Nature at your doorstep',
    naturalezaDetalle: 'Enjoy the scenery of the mogotes, tobacco farms and rural paths in the area.',
    cercaCentro: 'Close to the town center',
    centroDetalle: 'The center of Viñales is approximately five minutes away.',
    resenasSobrelinea: 'GUEST REVIEWS',
    resenasTitulo: 'What our guests say',
    resenasTexto: 'Every experience is special. Read the reviews from people who have stayed with us.',
    sinResenas: 'There are no reviews yet. Be the first to share your experience!',
    escribirResena: 'Share your experience',
    nombre: 'Your name',
    nombrePlaceholder: 'Enter your name',
    valoracion: 'Your rating',
    comentario: 'Your review',
    comentarioPlaceholder: 'Tell us about your stay...',
    publicar: 'Publish review',
    publicando: 'Publishing...',
    resenaExito: 'Thank you! Your review has been published successfully.',
    resenaError: 'Could not publish your review. Please try again.',
    nombreError: 'Your name must be between 2 and 60 characters.',
    comentarioError: 'Your review must be between 10 and 1000 characters.',
    seleccionEstrellas: 'Please select a rating.',
    promedio: 'Average rating',
    opiniones: 'reviews',
    estrella: 'star',
    estrellas: 'stars',
    escapada: 'YOUR GETAWAY STARTS HERE',
    invitacion: 'Come and discover Viñales with us',
    invitacionTexto: 'Check the available dates and start planning your stay at Casa Mowgly y Aniurka.',
    pieDescripcion: 'A peaceful retreat in Viñales, Cuba.',
    cerrar: 'Close',
    cerrarVentana: 'Close window',
    espacioTitulo: 'About our place',
    espacioSubtitulo: 'A peaceful retreat in the heart of Viñales.',
    serviciosTitulo: 'All amenities',
    serviciosSubtitulo: 'Discover the details and services available during your stay.',
    navegacion: [
      ['inicio', 'Home'],
      ['calendario', 'Calendar'],
      ['galeria', 'Gallery'],
      ['contacto', 'Contact']
    ]
  }
}

// Mapa interactivo de Viñales mediante Leaflet.
// La ubicación mostrada es orientativa.
function MapaUbicacion({ idioma }) {
  const contenedorMapa = useRef(null)

  useEffect(() => {
    const elemento = contenedorMapa.current
    if (!elemento) return

    let mapa = null
    let cancelado = false

    const observador = new IntersectionObserver(
      async (entradas) => {
        if (!entradas[0].isIntersecting) return

        observador.disconnect()

        try {
          const [, leaflet] = await Promise.all([
            import('leaflet/dist/leaflet.css'),
            import('leaflet')
          ])

          if (cancelado || !contenedorMapa.current) return

          const L = leaflet.default

          mapa = L.map(contenedorMapa.current, {
            scrollWheelZoom: false
          }).setView([22.615, -83.7075], 14)

          L.tileLayer(
            'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
            {
              attribution:
                '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
              maxZoom: 19
            }
          ).addTo(mapa)

        } catch (error) {
          console.error('Error cargando el mapa:', error)
        }
      },
      {
        rootMargin: '200px',
        threshold: 0
      }
    )

    observador.observe(elemento)

    return () => {
      cancelado = true
      observador.disconnect()

      if (mapa) {
        mapa.remove()
      }
    }
  }, [])

  return (
    <div
      ref={contenedorMapa}
      className="mapa-leaflet"
      role="application"
      aria-label={
        idioma === 'en'
          ? 'Interactive map of Viñales, Pinar del Río, Cuba'
          : 'Mapa interactivo de Viñales, Pinar del Río, Cuba'
      }
      style={{
        width: '100%',
        height: '380px',
        borderRadius: '12px',
        overflow: 'hidden',
        zIndex: 0,
        background: '#E8E4DA'
      }}
    />
  )
}

function ModalInfo({ titulo, subtitulo, cerrar, children, idioma }) {
  const t = TEXTOS[idioma] || TEXTOS.es

  useEffect(() => {
    const anterior = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const manejarTecla = (e) => {
      if (e.key === 'Escape') cerrar()
    }

    window.addEventListener('keydown', manejarTecla)

    return () => {
      document.body.style.overflow = anterior
      window.removeEventListener('keydown', manejarTecla)
    }
  }, [cerrar])

  return (
    <div
      className="modal-fondo"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) cerrar()
      }}
    >
      <section
        className="modal-tarjeta"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-titulo"
      >
        <header className="modal-cabecera">
          <div>
            <span className="modal-etiqueta">CASA MOWGLY Y ANIURKA</span>
            <h2 id="modal-titulo">{titulo}</h2>
            {subtitulo && <p>{subtitulo}</p>}
          </div>

          <button
            className="modal-cerrar"
            onClick={cerrar}
            aria-label={t.cerrarVentana}
          >
            <X size={21} />
          </button>
        </header>

        <div className="modal-contenido">{children}</div>

        <footer className="modal-pie">
          <button className="modal-boton" onClick={cerrar}>
            {t.cerrar}
          </button>
        </footer>
      </section>
    </div>
  )
}

function Estrellas({ valor, tamano = 18 }) {
  return (
    <span className="resena-estrellas" aria-label={`${valor} de 5`}>
      {[1, 2, 3, 4, 5].map((numero) => (
        <Star
          key={numero}
          size={tamano}
          fill={numero <= valor ? 'currentColor' : 'none'}
          strokeWidth={1.7}
        />
      ))}
    </span>
  )
}

export default function Inicio({ fotos = [], ir, urlFoto }) {
  const { idioma } = useIdioma()
  const t = TEXTOS[idioma] || TEXTOS.es

  const contenido = idioma === 'en'
    ? CONTENIDO_EN
    : {
        resumen: RESUMEN,
        detalle: DETALLE,
        servicios: SERVICIOS,
        espacios: ESPACIOS,
        experiencias: EXPERIENCIAS,
        comodidades: COMODIDADES
      }

  const [modalActivo, setModalActivo] = useState(null)
  const [paisajeActual, setPaisajeActual] = useState(0)

  // Estado de las reseñas.
  const [resenas, setResenas] = useState([])
  const [cargandoResenas, setCargandoResenas] = useState(true)
  const [nombreResena, setNombreResena] = useState('')
  const [comentarioResena, setComentarioResena] = useState('')
  const [valoracionResena, setValoracionResena] = useState(0)
  const [publicandoResena, setPublicandoResena] = useState(false)
  const [mensajeResena, setMensajeResena] = useState('')
  const [tipoMensajeResena, setTipoMensajeResena] = useState('')

  const cerrarModal = () => setModalActivo(null)

  const paisajes = [
    '/paisaje%201.avif',
    '/paisaje%202.avif',
    '/paisaje%203.avif'
  ]

  const cambiarPaisaje = (direccion) => {
    setPaisajeActual((actual) =>
      (actual + direccion + paisajes.length) % paisajes.length
    )
  }

  // Cargar reseñas publicadas.
  const cargarResenas = async () => {
    const { data, error } = await supabase
      .from('reviews')
      .select('*')
      .order('created_at', { ascending: false })

    if (!error) {
      setResenas(data || [])
    } else {
      console.error('Error cargando reseñas:', error)
    }

    setCargandoResenas(false)
  }

  useEffect(() => {
    cargarResenas()

    // Actualización automática cuando se publica una reseña.
    const canal = supabase
      .channel('resenas-publicas-inicio')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'reviews'
        },
        () => cargarResenas()
      )
      .subscribe()

    return () => {
      supabase.removeChannel(canal)
    }
  }, [])

  // Publicar reseña sin moderación previa.
  const publicarResena = async (e) => {
    e.preventDefault()
    setMensajeResena('')
    setTipoMensajeResena('')

    const nombre = nombreResena.trim()
    const comentario = comentarioResena.trim()

    if (nombre.length < 2 || nombre.length > 60) {
      setMensajeResena(t.nombreError)
      setTipoMensajeResena('error')
      return
    }

    if (comentario.length < 10 || comentario.length > 1000) {
      setMensajeResena(t.comentarioError)
      setTipoMensajeResena('error')
      return
    }

    if (valoracionResena < 1 || valoracionResena > 5) {
      setMensajeResena(t.seleccionEstrellas)
      setTipoMensajeResena('error')
      return
    }

    setPublicandoResena(true)

    const { error } = await supabase
      .from('reviews')
      .insert({
        guest_name: nombre,
        rating: valoracionResena,
        comment: comentario
      })

    setPublicandoResena(false)

    if (error) {
      console.error('Error publicando reseña:', error)
      setMensajeResena(t.resenaError)
      setTipoMensajeResena('error')
      return
    }

    setNombreResena('')
    setComentarioResena('')
    setValoracionResena(0)
    setMensajeResena(t.resenaExito)
    setTipoMensajeResena('exito')

    await cargarResenas()
  }

  const promedioResenas = resenas.length
    ? resenas.reduce((total, resena) => total + Number(resena.rating), 0) / resenas.length
    : 0

  const formatearFechaResena = (fecha) => {
    if (!fecha) return ''

    return new Intl.DateTimeFormat(
      idioma === 'en' ? 'en-US' : 'es-ES',
      {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      }
    ).format(new Date(fecha))
  }

  // Busca fotografías de las categorías guardadas en Supabase.
  const foto = (...categorias) => {
    const categoriasBuscadas = categorias.map((categoria) =>
      normalizarCategoria(
        CATEGORIAS_FOTOS[categoria] || categoria
      )
    )

    const encontrada = fotos.find((f) =>
      categoriasBuscadas.includes(
        normalizarCategoria(f.category)
      )
    )

    return encontrada?.storage_path
      ? urlFoto(encontrada.storage_path)
      : null
  }

  // Animaciones de aparición al desplazarse.
  useLayoutEffect(() => {
    if (
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      !('IntersectionObserver' in window)
    ) return

    const observador = new IntersectionObserver((entradas) => {
      entradas
        .filter((e) => e.isIntersecting)
        .forEach(({ target }, i) => {
          target.style.transitionDelay = `${Math.min(i * 90, 360)}ms`
          target.dataset.visto = ''
          observador.unobserve(target)
        })
    }, {
      threshold: 0.1,
      rootMargin: '0px 0px -40px 0px'
    })

    const selectores = [
      '.inicio h1',
      '.inicio .franja h2',
      '.inicio .franja p',
      '.inicio .portada',
      '.inicio .iconos li',
      '.inicio .tarjetas > *',
      '.inicio .dos img',
      '.inicio .mapa-leaflet',
      '.inicio .descubre-foto',
      '.inicio .final',
      '.inicio footer',
      '.inicio .resenas-seccion'
    ]

    document.querySelectorAll(selectores.join(',')).forEach((el) => {
      if ('visto' in el.dataset) return
      el.dataset.anim = 'sube'
      observador.observe(el)
    })

    return () => observador.disconnect()
  }, [fotos, idioma])

  const reservar = (
    <button className="boton" onClick={() => ir('calendario')}>
      {t.disponibilidad}
    </button>
  )

  return (
    <>
      {['texto', 'd1', 'i1', 'd2', 'i2', 'd3'].map((c) => (
        <span key={c} className={`adorno ${c}`} aria-hidden="true" />
      ))}

      {/* Presentación principal */}
      <div className="bienvenida">
        <span>{t.bienvenida}</span>
        <button onClick={() => ir('calendario')}>
          {t.disponibilidad}
        </button>
      </div>

      <Franja fondo="franja-portada">
        <div className="hero-inicio">
          <div className="hero-texto">
            <span className="sobrelinea">{t.sobrelinea}</span>
            <h1>Casa Mowgly y Aniurka</h1>
            <p className="hero-descripcion">{t.descripcion}</p>

            <div className="hero-datos">
              <span><BedDouble size={17} /> {t.habitacion}</span>
              <span><Sun size={17} /> {t.terraza}</span>
              <span><MapPin size={17} /> {t.ubicacion}</span>
            </div>

            {reservar}
          </div>

          <div className="hero-imagen">
            <img
              className="portada"
              src="/portada.avif"
              alt={
                idioma === 'en'
                  ? 'Terrace at Casa Mowgly y Aniurka'
                  : 'Terraza de Casa Mowgly y Aniurka'
              }
              fetchPriority="high"
              loading="eager"
              decoding="async"
            />
            <span className="hero-sello">{t.sello}</span>
          </div>
        </div>
      </Franja>

      {/* Presentación del alojamiento */}
      <Franja fondo="crema">
        <div className="dos alojamiento-grid">
          <div className="alojamiento-imagen">
            <img
              src="/casa.avif"
              alt="Casa Mowgly y Aniurka"
              loading="lazy"
              decoding="async"
            />
          </div>

          <div className="alojamiento-texto">
            <span className="sobrelinea">{t.desconectar}</span>
            <h2>{t.alojamiento}</h2>
            <p>{contenido.resumen}</p>

            <div className="mini-detalles">
              <div>
                <BedDouble size={22} />
                <span>{t.detalleHabitacion}</span>
              </div>
              <div>
                <Sun size={22} />
                <span>{t.terrazaVistas}</span>
              </div>
              <div>
                <Droplet size={22} />
                <span>{t.aguaCaliente}</span>
              </div>
            </div>

            <button
              className="abrir-info"
              onClick={() => setModalActivo('espacio')}
            >
              {t.descubrirCasa} <span>↗</span>
            </button>
          </div>
        </div>
      </Franja>

      {/* Espacios de la casa */}
      <Franja fondo="franja-espacios">
        <div className="encabezado-seccion">
          <span className="sobrelinea">{t.rincones}</span>
          <h2>{t.espacios}</h2>
          <p>{t.espaciosTexto}</p>
        </div>

        <div className="tarjetas espacios-tarjetas">
          {contenido.espacios.map(([cat, titulo, frase]) => {
            const imagen = foto(cat)

            return (
              <button key={cat} onClick={() => ir('galeria')}>
                {imagen ? (
                  <img
                    src={imagen}
                    alt={titulo}
                    loading="lazy"
                    decoding="async"
                  />
                ) : (
                  <span className="vacia" aria-hidden="true" />
                )}

                <b>{titulo}</b>
                <span className="suave">{frase}</span>
              </button>
            )
          })}
        </div>
      </Franja>

      {/* Comodidades */}
      <Franja fondo="amarillo">
        <div className="encabezado-seccion">
          <span className="sobrelinea">{t.comodidadesSobrelinea}</span>
          <h2>{t.comodidades}</h2>
          <p>{t.comodidadesTexto}</p>
        </div>

        <ul className="iconos comodidades-grid">
          {contenido.comodidades.slice(0, 6).map(([i, texto]) => (
            <li key={texto}>
              <span className="comodidad-icono">
                <Icono n={i} size={25} />
              </span>
              <span>{texto}</span>
            </li>
          ))}
        </ul>

        <div className="centro">
          <button
            className="abrir-info"
            onClick={() => setModalActivo('servicios')}
          >
            {t.todasComodidades} <span>↗</span>
          </button>
        </div>
      </Franja>

      {/* Viñales y sus experiencias */}
      <Franja fondo="franja-vinales">
        <div className="encabezado-seccion">
          <span className="sobrelinea">{t.naturaleza}</span>
          <h2>{t.descubre}</h2>
          <p>{t.descubreTexto}</p>
        </div>

        <div className="descubre-grid">
          <div className="descubre-foto">
            <div
              className="paisajes-carrusel"
              aria-label={t.carrusel}
            >
              <img
                key={paisajes[paisajeActual]}
                src={paisajes[paisajeActual]}
                alt={`${t.paisaje} ${paisajeActual + 1}`}
                loading="lazy"
                decoding="async"
              />

              <button
                type="button"
                className="paisaje-flecha paisaje-anterior"
                onClick={() => cambiarPaisaje(-1)}
                aria-label={t.paisajeAnterior}
              >
                <ChevronLeft size={27} />
              </button>

              <button
                type="button"
                className="paisaje-flecha paisaje-siguiente"
                onClick={() => cambiarPaisaje(1)}
                aria-label={t.paisajeSiguiente}
              >
                <ChevronRight size={27} />
              </button>

              <div className="paisaje-indicador">
                {paisajes.map((_, i) => (
                  <button
                    type="button"
                    key={i}
                    className={paisajeActual === i ? 'activo' : ''}
                    onClick={() => setPaisajeActual(i)}
                    aria-label={`${t.verPaisaje} ${i + 1}`}
                    aria-current={paisajeActual === i ? 'true' : undefined}
                  />
                ))}
              </div>
            </div>

            <span>{t.encanto}</span>
          </div>

          <div className="descubre-experiencias">
            {contenido.experiencias.map(([i, titulo, texto]) => (
              <article key={titulo}>
                <span className="experiencia-icono">
                  <Icono n={i} size={25} />
                </span>
                <div>
                  <h3>{titulo}</h3>
                  <p>{texto}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </Franja>

      {/* Ubicación */}
      <Franja fondo="crema">
        <div className="encabezado-seccion ubicacion-encabezado">
          <span className="sobrelinea">{t.cerca}</span>
          <h2>{t.encuentranos}</h2>
          <p>{t.ubicacionTexto}</p>
        </div>

        <div className="dos ubicacion-grid">
          <div className="ubicacion-info">
            <div>
              <MapPin size={23} />
              <div>
                <h3>{t.ubicacionEspecial}</h3>
                <p>Viñales, Pinar del Río, Cuba.</p>
              </div>
            </div>

            <div>
              <Mountain size={23} />
              <div>
                <h3>{t.naturalezaAlcance}</h3>
                <p>{t.naturalezaDetalle}</p>
              </div>
            </div>

            <div>
              <Footprints size={23} />
              <div>
                <h3>{t.cercaCentro}</h3>
                <p>{t.centroDetalle}</p>
              </div>
            </div>
          </div>

          <MapaUbicacion idioma={idioma} />
        </div>
      </Franja>

     

      {/* Reserva */}
      <div className="final">
        <div className="final-contenido">
          <span className="sobrelinea">{t.escapada}</span>
          <h2>{t.invitacion}</h2>
          <p>{t.invitacionTexto}</p>
          {reservar}
        </div>
      </div>

      {/* Reseñas de huéspedes */}
<Franja fondo="crema">
  <div className="resenas-seccion">
    <div className="encabezado-seccion">
      <span className="sobrelinea">{t.resenasSobrelinea}</span>
      <h2>{t.resenasTitulo}</h2>
      <p>{t.resenasTexto}</p>
    </div>

    {/* Formulario para publicar una reseña */}
    <div className="resena-formulario-contenedor">
      <div className="resena-formulario-encabezado">
        <span className="sobrelinea">{t.escribirResena}</span>
        <h3>{t.escribirResena}</h3>
      </div>

      <form className="resena-formulario" onSubmit={publicarResena}>
        <label htmlFor="resena-nombre">{t.nombre}</label>
        <input
          id="resena-nombre"
          type="text"
          value={nombreResena}
          onChange={(e) => setNombreResena(e.target.value)}
          placeholder={t.nombrePlaceholder}
          minLength={2}
          maxLength={60}
          required
          disabled={publicandoResena}
        />

        <label>{t.valoracion}</label>
        <div
          className="resena-selector-estrellas"
          role="group"
          aria-label={t.valoracion}
        >
          {[1, 2, 3, 4, 5].map((numero) => (
            <button
              key={numero}
              type="button"
              onClick={() => setValoracionResena(numero)}
              aria-label={`${numero} ${numero === 1 ? t.estrella : t.estrellas}`}
              aria-pressed={valoracionResena === numero}
              className={numero <= valoracionResena ? 'seleccionada' : ''}
              disabled={publicandoResena}
            >
              <Star
                size={30}
                fill={numero <= valoracionResena ? 'currentColor' : 'none'}
              />
            </button>
          ))}
        </div>

        <label htmlFor="resena-comentario">{t.comentario}</label>
        <textarea
          id="resena-comentario"
          value={comentarioResena}
          onChange={(e) => setComentarioResena(e.target.value)}
          placeholder={t.comentarioPlaceholder}
          minLength={10}
          maxLength={1000}
          rows={5}
          required
          disabled={publicandoResena}
        />

        <div className="resena-formulario-pie">
          <span>{comentarioResena.length}/1000</span>

          <button
            type="submit"
            className="resena-enviar"
            disabled={publicandoResena}
          >
            <Send size={17} />
            {publicandoResena ? t.publicando : t.publicar}
          </button>
        </div>

        {mensajeResena && (
          <p
            className={`resena-mensaje ${tipoMensajeResena}`}
            role="status"
          >
            {mensajeResena}
          </p>
        )}
      </form>
    </div>

    {/* Reseñas publicadas */}
    {!cargandoResenas && resenas.length > 0 && (
      <div className="resenas-resumen">
        <div className="resenas-promedio">
          <strong>{promedioResenas.toFixed(1)}</strong>
          <Estrellas valor={Math.round(promedioResenas)} tamano={20} />
          <span>{t.promedio}</span>
        </div>

        <div className="resenas-total">
          <strong>{resenas.length}</strong>
          <span>{t.opiniones}</span>
        </div>
      </div>
    )}

    {cargandoResenas ? (
      <p className="resenas-cargando">
        {idioma === 'en' ? 'Loading reviews...' : 'Cargando reseñas...'}
      </p>
    ) : resenas.length === 0 ? (
      <p className="resenas-vacias">{t.sinResenas}</p>
    ) : (
      <div className="resenas-lista">
        {resenas.map((resena) => (
          <article className="resena-tarjeta" key={resena.id}>
            <div className="resena-cabecera">
              <div className="resena-avatar" aria-hidden="true">
                {resena.guest_name?.trim()?.charAt(0)?.toUpperCase() || '?'}
              </div>

              <div className="resena-identidad">
                <strong>{resena.guest_name}</strong>
                <span>{formatearFechaResena(resena.created_at)}</span>
              </div>

              <Estrellas valor={Number(resena.rating)} />
            </div>

            <p className="resena-comentario">{resena.comment}</p>
          </article>
        ))}
      </div>
    )}
  </div>
</Franja>

      {/* Pie de página */}
      <footer className="pie-inicio">
        <div className="pie-identidad">
          <strong>Casa Mowgly y Aniurka</strong>
          <span>{t.pieDescripcion}</span>
        </div>

        <div className="pie-enlaces">
          <a href={`https://wa.me/${CONTACTO.whatsapp}`}>
            WhatsApp +{CONTACTO.whatsapp}
          </a>

          <a href={`mailto:${CONTACTO.gmail}`}>{CONTACTO.gmail}</a>

          {CONTACTO.telegram && (
            <a href={CONTACTO.telegram}>Telegram</a>
          )}

          {CONTACTO.redes.map((r) => (
            <a key={r.url} href={r.url}>{r.nombre}</a>
          ))}
        </div>

        <div className="pie-navegacion">
          {t.navegacion.map(([valor, texto]) => (
            <button key={valor} onClick={() => ir(valor)}>
              {texto}
            </button>
          ))}
        </div>

        <span className="pie-copy">
          © {new Date().getFullYear()} Casa Mowgly y Aniurka
        </span>
      </footer>

      {/* Modal: descripción completa */}
      {modalActivo === 'espacio' && (
        <ModalInfo
          titulo={t.espacioTitulo}
          subtitulo={t.espacioSubtitulo}
          cerrar={cerrarModal}
          idioma={idioma}
        >
          <div className="modal-secciones">
            {contenido.detalle.map(([titulo, texto], i) => (
              <article className="modal-seccion" key={titulo}>
                <span className="modal-numero">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <div>
                  <h3>{titulo}</h3>
                  <p>{texto}</p>
                </div>
              </article>
            ))}
          </div>
        </ModalInfo>
      )}

      {/* Modal: comodidades completas */}
      {modalActivo === 'servicios' && (
        <ModalInfo
          titulo={t.serviciosTitulo}
          subtitulo={t.serviciosSubtitulo}
          cerrar={cerrarModal}
          idioma={idioma}
        >
          <div className="modal-servicios">
            {contenido.servicios.map(([grupo, lista]) => (
              <article className="servicio-grupo" key={grupo}>
                <h3>{grupo}</h3>
                <ul>
                  {lista.split(';').map((servicio) => (
                    <li key={servicio.trim()}>{servicio.trim()}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </ModalInfo>
      )}
    </>
  )
}
