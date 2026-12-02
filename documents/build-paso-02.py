# -*- coding: utf-8 -*-
from reportlab.lib import colors
from reportlab.lib.enums import TA_JUSTIFY, TA_LEFT
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle,
    ListFlowable, ListItem, HRFlowable, KeepTogether,
)

OUT = r"F:\workspace\NEXT-LEAGUE\documents\02-contrasenas.pdf"
NAVY = colors.HexColor("#1a2332")
GOLD = colors.HexColor("#8a6a32")
INK = colors.HexColor("#1c1c1c")
MUTED = colors.HexColor("#4a4a4a")
RULE = colors.HexColor("#d5d0c6")
ROW = colors.HexColor("#f6f3ec")


def styles():
    base = getSampleStyleSheet()
    base.add(ParagraphStyle(name="CoverKicker", fontName="Times-Bold", fontSize=10, textColor=GOLD, spaceAfter=6))
    base.add(ParagraphStyle(name="CoverTitle", fontName="Times-Bold", fontSize=22, leading=26, textColor=NAVY, spaceAfter=8))
    base.add(ParagraphStyle(name="CoverDeck", fontName="Times-Italic", fontSize=12, leading=16, textColor=MUTED, spaceAfter=12))
    base.add(ParagraphStyle(name="H1", fontName="Times-Bold", fontSize=14, leading=18, textColor=NAVY, spaceBefore=12, spaceAfter=6))
    base.add(ParagraphStyle(name="Body", fontName="Times-Roman", fontSize=11, leading=15, textColor=INK, alignment=TA_JUSTIFY, spaceAfter=8))
    base.add(ParagraphStyle(name="Cell", fontName="Times-Roman", fontSize=9.5, leading=12, textColor=INK))
    base.add(ParagraphStyle(name="CellHead", fontName="Times-Bold", fontSize=9.5, leading=12, textColor=colors.white))
    return base


def header_footer(canvas, doc):
    canvas.saveState()
    width, height = letter
    canvas.setFillColor(NAVY)
    canvas.rect(0, height - 28, width, 28, fill=1, stroke=0)
    canvas.setFillColor(GOLD)
    canvas.rect(0, height - 32, width, 4, fill=1, stroke=0)
    canvas.setFillColor(colors.white)
    canvas.setFont("Times-Roman", 9)
    canvas.drawString(0.75 * inch, height - 18, "NEXT-LEAGUE")
    canvas.drawRightString(width - 0.75 * inch, height - 18, "Paso 2 de autenticación")
    canvas.setFillColor(GOLD)
    canvas.rect(0, 0, width, 26, fill=1, stroke=0)
    canvas.setFillColor(NAVY)
    canvas.setFont("Times-Roman", 8)
    canvas.drawString(0.75 * inch, 10, "Nota de estudio. No reemplaza el código.")
    canvas.drawRightString(width - 0.75 * inch, 10, f"{doc.page}")
    canvas.restoreState()


def bullets(items, style):
    return ListFlowable(
        [ListItem(Paragraph(item, style), leftIndent=12) for item in items],
        bulletType="bullet", start="•", leftIndent=16,
        bulletFontName="Times-Roman", bulletFontSize=11, spaceBefore=2, spaceAfter=8,
    )


def grid(rows, widths):
    table = Table(rows, colWidths=widths, repeatRows=1)
    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), NAVY),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 6),
        ("RIGHTPADDING", (0, 0), (-1, -1), 6),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ("GRID", (0, 0), (-1, -1), 0.3, RULE),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, ROW]),
    ]))
    return table


