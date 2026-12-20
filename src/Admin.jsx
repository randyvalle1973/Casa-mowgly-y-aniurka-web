
import { useEffect, useRef, useState } from 'react'
import {
  CalendarDays,
  Images,
  LogOut,
  Upload,
  Trash2,
  Check,
  X,
  RefreshCw,
  ArrowLeft,
  ImagePlus,
  Users,
  Phone,
  Mail,
  MapPin,
  Moon,
  MessageSquare,
  Clock,
  Ban,
  ChevronLeft,
  ChevronRight,
  Star,
} from 'lucide-react'

import { supabase } from './supabase'
import './Admin.css'

const CATEGORIAS = [
  { value: 'baño', label: 'Baño', folder: 'bano' },
  { value: 'habitacion', label: 'Habitación', folder: 'habitacion' },
  { value: 'patio compartido', label: 'Patio compartido', folder: 'patio-compartido' },
  { value: 'sala compartida', label: 'Sala compartida', folder: 'sala-compartida' },
  { value: 'terraza compartida', label: 'Terraza compartida', folder: 'terraza-compartida' },
]

const traducirEstado = (estado) => ({
  pending: 'Pendiente',
  confirmed: 'Confirmada',
  rejected: 'Rechazada',
  cancelled: 'Cancelada',
}[estado] || estado || 'Sin estado')

const formatearFecha = (fecha) => {
  if (!fecha) return '—'

  const [a, m, d] = fecha.slice(0, 10).split('-').map(Number)

  return new Intl.DateTimeFormat('es-ES', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(a, m - 1, d)))
}

const calcularNoches = (entrada, salida) => {
  if (!entrada || !salida) return 0

  const inicio = new Date(`${entrada}T00:00:00Z`)
  const fin = new Date(`${salida}T00:00:00Z`)

  return Math.round((fin - inicio) / 86400000)
}

const formatearFechaSolicitud = (fecha) => {
  if (!fecha) return '—'

  return new Intl.DateTimeFormat('es-ES', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(fecha))
}

// --------------------------------------------------
// FUNCIONES DE FECHAS DEL CALENDARIO
// --------------------------------------------------

const fechaLocalISO = (fecha) => {
  const anio = fecha.getFullYear()
  const mes = String(fecha.getMonth() + 1).padStart(2, '0')
  const dia = String(fecha.getDate()).padStart(2, '0')

  return `${anio}-${mes}-${dia}`
}

const sumarDias = (fecha, cantidad) => {
  const [anio, mes, dia] = fecha.split('-').map(Number)

  const resultado = new Date(Date.UTC(anio, mes - 1, dia + cantidad))

  return resultado.toISOString().slice(0, 10)
}

const compararFechas = (a, b) => {
  if (a < b) return -1
  if (a > b) return 1
  return 0
}

const fechaDentroDeRango = (fecha, inicio, fin) => {
  return fecha >= inicio && fecha < fin
}

const obtenerNombreMes = (fecha) => {
  return new Intl.DateTimeFormat('es-ES', {
    month: 'long',
    year: 'numeric',
  }).format(fecha)
}

const obtenerDiasMes = (fecha) => {
  const anio = fecha.getFullYear()
  const mes = fecha.getMonth()

  const primerDia = new Date(anio, mes, 1)
  const cantidadDias = new Date(anio, mes + 1, 0).getDate()

  // Lunes = 0, domingo = 6
  const desplazamiento = (primerDia.getDay() + 6) % 7

  return [
    ...Array(desplazamiento).fill(null),
    ...Array.from({ length: cantidadDias }, (_, i) => i + 1),
  ]
}

// --------------------------------------------------
// OPTIMIZACIÓN DE FOTOGRAFÍAS
// --------------------------------------------------

const optimizarFotografia = async (archivo) => {
  if (!archivo.type.startsWith('image/')) {
    throw new Error('El archivo seleccionado no es una imagen válida.')
  }

  if (typeof createImageBitmap !== 'function') {
    throw new Error(
      'Tu navegador no permite procesar esta imagen. Prueba con Chrome actualizado.'
    )
  }

  let imagen

  try {
    imagen = await createImageBitmap(archivo)

    const MAX_DIMENSION = 1600
    const CALIDAD = 0.82

    const proporcion = Math.min(
      1,
      MAX_DIMENSION / Math.max(imagen.width, imagen.height)
    )

    const ancho = Math.round(imagen.width * proporcion)
    const alto = Math.round(imagen.height * proporcion)

    const canvas = document.createElement('canvas')
    canvas.width = ancho
    canvas.height = alto

    const contexto = canvas.getContext('2d')

    if (!contexto) {
      throw new Error('No se pudo preparar la imagen para comprimirla.')
    }

    contexto.drawImage(imagen, 0, 0, ancho, alto)

    const blob = await new Promise((resolve, reject) => {
      canvas.toBlob(
        (resultado) => {
          if (resultado) {
            resolve(resultado)
          } else {
            reject(new Error('No se pudo convertir la imagen a WebP.'))
          }
        },
        'image/webp',
        CALIDAD
      )
    })

    const nombreBase = archivo.name.replace(/\.[^/.]+$/, '')

    return new File(
      [blob],
      `${nombreBase}.webp`,
      {
        type: 'image/webp',
        lastModified: Date.now(),
      }
    )
  } finally {
    if (imagen) imagen.close()
  }
}

