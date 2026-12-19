
import { useLayoutEffect, useEffect, useState, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

import {
  BedDouble, Mountain, Sun, MapPin, Sprout, Footprints,
  AirVent, Droplet, WashingMachine, Wind, Tv, Fence, Car, X,
  ChevronLeft, ChevronRight
} from 'lucide-react'

import {
  CONTACTO, RESUMEN, DETALLE, SERVICIOS,
  ESPACIOS, EXPERIENCIAS, COMODIDADES
} from './contenido'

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

// Mapa interactivo de Viñales mediante Leaflet.
// La ubicación mostrada es orientativa, no representa
// la dirección exacta del alojamiento.
function MapaUbicacion() {
  const contenedorMapa = useRef(null)

  useEffect(() => {
    if (!contenedorMapa.current) return

    const mapa = L.map(contenedorMapa.current, {
      scrollWheelZoom: false
    }).setView([22.615, -83.7075], 14)

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19
    }).addTo(mapa)

    return () => {
      mapa.remove()
    }
  }, [])

  return (
    <div
      ref={contenedorMapa}
      className="mapa-leaflet"
      role="application"
      aria-label="Mapa interactivo de Viñales, Pinar del Río, Cuba"
      style={{
        width: '100%',
        height: '380px',
        borderRadius: '12px',
        overflow: 'hidden',
        zIndex: 0
      }}
    />
  )
}

function ModalInfo({ titulo, subtitulo, cerrar, children }) {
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
            aria-label="Cerrar ventana"
          >
            <X size={21} />
          </button>
        </header>

        <div className="modal-contenido">{children}</div>

        <footer className="modal-pie">
          <button className="modal-boton" onClick={cerrar}>
            Cerrar
          </button>
        </footer>
      </section>
    </div>
  )
}

