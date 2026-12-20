
import { useEffect, useLayoutEffect, useMemo, useState } from 'react'
import {
  getCountries,
  getCountryCallingCode,
} from 'libphonenumber-js'
import { supabase } from './supabase'
import { CONTACTO, MAX_HUESPEDES } from './contenido'
import { useIdioma } from './i18n'

// Límites de las reservas.
const MAX_BEBES = 2
const MAX_NOCHES = 7

// Todas las fechas se calculan usando la hora de Cuba.
const HOY = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Havana',
}).format(new Date())

const iso = (a, m, d) =>
  new Date(Date.UTC(a, m, d)).toISOString().slice(0, 10)

const sumar = (fecha, cantidad) => {
  const [a, m, d] = fecha.split('-').map(Number)
  return iso(a, m - 1, d + cantidad)
}

const VACIO = {
  check_in: '',
  check_out: '',
  adults: 1,
  children: 0,
  babies: 0,
  guest_name: '',
  guest_phone: '',
  phone_country: 'CU',
  residence_country: '',
  guest_email: '',
  message: '',
}

const normalizar = (texto) =>
  String(texto || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase()
    .trim()

const TEXTOS = {
  es: {
    titulo: 'Consulta nuestra disponibilidad',
    intro: 'Selecciona tus fechas y descubre cuándo puedes disfrutar de Viñales con nosotros.',
    mesAnterior: 'Mes anterior',
    mesSiguiente: 'Mes siguiente',
    dias: ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'],
    pasado: 'Fecha pasada',
    ocupado: 'Fecha ocupada',
    pendiente: 'Solicitud pendiente',
    libre: 'Disponible',
    cargando: 'Cargando disponibilidad…',
    disponible: 'Disponible',
    ocupadoLeyenda: 'Ocupado',
    reservar: 'Reservar',
    solicitudRegistrada: 'Solicitud registrada',
    solicitarReserva: 'Solicitar una reserva',
    completarDatos: 'Completa los datos para consultar tu estancia.',
    cerrar: 'Cerrar formulario',
    confirmacion: 'Tu solicitud se ha enviado correctamente. El anfitrión revisará los datos y se pondrá en contacto contigo para confirmar la disponibilidad.',
    noConfirmada: 'Las fechas todavía no están confirmadas hasta que el anfitrión acepte la solicitud.',
    whatsapp: 'Escribir al anfitrión por WhatsApp',
    fechasHuespedes: 'Fechas y huéspedes',
    entrada: 'Entrada *',
    salida: 'Salida *',
    adultos: 'Adultos *',
    ninos: 'Niños',
    bebes: `Bebés (máximo ${MAX_BEBES})`,
    estanciaMaxima: `La estancia máxima permitida es de ${MAX_NOCHES} noches.`,
    datosSolicitante: 'Datos del solicitante',
    nombre: 'Nombre completo *',
    nombrePlaceholder: 'Tu nombre y apellidos',
    pais: 'País de residencia *',
    buscarPais: 'Busca tu país...',
    prefijo: 'Prefijo internacional *',
    seleccionarPrefijo: 'Selecciona un país o prefijo...',
    telefono: 'Teléfono o WhatsApp *',
    telefonoPlaceholder: 'Número de teléfono',
    correo: 'Correo electrónico (opcional)',
    comentarios: 'Comentarios (opcional)',
    comentariosPlaceholder: '¿Hay algo que debamos saber sobre tu estancia?',
    enviando: 'Enviando solicitud…',
    enviar: 'Enviar solicitud de reserva',
    nota: 'Tu solicitud será revisada y nos pondremos en contacto contigo para confirmar la disponibilidad.',
    privacidad: 'Tus datos se utilizarán únicamente para gestionar tu solicitud de alojamiento y contactar contigo.',
    errorCarga: 'No se pudo cargar la disponibilidad. Recargue la página.',
    noCargada: 'La disponibilidad todavía no está cargada.',
    nochesOcupadas: 'Algunas de esas noches ya están ocupadas.',
    errorReserva: 'No se pudo registrar la solicitud. Inténtelo de nuevo o escríbanos por WhatsApp.',
    paisLista: 'Selecciona un país de la lista.',
    entradaObligatoria: 'Selecciona la fecha de entrada.',
    entradaPasada: 'La entrada no puede ser una fecha pasada.',
    salidaObligatoria: 'Selecciona la fecha de salida.',
    salidaPosterior: 'La salida debe ser posterior a la entrada.',
    nombreObligatorio: 'Escribe tu nombre completo.',
    telefonoObligatorio: 'Escribe tu número de teléfono.',
    telefonoInvalido: 'Comprueba el número de teléfono.',
    paisObligatorio: 'Selecciona tu país de residencia.',
    adultoObligatorio: 'Debe haber al menos un adulto.',
    cantidadInvalida: 'Introduce una cantidad válida.',
    bebeMaximo: `Se permite un máximo de ${MAX_BEBES} bebés.`,
    huespedesMaximo: `Máximo ${MAX_HUESPEDES} personas (los bebés no cuentan).`,
    correoInvalido: 'Introduce un correo válido.',
    paisesNoEncontrados: 'No se encontraron países.',
  },
  en: {
    titulo: 'Check our availability',
    intro: 'Choose your dates and discover when you can enjoy Viñales with us.',
    mesAnterior: 'Previous month',
    mesSiguiente: 'Next month',
    dias: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    pasado: 'Past date',
    ocupado: 'Booked',
    pendiente: 'Pending request',
    libre: 'Available',
    cargando: 'Loading availability…',
    disponible: 'Available',
    ocupadoLeyenda: 'Booked',
    reservar: 'Book now',
    solicitudRegistrada: 'Request submitted',
    solicitarReserva: 'Request a booking',
    completarDatos: 'Fill in your details to enquire about your stay.',
    cerrar: 'Close form',
    confirmacion: 'Your request has been submitted successfully. The host will review your details and contact you to confirm availability.',
    noConfirmada: 'Your dates are not confirmed until the host accepts your request.',
    whatsapp: 'Contact the host on WhatsApp',
    fechasHuespedes: 'Dates and guests',
    entrada: 'Check-in *',
    salida: 'Check-out *',
    adultos: 'Adults *',
    ninos: 'Children',
    bebes: `Infants (maximum ${MAX_BEBES})`,
    estanciaMaxima: `The maximum stay is ${MAX_NOCHES} nights.`,
    datosSolicitante: 'Your details',
    nombre: 'Full name *',
    nombrePlaceholder: 'Your first and last name',
    pais: 'Country of residence *',
    buscarPais: 'Search for your country...',
    prefijo: 'International dialing code *',
    seleccionarPrefijo: 'Select a country or dialing code...',
    telefono: 'Phone or WhatsApp *',
    telefonoPlaceholder: 'Phone number',
    correo: 'Email address (optional)',
    comentarios: 'Comments (optional)',
    comentariosPlaceholder: 'Is there anything we should know about your stay?',
    enviando: 'Sending request…',
    enviar: 'Submit booking request',
    nota: 'Your request will be reviewed and we will contact you to confirm availability.',
    privacidad: 'Your information will only be used to manage your accommodation request and contact you.',
    errorCarga: 'Could not load availability. Please refresh the page.',
    noCargada: 'Availability has not loaded yet.',
    nochesOcupadas: 'Some of those nights are already booked.',
    errorReserva: 'Your request could not be submitted. Please try again or contact us on WhatsApp.',
    paisLista: 'Select a country from the list.',
    entradaObligatoria: 'Please select a check-in date.',
    entradaPasada: 'Check-in cannot be in the past.',
    salidaObligatoria: 'Please select a check-out date.',
    salidaPosterior: 'Check-out must be after check-in.',
    nombreObligatorio: 'Please enter your full name.',
    telefonoObligatorio: 'Please enter your phone number.',
    telefonoInvalido: 'Please check your phone number.',
    paisObligatorio: 'Please select your country of residence.',
    adultoObligatorio: 'There must be at least one adult.',
    cantidadInvalida: 'Please enter a valid amount.',
    bebeMaximo: `A maximum of ${MAX_BEBES} infants is allowed.`,
    huespedesMaximo: `Maximum ${MAX_HUESPEDES} guests (infants are not included).`,
    correoInvalido: 'Please enter a valid email address.',
    paisesNoEncontrados: 'No countries found.',
  },
}

export default function Calendario() {
  const { idioma } = useIdioma()
  const t = TEXTOS[idioma] || TEXTOS.es
  const locale = idioma === 'en' ? 'en-US' : 'es-ES'

  const [mes, setMes] = useState(() => ({
    a: Number(HOY.slice(0, 4)),
    m: Number(HOY.slice(5, 7)) - 1,
  }))

  const [periodos, setPeriodos] = useState(null)
  const [abierto, setAbierto] = useState(false)
  const [datos, setDatos] = useState(VACIO)

  const [busquedaPais, setBusquedaPais] = useState('')
  const [busquedaPrefijo, setBusquedaPrefijo] = useState('')
  const [mostrarPaisesPrefijo, setMostrarPaisesPrefijo] = useState(false)

  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')
  const [errores, setErrores] = useState({})
  const [enviado, setEnviado] = useState(false)

  const paises = useMemo(() => {
    const nombresRegion = new Intl.DisplayNames([locale], {
      type: 'region',
    })

    return getCountries()
      .map((codigo) => ({
        codigo,
        nombre: nombresRegion.of(codigo),
        prefijo: `+${getCountryCallingCode(codigo)}`,
      }))
      .filter((pais) => pais.nombre && pais.nombre !== pais.codigo)
      .sort((a, b) => a.nombre.localeCompare(b.nombre, locale))
  }, [locale])

  const formatoMes = useMemo(
    () => new Intl.DateTimeFormat(locale, {
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    }),
    [locale]
  )

  const paisesFiltrados = useMemo(() => {
    const busqueda = normalizar(busquedaPais)
    if (!busqueda) return paises

    return paises.filter((pais) =>
      normalizar(pais.nombre).includes(busqueda)
    )
  }, [busquedaPais, paises])

  const paisesPrefijoFiltrados = useMemo(() => {
    const busqueda = normalizar(busquedaPrefijo)
    if (!busqueda) return paises

    return paises.filter((pais) =>
      normalizar(pais.nombre).includes(busqueda) ||
      pais.prefijo.includes(busquedaPrefijo.trim())
    )
  }, [busquedaPrefijo, paises])

  const paisTelefono = paises.find(
    (pais) => pais.codigo === datos.phone_country
  ) || paises.find((pais) => pais.codigo === 'CU')

  const cargar = async () => {
    const { data, error: errorCarga } = await supabase.rpc(
      'get_calendar_occupancy'
    )

    if (errorCarga) {
      setError(t.errorCarga)
      return
    }

    const lista = Array.isArray(data) ? data : []

    setPeriodos(
      lista
        .map((p) => ({
          inicio: p.check_in || p.start_date,
          fin: p.check_out || p.end_date,
          pendiente:
            (p.status || p.occupancy_type || '').toLowerCase() === 'pending',
        }))
        .filter((p) => p.inicio && p.fin)
    )

    setError('')
  }

  useEffect(() => {
    cargar()
  }, [idioma])

  useLayoutEffect(() => {
    const reducido = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches

    const elementos = document.querySelectorAll(
      '.pagina-calendario [data-anim]'
    )

    if (reducido || !('IntersectionObserver' in window)) {
      elementos.forEach((elemento) => {
        elemento.setAttribute('data-visto', '')
      })
      return
    }

    const observador = new IntersectionObserver(
      (entradas) => {
        entradas.forEach((entrada) => {
          if (entrada.isIntersecting) {
            entrada.target.setAttribute('data-visto', '')
            observador.unobserve(entrada.target)
          }
        })
      },
      {
        threshold: 0.1,
        rootMargin: '0px 0px -40px 0px',
      }
    )

    elementos.forEach((elemento, i) => {
      elemento.style.transitionDelay = `${Math.min(i * 90, 450)}ms`
      observador.observe(elemento)
    })

    return () => observador.disconnect()
  }, [])

  const estadoDe = (dia) => {
    if (dia < HOY) return 'pasado'

    const coincidencias = (periodos || []).filter(
      (p) => dia >= p.inicio && dia < p.fin
    )

    if (coincidencias.some((p) => !p.pendiente)) return 'ocupado'
    if (coincidencias.length) return 'pendiente'

    return 'libre'
  }

  const cambiar = (e) => {
    const { name, value } = e.target

    setDatos((actuales) => ({
      ...actuales,
      [name]: value,
    }))

    setErrores((actuales) => ({
      ...actuales,
      [name]: '',
    }))

    setError('')
  }

  const cambiarPais = (e) => {
    const nombre = e.target.value
    setBusquedaPais(nombre)

    const coincidencia = paises.find(
      (pais) => normalizar(pais.nombre) === normalizar(nombre)
    )

    setDatos((actuales) => ({
      ...actuales,
      residence_country: coincidencia ? coincidencia.nombre : '',
      ...(coincidencia
        ? { phone_country: coincidencia.codigo }
        : {}),
    }))

    if (coincidencia) {
      setBusquedaPrefijo(
        `${coincidencia.nombre} (${coincidencia.prefijo})`
      )
      setMostrarPaisesPrefijo(false)
    }

    setErrores((actuales) => ({
      ...actuales,
      residence_country: coincidencia ? '' : t.paisLista,
    }))
  }

  const seleccionarPais = (pais) => {
    setBusquedaPais(pais.nombre)
    setBusquedaPrefijo(`${pais.nombre} (${pais.prefijo})`)
    setMostrarPaisesPrefijo(false)

    setDatos((actuales) => ({
      ...actuales,
      residence_country: pais.nombre,
      phone_country: pais.codigo,
    }))

    setErrores((actuales) => ({
      ...actuales,
      residence_country: '',
    }))
  }

  const seleccionarPrefijo = (pais) => {
    setDatos((actuales) => ({
      ...actuales,
      phone_country: pais.codigo,
    }))

    setBusquedaPrefijo(`${pais.nombre} (${pais.prefijo})`)
    setMostrarPaisesPrefijo(false)

    setErrores((actuales) => ({
      ...actuales,
      guest_phone: '',
    }))
  }

  const mover = (cantidad) => {
    const nuevaFecha = new Date(
      Date.UTC(mes.a, mes.m + cantidad, 1)
    )

    setMes({
      a: nuevaFecha.getUTCFullYear(),
      m: nuevaFecha.getUTCMonth(),
    })
  }

  const validar = () => {
    const nuevosErrores = {}

    if (!datos.check_in) {
      nuevosErrores.check_in = t.entradaObligatoria
    } else if (datos.check_in < HOY) {
      nuevosErrores.check_in = t.entradaPasada
    }

    if (!datos.check_out) {
      nuevosErrores.check_out = t.salidaObligatoria
    } else if (
      datos.check_in &&
      datos.check_out <= datos.check_in
    ) {
      nuevosErrores.check_out = t.salidaPosterior
    } else if (
      datos.check_in &&
      datos.check_out > sumar(datos.check_in, MAX_NOCHES)
    ) {
      nuevosErrores.check_out = t.estanciaMaxima
    }

    if (!datos.guest_name.trim()) {
      nuevosErrores.guest_name = t.nombreObligatorio
    }

    const telefono = datos.guest_phone.replace(/[\s\-().]/g, '')

    if (!telefono) {
      nuevosErrores.guest_phone = t.telefonoObligatorio
    } else if (!/^\d{5,15}$/.test(telefono)) {
      nuevosErrores.guest_phone = t.telefonoInvalido
    }

    if (!datos.residence_country) {
      nuevosErrores.residence_country = t.paisObligatorio
    }

    if (+datos.adults < 1 || !Number.isInteger(+datos.adults)) {
      nuevosErrores.adults = t.adultoObligatorio
    }

    if (+datos.children < 0 || !Number.isInteger(+datos.children)) {
      nuevosErrores.children = t.cantidadInvalida
    }

    if (
      +datos.babies < 0 ||
      !Number.isInteger(+datos.babies) ||
      +datos.babies > MAX_BEBES
    ) {
      nuevosErrores.babies = t.bebeMaximo
    }

    if (+datos.adults + +datos.children > MAX_HUESPEDES) {
      nuevosErrores.children = t.huespedesMaximo
    }

    if (
      datos.guest_email &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(datos.guest_email)
    ) {
      nuevosErrores.guest_email = t.correoInvalido
    }

    setErrores(nuevosErrores)

    return Object.keys(nuevosErrores).length === 0
  }

  const enviar = async (e) => {
    e.preventDefault()
    setError('')

    if (!periodos) {
      setError(t.noCargada)
      return
    }

    if (!validar()) return

    for (
      let dia = datos.check_in;
      dia < datos.check_out;
      dia = sumar(dia, 1)
    ) {
      if (estadoDe(dia) === 'ocupado') {
        setError(t.nochesOcupadas)
        return
      }
    }

    setEnviando(true)

    const telefonoCompleto =
      `${paisTelefono.prefijo} ${datos.guest_phone.trim()}`

    const { error: errorReserva } = await supabase
      .from('reservations')
      .insert({
        check_in: datos.check_in,
        check_out: datos.check_out,
        adults: Number(datos.adults),
        children: Number(datos.children),
        babies: Number(datos.babies),
        guest_name: datos.guest_name.trim(),
        guest_phone: telefonoCompleto,
        residence_country: datos.residence_country,
        guest_email: datos.guest_email.trim() || null,
        message: datos.message.trim() || null,
        status: 'pending',
      })

    setEnviando(false)

    if (errorReserva) {
      console.error('Error al registrar la reserva:', errorReserva)
      setError(t.errorReserva)
      return
    }

    setEnviado(true)
    await cargar()
  }

  const cerrar = () => {
    setAbierto(false)
    setError('')
    setErrores({})
    setMostrarPaisesPrefijo(false)

    if (enviado) {
      setEnviado(false)
      setDatos(VACIO)
      setBusquedaPais('')
      setBusquedaPrefijo('')
    }
  }

  const huecos =
    (new Date(Date.UTC(mes.a, mes.m, 1)).getUTCDay() + 6) % 7

  const cantidadDias = new Date(
    Date.UTC(mes.a, mes.m + 1, 0)
  ).getUTCDate()

  const titulo = formatoMes.format(
    new Date(Date.UTC(mes.a, mes.m, 1))
  )

  const dias = Array.from({ length: cantidadDias }, (_, i) => i + 1)

  const mensajeWa = encodeURIComponent(
    idioma === 'en'
      ? `Hello, my name is ${datos.guest_name}. I have submitted a booking request from ${datos.check_in} to ${datos.check_out}. My phone number is ${paisTelefono.prefijo} ${datos.guest_phone}.`
      : `Hola, soy ${datos.guest_name}. He solicitado una reserva del ${datos.check_in} al ${datos.check_out}. Mi teléfono es ${paisTelefono.prefijo} ${datos.guest_phone}.`
  )

  const campo = (etiqueta, name, type = 'text', extra = {}) => (
    <label className="reserva-campo" key={name}>
      <span>{etiqueta}</span>
      <input
        name={name}
        type={type}
        value={datos[name]}
        onChange={cambiar}
        aria-invalid={Boolean(errores[name])}
        {...extra}
      />
      {errores[name] && (
        <small className="reserva-error-campo">
          {errores[name]}
        </small>
      )}
    </label>
  )

  const textoEstado = (estado) => {
    if (estado === 'ocupado') return t.ocupado
    if (estado === 'pendiente') return t.pendiente
    if (estado === 'pasado') return t.pasado
    if (estado === 'cargando') return t.cargando
    return t.libre
  }

  return (
    <section className="pagina-calendario">
      <header className="calendario-intro">
        <span className="calendario-sobrelinea" data-anim>
          CASA MOWGLY Y ANIURKA
        </span>

        <h1 data-anim>{t.titulo}</h1>

        <p data-anim>{t.intro}</p>
      </header>

      <div className="calendario-contenedor" data-anim>
        <div className="calendario-cabecera">
          <button
            className="calendario-flecha"
            onClick={() => mover(-1)}
            aria-label={t.mesAnterior}
            type="button"
          >
            ‹
          </button>

          <h2>{titulo}</h2>

          <button
            className="calendario-flecha"
            onClick={() => mover(1)}
            aria-label={t.mesSiguiente}
            type="button"
          >
            ›
          </button>
        </div>

        <div
          className="calendario-airbnb-grid"
          role="grid"
          aria-label={titulo}
        >
          {t.dias.map((dia) => (
            <div className="dia-semana" key={dia} role="columnheader">
              {dia}
            </div>
          ))}

          {Array.from({ length: huecos }, (_, i) => (
            <div
              className="dia-vacio"
              key={`vacio-${i}`}
              aria-hidden="true"
            />
          ))}

          {dias.map((numero) => {
            const fecha = iso(mes.a, mes.m, numero)
            const estado = periodos ? estadoDe(fecha) : 'cargando'

            return (
              <div
                className={`dia-calendario ${estado}`}
                key={fecha}
                role="gridcell"
                aria-label={`${numero} ${titulo}: ${textoEstado(estado)}`}
                title={textoEstado(estado)}
              >
                <span>{numero}</span>
              </div>
            )
          })}
        </div>

        {!periodos && !error && (
          <p className="calendario-cargando">{t.cargando}</p>
        )}

        <div className="calendario-pie">
          <div className="calendario-leyenda">
            <span>
              <i className="leyenda-disponible" />
              {t.disponible}
            </span>
            <span>
              <i className="leyenda-ocupado" />
              {t.ocupadoLeyenda}
            </span>
          </div>

          {error && !abierto && (
            <p className="error calendario-error">{error}</p>
          )}

          <button
            className="boton calendario-reservar"
            onClick={() => setAbierto(true)}
            disabled={!periodos}
            type="button"
          >
            {t.reservar}
          </button>
        </div>
      </div>

      {abierto && (
        <div
          className="reserva-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) cerrar()
          }}
        >
          <div
            className={`reserva-modal ${enviado ? 'reserva-modal-enviado' : ''}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="titulo-reserva"
          >
            <div className="reserva-modal-cabecera">
              <div>
                <h2 id="titulo-reserva">
                  {enviado ? t.solicitudRegistrada : t.solicitarReserva}
                </h2>
                {!enviado && <p>{t.completarDatos}</p>}
              </div>

              <button
                className="chip reserva-cerrar"
                onClick={cerrar}
                type="button"
                aria-label={t.cerrar}
              >
                ✕
              </button>
            </div>

            {enviado ? (
              <div className="reserva-confirmacion">
                <p>{t.confirmacion}</p>
                <p>{t.noConfirmada}</p>

                <a
                  className="boton"
                  href={`https://wa.me/${CONTACTO.whatsapp}?text=${mensajeWa}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  {t.whatsapp}
                </a>
              </div>
            ) : (
              <form onSubmit={enviar} noValidate>
                <div className="reserva-grupo">
                  <h3>{t.fechasHuespedes}</h3>

                  <div className="reserva-grid reserva-grid-dos">
                    {campo(t.entrada, 'check_in', 'date', {
                      min: HOY,
                      required: true,
                    })}

                    {campo(t.salida, 'check_out', 'date', {
                      min: sumar(datos.check_in || HOY, 1),
                      max: datos.check_in
                        ? sumar(datos.check_in, MAX_NOCHES)
                        : undefined,
                      required: true,
                    })}
                  </div>

                  <div className="reserva-grid reserva-grid-tres">
                    {campo(t.adultos, 'adults', 'number', {
                      min: 1,
                      max: MAX_HUESPEDES,
                      required: true,
                    })}

                    {campo(t.ninos, 'children', 'number', {
                      min: 0,
                      max: MAX_HUESPEDES - 1,
                    })}

                    {campo(t.bebes, 'babies', 'number', {
                      min: 0,
                      max: MAX_BEBES,
                      step: 1,
                    })}
                  </div>

                  <p className="reserva-nota">{t.estanciaMaxima}</p>
                </div>

                <div className="reserva-grupo">
                  <h3>{t.datosSolicitante}</h3>

                  <div className="reserva-grid reserva-grid-dos">
                    {campo(t.nombre, 'guest_name', 'text', {
                      required: true,
                      autoComplete: 'name',
                      placeholder: t.nombrePlaceholder,
                    })}

                    <label className="reserva-campo">
                      <span>{t.pais}</span>
                      <input
                        type="text"
                        list="lista-paises-reserva"
                        value={busquedaPais}
                        onChange={cambiarPais}
                        onBlur={() => {
                          const coincidencia = paises.find(
                            (pais) =>
                              normalizar(pais.nombre) ===
                              normalizar(busquedaPais)
                          )

                          if (coincidencia) {
                            seleccionarPais(coincidencia)
                          }
                        }}
                        placeholder={t.buscarPais}
                        autoComplete="country-name"
                        aria-invalid={Boolean(errores.residence_country)}
                      />

                      <datalist id="lista-paises-reserva">
                        {paisesFiltrados.map((pais) => (
                          <option key={pais.codigo} value={pais.nombre} />
                        ))}
                      </datalist>

                      {errores.residence_country && (
                        <small className="reserva-error-campo">
                          {errores.residence_country}
                        </small>
                      )}
                    </label>
                  </div>

                  <div className="reserva-grid reserva-grid-telefono">
                    <div className="reserva-campo reserva-prefijo-contenedor">
                      <label htmlFor="busqueda-prefijo">{t.prefijo}</label>

                      <input
                        id="busqueda-prefijo"
                        type="text"
                        value={busquedaPrefijo}
                        onChange={(e) => {
                          setBusquedaPrefijo(e.target.value)
                          setMostrarPaisesPrefijo(true)
                        }}
                        onFocus={() => setMostrarPaisesPrefijo(true)}
                        onBlur={() => {
                          setTimeout(() => {
                            setMostrarPaisesPrefijo(false)
                          }, 150)
                        }}
                        placeholder={t.seleccionarPrefijo}
                        autoComplete="off"
                        role="combobox"
                        aria-expanded={mostrarPaisesPrefijo}
                        aria-controls="resultados-prefijo"
                        aria-autocomplete="list"
                      />

                      {mostrarPaisesPrefijo && (
                        <div
                          className="reserva-lista-prefijos"
                          id="resultados-prefijo"
                          role="listbox"
                        >
                          {paisesPrefijoFiltrados.map((pais) => (
                            <button
                              key={pais.codigo}
                              type="button"
                              className="reserva-opcion-prefijo"
                              role="option"
                              aria-selected={
                                datos.phone_country === pais.codigo
                              }
                              onMouseDown={(e) => e.preventDefault()}
                              onClick={() => seleccionarPrefijo(pais)}
                            >
                              <span>{pais.nombre}</span>
                              <strong>{pais.prefijo}</strong>
                            </button>
                          ))}

                          {paisesPrefijoFiltrados.length === 0 && (
                            <p className="reserva-sin-resultados">
                              {t.paisesNoEncontrados}
                            </p>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="reserva-campo">
                      <label htmlFor="telefono-reserva">{t.telefono}</label>
                      <input
                        id="telefono-reserva"
                        name="guest_phone"
                        type="tel"
                        value={datos.guest_phone}
                        onChange={cambiar}
                        placeholder={t.telefonoPlaceholder}
                        autoComplete="tel-national"
                        required
                        aria-invalid={Boolean(errores.guest_phone)}
                      />
                      {errores.guest_phone && (
                        <small className="reserva-error-campo">
                          {errores.guest_phone}
                        </small>
                      )}
                    </div>
                  </div>

                  {campo(t.correo, 'guest_email', 'email', {
                    autoComplete: 'email',
                    placeholder: 'name@example.com',
                  })}

                  <label className="reserva-campo">
                    <span>{t.comentarios}</span>
                    <textarea
                      name="message"
                      value={datos.message}
                      onChange={cambiar}
                      rows={3}
                      placeholder={t.comentariosPlaceholder}
                    />
                  </label>
                </div>

                {error && (
                  <p className="error reserva-error-general" role="alert">
                    {error}
                  </p>
                )}

                <button
                  className="boton reserva-enviar"
                  type="submit"
                  disabled={enviando}
                >
                  {enviando ? t.enviando : t.enviar}
                </button>

                <p className="reserva-nota">{t.nota}</p>
                <p className="reserva-privacidad">{t.privacidad}</p>
              </form>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
