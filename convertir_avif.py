
from PIL import Image
from pathlib import Path

# Carpeta donde están las imágenes originales
CARPETA_ORIGEN = Path("public")

# Carpeta donde se guardarán las imágenes AVIF
CARPETA_DESTINO = Path("public")

# Configuración de optimización
CALIDAD = 60
MAX_DIMENSION = 1600

# Formatos que se convertirán
FORMATOS = {".jpg", ".jpeg", ".png", ".webp"}

ARCHIVOS = [
    archivo for archivo in CARPETA_ORIGEN.rglob("*")
    if archivo.is_file()
    and archivo.suffix.lower() in FORMATOS
]

if not ARCHIVOS:
    print("No se encontraron imágenes.")
    raise SystemExit

total_original = 0
total_convertido = 0

print(f"Imágenes encontradas: {len(ARCHIVOS)}\n")

for archivo in ARCHIVOS:
    try:
        ruta_relativa = archivo.relative_to(CARPETA_ORIGEN)
        destino = (CARPETA_DESTINO / ruta_relativa).with_suffix(".avif")

        destino.parent.mkdir(parents=True, exist_ok=True)

        with Image.open(archivo) as imagen:
            # Corregir orientación según metadatos EXIF
            from PIL import ImageOps
            imagen = ImageOps.exif_transpose(imagen)

            # Conservar transparencia
            if "A" in imagen.getbands():
                imagen = imagen.convert("RGBA")
            else:
                imagen = imagen.convert("RGB")

            # Redimensionar sin deformar
            imagen.thumbnail(
                (MAX_DIMENSION, MAX_DIMENSION),
                Image.Resampling.LANCZOS
            )

            # Convertir a AVIF
            imagen.save(
                destino,
                format="AVIF",
                quality=CALIDAD,
                speed=6
            )

        peso_original = archivo.stat().st_size
        peso_convertido = destino.stat().st_size

        total_original += peso_original
        total_convertido += peso_convertido

        reduccion = (1 - peso_convertido / peso_original) * 100

        print(f"OK: {archivo.name}")
        print(f"    Dimensiones finales: {imagen.width}x{imagen.height}")
        print(f"    Original: {peso_original / 1024:.1f} KB")
        print(f"    AVIF:     {peso_convertido / 1024:.1f} KB")
        print(f"    Reducción: {reduccion:.1f}%\n")

    except Exception as error:
        print(f"ERROR en {archivo.name}: {error}\n")

if total_original:
    reduccion_total = (1 - total_convertido / total_original) * 100

    print("=" * 45)
    print("RESUMEN")
    print(f"Peso original:   {total_original / 1024 / 1024:.2f} MB")
    print(f"Peso convertido: {total_convertido / 1024 / 1024:.2f} MB")
    print(f"Reducción total: {reduccion_total:.1f}%")
    print("=" * 45)