export default function Inicio({ fotos = [], ir, urlFoto }) {
  const [modalActivo, setModalActivo] = useState(null)
  const [paisajeActual, setPaisajeActual] = useState(0)

  const cerrarModal = () => setModalActivo(null)

  // Fotografías locales de Viñales en formato WebP.
  const paisajes = [
    '/paisaje%201.webp',
    '/paisaje%202.webp',
    '/paisaje%203.webp'
  ]

  const cambiarPaisaje = (direccion) => {
    setPaisajeActual((actual) =>
      (actual + direccion + paisajes.length) % paisajes.length
    )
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
      '.inicio footer'
    ]

    document.querySelectorAll(selectores.join(',')).forEach((el) => {
      if ('visto' in el.dataset) return
      el.dataset.anim = 'sube'
      observador.observe(el)
    })

    return () => observador.disconnect()
  }, [fotos])

  const reservar = (
    <button className="boton" onClick={() => ir('calendario')}>
      Consultar disponibilidad
    </button>
  )

  return (
    <>
      {/* Elementos decorativos del fondo */}
      {['texto', 'd1', 'i1', 'd2', 'i2', 'd3'].map((c) => (
        <span key={c} className={`adorno ${c}`} aria-hidden="true" />
      ))}

      {/* Presentación principal */}
      <div className="bienvenida">
        <span>BIENVENIDOS A VIÑALES · PINAR DEL RÍO, CUBA</span>
        <button onClick={() => ir('calendario')}>
          Consultar disponibilidad
        </button>
      </div>

      <Franja fondo="franja-portada">
        <div className="hero-inicio">
          <div className="hero-texto">
            <span className="sobrelinea">UN REFUGIO EN VIÑALES</span>

            <h1>Casa Mowgly y Aniurka</h1>

            <p className="hero-descripcion">
              Disfruta de la tranquilidad, la naturaleza y la hospitalidad
              de Viñales en un espacio pensado para descansar y descubrir
              el encanto de nuestra tierra.
            </p>

            <div className="hero-datos">
              <span><BedDouble size={17} /> 1 habitación</span>
              <span><Sun size={17} /> Terraza</span>
              <span><MapPin size={17} /> Viñales, Cuba</span>
            </div>

            {reservar}
          </div>

          <div className="hero-imagen">
            <img
              className="portada"
              src="/portada.webp"
              alt="Terraza de Casa Mowgly y Aniurka"
              fetchPriority="high"
              loading="eager"
              decoding="async"
            />
            <span className="hero-sello">Tu estancia en Viñales</span>
          </div>
        </div>
      </Franja>

      {/* Presentación del alojamiento */}
      <Franja fondo="crema">
        <div className="dos alojamiento-grid">
          <div className="alojamiento-imagen">
            <img
              src="/casa.webp"
              alt="Casa Mowgly y Aniurka"
              loading="lazy"
              decoding="async"
            />
          </div>

          <div className="alojamiento-texto">
            <span className="sobrelinea">UN LUGAR PARA DESCONECTAR</span>
            <h2>Conoce nuestro alojamiento</h2>
            <p>{RESUMEN}</p>

            <div className="mini-detalles">
              <div>
                <BedDouble size={22} />
                <span>Una habitación y dos camas</span>
              </div>
              <div>
                <Sun size={22} />
                <span>Terraza con vistas</span>
              </div>
              <div>
                <Droplet size={22} />
                <span>Agua caliente</span>
              </div>
            </div>

            <button
              className="abrir-info"
              onClick={() => setModalActivo('espacio')}
            >
              Descubrir la casa <span>↗</span>
            </button>
          </div>
        </div>
      </Franja>

      {/* Espacios de la casa */}
      <Franja fondo="franja-espacios">
        <div className="encabezado-seccion">
          <span className="sobrelinea">CADA RINCÓN TIENE SU ENCANTO</span>
          <h2>Nuestros espacios</h2>
          <p>
            Conoce los rincones que harán de tu estancia un momento especial.
          </p>
        </div>

        <div className="tarjetas espacios-tarjetas">
          {ESPACIOS.map(([cat, titulo, frase]) => {
            const imagen = foto(cat)

            return (
              <button
                key={cat}
                onClick={() => ir('galeria')}
              >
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
          <span className="sobrelinea">TODO LO NECESARIO PARA DESCANSAR</span>
          <h2>Comodidades y servicios</h2>
          <p>
            Hemos preparado la casa para que disfrutes de una estancia cómoda
            y tranquila.
          </p>
        </div>

        <ul className="iconos comodidades-grid">
          {COMODIDADES.slice(0, 6).map(([i, t]) => (
            <li key={t}>
              <span className="comodidad-icono"><Icono n={i} size={25} /></span>
              <span>{t}</span>
            </li>
          ))}
        </ul>

        <div className="centro">
          <button
            className="abrir-info"
            onClick={() => setModalActivo('servicios')}
          >
            Ver todas las comodidades <span>↗</span>
          </button>
        </div>
      </Franja>

      {/* Viñales y sus experiencias */}
      <Franja fondo="franja-vinales">
        <div className="encabezado-seccion">
          <span className="sobrelinea">NATURALEZA, CULTURA Y TRADICIÓN</span>
          <h2>Descubre Viñales</h2>
          <p>
            Un destino para disfrutar sin prisas, rodeado de paisajes
            extraordinarios y tradiciones cubanas.
          </p>
        </div>

        <div className="descubre-grid">
          <div className="descubre-foto">
            <div
              className="paisajes-carrusel"
              aria-label="Galería de paisajes de Viñales"
            >
              <img
                key={paisajes[paisajeActual]}
                src={paisajes[paisajeActual]}
                alt={`Paisaje de Viñales ${paisajeActual + 1}`}
                loading="lazy"
                decoding="async"
              />

              <button
                type="button"
                className="paisaje-flecha paisaje-anterior"
                onClick={() => cambiarPaisaje(-1)}
                aria-label="Paisaje anterior"
              >
                <ChevronLeft size={27} />
              </button>

              <button
                type="button"
                className="paisaje-flecha paisaje-siguiente"
                onClick={() => cambiarPaisaje(1)}
                aria-label="Paisaje siguiente"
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
                    aria-label={`Ver paisaje ${i + 1}`}
                    aria-current={paisajeActual === i ? 'true' : undefined}
                  />
                ))}
              </div>
            </div>

            <span>El encanto natural de Viñales</span>
          </div>

          <div className="descubre-experiencias">
            {EXPERIENCIAS.map(([i, titulo, texto]) => (
              <article key={titulo}>
                <span className="experiencia-icono"><Icono n={i} size={25} /></span>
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
          <span className="sobrelinea">ESTAMOS CERCA DE TODO LO ESENCIAL</span>
          <h2>Encuéntranos en Viñales</h2>
          <p>
            A unos cinco minutos del centro de Viñales, en un entorno donde
            comienza la naturaleza y puedes acercarte a las vegas de tabaco
            y los senderos de montaña.
          </p>
        </div>

        <div className="dos ubicacion-grid">
          <div className="ubicacion-info">
            <div>
              <MapPin size={23} />
              <div>
                <h3>Una ubicación especial</h3>
                <p>Viñales, Pinar del Río, Cuba.</p>
              </div>
            </div>

            <div>
              <Mountain size={23} />
              <div>
                <h3>Naturaleza a tu alcance</h3>
                <p>
                  Disfruta del paisaje de los mogotes, las vegas de tabaco
                  y los caminos rurales de la zona.
                </p>
              </div>
            </div>

            <div>
              <Footprints size={23} />
              <div>
                <h3>Cerca del centro</h3>
                <p>
                  El centro de Viñales se encuentra aproximadamente a
                  cinco minutos.
                </p>
              </div>
            </div>
          </div>

          <MapaUbicacion />
        </div>
      </Franja>

      {/* Reserva */}
      <div className="final">
        <div className="final-contenido">
          <span className="sobrelinea">TU ESCAPADA COMIENZA AQUÍ</span>
          <h2>Ven a descubrir Viñales con nosotros</h2>
          <p>
            Consulta las fechas disponibles y empieza a preparar tu estancia
            en Casa Mowgly y Aniurka.
          </p>
          {reservar}
        </div>
      </div>

      {/* Pie de página */}
      <footer className="pie-inicio">
        <div className="pie-identidad">
          <strong>Casa Mowgly y Aniurka</strong>
          <span>Un refugio de tranquilidad en Viñales, Cuba.</span>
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
          {[
            ['inicio', 'Inicio'],
            ['calendario', 'Calendario'],
            ['galeria', 'Galería'],
            ['contacto', 'Contáctenos']
          ].map(([v, t]) => (
            <button key={v} onClick={() => ir(v)}>{t}</button>
          ))}
        </div>

        <span className="pie-copy">
          © {new Date().getFullYear()} Casa Mowgly y Aniurka
        </span>
      </footer>

      {/* Modal: descripción completa */}
      {modalActivo === 'espacio' && (
        <ModalInfo
          titulo="Acerca de nuestro espacio"
          subtitulo="Un refugio de tranquilidad en el corazón de Viñales."
          cerrar={cerrarModal}
        >
          <div className="modal-secciones">
            {DETALLE.map(([titulo, texto], i) => (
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
          titulo="Todas las comodidades"
          subtitulo="Descubre los detalles y servicios disponibles durante tu estancia."
          cerrar={cerrarModal}
        >
          <div className="modal-servicios">
            {SERVICIOS.map(([grupo, lista]) => (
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
