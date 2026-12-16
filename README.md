# FuckLike + SillyTavern — Unified Companion & Story Suite

Age-gated AI companion customization, 4,096 Persona Matrix integration, and long-form SillyTavern story engine. Connected to `PeriliminalSpace_UE5` solely via the optional opt-in bridge (`Backend/persona-matrix-bridge/`).

## Components
- **FuckLike Web Studio** (`web/` — `http://127.0.0.1:8080/`): Create or customize companions, browse the 64×64 Persona Matrix, run face swaps/NSFW photo synthesis, and launch straight into SillyTavern via the **`📖 Stories`** tab or **`📖 Story`** chat button.
- **SillyTavern Bridge Extension** (`sillytavern-extension/fucklike-bridge/`): Auto-selects synced Character Card V2 personas on load (`?fl_char=...`) inside `C:\Projects\SillyTavern` (`http://127.0.0.1:8000/`).
- **Persona Matrix 64×64 Backend** (`C:\Projects\PersonaMatrix` — ports `7860`, `7861`, `30000`): Hosts the 4,096 Juggernaut-XL persona catalog, SD image engine, and `/api/sillytavern/sync`.
- **Unified Launcher**: Run `Launch_Companion_Story_Suite.bat` to verify/start all 5 services (`7861`, `7860`, `30000`, `8000`, `8080`).

## Architecture & Handoff
- `DEPLOY.md` — KVM4 production deployment notes
- `docs/ARCHITECTURE.md` — System architecture
- `AGENTS.md` — AI contributor notes
