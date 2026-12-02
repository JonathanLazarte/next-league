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

OUT = r"F:\workspace\NEXT-LEAGUE\documents\05-salas-chat-y-cookie.pdf"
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
    canvas.drawRightString(width - 0.75 * inch, height - 18, "Paso 5 de tiempo real")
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
        P("Salas, chat y la cookie de la página", "DocTitle"),
        P("Un archivo ordenado, una sola forma de sala, y una cookie que el middleware sí puede leer.", "Deck"),
        HRFlowable(width="100%", thickness=0.6, color=GOLD, spaceAfter=6),
        P("1. Por qué el archivo se leía mal", "H1"),
        P("nextleagueapi.js era a la vez el servidor HTTP y todo el tiempo real. Entre las rutas y el socket había un usuario falso, dos imports de uuid y handlers con bloques comentados en el medio. El proceso además escuchaba antes de saber si Mongo había conectado.", "Body"),
        P("Ahora el archivo solo arma Express, espera la base y llama a attachRealtime. La lista de conectados está en realtime/presence.js, la sala en party.js, la cola en queue.js y el texto del mensaje en chat.js. Las pruebas de esas reglas no necesitan Mongo ni un socket abierto.", "Left"),
        P("2. La lista y la sala", "H1"),
        P("Antes, «ya está conectado» se escribía findIndex(...) == 1. Ese número es la posición, no un sí o no. El usuario falso ocupaba la posición 0, así que el primer usuario real caía en la 1 y el servidor lo ignoraba. Los demás se agregaban otra vez al reconectar.", "Body"),
        P("La lista arranca vacía. Entrar busca por id: si no está, se agrega; si ya está, se reemplaza el socket. Salir solo recorta si el índice existe. Un índice -1 ya no borra al último de la lista.", "Body"),
        P("La sala es un objeto { id, queue, ownerId, members }. Cada miembro es el usuario, con su socketId guardado aparte. party:create anota socket.data.partyId y avisa party:set. party:join busca esa sala. Si no existe, responde party:error. Si el dueño sale, o si no queda nadie, la sala se borra y el resto recibe party:closed. Si sale otro miembro, el resto recibe party:player-left con ese jugador.", "Body"),
        P("3. Cola y chat", "H1"),
        P("queue:start solo corre si ese socket está en esa sala. Si la sala ya estaba en cola, no se agrega otra entrada. queue:cancel y la desconexión buscan por partyId y sacan esa entrada. Antes, splice(-1) o splice(1, índice) borraba la cola de otra sala.", "Body"),
        P("El chat sigue dirigido por alias, porque la pantalla elige a la persona por alias. El from ya no se cree: se copia del usuario de la sesión. El texto vacío se ignora. El mensaje se guarda en el remitente y en las cuentas con ese alias de destino, y se emite solo a los sockets de esa persona. typing reenvía { from, isTyping } y el cliente lo guarda con la clave del alias, que es la que mira el chat abierto.", "Body"),
        grid([
            [Paragraph("<b>Evento</b>", head), Paragraph("<b>Cuándo sale</b>", head)],
            [Paragraph("party:set", cell), Paragraph("Creaste la sala o entraste. Trae partyId, queue y partyOwner.", cell)],
            [Paragraph("party:player-joined", cell), Paragraph("Alguien nuevo entró. El cliente lo suma a los miembros.", cell)],
            [Paragraph("party:player-left", cell), Paragraph("Salió un miembro y la sala sigue. Si eras tú, el cliente cierra el grupo.", cell)],
            [Paragraph("party:closed", cell), Paragraph("Salió el dueño o no queda nadie.", cell)],
            [Paragraph("queue:updated", cell), Paragraph("La sala pasó a searching, o volvió a idle.", cell)],
            [Paragraph("typing", cell), Paragraph("El otro está escribiendo. from es su alias.", cell)],
        ], [1.9 * inch, 4.6 * inch]),
        Spacer(1, 8),
        KeepTogether([
            P("4. La cookie", "H1"),
            P("El middleware de Next corre antes de la página. localStorage no existe ahí. La cookie token se escribe en el mismo sitio de la página, desde app/api/session, con HttpOnly, Secure en producción, SameSite Lax y 30 días. Login, registro, invitado y verify llaman a esa route después de guardar el token. Logout la borra.", "Body"),
            P("Si la cookie está y la ruta es /login o /register, el middleware manda a /league. No cierra /play, /store, /collection ni /league cuando falta la cookie. Esas páginas tienen que poder cargar para que, si el API no responde, el cliente entre como invitado. La decisión de login o invitado sigue en AuthProvider, después de saber si el servidor responde.", "Body"),
            P("La API sigue en otro host. Esa cookie de Vercel no viaja hasta el EC2, así que fetch y el socket siguen mandando el token: Authorization Bearer y auth.token. Para que una sola cookie HttpOnly alcance a la página, al API y al socket, página y API tienen que compartir un dominio propio.", "Body"),
            P("5. Dónde mirarlo", "H1"),
            P("backend/nextleagueapi.js queda en el arranque. backend/realtime/ guarda presencia, sala, cola y chat. La prueba es node --test realtime/realtime.test.js desde backend. La cookie está en frontend/app/api/session/route.ts y el middleware la lee en frontend/middleware.ts.", "Left"),
        ]),
    ]
    SimpleDocTemplate(
        OUT, pagesize=letter,
        leftMargin=0.75 * inch, rightMargin=0.75 * inch,
        topMargin=0.66 * inch, bottomMargin=0.5 * inch,
        title="NEXT-LEAGUE — Salas, chat y la cookie de la página",
        author="NEXT-LEAGUE",
    ).build(story, onFirstPage=header_footer, onLaterPages=header_footer)


if __name__ == "__main__":
    build()
