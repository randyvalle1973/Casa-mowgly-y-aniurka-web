
import {
  Mail,
  MessageCircle,
  Send,
  ArrowUpRight,
  MapPin
} from 'lucide-react'

import { CONTACTO } from './contenido'
import './Contactenos.css'

const CANALES = [
  {
    id: 'whatsapp',
    titulo: 'WhatsApp',
    descripcion: 'Escríbenos directamente y resolveremos tus dudas.',
    detalle: `+${CONTACTO.whatsapp}`,
    enlace: `https://wa.me/${CONTACTO.whatsapp}`,
    icono: MessageCircle,
    clase: 'contacto-whatsapp'
  },
  {
    id: 'gmail',
    titulo: 'Correo electrónico',
    descripcion: 'Para consultas, solicitudes y cualquier información.',
    detalle: CONTACTO.gmail,
    enlace: `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(CONTACTO.gmail)}`,
    icono: Mail,
    clase: 'contacto-correo'
  },
  ...(CONTACTO.telegram
    ? [{
        id: 'telegram',
        titulo: 'Telegram',
        descripcion: 'También puedes comunicarte con nosotros por aquí.',
        detalle: 'Abrir Telegram',
        enlace: CONTACTO.telegram,
        icono: Send,
        clase: 'contacto-telegram'
      }]
    : [])
]

export default function Contactenos() {
  return (
    <section className="contactenos">
      {/* Presentación */}
      <div className="contacto-hero">
        <div className="contacto-hero-texto">
          <span className="contacto-sobrelinea">
            ESTAMOS A TU DISPOSICIÓN
          </span>

          <h1>Hablemos de tu próxima estancia</h1>

          <p>
            ¿Tienes alguna pregunta o quieres organizar tu visita a Viñales?
            Estaremos encantados de ayudarte y acompañarte en la preparación
            de tu experiencia.
          </p>

          <div className="contacto-ubicacion">
            <MapPin size={18} />
            <span>Casa Mowgly y Aniurka · Viñales, Cuba</span>
          </div>
        </div>

        <div className="contacto-hero-imagen">
          <img
            src="/contacto.webp"
            alt="Terraza de Casa Mowgly y Aniurka en Viñales"
            loading="lazy"
            decoding="async"
          />
        </div>
      </div>

      {/* Canales de contacto */}
      <div className="contacto-canales">
        <div className="contacto-encabezado">
          <span className="contacto-sobrelinea">
            ESTAMOS AQUÍ PARA AYUDARTE
          </span>

          <h2>Elige cómo contactar con nosotros</h2>

          <p>
            Puedes comunicarte con nosotros a través del medio que
            te resulte más cómodo.
          </p>
        </div>

        <div className="contacto-tarjetas">
          {CANALES.map((canal) => {
            const Icono = canal.icono

            return (
              <a
                key={canal.id}
                href={canal.enlace}
                target={canal.id === 'gmail' ? undefined : '_blank'}
                rel={canal.id === 'gmail' ? undefined : 'noopener noreferrer'}
                className={`contacto-tarjeta ${canal.clase}`}
              >
                <div className="contacto-tarjeta-icono">
                  <Icono size={25} strokeWidth={1.7} />
                </div>

                <div className="contacto-tarjeta-texto">
                  <h3>{canal.titulo}</h3>
                  <p>{canal.descripcion}</p>
                  <span>{canal.detalle}</span>
                </div>

                <div className="contacto-flecha">
                  <ArrowUpRight size={21} />
                </div>
              </a>
            )
          })}
        </div>
      </div>

      {/* Cierre */}
      <div className="contacto-final">
        <span className="contacto-sobrelinea">
          UNA EXPERIENCIA QUE COMIENZA CON UN MENSAJE
        </span>

        <h2>Será un placer recibirte en Viñales</h2>

        <p>
          Estamos deseando darte la bienvenida y ayudarte a descubrir
          todo lo que nuestra tierra tiene para ofrecer.
        </p>
      </div>
    </section>
  )
}
