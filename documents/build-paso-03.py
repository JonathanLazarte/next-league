# -*- coding: utf-8 -*-
from reportlab.lib import colors
from reportlab.lib.enums import TA_JUSTIFY
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle,
    HRFlowable, KeepTogether,
)

OUT = r"F:\workspace\NEXT-LEAGUE\documents\03-precio-de-tienda.pdf"
NAVY = colors.HexColor("#1a2332")
GOLD = colors.HexColor("#8a6a32")
INK = colors.HexColor("#1c1c1c")
MUTED = colors.HexColor("#4a4a4a")
RULE = colors.HexColor("#d5d0c6")
ROW = colors.HexColor("#f6f3ec")


def styles():
    base = getSampleStyleSheet()
    base.add(ParagraphStyle(name="Kicker", fontName="Times-Bold", fontSize=10, textColor=GOLD, spaceAfter=6))
    base.add(ParagraphStyle(name="DocTitle", fontName="Times-Bold", fontSize=22, leading=26, textColor=NAVY, spaceAfter=8))
    base.add(ParagraphStyle(name="Deck", fontName="Times-Italic", fontSize=12, leading=16, textColor=MUTED, spaceAfter=10))
    base.add(ParagraphStyle(name="H1", fontName="Times-Bold", fontSize=14, leading=18, textColor=NAVY, spaceBefore=11, spaceAfter=5))
    base.add(ParagraphStyle(name="Body", fontName="Times-Roman", fontSize=11, leading=15, textColor=INK, alignment=TA_JUSTIFY, spaceAfter=7))
    base.add(ParagraphStyle(name="Left", fontName="Times-Roman", fontSize=11, leading=15, textColor=INK, alignment=0, spaceAfter=7))
    base.add(ParagraphStyle(name="Cell", fontName="Times-Roman", fontSize=9.5, leading=12, textColor=INK))
    base.add(ParagraphStyle(name="Head", fontName="Times-Bold", fontSize=9.5, leading=12, textColor=colors.white))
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
    canvas.drawRightString(width - 0.75 * inch, height - 18, "Paso 3 de la tienda")
    canvas.setFillColor(GOLD)
    canvas.rect(0, 0, width, 26, fill=1, stroke=0)
    canvas.setFillColor(NAVY)
    canvas.setFont("Times-Roman", 8)
    canvas.drawString(0.75 * inch, 10, "Nota de estudio. No reemplaza el código.")
    canvas.drawRightString(width - 0.75 * inch, 10, f"{doc.page}")
    canvas.restoreState()


def grid(rows, widths):
    table = Table(rows, colWidths=widths, repeatRows=1)
    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), NAVY),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 6),
        ("RIGHTPADDING", (0, 0), (-1, -1), 6),
        ("TOPPADDING", (0, 0), (-1, -1), 4),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
        ("GRID", (0, 0), (-1, -1), 0.3, RULE),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, ROW]),
    ]))
    return table


