
import { useEffect, useLayoutEffect, useMemo, useState } from 'react'
import {
  getCountries,
  getCountryCallingCode,
} from 'libphonenumber-js'
import { supabase } from './supabase'
import { CONTACTO, MAX_HUESPEDES } from './contenido'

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

const FORMATO_MES = new Intl.DateTimeFormat('es-ES', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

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

const nombresRegion = new Intl.DisplayNames(['es'], {
  type: 'region',
})

const PAISES = getCountries()
  .map((codigo) => ({
    codigo,
    nombre: nombresRegion.of(codigo),
    prefijo: `+${getCountryCallingCode(codigo)}`,
  }))
  .filter((pais) => pais.nombre && pais.nombre !== pais.codigo)
  .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))

const normalizar = (texto) =>
  texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('es')
    .trim()

export default function Calendario() {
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

  const paisesFiltrados = useMemo(() => {
    const busqueda = normalizar(busquedaPais)

    if (!busqueda) return PAISES

    return PAISES.filter((pais) =>
      normalizar(pais.nombre).includes(busqueda)
    )
  }, [busquedaPais])

  const paisesPrefijoFiltrados = useMemo(() => {
    const busqueda = normalizar(busquedaPrefijo)

    if (!busqueda) return PAISES

    return PAISES.filter((pais) =>
      normalizar(pais.nombre).includes(busqueda) ||
      pais.prefijo.includes(busquedaPrefijo.trim())
    )
  }, [busquedaPrefijo])

  const paisTelefono = PAISES.find(
    (pais) => pais.codigo === datos.phone_country
  ) || PAISES.find((pais) => pais.codigo === 'CU')

  const cargar = async () => {
    const { data, error: errorCarga } = await supabase.rpc(
      'get_calendar_occupancy'
    )

    if (errorCarga) {
      setError('No se pudo cargar la disponibilidad. Recargue la página.')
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
  }, [])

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

    const coincidencia = PAISES.find(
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
      residence_country: coincidencia
        ? ''
        : 'Selecciona un país de la lista.',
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
      nuevosErrores.check_in = 'Selecciona la fecha de entrada.'
    } else if (datos.check_in < HOY) {
      nuevosErrores.check_in = 'La entrada no puede ser una fecha pasada.'
    }

    if (!datos.check_out) {
      nuevosErrores.check_out = 'Selecciona la fecha de salida.'
    } else if (
      datos.check_in &&
      datos.check_out <= datos.check_in
    ) {
      nuevosErrores.check_out = 'La salida debe ser posterior a la entrada.'
    } else if (
      datos.check_in &&
      datos.check_out > sumar(datos.check_in, MAX_NOCHES)
    ) {
      nuevosErrores.check_out =
        `La estancia máxima permitida es de ${MAX_NOCHES} noches.`
    }

    if (!datos.guest_name.trim()) {
      nuevosErrores.guest_name = 'Escribe tu nombre completo.'
    }

    const telefono = datos.guest_phone.replace(/[\s\-().]/g, '')

    if (!telefono) {
      nuevosErrores.guest_phone = 'Escribe tu número de teléfono.'
    } else if (!/^\d{5,15}$/.test(telefono)) {
      nuevosErrores.guest_phone = 'Comprueba el número de teléfono.'
    }

    if (!datos.residence_country) {
      nuevosErrores.residence_country = 'Selecciona tu país de residencia.'
    }

    if (+datos.adults < 1 || !Number.isInteger(+datos.adults)) {
      nuevosErrores.adults = 'Debe haber al menos un adulto.'
    }

    if (+datos.children < 0 || !Number.isInteger(+datos.children)) {
      nuevosErrores.children = 'Introduce una cantidad válida.'
    }

    if (
      +datos.babies < 0 ||
      !Number.isInteger(+datos.babies) ||
      +datos.babies > MAX_BEBES
    ) {
      nuevosErrores.babies =
        `Se permite un máximo de ${MAX_BEBES} bebés.`
    }

    if (+datos.adults + +datos.children > MAX_HUESPEDES) {
      nuevosErrores.children =
        `Máximo ${MAX_HUESPEDES} personas (los bebés no cuentan).`
    }

    if (
      datos.guest_email &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(datos.guest_email)
    ) {
      nuevosErrores.guest_email = 'Introduce un correo válido.'
    }

    setErrores(nuevosErrores)

    return Object.keys(nuevosErrores).length === 0
  }

  const enviar = async (e) => {
    e.preventDefault()
    setError('')

    if (!periodos) {
      setError('La disponibilidad todavía no está cargada.')
      return
    }

    if (!validar()) return

    for (
      let dia = datos.check_in;
      dia < datos.check_out;
      dia = sumar(dia, 1)
    ) {
      if (estadoDe(dia) === 'ocupado') {
        setError('Algunas de esas noches ya están ocupadas.')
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
      setError(
        'No se pudo registrar la solicitud. Inténtelo de nuevo o escríbanos por WhatsApp.'
      )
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

  const titulo = FORMATO_MES.format(
    new Date(Date.UTC(mes.a, mes.m, 1))
  )

  const dias = Array.from({ length: cantidadDias }, (_, i) => i + 1)

  const mensajeWa = encodeURIComponent(
    `Hola, soy ${datos.guest_name}. He solicitado una reserva del ${datos.check_in} al ${datos.check_out}. Mi teléfono es ${paisTelefono.prefijo} ${datos.guest_phone}.`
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

  return (
    <section className="pagina-calendario">
      <header className="calendario-intro">
        <span className="calendario-sobrelinea" data-anim>
          CASA MOWGLY Y ANIURKA
        </span>

        <h1 data-anim>Consulta nuestra disponibilidad</h1>

        <p data-anim>
          Selecciona tus fechas y descubre cuándo puedes disfrutar de
          Viñales con nosotros.
        </p>
      </header>

      <div className="calendario-contenedor" data-anim>
        <div className="calendario-cabecera">
          <button
            className="calendario-flecha"
            onClick={() => mover(-1)}
            aria-label="Mes anterior"
            type="button"
          >
            ‹
          </button>

          <h2>{titulo}</h2>

          <button
            className="calendario-flecha"
            onClick={() => mover(1)}
            aria-label="Mes siguiente"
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
          {['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((dia) => (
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
                aria-label={`${numero} de ${titulo}: ${estado}`}
                title={
                  estado === 'ocupado'
                    ? 'Fecha ocupada'
                    : estado === 'pendiente'
                      ? 'Solicitud pendiente'
                      : estado === 'pasado'
                        ? 'Fecha pasada'
                        : 'Disponible'
                }
              >
                <span>{numero}</span>
              </div>
            )
          })}
        </div>

        {!periodos && !error && (
          <p className="calendario-cargando">
            Cargando disponibilidad…
          </p>
        )}

        <div className="calendario-pie">
          <div className="calendario-leyenda">
            <span>
              <i className="leyenda-disponible" />
              Disponible
            </span>
            <span>
              <i className="leyenda-ocupado" />
              Ocupado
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
            Reservar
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
                  {enviado
                    ? 'Solicitud registrada'
                    : 'Solicitar una reserva'}
                </h2>
                {!enviado && (
                  <p>Completa los datos para consultar tu estancia.</p>
                )}
              </div>

              <button
                className="chip reserva-cerrar"
                onClick={cerrar}
                type="button"
                aria-label="Cerrar formulario"
              >
                ✕
              </button>
            </div>

            {enviado ? (
              <div className="reserva-confirmacion">
                <p>
                  Tu solicitud se ha enviado correctamente. El anfitrión
                  revisará los datos y se pondrá en contacto contigo para
                  confirmar la disponibilidad.
                </p>

                <p>
                  Las fechas todavía no están confirmadas hasta que el
                  anfitrión acepte la solicitud.
                </p>

                <a
                  className="boton"
                  href={`https://wa.me/${CONTACTO.whatsapp}?text=${mensajeWa}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Escribir al anfitrión por WhatsApp
                </a>
              </div>
            ) : (
              <form onSubmit={enviar} noValidate>
                <div className="reserva-grupo">
                  <h3>Fechas y huéspedes</h3>

                  <div className="reserva-grid reserva-grid-dos">
                    {campo('Entrada *', 'check_in', 'date', {
                      min: HOY,
                      required: true,
                    })}

                    {campo('Salida *', 'check_out', 'date', {
                      min: sumar(datos.check_in || HOY, 1),
                      max: datos.check_in
                        ? sumar(datos.check_in, MAX_NOCHES)
                        : undefined,
                      required: true,
                    })}
                  </div>

                  <div className="reserva-grid reserva-grid-tres">
                    {campo('Adultos *', 'adults', 'number', {
                      min: 1,
                      max: MAX_HUESPEDES,
                      required: true,
                    })}

                    {campo('Niños', 'children', 'number', {
                      min: 0,
                      max: MAX_HUESPEDES - 1,
                    })}

                    {campo('Bebés (máximo 2)', 'babies', 'number', {
                      min: 0,
                      max: MAX_BEBES,
                      step: 1,
                    })}
                  </div>

                  <p className="reserva-nota">
                    La estancia máxima permitida es de {MAX_NOCHES} noches.
                  </p>
                </div>

                <div className="reserva-grupo">
                  <h3>Datos del solicitante</h3>

                  <div className="reserva-grid reserva-grid-dos">
                    {campo('Nombre completo *', 'guest_name', 'text', {
                      required: true,
                      autoComplete: 'name',
                      placeholder: 'Tu nombre y apellidos',
                    })}

                    <label className="reserva-campo">
                      <span>País de residencia *</span>
                      <input
                        type="text"
                        list="lista-paises-reserva"
                        value={busquedaPais}
                        onChange={cambiarPais}
                        onBlur={() => {
                          const coincidencia = PAISES.find(
                            (pais) =>
                              normalizar(pais.nombre) ===
                              normalizar(busquedaPais)
                          )

                          if (coincidencia) {
                            seleccionarPais(coincidencia)
                          }
                        }}
                        placeholder="Busca tu país..."
                        autoComplete="country-name"
                        aria-invalid={Boolean(errores.residence_country)}
                      />

                      <datalist id="lista-paises-reserva">
                        {paisesFiltrados.map((pais) => (
                          <option
                            key={pais.codigo}
                            value={pais.nombre}
                          />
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
                      <label htmlFor="busqueda-prefijo">
                        Prefijo internacional *
                      </label>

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
                        placeholder="Selecciona un país o prefijo..."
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
                              No se encontraron países.
                            </p>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="reserva-campo">
                      <label htmlFor="telefono-reserva">
                        Teléfono o WhatsApp *
                      </label>
                      <input
                        id="telefono-reserva"
                        name="guest_phone"
                        type="tel"
                        value={datos.guest_phone}
                        onChange={cambiar}
                        placeholder="Número de teléfono"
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

                  {campo('Correo electrónico (opcional)', 'guest_email', 'email', {
                    autoComplete: 'email',
                    placeholder: 'correo@ejemplo.com',
                  })}

                  <label className="reserva-campo">
                    <span>Comentarios (opcional)</span>
                    <textarea
                      name="message"
                      value={datos.message}
                      onChange={cambiar}
                      rows={3}
                      placeholder="¿Hay algo que debamos saber sobre tu estancia?"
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
                  {enviando
                    ? 'Enviando solicitud…'
                    : 'Enviar solicitud de reserva'}
                </button>

                <p className="reserva-nota">
                  Tu solicitud será revisada y nos pondremos en contacto
                  contigo para confirmar la disponibilidad.
                </p>

                <p className="reserva-privacidad">
                  Tus datos se utilizarán únicamente para gestionar tu
                  solicitud de alojamiento y contactar contigo.
                </p>
              </form>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
