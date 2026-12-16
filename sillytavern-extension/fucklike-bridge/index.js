/* FuckLike -> SillyTavern Story Bridge Extension */
(function () {
    const RETURN_URL = 'http://127.0.0.1:8080/';

    function injectReturnButton() {
        const holder = document.getElementById('top-settings-holder');
        if (!holder || document.getElementById('fl-return-btn')) {
            return;
        }
        const link = document.createElement('a');
        link.id = 'fl-return-btn';
        link.href = RETURN_URL;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.title = 'Return to FuckLike Studio (Port 8080)';
        link.textContent = '← FuckLike';
        holder.prepend(link);
    }

    function findCharacterIndex(characters, target) {
        if (!Array.isArray(characters) || !target) {
            return -1;
        }
        const normTarget = target.trim().toLowerCase();
        const stemTarget = normTarget.replace(/\.png$/i, '');

        let idx = characters.findIndex((c) => c && typeof c.avatar === 'string' && c.avatar.toLowerCase() === normTarget);
        if (idx !== -1) return idx;

        idx = characters.findIndex((c) => {
            if (!c || typeof c.avatar !== 'string') return false;
            return c.avatar.toLowerCase().replace(/\.png$/i, '') === stemTarget;
        });
        if (idx !== -1) return idx;

        return characters.findIndex((c) => c && typeof c.name === 'string' && c.name.toLowerCase() === stemTarget);
    }

    async function handleDeepLink() {
        const params = new URLSearchParams(window.location.search);
        const flChar = params.get('fl_char');
        if (!flChar) {
            return;
        }

        const context = SillyTavern.getContext();
        let idx = findCharacterIndex(context.characters, flChar);
        if (idx === -1 && typeof context.getCharacters === 'function') {
            await context.getCharacters();
            const refreshed = SillyTavern.getContext();
            idx = findCharacterIndex(refreshed.characters, flChar);
        }

        if (idx !== -1 && typeof context.selectCharacterById === 'function') {
            await context.selectCharacterById(idx);
            params.delete('fl_char');
            const qs = params.toString();
            const cleanUrl = window.location.pathname + (qs ? `?${qs}` : '') + window.location.hash;
            window.history.replaceState({}, document.title, cleanUrl);
        } else {
            console.warn('[fucklike-bridge] Could not find character:', flChar);
        }
    }

    jQuery(() => {
        injectReturnButton();
        const context = SillyTavern.getContext();
        const onReady = async () => {
            injectReturnButton();
            try {
                await handleDeepLink();
            } catch (err) {
                console.error('[fucklike-bridge] Deep-link error:', err);
            }
        };

        if (context?.eventSource && context?.event_types?.APP_READY) {
            context.eventSource.on(context.event_types.APP_READY, onReady);
        }
        // Safe fallback if APP_READY already fired before script load
        setTimeout(() => {
            if (new URLSearchParams(window.location.search).has('fl_char')) {
                onReady();
            }
        }, 1200);
    });
})();
