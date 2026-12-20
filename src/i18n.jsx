import { createContext, useContext, useEffect, useState } from 'react'

const IdiomaContext = createContext(null)

const IDIOMA_INICIAL = () => {
  try {
    const guardado = localStorage.getItem('casa-mowgly-idioma')
    return guardado === 'en' ? 'en' : 'es'
  } catch {
    return 'es'
  }
}

export function IdiomaProvider({ children }) {
  const [idioma, setIdioma] = useState(IDIOMA_INICIAL)

  useEffect(() => {
    try {
      localStorage.setItem('casa-mowgly-idioma', idioma)
    } catch {
      // La web continúa funcionando aunque el navegador bloquee el almacenamiento.
    }

    document.documentElement.lang = idioma
  }, [idioma])

  const cambiarIdioma = (nuevoIdioma) => {
    if (nuevoIdioma === 'es' || nuevoIdioma === 'en') {
      setIdioma(nuevoIdioma)
    }
  }

  return (
    <IdiomaContext.Provider value={{ idioma, cambiarIdioma }}>
      {children}
    </IdiomaContext.Provider>
  )
}

export function useIdioma() {
  const contexto = useContext(IdiomaContext)

  if (!contexto) {
    throw new Error('useIdioma debe utilizarse dentro de IdiomaProvider')
  }

  return contexto
}