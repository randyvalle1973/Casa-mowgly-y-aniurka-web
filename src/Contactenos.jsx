
import {
  Mail,
  MessageCircle,
  Send,
  ArrowUpRight,
  MapPin
} from 'lucide-react'

import { CONTACTO } from './contenido'
import { useIdioma } from './i18n.jsx'
import './Contactenos.css'

export default function Contactenos() {
  const { idioma } = useIdioma()

  const t = idioma === 'en'
    ? {
        eyebrow1: 'WE ARE HERE FOR YOU',
        title1: 'Let’s talk about your next stay',
        intro: 'Have a question or would you like to plan your visit to Viñales? We will be delighted to help you and guide you as you prepare for your experience.',
        location: 'Casa Mowgly y Aniurka · Viñales, Cuba',
        eyebrow2: 'WE ARE HERE TO HELP',
        title2: 'Choose how to contact us',
        intro2: 'You can get in touch with us using whichever method is most convenient for you.',
        whatsapp: 'Message us directly and we will be happy to answer your questions.',
        email: 'For questions, requests and any information you may need.',
        telegram: 'You can also get in touch with us here.',
        openTelegram: 'Open Telegram',
        eyebrow3: 'YOUR EXPERIENCE STARTS WITH A MESSAGE',
        title3: 'We would love to welcome you to Viñales',
        intro3: 'We look forward to welcoming you and helping you discover everything our region has to offer.',
        imageAlt: 'Terrace of Casa Mowgly y Aniurka in Viñales',
      }
    : {
        eyebrow1: 'ESTAMOS A TU DISPOSICIÓN',
        title1: 'Hablemos de tu próxima estancia',
        intro: '¿Tienes alguna pregunta o quieres organizar tu visita a Viñales? Estaremos encantados de ayudarte y acompañarte en la preparación de tu experiencia.',
        location: 'Casa Mowgly y Aniurka · Viñales, Cuba',
        eyebrow2: 'ESTAMOS AQUÍ PARA AYUDARTE',
        title2: 'Elige cómo contactar con nosotros',
        intro2: 'Puedes comunicarte con nosotros a través del medio que te resulte más cómodo.',
        whatsapp: 'Escríbenos directamente y resolveremos tus dudas.',
        email: 'Para consultas, solicitudes y cualquier información.',
        telegram: 'También puedes comunicarte con nosotros por aquí.',
        openTelegram: 'Abrir Telegram',
        eyebrow3: 'UNA EXPERIENCIA QUE COMIENZA CON UN MENSAJE',
        title3: 'Será un placer recibirte en Viñales',
        intro3: 'Estamos deseando darte la bienvenida y ayudarte a descubrir todo lo que nuestra tierra tiene para ofrecer.',
        imageAlt: 'Terraza de Casa Mowgly y Aniurka en Viñales',
      }

  // Detectar si la visita se realiza desde un teléfono.
  const esTelefono = () => {
    return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)
  }

  // Abrir Gmail de la forma adecuada según el dispositivo.
  const abrirCorreo = (e) => {
    e.preventDefault()

    const destinatario = CONTACTO.gmail

    if (esTelefono()) {
      // El teléfono utilizará Gmail como aplicación de correo predeterminada.
      window.location.href = `mailto:${destinatario}`
    } else {
      // En ordenador se abre directamente la redacción de Gmail web.
      const enlaceGmail =
        `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(destinatario)}`

      window.open(enlaceGmail, '_blank', 'noopener,noreferrer')
    }
  }

  const canales = [
    {
      id: 'whatsapp',
      titulo: 'WhatsApp',
      descripcion: t.whatsapp,
      detalle: `+${CONTACTO.whatsapp}`,
      enlace: `https://wa.me/${CONTACTO.whatsapp}`,
      icono: MessageCircle,
      clase: 'contacto-whatsapp'
    },
    {
      id: 'gmail',
      titulo: idioma === 'en' ? 'Email' : 'Correo electrónico',
      descripcion: t.email,
      detalle: CONTACTO.gmail,
      icono: Mail,
      clase: 'contacto-correo'
    },
    ...(CONTACTO.telegram
      ? [{
          id: 'telegram',
          titulo: 'Telegram',
          descripcion: t.telegram,
          detalle: t.openTelegram,
          enlace: CONTACTO.telegram,
          icono: Send,
          clase: 'contacto-telegram'
        }]
      : [])
  ]

  return (
    <section className="contactenos">
      <div className="contacto-hero">
        <div className="contacto-hero-texto">
          <span className="contacto-sobrelinea">
            {t.eyebrow1}
          </span>

          <h1>{t.title1}</h1>

          <p>{t.intro}</p>

          <div className="contacto-ubicacion">
            <MapPin size={18} />
            <span>{t.location}</span>
          </div>
        </div>

        <div className="contacto-hero-imagen">
          <img
            src="/contacto.webp"
            alt={t.imageAlt}
            loading="lazy"
            decoding="async"
          />
        </div>
      </div>

      <div className="contacto-canales">
        <div className="contacto-encabezado">
          <span className="contacto-sobrelinea">
            {t.eyebrow2}
          </span>

          <h2>{t.title2}</h2>

          <p>{t.intro2}</p>
        </div>

        <div className="contacto-tarjetas">
          {canales.map((canal) => {
            const Icono = canal.icono

            return (
              <a
                key={canal.id}
                href={
                  canal.id === 'gmail'
                    ? `mailto:${CONTACTO.gmail}`
                    : canal.enlace
                }
                onClick={
                  canal.id === 'gmail'
                    ? abrirCorreo
                    : undefined
                }
                target={
                  canal.id === 'gmail'
                    ? undefined
                    : '_blank'
                }
                rel={
                  canal.id === 'gmail'
                    ? undefined
                    : 'noopener noreferrer'
                }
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

      <div className="contacto-final">
        <span className="contacto-sobrelinea">
          {t.eyebrow3}
        </span>

        <h2>{t.title3}</h2>

        <p>{t.intro3}</p>
      </div>
    </section>
  )
}