def build():
    S = styles()
    P = lambda text, style: Paragraph(text, S[style])
    cell, head = S["Cell"], S["CellHead"]
    story = [
        Spacer(1, 6),
        P("APRENDIZAJE", "CoverKicker"),
        P("La contraseña ya no se guarda en claro", "CoverTitle"),
        P("Qué significa un hash, cómo entran las cuentas que ya existían y por qué el invitado dejó de usar una contraseña.", "CoverDeck"),
        HRFlowable(width="100%", thickness=0.6, color=GOLD, spaceAfter=8),
        P("1. Qué problema había", "H1"),
        P("El registro escribía en Mongo el texto que la persona había escrito. El login comparaba ese texto con <font face='Courier'>===</font>. Quien lee la base, una copia o un log ve la contraseña y puede usarla en otro sitio donde la persona haya repetido la misma clave.", "Body"),
        P("El botón de invitado además mandaba una contraseña fija escrita en el código del cliente. No protegía la cuenta: cualquiera que abriera el proyecto la veía. La cuenta de invitado es compartida a propósito. La contraseña solo fingía que era privada.", "Body"),
        P("2. Hash no es cifrado", "H1"),
        P("Cifrar se puede deshacer con una llave. Un hash de contraseña no se deshace. El servidor guarda el resultado de una función lenta y, al entrar, repite la función con lo que escribió la persona y compara resultados. Si la base se filtra, no aparece la contraseña. Aparece una huella que no sirve para escribirla en el formulario.", "Body"),
        P("Se usa <font face='Courier'>scrypt</font>, que ya viene con Node. No se agregó una librería. Los parámetros son N = 16384, r = 8, p = 1 y una salida de 32 bytes. Cada contraseña recibe 16 bytes de sal aleatoria. Por eso la misma contraseña produce dos textos distintos: la sal cambia. Sin sal, dos personas con la misma clave quedarían iguales en la base y se podría usar una tabla precalculada.", "Body"),
        P("El campo de Mongo sigue llamándose <font face='Courier'>password</font>. El valor nuevo tiene esta forma:", "Body"),
        P("scrypt$16384$8$1$&lt;sal&gt;$&lt;huella&gt;", "Body"),
        P("La comparación de dos huellas usa <font face='Courier'>timingSafeEqual</font>. Una comparación normal puede tardar menos cuando el primer byte ya no coincide, y ese tiempo filtra información. Esta función tarda lo mismo coincida o no.", "Body"),
        P("3. Las cuentas que ya existían", "H1"),
        P("No hay una lista de las contraseñas viejas para convertirlas todas de una vez, y no hace falta. Si el valor guardado no empieza por <font face='Courier'>scrypt$</font>, el login lo trata como texto legado. Si coincide, entra y en ese momento reemplaza el campo por un hash. El siguiente login ya no ve el texto. Si no coincide, no se escribe nada.", "Body"),
        P("Una cuenta que nadie vuelve a usar se queda en claro hasta que entre. El registro nuevo no pasa por ese camino: guarda el hash antes del <font face='Courier'>insertOne</font>. El registro pide al menos 8 caracteres y rechaza más de 128. El máximo evita pedirle a scrypt un texto enorme. El login no exige 8, porque una cuenta vieja puede tener una clave más corta y tiene que poder entrar para actualizarse.", "Body"),
        KeepTogether([
            P("4. El invitado", "H1"),
            P("El botón ya no llama a <font face='Courier'>/api/v1/auth/login</font> ni manda contraseña. Llama a <font face='Courier'>POST /api/v1/auth/guest</font>. El servidor busca el usuario de nombre Invitado, crea una sesión opaca como en el paso 1 y devuelve ese token.", "Body"),
        ]),
        P("La primera vez que alguien usa ese botón, si la contraseña de esa cuenta todavía está en claro, el servidor la sustituye por el hash de un valor aleatorio que no se entrega a nadie. La clave que estaba publicada en el cliente deja de servir. La cuenta sigue siendo pública: quien pulse el botón entra en la misma cuenta compartida. Eso ya era así. Lo que desaparece es el secreto falso.", "Body"),
        P("5. Qué no cambió", "H1"),
        grid([
            [Paragraph("<b>Sigue igual</b>", head), Paragraph("<b>Por qué</b>", head)],
            [Paragraph("El precio de la tienda lo manda el cliente.", cell), Paragraph("Es el paso siguiente. La compra ya no elige la cuenta, pero el monto sigue viniendo del navegador.", cell)],
            [Paragraph("No hay límite de intentos de login.", cell), Paragraph("Un hash lento ayuda, pero no sustituye un tope por dirección.", cell)],
            [Paragraph("Login y registro no responden igual.", cell), Paragraph("El registro devuelve el usuario plano. El login devuelve user y token.", cell)],
            [Paragraph("La sesión vive 30 días.", cell), Paragraph("Eso quedó definido en el paso 1.", cell)],
        ], [2.7 * inch, 3.8 * inch]),
        Spacer(1, 8),
        P("6. Dónde mirarlo", "H1"),
        P("<font face='Courier'>backend/models/password.js</font> crea el hash y distingue el texto viejo. <font face='Courier'>password.test.js</font> comprueba que la clave no queda dentro del hash, que dos hashes de la misma clave no son iguales y que el texto viejo pide actualización. <font face='Courier'>backend/models/auth.js</font> usa eso en el registro, en el login y al retirar la clave del invitado. El cliente está en <font face='Courier'>loginGuest</font>, dentro de <font face='Courier'>authSlice.ts</font>, y el botón de la pantalla de login.", "Body"),
        P("Para ver las pruebas: <font face='Courier'>node --test models/password.test.js</font> desde la carpeta backend. En el sitio publicado, el registro con hash y el botón de invitado llegan cuando se desplieguen el frontend y el backend juntos.", "Body"),
    ]
    doc = SimpleDocTemplate(
        OUT, pagesize=letter,
        leftMargin=0.75 * inch, rightMargin=0.75 * inch,
        topMargin=0.68 * inch, bottomMargin=0.52 * inch,
        title="NEXT-LEAGUE — La contraseña ya no se guarda en claro",
        author="NEXT-LEAGUE",
    )
    doc.build(story, onFirstPage=header_footer, onLaterPages=header_footer)


if __name__ == "__main__":
    build()
