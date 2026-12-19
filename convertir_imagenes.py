
from PIL import Image
from pathlib import Path

carpeta = Path("public")
extensiones = {".jpg", ".jpeg", ".png"}

for archivo in carpeta.rglob("*"):
    if not archivo.is_file() or archivo.suffix.lower() not in extensiones:
        continue

    try:
        imagen = Image.open(archivo)

        if imagen.mode not in ("RGB", "RGBA"):
            imagen = imagen.convert(
                "RGBA" if "transparency" in imagen.info else "RGB"
            )

        destino = archivo.with_suffix(".webp")
        imagen.save(destino, "WEBP", quality=82, method=6)

        original = archivo.stat().st_size / 1024
        nuevo = destino.stat().st_size / 1024
        ahorro = (1 - nuevo / original) * 100

        print(
            f"{archivo.name}: "
            f"{original:.0f} KB -> {nuevo:.0f} KB "
            f"(ahorro: {ahorro:.1f}%)"
        )

    except Exception as error:
        print(f"Error con {archivo.name}: {error}")

print("\nConversion terminada.")