def build():
    S = styles()
    P = lambda text, name: Paragraph(text, S[name])
    cell, head = S["Cell"], S["Head"]
    story = [
        Spacer(1, 4),
        P("APRENDIZAJE", "Kicker"),
        P("La tienda cobra el precio del catálogo", "DocTitle"),
        P("Por qué el monto no puede venir del navegador, y cómo una sola escritura evita saldo negativo y compras duplicadas.", "Deck"),
        HRFlowable(width="100%", thickness=0.6, color=GOLD, spaceAfter=6),
        P("1. Qué problema había", "H1"),
        P("Desde el paso 1, la compra ya usa la cuenta de la sesión. El precio seguía llegando en el cuerpo. El servidor restaba ese número, aunque fuera 0, negativo o de otra moneda. Además hacía dos escrituras separadas: primero agregaba el artículo y después descontaba. Si la segunda fallaba, el artículo quedaba regalado. Si el saldo no alcanzaba, <font face='Courier'>$inc</font> igual restaba y el saldo podía quedar negativo.", "Body"),
        P("2. El catálogo es la fuente del precio", "H1"),
        P("El cliente ahora solo dice qué artículo y con qué moneda. <font face='Courier'>quoteItem</font> busca el precio en los archivos del servidor. Si el artículo no existe, responde 404. Si esa moneda no tiene un precio mayor que cero, responde 400. Una skin solo se vende en RP, porque en <font face='Courier'>skins_flat.json</font> el campo <font face='Courier'>value</font> es RP. Un campeón tiene <font face='Courier'>price.rp</font> y <font face='Courier'>price.be</font> en <font face='Courier'>champion.json</font>. Un icono usa la rareza Riot y la tabla de <font face='Courier'>catalogPrices.js</font>. La pantalla de iconos tiene una copia de esa tabla para pintar los números. Si las dos copias se separan, cobra la del servidor.", "Body"),
        P("Ahri, por ejemplo, sale del archivo como 790 RP o 3150 BE. Mandar otro número en el JSON ya no cambia lo que se descuenta.", "Body"),
        P("3. Cómo se evita la doble compra", "H1"),
        P("Ahri cuesta 3150 BE. La cuenta tiene 4000 y todavía no la tiene. El primer clic arma un filtro con tres condiciones juntas: el id de la sesión, BE mayor o igual que 3150, y que Ahri no esté en champions. Mongo solo escribe si las tres son verdad en ese instante. Agrega a Ahri y deja el saldo en 850. El segundo clic, aunque salga a la vez, vuelve a evaluar ese filtro sobre el documento ya cambiado. Ahri ya está en la lista, así que no hay coincidencia: no se agrega otra vez y no se restan otros 3150. La respuesta es 409.", "Body"),
        P("No es un if de JavaScript antes de escribir. Dos peticiones pueden pasar ese if al mismo tiempo. El filtro vive dentro del mismo findOneAndUpdate que la escritura, y Mongo atiende el documento de una en una. Si el saldo no alcanza, la condición BE mayor o igual que el precio tampoco coincide, $inc no corre y el saldo no queda negativo. Recién ahí el servidor mira por qué falló: usuario inexistente es 404, ya comprado es 409, y saldo insuficiente es 400. En esos casos no escribe nada.", "Body"),
        grid([
            [Paragraph("<b>Respuesta</b>", head), Paragraph("<b>Cuándo</b>", head)],
            [Paragraph("200", cell), Paragraph("Se cobró el precio del catálogo. El JSON trae id, moneda, precio y los saldos BE y RP que quedaron.", cell)],
            [Paragraph("400", cell), Paragraph("Moneda no válida, artículo no vendido en esa moneda, o saldo insuficiente.", cell)],
            [Paragraph("404", cell), Paragraph("El id no está en el catálogo, o la sesión no apunta a un usuario.", cell)],
            [Paragraph("409", cell), Paragraph("La cuenta ya tiene ese artículo.", cell)],
        ], [1.2 * inch, 5.3 * inch]),
        Spacer(1, 8),
        KeepTogether([
            P("4. Qué hace el cliente con la respuesta", "H1"),
            P("Antes restaba en Redux el precio que él mismo había enviado. Ahora copia <font face='Courier'>BE</font> y <font face='Courier'>RP</font> de la respuesta. El saldo de la pantalla queda igual al de la base, aunque la tarjeta hubiera mostrado otro número. El mensaje de error del servidor, por ejemplo «Saldo insuficiente», se muestra en el modal.", "Body"),
            P("5. Dónde mirarlo", "H1"),
            P("backend/models/catalogPrices.js resuelve el precio y arma el filtro. catalogPrices.test.js comprueba el precio de Ahri, que una skin no se vende en BE, y que el filtro exige saldo y que el artículo no esté comprado. backend/models/store.js hace la escritura. El cliente dejó de mandar price en purchaseSlice.ts.", "Left"),
            P("La prueba es node --test models/catalogPrices.test.js desde backend. En el sitio publicado, el cobro nuevo llega cuando se despliegue el backend junto con este cliente.", "Left"),
        ]),
    ]
    SimpleDocTemplate(
        OUT, pagesize=letter,
        leftMargin=0.75 * inch, rightMargin=0.75 * inch,
        topMargin=0.66 * inch, bottomMargin=0.5 * inch,
        title="NEXT-LEAGUE — La tienda cobra el precio del catálogo",
        author="NEXT-LEAGUE",
    ).build(story, onFirstPage=header_footer, onLaterPages=header_footer)


if __name__ == "__main__":
    build()
