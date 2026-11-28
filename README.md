# Next League

League of Legends client clone. Next.js client, Express API, and real-time matchmaking in one repo.

![Next.js](https://img.shields.io/badge/Next.js-14-black?style=for-the-badge&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![Socket.io](https://img.shields.io/badge/Socket.io-Real--Time-010101?style=for-the-badge&logo=socket.io&logoColor=white)
![Vercel](https://img.shields.io/badge/Deployed_on-Vercel-black?style=for-the-badge&logo=vercel)

**Live demo:** [next-league.vercel.app](https://next-league.vercel.app)

The interface is English by default. Spanish is a setting, stored in the browser.

![preview](frontend/public/preview.gif)

## Run it

The API listens on port 3050 unless `PORT` is set. The client reads `NEXT_PUBLIC_API_URL`.

```bash
git clone https://github.com/JonathanLazarte/next-league.git
cd next-league

# API
cd backend
npm install
# MONGODB_URI is required. See backend/.env.example if present, or export it yourself.
npm run dev

# Client, second terminal
cd frontend
cp .env.example .env.local
npm install
npm run dev
# http://localhost:3000
```

Docker Compose is at the repo root (`frontend` on 3000, `backend` on 4000). Export `MONGODB_URI` before `docker compose up`. Do not put the connection string in the compose file.

## What is in the client

- **Play.** PvP and co-op lobbies, queue, and Socket.io matchmaking with rooms, presence, and chat stored in MongoDB.
- **Collection.** Champions, skins, and owned profile icons. Champion and skin grids are virtualized, so a large catalog does not mount every row.
- **Store.** Champions, skins, and profile icons. Purchase uses the in-client currencies (BE and RP). Buying RP is shown and disabled. There is no real payment.
- **Profile.** Identity editor for icon, border, title, and banner. The draft is saved when the window closes.
- **Interface.** English and Spanish dictionaries, one global tooltip (portal, clamped to the viewport, hover intent), and shared modal patterns.

## Layout

```
next-league/
├── frontend/          Next.js App Router
│   ├── app/(auth)/        login, register
│   ├── app/(dashboard)/   league, play, collection, store
│   └── src/               components, hooks, redux slices, sockets
├── backend/           Express API, /api/v1, Socket.io, MongoDB driver
├── docker-compose.yml
└── frontend/public/preview.gif
```

Game art is not bundled with the client. Profile icons and champion images load from [league-resources](https://github.com/JonathanLazarte/league-resources).

```mermaid
graph TD
    A[Next.js App Router] --> B[Redux Toolkit]
    A --> C[TanStack Query]
    A --> D[Socket.io client]
    C --> E[REST /api/v1]
    D <--> F[Express]
    E --> F
    F --> G[(MongoDB)]
    F --> H[Matchmaking rooms]
    A --> I[league-resources images]
```

## Stack

| Layer | Tech |
| --- | --- |
| Client | Next.js 14 (App Router), React 18, TypeScript `strict` |
| State | Redux Toolkit, TanStack Query |
| UI | Tailwind, Framer Motion, React portals, `@tanstack/react-virtual` |
| API | Node.js, Express, Socket.io, MongoDB Node driver |
| Delivery | Vercel for the client, Docker Compose for local full stack |

The client was migrated to `strict: true`, and more than 600 type errors were fixed in that pass. A few remain. Jest and React Testing Library are installed. Coverage is still small.

## Author

Jonathan Lazarte, junior full-stack developer, Hurlingham, Buenos Aires.
[LinkedIn](https://linkedin.com/in/jonathan-lazarte-dev) · [GitHub](https://github.com/JonathanLazarte) · lazartejonathan10@gmail.com

Looking for a first junior frontend or full-stack role.

## License

MIT. See [LICENSE](LICENSE).
