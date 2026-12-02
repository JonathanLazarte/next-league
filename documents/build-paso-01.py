# -*- coding: utf-8 -*-
"""Learning note for session tokens. Run from anywhere."""

from reportlab.lib import colors
from reportlab.lib.enums import TA_JUSTIFY, TA_LEFT
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
    ListFlowable,
    ListItem,
    KeepTogether,
    HRFlowable,
)

OUT = r"F:\workspace\NEXT-LEAGUE\documents\01-token-de-sesion.pdf"

NAVY = colors.HexColor("#1a2332")
GOLD = colors.HexColor("#8a6a32")
INK = colors.HexColor("#1c1c1c")
MUTED = colors.HexColor("#4a4a4a")
RULE = colors.HexColor("#d5d0c6")
ROW = colors.HexColor("#f6f3ec")
HEAD = colors.HexColor("#1a2332")


def styles():
    base = getSampleStyleSheet()
    base.add(ParagraphStyle(
        name="CoverKicker", fontName="Times-Bold", fontSize=10,
        textColor=GOLD, tracking=1.2, spaceAfter=6,
    ))
    base.add(ParagraphStyle(
        name="CoverTitle", fontName="Times-Bold", fontSize=22,
        leading=26, textColor=NAVY, spaceAfter=8,
    ))
    base.add(ParagraphStyle(
        name="CoverDeck", fontName="Times-Italic", fontSize=12,
        leading=16, textColor=MUTED, spaceAfter=14,
    ))
    base.add(ParagraphStyle(
        name="H1", fontName="Times-Bold", fontSize=14,
        leading=18, textColor=NAVY, spaceBefore=14, spaceAfter=6,
    ))
    base.add(ParagraphStyle(
        name="Body", fontName="Times-Roman", fontSize=11,
        leading=15, textColor=INK, alignment=TA_JUSTIFY, spaceAfter=8,
    ))
    base.add(ParagraphStyle(
        name="Cell", fontName="Times-Roman", fontSize=9.5,
        leading=12, textColor=INK,
    ))
    base.add(ParagraphStyle(
        name="CellHead", fontName="Times-Bold", fontSize=9.5,
        leading=12, textColor=colors.white,
    ))
    base.add(ParagraphStyle(
        name="Mono", fontName="Courier", fontSize=9,
        leading=12, textColor=NAVY, spaceBefore=2, spaceAfter=8,
    ))
    base.add(ParagraphStyle(
        name="Footer", fontName="Times-Roman", fontSize=8,
        textColor=MUTED, alignment=TA_LEFT,
    ))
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
    canvas.drawRightString(width - 0.75 * inch, height - 18, "Paso 1 de autenticación")
    canvas.setFillColor(GOLD)
    canvas.rect(0, 0, width, 26, fill=1, stroke=0)
    canvas.setFillColor(NAVY)
    canvas.setFont("Times-Roman", 8)
    canvas.drawString(0.75 * inch, 10, "Nota de estudio. No reemplaza el código.")
    canvas.drawRightString(width - 0.75 * inch, 10, f"{doc.page}")
    canvas.restoreState()


def P(text, style):
    return Paragraph(text, style)


def bullets(items, style):
    return ListFlowable(
        [ListItem(Paragraph(item, style), leftIndent=12) for item in items],
        bulletType="bullet",
        start="•",
        leftIndent=16,
        bulletFontName="Times-Roman",
        bulletFontSize=11,
        spaceBefore=2,
        spaceAfter=8,
    )


def table(rows, widths):
    grid = Table(rows, colWidths=widths, repeatRows=1)
    grid.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), HEAD),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("BACKGROUND", (0, 1), (-1, -1), colors.white),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, ROW]),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 6),
        ("RIGHTPADDING", (0, 0), (-1, -1), 6),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ("GRID", (0, 0), (-1, -1), 0.3, RULE),
    ]))
    return grid


