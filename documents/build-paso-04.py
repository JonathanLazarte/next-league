# -*- coding: utf-8 -*-
from reportlab.lib import colors
from reportlab.lib.enums import TA_JUSTIFY
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable, KeepTogether

OUT = r"F:\workspace\NEXT-LEAGUE\documents\04-respuesta-de-sesion.pdf"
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
    base.add(ParagraphStyle(name="Cell", fontName="Times-Roman", fontSize=9, leading=12, textColor=INK))
    base.add(ParagraphStyle(name="Head", fontName="Times-Bold", fontSize=9, leading=12, textColor=colors.white))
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
    canvas.drawRightString(width - 0.75 * inch, height - 18, "Paso 4 de autenticación")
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
        ("LEFTPADDING", (0, 0), (-1, -1), 5),
        ("RIGHTPADDING", (0, 0), (-1, -1), 5),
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
        P("Login, registro e invitado responden igual", "DocTitle"),
        P("Una sola forma de leer la sesión, para que el perfil no se llene con campos vacíos.", "Deck"),
        HRFlowable(width="100%", thickness=0.6, color=GOLD, spaceAfter=6),
        P("1. Qué problema había", "H1"),
        P("Verificar la sesión y entrar como invitado respondían { user, token }. El login también. El registro respondía el usuario plano, con el token mezclado al mismo nivel que el nombre y el saldo. El cliente trataba las tres respuestas como si el usuario estuviera en la raíz.", "Body"),
        P("En el login, userName, id y profile_icon están dentro de user. Al leerlos en la raíz salen vacíos. La pantalla de login además hacía setUser con el paquete entero si veía profile_icon en la raíz. En el login real ese campo no está ahí, así que el perfil no se copiaba. En el registro sí estaba, y el mismo código funcionaba por casualidad. Dos contratos distintos hacen que un cambio en uno rompa el otro.", "Body"),
        P("2. La forma única", "H1"),
        P("Login, registro, invitado y verify responden así:", "Body"),
        P('{ "user": { "id", "userName", "BE", "RP", ... }, "token": "..." }', "Left"),
        P("user es la cuenta pública. No incluye la contraseña. token es la sesión opaca del paso 1 y no va dentro de user. El id sigue identificando la cuenta. El token sigue siendo la llave. Mezclarlos en el mismo objeto fue lo que hizo parecer que eran lo mismo.", "Body"),
        grid([
            [Paragraph("<b>Ruta</b>", head), Paragraph("<b>Antes</b>", head), Paragraph("<b>Ahora</b>", head)],
            [Paragraph("POST /auth/login", cell), Paragraph("{ user, token }", cell), Paragraph("Igual.", cell)],
            [Paragraph("POST /auth/register", cell), Paragraph("Usuario plano más token.", cell), Paragraph("{ user, token }.", cell)],
            [Paragraph("POST /auth/guest", cell), Paragraph("{ user, token }", cell), Paragraph("Igual.", cell)],
            [Paragraph("POST /auth/verify", cell), Paragraph("{ user, token }", cell), Paragraph("Igual.", cell)],
        ], [1.9 * inch, 2.4 * inch, 2.2 * inch]),
        Spacer(1, 8),
        P("3. Cómo lo lee el cliente", "H1"),
        P("Los tres thunks devuelven AuthSession: user y token. Guardan token en localStorage. applyAccount copia los campos de user al estado y guarda el token de la sesión al lado, no el id. Login, registro e invitado pasan por esa misma función. Verify y la sincronización también. La pantalla de login ya no llama a setUser: el reducer alcanza.", "Body"),
        P("Si applyAccount no recibe token de sesión y el usuario trae uno, conserva ese. Así la copia local del invitado, que todavía guarda su id en ese campo mientras no hay servidor, no se borra. Cuando hay sesión, manda el token opaco.", "Body"),
        KeepTogether([
            P("4. Qué sigue abierto", "H1"),
            P("El middleware de Next sigue mirando una cookie token que el login no escribe. La sesión real sigue en localStorage y en la cabecera Authorization. El socket ya exige sesión, pero las salas y el chat siguen con bugs de estructura. No hay límite de intentos de login. Esos son pasos distintos.", "Body"),
            P("5. Dónde mirarlo", "H1"),
            P("El registro arma la respuesta en backend/models/auth.js, en registerUser. El tipo AuthSession está en authSlice.ts. El copiado al perfil está en applyAccount, dentro de userSlice.ts.", "Left"),
        ]),
    ]
    SimpleDocTemplate(
        OUT, pagesize=letter,
        leftMargin=0.75 * inch, rightMargin=0.75 * inch,
        topMargin=0.66 * inch, bottomMargin=0.5 * inch,
        title="NEXT-LEAGUE — Login, registro e invitado responden igual",
        author="NEXT-LEAGUE",
    ).build(story, onFirstPage=header_footer, onLaterPages=header_footer)


if __name__ == "__main__":
    build()
