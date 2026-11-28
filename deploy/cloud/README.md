# Running Jake's Brain in the cloud (Railway)

No PC needed. Railway builds the root `Dockerfile` on every push to `main`.

## One-time setup

1. Railway: New Project, Deploy from GitHub repo, pick this repo.
2. Add a Volume to the service, mount path `/data` (the database and uploads live there).
3. Variables:
   - `JAKESDATA_INITIAL_PASSWORD` a password of 10+ characters. It is used only while no password
     exists. After you can sign in, delete this variable.
4. Settings, Networking, Generate Domain. Railway sets `RAILWAY_PUBLIC_DOMAIN` itself; the app reads
   it as its public address. Redeploy once after generating the domain.
5. Open the domain in Safari, sign in, then Share, Add to Home Screen.

## What works and what does not

Works: everything backed by the database (notes, tasks, groceries, calendar, habits, food, workout,
people, deals, goals, reminders, weather, graph).

Needs the PC and is empty or off here: JakeGPT (Ollama), JakeTube and Files (the PC's folders),
Server status (systemd), Jakestagram thumbnails (ffmpeg).

## Safety

Only the sign-in gateway is public. `JAKESDATA_BIND=127.0.0.1` keeps the app itself private inside
the container. Never expose port 4800.