def build():
    S = styles()
    story = []
    story.append(Spacer(1, 8))
    story.append(P("APRENDIZAJE", S["CoverKicker"]))
    story.append(P("El id dejó de ser la llave de la sesión", S["CoverTitle"]))
    story.append(P(
        "Qué cambió en el primer paso de autenticación, por qué el diseño anterior no servía, y cómo leer el código nuevo.",
        S["CoverDeck"],
    ))
    story.append(HRFlowable(width="100%", thickness=0.6, color=GOLD, spaceAfter=10))

    story.append(P("1. Qué problema había", S["H1"]))
    story.append(P(
        "Hasta este cambio, iniciar sesión no creaba un secreto. El servidor devolvía el id del usuario y lo llamaba token. Para entrar de nuevo, el cliente mandaba ese id a <font face='Courier'>/api/v1/auth/verify</font>. El servidor buscaba un documento cuya propiedad <font face='Courier'>id</font> fuera igual al texto recibido.",
        S["Body"],
    ))
    story.append(P(
        "Un id identifica a una persona. No es un secreto. El id del invitado está escrito en el cliente, y cualquier otro id que alguien haya visto en una respuesta, en el socket o en la base sirve para hacerse pasar por esa cuenta. No hace falta la contraseña.",
        S["Body"],
    ))
    story.append(P(
        "La misma confusión se repetía en el resto de la API. Comprar, guardar ajustes o leer la colección no comprobaba una sesión: el cliente ponía el id en el cuerpo y el servidor modificaba esa cuenta.",
        S["Body"],
    ))

    story.append(P("2. La idea que hay que separar", S["H1"]))
    story.append(P(
        "Una cuenta tiene dos datos distintos. El id dice quién es. El token de sesión demuestra que esta visita está autorizada. El id puede aparecer en la interfaz. El token no debe poder adivinarse a partir del id, y no debe quedar guardado en claro en la base.",
        S["Body"],
    ))

    cell = S["Cell"]
    head = S["CellHead"]
    story.append(table([
        [P("Dato", head), P("Para qué sirve", head), P("Dónde vive", head)],
        [P("id", cell), P("Nombre estable de la cuenta. Se usa para buscar el documento.", cell), P("Colección users, campo id.", cell)],
        [P("token", cell), P("Llave temporal de esta sesión. Se enseña solo al navegador que inició sesión.", cell), P("localStorage del navegador. No va en users.", cell)],
        [P("tokenHash", cell), P("Huella del token. Sirve para reconocer la sesión sin guardar la llave.", cell), P("Colección sessions.", cell)],
    ], [1.15 * inch, 3.15 * inch, 2.2 * inch]))
    story.append(Spacer(1, 8))

    story.append(P("3. Cómo nace el token", S["H1"]))
    story.append(P(
        "Al registrarse o al iniciar sesión, <font face='Courier'>issueSession</font> pide 32 bytes aleatorios y los convierte a texto (<font face='Courier'>base64url</font>). Ese texto es el token. El servidor calcula SHA-256 de ese texto y guarda solo el resultado, junto con el id del usuario, la fecha de creación y una fecha de vencimiento a 30 días.",
        S["Body"],
    ))
    story.append(P(
        "Si alguien copia la colección sessions, ve huellas, no las llaves. Para entrar hace falta el token original, el que recibió el navegador. Dos tokens distintos producen dos huellas distintas. El mismo token produce siempre la misma huella, así que la búsqueda es exacta.",
        S["Body"],
    ))
    story.append(P("El registro que se inserta tiene esta forma:", S["Body"]))
    story.append(P(
        "tokenHash, userId, createdAt, expiresAt.<br/>El token en claro no está en ese documento.",
        S["Mono"],
    ))
    story.append(P(
        "Mongo también tiene un índice TTL sobre <font face='Courier'>expiresAt</font>. Cuando la fecha pasa, Mongo borra el documento. Además, <font face='Courier'>sessionIsActive</font> rechaza una sesión vencida aunque el borrado automático todavía no haya corrido. Mongo revisa ese índice más o menos cada minuto, así que la comprobación en código es la que corta el acceso al instante.",
        S["Body"],
    ))

    story.append(P("4. Cómo viaja en una petición", S["H1"]))
    story.append(P(
        "El login y el registro siguen respondiendo el token en el JSON. El cliente lo guarda en <font face='Courier'>localStorage</font> con la clave <font face='Courier'>token</font>. A partir de ahí, las peticiones privadas no mandan el id como credencial. Mandan esta cabecera:",
        S["Body"],
    ))
    story.append(P("Authorization: Bearer &lt;token&gt;", S["Mono"]))
    story.append(P(
        "<font face='Courier'>requireSession</font> lee esa cabecera, calcula la huella y busca la sesión. Si existe y no venció, escribe <font face='Courier'>req.userId</font> con el id guardado en la sesión. Los controladores de usuario y de tienda usan ese id. Ignoran cualquier <font face='Courier'>userId</font> que venga en el cuerpo. Por eso ya no se puede elegir la cuenta de otra persona cambiando el JSON.",
        S["Body"],
    ))
    story.append(P(
        "<font face='Courier'>/api/v1/auth/verify</font> es la excepción de transporte: el cliente sigue mandando el token en el cuerpo, porque esa ruta es la que comprueba la sesión al abrir la página. Por dentro hace la misma búsqueda por huella. Si el texto es un id viejo, no hay sesión y la respuesta es 401.",
        S["Body"],
    ))

    story.append(P("5. Qué rutas exigen sesión", S["H1"]))
    story.append(table([
        [P("Ruta", head), P("Qué cambió", head)],
        [P("POST /api/v1/auth/login y /register", cell), P("Siguen siendo públicas. Ahora crean una sesión y devuelven el token opaco, no el id.", cell)],
        [P("POST /api/v1/auth/verify", cell), P("Pública, pero solo acepta un token de sesión vigente.", cell)],
        [P("POST /api/v1/auth/logout", cell), P("Exige el token y borra esa sesión. El navegador también borra el token local, aunque el servidor no responda.", cell)],
        [P("POST /api/v1/user y las colecciones", cell), P("El usuario sale de la sesión. El cuerpo ya no elige la cuenta.", cell)],
        [P("POST /api/v1/user/save-settings y /save-identity", cell), P("Igual. Se escribe la cuenta de la sesión.", cell)],
        [P("POST /api/v1/store/skin, /champion, /icon", cell), P("La compra se aplica a la cuenta de la sesión.", cell)],
        [P("GET /api/v1/data/… y /health", cell), P("Siguen públicas. El catálogo no es una cuenta.", cell)],
    ], [2.7 * inch, 3.8 * inch]))
    story.append(Spacer(1, 8))
    story.append(P(
        "El socket hacía lo mismo que la API: trataba el texto del handshake como id, y además <font face='Courier'>isValidToken</font> devolvía siempre verdadero. Ahora la conexión pasa por <font face='Courier'>io.use</font>. Sin una sesión vigente, el socket no entra. El id que usa la presencia es <font face='Courier'>socket.data.userId</font>, el de la sesión.",
        S["Body"],
    ))

    story.append(P("6. Qué pasa con el invitado y con las sesiones viejas", S["H1"]))
    story.append(P(
        "Antes, si no había nada en localStorage, el cliente mandaba el id fijo del invitado a verify y el servidor abría esa cuenta. Eso era el mismo agujero. Ya no se hace.",
        S["Body"],
    ))
    story.append(bullets([
        "Si hay un token guardado, el cliente lo verifica. Si el servidor no responde, entras con la copia local de invitado, como antes.",
        "Si no hay token y el servidor no responde, también entras con esa copia local. No se llama a verify con el id.",
        "Si no hay token y el servidor está vivo, vas a la pantalla de login.",
        "El botón de invitado sigue entrando por login con la cuenta Invitado. Esa cuenta recibe un token opaco, igual que cualquier otra.",
        "Un token guardado de antes, que en realidad era un id, deja de servir. Hay que iniciar sesión otra vez. El servidor responde 401 y el cliente borra ese valor.",
    ], S["Body"]))
    story.append(P(
        "Cerrar sesión llama a <font face='Courier'>/api/v1/auth/logout</font> y borra solo esa sesión. Otra sesión del mismo usuario, en otro navegador, sigue vigente hasta los 30 días o hasta que ese navegador cierre sesión. Cada login crea una sesión nueva; no pisa las anteriores.",
        S["Body"],
    ))

    story.append(P("7. Qué todavía no está resuelto", S["H1"]))
    story.append(P(
        "Este paso no toca la contraseña. Sigue guardada y comparada en texto plano. Tampoco cambia el precio de la tienda: el cliente todavía dice cuánto descontar, aunque ya no puede elegir la cuenta. La respuesta de login y de registro no tiene la misma forma. El middleware de Next sigue mirando una cookie que el cliente no escribe. El chat y las salas del socket siguen con sus bugs de alias y de estructura.",
        S["Body"],
    ))
    story.append(P(
        "Al armar verify y la lectura del usuario sí se dejó de devolver el campo password en esas dos respuestas. El login también lo quita del objeto user antes de responder. Eso no cifra la contraseña en la base. Solo evita mandarla otra vez al navegador en este camino.",
        S["Body"],
    ))

    story.append(P("8. Dónde está cada pieza", S["H1"]))
    story.append(table([
        [P("Archivo", head), P("Responsabilidad", head)],
        [P("backend/models/session.js", cell), P("Crea el token, calcula la huella y decide si una sesión sigue viva. Tiene pruebas en session.test.js.", cell)],
        [P("backend/models/auth.js", cell), P("Guarda la sesión, la busca y la borra. Login, registro y verify pasan por aquí.", cell)],
        [P("backend/middlewares/requireSession.js", cell), P("Traduce la cabecera Authorization en req.userId.", cell)],
        [P("backend/db.js", cell), P("Crea los índices de sessions al conectar.", cell)],
        [P("backend/nextleagueapi.js", cell), P("Rechaza sockets sin sesión.", cell)],
        [P("frontend/src/utils/sessionAuth.ts", cell), P("Arma la cabecera Bearer.", cell)],
        [P("frontend/app/providers.tsx", cell), P("Ya no verifica el id del invitado.", cell)],
    ], [2.85 * inch, 3.65 * inch]))
    story.append(Spacer(1, 10))
    story.append(P(
        "Para comprobar la idea sin Mongo, en el backend se ejecuta <font face='Courier'>node --test models/session.test.js</font>. Esas pruebas miran que el token no sea el id, que el documento no guarde el token en claro y que una sesión vencida no cuente como activa. En el sitio publicado, el cambio llega cuando se desplieguen juntos el frontend y el backend. Un token viejo, que era un id, te lleva al login.",
        S["Body"],
    ))

    doc = SimpleDocTemplate(
        OUT,
        pagesize=letter,
        leftMargin=0.75 * inch,
        rightMargin=0.75 * inch,
        topMargin=0.7 * inch,
        bottomMargin=0.55 * inch,
        title="NEXT-LEAGUE — El id dejó de ser la llave de la sesión",
        author="NEXT-LEAGUE",
    )
    doc.build(story, onFirstPage=header_footer, onLaterPages=header_footer)


if __name__ == "__main__":
    build()