export default function Admin({ onExit }) {
  const [usuario, setUsuario] = useState(null)
  const [comprobando, setComprobando] = useState(true)
  const [esAdmin, setEsAdmin] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)

  const [seccion, setSeccion] = useState('reservas')
  const [reservas, setReservas] = useState([])
  const [fotos, setFotos] = useState([])
  const [resenas, setResenas] = useState([])
  const [cargandoResenas, setCargandoResenas] = useState(false)

  const [categoria, setCategoria] = useState('habitacion')
  const [archivo, setArchivo] = useState(null)
  const [textoAlternativo, setTextoAlternativo] = useState('')
  const [descripcion, setDescripcion] = useState('')
  const [subiendo, setSubiendo] = useState(false)
  const [mensaje, setMensaje] = useState('')
  const [filtro, setFiltro] = useState('todas')
  const [filtroReservas, setFiltroReservas] = useState('todas')

  // Estado del calendario administrativo
  const [bloqueos, setBloqueos] = useState([])
  const [mesCalendario, setMesCalendario] = useState(
    () => new Date(new Date().getFullYear(), new Date().getMonth(), 1)
  )
  const [fechaInicioBloqueo, setFechaInicioBloqueo] = useState('')
  const [fechaFinBloqueo, setFechaFinBloqueo] = useState('')
  const [procesandoBloqueo, setProcesandoBloqueo] = useState(false)

  const inputArchivo = useRef(null)

  // --------------------------------------------------
  // AUTENTICACIÓN
  // --------------------------------------------------

  const comprobarAdministrador = async () => {
    const { data, error: errorAdmin } = await supabase.rpc('is_admin')

    if (errorAdmin) {
      setEsAdmin(false)
      setError('No se pudo comprobar el permiso de administrador: ' + errorAdmin.message)
      return false
    }

    const permitido = data === true
    setEsAdmin(permitido)

    if (!permitido) {
      await supabase.auth.signOut()
      setUsuario(null)
      setError('Esta cuenta no tiene permisos de administrador.')
    }

    return permitido
  }

  useEffect(() => {
    let activo = true

    const iniciar = async () => {
      const { data, error: errorSesion } = await supabase.auth.getSession()

      if (!activo) return

      if (errorSesion) {
        setError(errorSesion.message)
        setComprobando(false)
        return
      }

      const sesion = data.session

      if (sesion?.user) {
        setUsuario(sesion.user)

        const { data: permiso, error: errorPermiso } =
          await supabase.rpc('is_admin')

        if (!activo) return

        if (errorPermiso) {
          setError(errorPermiso.message)
        } else if (permiso === true) {
          setEsAdmin(true)
        } else {
          setError('Esta cuenta no tiene permisos de administrador.')
          await supabase.auth.signOut()
          setUsuario(null)
        }
      }

      if (activo) setComprobando(false)
    }

    iniciar()

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_evento, sesion) => {
        setUsuario(sesion?.user || null)

        if (!sesion?.user) {
          setEsAdmin(false)
          setReservas([])
          setFotos([])
          setBloqueos([])
          setResenas([])
        }
      }
    )

    return () => {
      activo = false
      listener.subscription.unsubscribe()
    }
  }, [])

  // --------------------------------------------------
  // CARGA DE INFORMACIÓN
  // --------------------------------------------------

  useEffect(() => {
    if (!esAdmin) return

    cargarReservas()
    cargarGaleria()
    cargarBloqueos()
    cargarResenas()

    const canal = supabase
      .channel('reservas-administracion')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'reservations',
        },
        () => {
          cargarReservas()
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'blocked_dates',
        },
        () => {
          cargarBloqueos()
        }
      )
      .subscribe()

    const canalResenas = supabase
      .channel('resenas-administracion')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'reviews',
        },
        () => {
          cargarResenas()
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(canal)
      supabase.removeChannel(canalResenas)
    }
  }, [esAdmin])

  const iniciarSesion = async (e) => {
    e.preventDefault()
    setError('')
    setCargando(true)

    const { data, error: errorLogin } =
      await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })

    if (errorLogin) {
      setError('No se pudo iniciar sesión. Comprueba el correo y la contraseña.')
      setCargando(false)
      return
    }

    setUsuario(data.user)

    const permitido = await comprobarAdministrador()

    if (permitido) setPassword('')

    setCargando(false)
  }

  const cerrarSesion = async () => {
    await supabase.auth.signOut()
    setUsuario(null)
    setEsAdmin(false)
    setError('')
  }

  const cargarReservas = async () => {
    const { data, error: errorReservas } = await supabase
      .from('reservations')
      .select('*')
      .order('created_at', { ascending: false })

    if (errorReservas) {
      setMensaje('Error al cargar reservas: ' + errorReservas.message)
      return
    }

    setReservas(data || [])
  }

  const cargarGaleria = async () => {
    const { data, error: errorFotos } = await supabase
      .from('gallery_images')
      .select('*')
      .order('sort_order')

    if (errorFotos) {
      setMensaje('Error al cargar fotografías: ' + errorFotos.message)
      return
    }

    setFotos(data || [])
  }

  // --------------------------------------------------
  // GESTIÓN DE RESEÑAS
  // --------------------------------------------------

  const cargarResenas = async () => {
    setCargandoResenas(true)

    const { data, error: errorResenas } = await supabase
      .from('reviews')
      .select('*')
      .order('created_at', { ascending: false })

    if (errorResenas) {
      setMensaje('Error al cargar reseñas: ' + errorResenas.message)
    } else {
      setResenas(data || [])
    }

    setCargandoResenas(false)
  }

  const eliminarResena = async (resena) => {
    const confirmar = window.confirm(
      `¿Quieres eliminar la reseña de ${resena.guest_name}?\n\nEsta acción no se puede deshacer.`
    )

    if (!confirmar) return

    setCargandoResenas(true)
    setMensaje('')

    const { error: errorEliminacion } = await supabase
      .from('reviews')
      .delete()
      .eq('id', resena.id)

    if (errorEliminacion) {
      setMensaje(
        'No se pudo eliminar la reseña: ' + errorEliminacion.message
      )
    } else {
      setMensaje('Reseña eliminada correctamente.')
      await cargarResenas()
    }

    setCargandoResenas(false)
  }

  // --------------------------------------------------
  // GESTIÓN DE BLOQUEOS Y CALENDARIO
  // --------------------------------------------------

  const cargarBloqueos = async () => {
    const { data, error: errorBloqueos } = await supabase
      .from('blocked_dates')
      .select('*')
      .order('start_date', { ascending: true })

    if (errorBloqueos) {
      setMensaje(
        'No se pudieron cargar los bloqueos. Comprueba los permisos de lectura de blocked_dates: ' +
        errorBloqueos.message
      )
      return
    }

    setBloqueos(data || [])
  }

  const seleccionarDiaCalendario = (fecha) => {
    if (!fechaInicioBloqueo || fechaFinBloqueo) {
      setFechaInicioBloqueo(fecha)
      setFechaFinBloqueo('')
      return
    }

    if (compararFechas(fecha, fechaInicioBloqueo) < 0) {
      setFechaInicioBloqueo(fecha)
      setFechaFinBloqueo('')
      return
    }

    setFechaFinBloqueo(fecha)
  }

  const bloquearFechas = async () => {
    if (!fechaInicioBloqueo) {
      setMensaje('Selecciona al menos un día para bloquear.')
      return
    }

    const fechaFinalSeleccionada = fechaFinBloqueo || fechaInicioBloqueo

    if (compararFechas(fechaFinalSeleccionada, fechaInicioBloqueo) < 0) {
      setMensaje('La fecha final no puede ser anterior a la inicial.')
      return
    }

    // La interfaz selecciona ambos días de forma inclusiva.
    // La base de datos utiliza el intervalo [inicio, fin).
    // Por eso sumamos un día a la fecha final.
    const fechaFinalExclusiva = sumarDias(fechaFinalSeleccionada, 1)

    const descripcionRango =
      fechaInicioBloqueo === fechaFinalSeleccionada
        ? formatearFecha(fechaInicioBloqueo)
        : `${formatearFecha(fechaInicioBloqueo)} al ${formatearFecha(fechaFinalSeleccionada)}`

    if (!window.confirm(`¿Quieres bloquear ${descripcionRango}?`)) {
      return
    }

    setProcesandoBloqueo(true)
    setMensaje('')

    const { error: errorBloqueo } = await supabase.rpc(
      'admin_block_dates',
      {
        p_start_date: fechaInicioBloqueo,
        p_end_date: fechaFinalExclusiva,
      }
    )

    if (errorBloqueo) {
      setMensaje('No se pudieron bloquear las fechas: ' + errorBloqueo.message)
    } else {
      setMensaje(`Fechas bloqueadas correctamente: ${descripcionRango}.`)
      setFechaInicioBloqueo('')
      setFechaFinBloqueo('')
      await cargarBloqueos()
    }

    setProcesandoBloqueo(false)
  }

  const desbloquearFechas = async (bloqueo) => {
    const ultimoDia = sumarDias(bloqueo.end_date, -1)

    const descripcionRango =
      bloqueo.start_date === ultimoDia
        ? formatearFecha(bloqueo.start_date)
        : `${formatearFecha(bloqueo.start_date)} al ${formatearFecha(ultimoDia)}`

    if (!window.confirm(`¿Quieres desbloquear ${descripcionRango}?`)) {
      return
    }

    setProcesandoBloqueo(true)
    setMensaje('')

    const { error: errorDesbloqueo } = await supabase.rpc(
      'admin_unblock_dates',
      {
        p_start_date: bloqueo.start_date,
        p_end_date: bloqueo.end_date,
      }
    )

    if (errorDesbloqueo) {
      setMensaje('No se pudieron desbloquear las fechas: ' + errorDesbloqueo.message)
    } else {
      setMensaje(`Fechas desbloqueadas correctamente: ${descripcionRango}.`)
      await cargarBloqueos()
    }

    setProcesandoBloqueo(false)
  }

  const cambiarMes = (cantidad) => {
    setMesCalendario((actual) => (
      new Date(actual.getFullYear(), actual.getMonth() + cantidad, 1)
    ))
  }

  const obtenerEstadoDia = (fecha) => {
    const reservaConfirmada = reservas.find((reserva) =>
      reserva.status === 'confirmed' &&
      fechaDentroDeRango(fecha, reserva.check_in, reserva.check_out)
    )

    if (reservaConfirmada) return 'confirmado'

    const bloqueo = bloqueos.find((item) =>
      fechaDentroDeRango(fecha, item.start_date, item.end_date)
    )

    if (bloqueo) return 'bloqueado'

    const reservaPendiente = reservas.find((reserva) =>
      reserva.status === 'pending' &&
      fechaDentroDeRango(fecha, reserva.check_in, reserva.check_out)
    )

    if (reservaPendiente) return 'pendiente'

    return 'disponible'
  }

  const renderCalendarioAdmin = () => {
    const dias = obtenerDiasMes(mesCalendario)
    const hoy = fechaLocalISO(new Date())

    const estilosEstado = {
      disponible: {
        background: '#edf5e9',
        color: '#365b35',
        border: '1px solid #d3e5ca',
      },
      bloqueado: {
        background: '#f9e5e2',
        color: '#9a3029',
        border: '1px solid #e9b9b2',
      },
      confirmado: {
        background: '#e1ebf5',
        color: '#315b80',
        border: '1px solid #b9d0e4',
      },
      pendiente: {
        background: '#fff2d8',
        color: '#94631b',
        border: '1px solid #eed8a8',
      },
    }

    return (
      <div className="admin-calendario-contenedor">
        <div className="admin-calendario-cabecera">
          <button
            type="button"
            className="admin-boton-secundario"
            onClick={() => cambiarMes(-1)}
            aria-label="Mes anterior"
          >
            <ChevronLeft size={19} />
          </button>

          <h3>{obtenerNombreMes(mesCalendario)}</h3>

          <button
            type="button"
            className="admin-boton-secundario"
            onClick={() => cambiarMes(1)}
            aria-label="Mes siguiente"
          >
            <ChevronRight size={19} />
          </button>
        </div>

        <div className="admin-calendario-grid">
          {['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((dia) => (
            <div className="admin-calendario-dia-semana" key={dia}>
              {dia}
            </div>
          ))}

          {dias.map((dia, indice) => {
            if (!dia) {
              return (
                <div
                  className="admin-calendario-vacio"
                  key={`vacio-${indice}`}
                />
              )
            }

            const fecha = fechaLocalISO(
              new Date(
                mesCalendario.getFullYear(),
                mesCalendario.getMonth(),
                dia
              )
            )

            const estado = obtenerEstadoDia(fecha)
            const seleccionado =
              fecha === fechaInicioBloqueo ||
              fecha === fechaFinBloqueo ||
              (
                fechaInicioBloqueo &&
                fechaFinBloqueo &&
                fecha > fechaInicioBloqueo &&
                fecha < fechaFinBloqueo
              )

            const esHoy = fecha === hoy

            return (
              <button
                type="button"
                key={fecha}
                className={`admin-calendario-fecha ${seleccionado ? 'seleccionada' : ''}`}
                style={{
                  ...estilosEstado[estado],
                  ...(seleccionado
                    ? {
                        outline: '3px solid #667b55',
                        outlineOffset: '-3px',
                      }
                    : {}),
                  ...(esHoy
                    ? {
                        fontWeight: 800,
                        textDecoration: 'underline',
                      }
                    : {}),
                }}
                onClick={() => seleccionarDiaCalendario(fecha)}
                title={`${formatearFecha(fecha)} · ${{
                  disponible: 'Disponible',
                  bloqueado: 'Bloqueado manualmente',
                  confirmado: 'Reserva confirmada',
                  pendiente: 'Solicitud pendiente',
                }[estado]}`}
              >
                {dia}
              </button>
            )
          })}
        </div>

        <div className="admin-calendario-leyenda">
          <span><i style={{ background: '#edf5e9' }} /> Disponible</span>
          <span><i style={{ background: '#f9e5e2' }} /> Bloqueado</span>
          <span><i style={{ background: '#e1ebf5' }} /> Confirmado</span>
          <span><i style={{ background: '#fff2d8' }} /> Pendiente</span>
        </div>
      </div>
    )
  }

  // --------------------------------------------------
  // GESTIÓN DE RESERVAS
  // --------------------------------------------------

  const cambiarEstado = async (reserva, nuevoEstado) => {
    const esConfirmacion = nuevoEstado === 'confirmed'

    const confirmar = window.confirm(
      esConfirmacion
        ? `¿Quieres aceptar la reserva de ${reserva.guest_name} del ${formatearFecha(reserva.check_in)} al ${formatearFecha(reserva.check_out)}?`
        : `¿Quieres rechazar la solicitud de ${reserva.guest_name}?`
    )

    if (!confirmar) return

    setCargando(true)
    setMensaje('')

    const { error: errorCambio } = await supabase.rpc(
      esConfirmacion ? 'confirm_reservation' : 'reject_reservation',
      { p_reservation_id: reserva.id }
    )

    if (errorCambio) {
      setMensaje('No se pudo actualizar la reserva: ' + errorCambio.message)
    } else {
      setMensaje(
        esConfirmacion
          ? 'Reserva confirmada correctamente.'
          : 'Solicitud rechazada correctamente.'
      )

      await cargarReservas()
    }

    setCargando(false)
  }

  const cancelarReserva = async (reserva) => {
    const confirmar = window.confirm(
      `¿Estás seguro de que quieres cancelar la reserva de ${reserva.guest_name} del ${formatearFecha(reserva.check_in)} al ${formatearFecha(reserva.check_out)}?\n\nLas fechas volverán a estar disponibles en el calendario. La reserva se conservará en el historial.`
    )

    if (!confirmar) return

    setCargando(true)
    setMensaje('')

    const { error: errorCancelacion } = await supabase.rpc(
      'cancel_reservation',
      { p_reservation_id: reserva.id }
    )

    if (errorCancelacion) {
      setMensaje(
        'No se pudo cancelar la reserva: ' + errorCancelacion.message
      )
    } else {
      setMensaje(
        'Reserva cancelada correctamente. Las fechas vuelven a estar disponibles.'
      )

      await cargarReservas()
    }

    setCargando(false)
  }

  // --------------------------------------------------
  // LIMPIAR HISTORIAL DE RESERVAS FINALIZADAS
  // --------------------------------------------------

  const limpiarHistorial = async () => {
    const finalizadas = reservas.filter(
      (reserva) =>
        reserva.status === 'rejected' ||
        reserva.status === 'cancelled'
    )

    if (finalizadas.length === 0) {
      setMensaje('No hay reservas rechazadas o canceladas para eliminar.')
      return
    }

    const confirmar = window.confirm(
      `Vas a eliminar permanentemente ${finalizadas.length} reservas finalizadas.\n\n` +
      'Solo se eliminarán las rechazadas y canceladas.\n' +
      'Las pendientes y confirmadas se conservarán.\n\n' +
      'Esta acción no se puede deshacer.\n\n¿Quieres continuar?'
    )

    if (!confirmar) return

    setCargando(true)
    setMensaje('Limpiando historial...')

    const { data, error: errorLimpieza } = await supabase.rpc(
      'clear_reservation_history'
    )

    if (errorLimpieza) {
      setMensaje('No se pudo limpiar el historial: ' + errorLimpieza.message)
    } else {
      setMensaje(
        `Historial limpiado correctamente. Se eliminaron ${data} reservas finalizadas.`
      )

      await cargarReservas()
    }

    setCargando(false)
  }

  const reservasFiltradas = filtroReservas === 'todas'
    ? reservas
    : reservas.filter((r) => r.status === filtroReservas)

  const cantidadFinalizadas = reservas.filter(
    (r) => r.status === 'rejected' || r.status === 'cancelled'
  ).length

  // --------------------------------------------------
  // GESTIÓN DE GALERÍA
  // --------------------------------------------------

  const subirFoto = async (e) => {
    e.preventDefault()

    if (!archivo) {
      setMensaje('Selecciona una fotografía primero.')
      return
    }

    const categoriaElegida = CATEGORIAS.find(
      (c) => c.value === categoria
    )

    if (!categoriaElegida) return

    setSubiendo(true)
    setMensaje('Optimizando fotografía...')

    try {
      const fotoOptimizada = await optimizarFotografia(archivo)

      const tamanoOriginal = (archivo.size / 1024).toFixed(0)
      const tamanoOptimizado = (fotoOptimizada.size / 1024).toFixed(0)

      const nombreArchivo = `${crypto.randomUUID()}.webp`
      const ruta = `${categoriaElegida.folder}/${nombreArchivo}`

      setMensaje(
        `Subiendo fotografía optimizada (${tamanoOriginal} KB → ${tamanoOptimizado} KB)...`
      )

      const { error: errorStorage } = await supabase.storage
        .from('gallery')
        .upload(ruta, fotoOptimizada, {
          cacheControl: '3600',
          upsert: false,
          contentType: 'image/webp',
        })

      if (errorStorage) {
        throw new Error(
          'No se pudo subir la fotografía: ' + errorStorage.message
        )
      }

      const siguienteOrden = fotos.length
        ? Math.max(...fotos.map((f) => Number(f.sort_order) || 0)) + 1
        : 1

      const { error: errorRegistro } = await supabase
        .from('gallery_images')
        .insert({
          category: categoria,
          storage_path: ruta,
          is_visible: true,
          sort_order: siguienteOrden,
          alt_text: textoAlternativo.trim() || archivo.name,
          caption: descripcion.trim() || null,
        })

      if (errorRegistro) {
        await supabase.storage.from('gallery').remove([ruta])

        throw new Error(
          'La foto se subió, pero no se pudo registrar: ' + errorRegistro.message
        )
      }

      const ahorro = Math.max(
        0,
        Math.round((1 - fotoOptimizada.size / archivo.size) * 100)
      )

      setMensaje(
        `Fotografía subida correctamente en WebP. ${tamanoOriginal} KB → ${tamanoOptimizado} KB. Reducción: ${ahorro}%.`
      )

      setArchivo(null)
      setTextoAlternativo('')
      setDescripcion('')

      if (inputArchivo.current) {
        inputArchivo.current.value = ''
      }

      await cargarGaleria()
    } catch (errorSubida) {
      setMensaje(
        errorSubida.message ||
        'Ocurrió un error al optimizar o subir la fotografía.'
      )
    } finally {
      setSubiendo(false)
    }
  }

  const eliminarFoto = async (foto) => {
    if (!window.confirm('¿Eliminar esta fotografía definitivamente?')) return

    setCargando(true)
    setMensaje('')

    const { error: errorStorage } = await supabase.storage
      .from('gallery')
      .remove([foto.storage_path])

    if (errorStorage) {
      setMensaje('No se pudo eliminar el archivo: ' + errorStorage.message)
      setCargando(false)
      return
    }

    const { error: errorRegistro } = await supabase
      .from('gallery_images')
      .delete()
      .eq('id', foto.id)

    if (errorRegistro) {
      setMensaje('El archivo se eliminó, pero falló el registro: ' + errorRegistro.message)
    } else {
      setMensaje('Fotografía eliminada.')
      await cargarGaleria()
    }

    setCargando(false)
  }

  const fotosFiltradas = filtro === 'todas'
    ? fotos
    : fotos.filter((foto) => foto.category === filtro)

  // --------------------------------------------------
  // PANTALLA DE COMPROBACIÓN
  // --------------------------------------------------

  if (comprobando) {
    return (
      <div className="admin-cargando">
        Comprobando acceso...
      </div>
    )
  }

  // --------------------------------------------------
  // LOGIN
  // --------------------------------------------------

  if (!usuario || !esAdmin) {
    return (
      <main className="admin-login">
        <div className="admin-login-tarjeta">
          <img src="/logo.webp" alt="Casa Mowgly y Aniurka" />
          <span className="admin-sobrelinea">CASA MOWGLY Y ANIURKA</span>
          <h1>Administración</h1>
          <p>Inicia sesión para gestionar las reservas y la galería.</p>

          <form onSubmit={iniciarSesion}>
            <label>
              Correo electrónico
              <input
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </label>

            <label>
              Contraseña
              <input
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </label>

            {error && <p className="admin-error">{error}</p>}

            <button
              className="admin-boton-principal"
              disabled={cargando}
            >
              {cargando ? 'Comprobando...' : 'Iniciar sesión'}
            </button>
          </form>

          <button className="admin-volver" onClick={onExit}>
            <ArrowLeft size={16} /> Volver a la página
          </button>
        </div>
      </main>
    )
  }

  // --------------------------------------------------
  // PANEL PRINCIPAL
  // --------------------------------------------------

  return (
    <main className="admin-panel">
      <header className="admin-cabecera">
        <div className="admin-identidad">
          <img src="/logo.webp" alt="" />
          <div>
            <span>CASA MOWGLY Y ANIURKA</span>
            <h1>Panel de administración</h1>
          </div>
        </div>

        <div className="admin-usuario">
          <span>{usuario.email}</span>
          <button onClick={cerrarSesion} title="Cerrar sesión">
            <LogOut size={17} />
            Salir
          </button>
        </div>
      </header>

      <nav className="admin-pestanas">
        <button
          className={seccion === 'reservas' ? 'activa' : ''}
          onClick={() => setSeccion('reservas')}
        >
          <CalendarDays size={18} />
          Reservas
          {reservas.filter((r) => r.status === 'pending').length > 0 && (
            <span className="admin-pestana-contador">
              {reservas.filter((r) => r.status === 'pending').length}
            </span>
          )}
        </button>

        <button
          className={seccion === 'galeria' ? 'activa' : ''}
          onClick={() => setSeccion('galeria')}
        >
          <Images size={18} />
          Galería
        </button>

        <button
          className={seccion === 'calendario' ? 'activa' : ''}
          onClick={() => setSeccion('calendario')}
        >
          <CalendarDays size={18} />
          Calendario
        </button>

        <button
          className={seccion === 'resenas' ? 'activa' : ''}
          onClick={() => setSeccion('resenas')}
        >
          <Star size={18} />
          Reseñas
          {resenas.length > 0 && (
            <span className="admin-pestana-contador">
              {resenas.length}
            </span>
          )}
        </button>
      </nav>

      {mensaje && (
        <div className="admin-mensaje">
          {mensaje}
          <button
            onClick={() => setMensaje('')}
            aria-label="Cerrar mensaje"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* RESERVAS */}

      {seccion === 'reservas' && (
        <section className="admin-seccion">
          <div className="admin-titulo-seccion">
            <div>
              <span className="admin-sobrelinea">
                GESTIÓN DEL ALOJAMIENTO
              </span>
              <h2>Reservas recibidas</h2>
              <p>
                Consulta las solicitudes y gestiona las fechas de estancia.
              </p>
            </div>

            <div className="admin-acciones">
              <button
                className="admin-boton-secundario"
                onClick={cargarReservas}
                disabled={cargando}
              >
                <RefreshCw size={16} /> Actualizar
              </button>

              <button
                className="admin-rechazar"
                onClick={limpiarHistorial}
                disabled={cargando || cantidadFinalizadas === 0}
                title="Eliminar reservas rechazadas y canceladas"
              >
                <Trash2 size={16} />
                Limpiar historial ({cantidadFinalizadas})
              </button>
            </div>
          </div>

          <div className="admin-contadores">
            <div>
              <strong>{reservas.length}</strong>
              <span>Total</span>
            </div>
            <div>
              <strong>
                {reservas.filter((r) => r.status === 'pending').length}
              </strong>
              <span>Pendientes</span>
            </div>
            <div>
              <strong>
                {reservas.filter((r) => r.status === 'confirmed').length}
              </strong>
              <span>Confirmadas</span>
            </div>
            <div>
              <strong>
                {reservas.filter((r) => r.status === 'rejected').length}
              </strong>
              <span>Rechazadas</span>
            </div>
            <div>
              <strong>
                {reservas.filter((r) => r.status === 'cancelled').length}
              </strong>
              <span>Canceladas</span>
            </div>
          </div>

          <div className="admin-filtros-reservas">
            <button
              className={filtroReservas === 'todas' ? 'activo' : ''}
              onClick={() => setFiltroReservas('todas')}
            >
              Todas
            </button>
            <button
              className={filtroReservas === 'pending' ? 'activo' : ''}
              onClick={() => setFiltroReservas('pending')}
            >
              Pendientes
            </button>
            <button
              className={filtroReservas === 'confirmed' ? 'activo' : ''}
              onClick={() => setFiltroReservas('confirmed')}
            >
              Confirmadas
            </button>
            <button
              className={filtroReservas === 'rejected' ? 'activo' : ''}
              onClick={() => setFiltroReservas('rejected')}
            >
              Rechazadas
            </button>
            <button
              className={filtroReservas === 'cancelled' ? 'activo' : ''}
              onClick={() => setFiltroReservas('cancelled')}
            >
              Canceladas
            </button>
          </div>

          {reservasFiltradas.length === 0 ? (
            <div className="admin-vacio">
              <CalendarDays size={35} />
              <h3>
                {filtroReservas === 'todas'
                  ? 'No hay reservas todavía'
                  : 'No hay reservas en esta categoría'}
              </h3>
              <p>
                Las solicitudes que envíen tus huéspedes aparecerán aquí.
              </p>
            </div>
          ) : (
            <div className="admin-reservas">
              {reservasFiltradas.map((reserva) => {
                const noches = calcularNoches(
                  reserva.check_in,
                  reserva.check_out
                )

                const huespedes =
                  Number(reserva.adults || 0) +
                  Number(reserva.children || 0) +
                  Number(reserva.babies || 0)

                return (
                  <article
                    className="admin-reserva"
                    key={reserva.id}
                  >
                    <div className="admin-reserva-cabecera">
                      <div>
                        <span className="admin-reserva-id">
                          SOLICITUD #{reserva.id.slice(0, 8).toUpperCase()}
                        </span>
                        <h3>{reserva.guest_name}</h3>
                      </div>

                      <span className={`admin-estado estado-${reserva.status}`}>
                        {traducirEstado(reserva.status)}
                      </span>
                    </div>

                    <div className="admin-reserva-bloque">
                      <h4>Información del huésped</h4>

                      <div className="admin-reserva-datos">
                        <div>
                          <span><Phone size={15} /> Teléfono</span>
                          <strong>{reserva.guest_phone || '—'}</strong>
                        </div>

                        <div>
                          <span><Mail size={15} /> Correo electrónico</span>
                          <strong>{reserva.guest_email || 'No proporcionado'}</strong>
                        </div>

                        <div>
                          <span><MapPin size={15} /> País de residencia</span>
                          <strong>{reserva.residence_country || '—'}</strong>
                        </div>
                      </div>
                    </div>

                    <div className="admin-reserva-bloque">
                      <h4>Detalles de la estancia</h4>

                      <div className="admin-reserva-fechas">
                        <div>
                          <span>ENTRADA</span>
                          <strong>{formatearFecha(reserva.check_in)}</strong>
                        </div>

                        <div className="admin-reserva-separador">
                          <Moon size={19} />
                          <strong>{noches} {noches === 1 ? 'noche' : 'noches'}</strong>
                        </div>

                        <div>
                          <span>SALIDA</span>
                          <strong>{formatearFecha(reserva.check_out)}</strong>
                        </div>
                      </div>

                      <div className="admin-reserva-huespedes">
                        <div>
                          <Users size={19} />
                          <strong>{huespedes} huéspedes</strong>
                        </div>
                        <span>{reserva.adults} adultos</span>
                        <span>{reserva.children} niños</span>
                        <span>{reserva.babies} bebés</span>
                      </div>
                    </div>

                    {reserva.message && (
                      <div className="admin-reserva-mensaje">
                        <h4>
                          <MessageSquare size={16} />
                          Comentarios del huésped
                        </h4>
                        <p>{reserva.message}</p>
                      </div>
                    )}

                    <div className="admin-reserva-pie">
                      <span>
                        <Clock size={15} />
                        Solicitud recibida: {formatearFechaSolicitud(reserva.created_at)}
                      </span>
                    </div>

                    {reserva.status === 'pending' && (
                      <div className="admin-acciones">
                        <button
                          className="admin-aceptar"
                          disabled={cargando}
                          onClick={() => cambiarEstado(reserva, 'confirmed')}
                        >
                          <Check size={17} />
                          Aceptar reserva
                        </button>

                        <button
                          className="admin-rechazar"
                          disabled={cargando}
                          onClick={() => cambiarEstado(reserva, 'rejected')}
                        >
                          <X size={17} />
                          Rechazar
                        </button>
                      </div>
                    )}

                    {reserva.status === 'confirmed' && (
                      <div className="admin-acciones">
                        <button
                          className="admin-rechazar"
                          disabled={cargando}
                          onClick={() => cancelarReserva(reserva)}
                        >
                          <Ban size={17} />
                          Cancelar reserva
                        </button>
                      </div>
                    )}
                  </article>
                )
              })}
            </div>
          )}
        </section>
      )}

      {/* GALERÍA */}

      {seccion === 'galeria' && (
        <section className="admin-seccion">
          <div className="admin-titulo-seccion">
            <div>
              <span className="admin-sobrelinea">CONTENIDO DE LA WEB</span>
              <h2>Gestionar fotografías</h2>
              <p>Sube nuevas imágenes o elimina las que ya no quieras mostrar.</p>
            </div>

            <button
              className="admin-boton-secundario"
              onClick={cargarGaleria}
            >
              <RefreshCw size={16} /> Actualizar
            </button>
          </div>

          <form className="admin-subida" onSubmit={subirFoto}>
            <div className="admin-subida-titulo">
              <ImagePlus size={22} />
              <div>
                <h3>Añadir fotografía</h3>
                <p>
                  Las imágenes se convierten automáticamente a WebP y se optimizan
                  antes de subirlas a Supabase (máximo 1600 px, calidad 82 %).
                </p>
              </div>
            </div>

            <label>
              Categoría
              <select
                value={categoria}
                onChange={(e) => setCategoria(e.target.value)}
              >
                {CATEGORIAS.map((c) => (
                  <option value={c.value} key={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Fotografía
              <input
                ref={inputArchivo}
                type="file"
                accept="image/*"
                onChange={(e) => setArchivo(e.target.files?.[0] || null)}
                required
              />
            </label>

            <label>
              Texto alternativo
              <input
                value={textoAlternativo}
                onChange={(e) => setTextoAlternativo(e.target.value)}
                placeholder="Ej. Habitación con cama matrimonial"
              />
            </label>

            <label>
              Descripción (opcional)
              <input
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
                placeholder="Descripción breve de la fotografía"
              />
            </label>

            <button
              className="admin-boton-principal"
              disabled={subiendo}
            >
              <Upload size={17} />
              {subiendo ? 'Optimizando y subiendo...' : 'Subir fotografía'}
            </button>
          </form>

          <div className="admin-galeria-cabecera">
            <div>
              <h3>Fotografías actuales</h3>
              <p>{fotos.length} imágenes registradas</p>
            </div>

            <select
              value={filtro}
              onChange={(e) => setFiltro(e.target.value)}
            >
              <option value="todas">Todas las categorías</option>
              {CATEGORIAS.map((c) => (
                <option value={c.value} key={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          {fotosFiltradas.length === 0 ? (
            <div className="admin-vacio">
              <Images size={35} />
              <h3>No hay fotografías en esta categoría</h3>
              <p>Cuando subas imágenes, aparecerán aquí.</p>
            </div>
          ) : (
            <div className="admin-fotos">
              {fotosFiltradas.map((foto) => {
                const url = supabase.storage
                  .from('gallery')
                  .getPublicUrl(foto.storage_path).data.publicUrl

                const categoriaFoto = CATEGORIAS.find(
                  (c) => c.value === foto.category
                )

                return (
                  <article className="admin-foto" key={foto.id}>
                    <img src={url} alt={foto.alt_text || ''} />

                    <div className="admin-foto-info">
                      <strong>
                        {categoriaFoto?.label || foto.category}
                      </strong>
                      <span>
                        {foto.caption || foto.alt_text || foto.storage_path}
                      </span>

                      <button
                        className="admin-eliminar"
                        disabled={cargando}
                        onClick={() => eliminarFoto(foto)}
                      >
                        <Trash2 size={16} />
                        Eliminar fotografía
                      </button>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </section>
      )}

      {/* RESEÑAS */}

      {seccion === 'resenas' && (
        <section className="admin-seccion">
          <div className="admin-titulo-seccion">
            <div>
              <span className="admin-sobrelinea">
                OPINIONES DE LOS HUÉSPEDES
              </span>
              <h2>Reseñas publicadas</h2>
              <p>
                Consulta las opiniones que los huéspedes han compartido
                públicamente sobre Casa Mowgly y Aniurka.
              </p>
            </div>

            <button
              className="admin-boton-secundario"
              onClick={cargarResenas}
              disabled={cargandoResenas}
            >
              <RefreshCw size={16} />
              Actualizar
            </button>
          </div>

          <div className="admin-contadores">
            <div>
              <strong>{resenas.length}</strong>
              <span>Reseñas publicadas</span>
            </div>

            <div>
              <strong>
                {resenas.length
                  ? (
                      resenas.reduce(
                        (total, resena) => total + Number(resena.rating),
                        0
                      ) / resenas.length
                    ).toFixed(1)
                  : '—'}
              </strong>
              <span>Valoración media</span>
            </div>
          </div>

          {cargandoResenas && resenas.length === 0 ? (
            <div className="admin-vacio">
              <RefreshCw size={35} />
              <h3>Cargando reseñas...</h3>
            </div>
          ) : resenas.length === 0 ? (
            <div className="admin-vacio">
              <MessageSquare size={35} />
              <h3>Todavía no hay reseñas</h3>
              <p>
                Las opiniones que publiquen tus huéspedes aparecerán aquí
                automáticamente.
              </p>
            </div>
          ) : (
            <div className="admin-resenas">
              {resenas.map((resena) => (
                <article
                  className="admin-resena"
                  key={resena.id}
                >
                  <div className="admin-resena-cabecera">
                    <div>
                      <h3>{resena.guest_name}</h3>
                      <span>
                        {formatearFechaSolicitud(resena.created_at)}
                      </span>
                    </div>

                    <div
                      className="admin-resena-estrellas"
                      aria-label={`${resena.rating} de 5 estrellas`}
                    >
                      {Array.from({ length: 5 }, (_, i) => (
                        <Star
                          key={i}
                          size={18}
                          fill={i < Number(resena.rating) ? '#C69B42' : 'none'}
                          color="#C69B42"
                        />
                      ))}
                    </div>
                  </div>

                  <p className="admin-resena-comentario">
                    {resena.comment}
                  </p>

                  <div className="admin-resena-pie">
                    <span>Publicada automáticamente</span>

                    <button
                      className="admin-rechazar"
                      onClick={() => eliminarResena(resena)}
                      disabled={cargandoResenas}
                    >
                      <Trash2 size={16} />
                      Eliminar reseña
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* CALENDARIO ADMINISTRATIVO */}

      {seccion === 'calendario' && (
        <section className="admin-seccion">
          <div className="admin-titulo-seccion">
            <div>
              <span className="admin-sobrelinea">
                DISPONIBILIDAD DEL ALOJAMIENTO
              </span>
              <h2>Calendario de disponibilidad</h2>
              <p>
                Consulta las reservas y bloquea manualmente los días que no quieras ofrecer.
              </p>
            </div>

            <button
              className="admin-boton-secundario"
              onClick={() => {
                cargarReservas()
                cargarBloqueos()
              }}
              disabled={procesandoBloqueo}
            >
              <RefreshCw size={16} />
              Actualizar
            </button>
          </div>

          <div className="admin-calendario-layout">
            <div className="admin-calendario-principal">
              {renderCalendarioAdmin()}

              <div className="admin-calendario-ayuda">
                <strong>Cómo seleccionar fechas</strong>
                <p>
                  Pulsa una fecha para elegir el primer día. Después pulsa otra
                  para elegir el último día. Si quieres bloquear solamente un día,
                  pulsa una sola fecha.
                </p>
                <p>
                  El calendario muestra el día de salida de una reserva como
                  disponible, ya que esa fecha no corresponde a una noche ocupada.
                </p>
              </div>
            </div>

            <aside className="admin-calendario-panel">
              <div>
                <span className="admin-sobrelinea">BLOQUEO MANUAL</span>
                <h3>Bloquear fechas</h3>
                <p>
                  Selecciona un día o un intervalo para impedir que los huéspedes
                  soliciten esas noches.
                </p>
              </div>

              <label>
                Fecha inicial
                <input
                  type="date"
                  value={fechaInicioBloqueo}
                  onChange={(e) => {
                    setFechaInicioBloqueo(e.target.value)
                    setFechaFinBloqueo('')
                  }}
                />
              </label>

              <label>
                Fecha final
                <input
                  type="date"
                  min={fechaInicioBloqueo || undefined}
                  value={fechaFinBloqueo}
                  onChange={(e) => setFechaFinBloqueo(e.target.value)}
                />
              </label>

              <p className="admin-calendario-nota">
                Si dejas vacía la fecha final, se bloqueará solamente el día inicial.
                Ambas fechas se incluyen en la selección.
              </p>

              <button
                type="button"
                className="admin-boton-principal"
                onClick={bloquearFechas}
                disabled={!fechaInicioBloqueo || procesandoBloqueo}
              >
                <Ban size={17} />
                {procesandoBloqueo ? 'Procesando...' : 'Bloquear fechas'}
              </button>

              <button
                type="button"
                className="admin-boton-secundario"
                onClick={() => {
                  setFechaInicioBloqueo('')
                  setFechaFinBloqueo('')
                }}
                disabled={procesandoBloqueo}
              >
                Limpiar selección
              </button>
            </aside>
          </div>

          <div className="admin-bloqueos-lista">
            <div className="admin-galeria-cabecera">
              <div>
                <h3>Fechas bloqueadas manualmente</h3>
                <p>
                  {bloqueos.length} {bloqueos.length === 1 ? 'bloqueo registrado' : 'bloqueos registrados'}
                </p>
              </div>
            </div>

            {bloqueos.length === 0 ? (
              <div className="admin-vacio">
                <Ban size={35} />
                <h3>No hay fechas bloqueadas</h3>
                <p>Los bloqueos manuales que crees aparecerán aquí.</p>
              </div>
            ) : (
              <div className="admin-bloqueos-items">
                {bloqueos.map((bloqueo) => {
                  const ultimoDia = sumarDias(bloqueo.end_date, -1)

                  return (
                    <article
                      className="admin-bloqueo-item"
                      key={bloqueo.id}
                    >
                      <div>
                        <span className="admin-bloqueo-etiqueta">
                          <Ban size={15} /> BLOQUEO MANUAL
                        </span>
                        <strong>
                          {formatearFecha(bloqueo.start_date)}
                          {bloqueo.start_date !== ultimoDia
                            ? ` — ${formatearFecha(ultimoDia)}`
                            : ''}
                        </strong>
                      </div>

                      <button
                        className="admin-rechazar"
                        type="button"
                        onClick={() => desbloquearFechas(bloqueo)}
                        disabled={procesandoBloqueo}
                      >
                        <Trash2 size={16} />
                        Desbloquear
                      </button>
                    </article>
                  )
                })}
              </div>
            )}
          </div>
        </section>
      )}

      <footer className="admin-pie">
        <button onClick={onExit}>
          <ArrowLeft size={16} />
          Volver a la página pública
        </button>
        <span>Casa Mowgly y Aniurka · Administración</span>
      </footer>
    </main>
  )
}
