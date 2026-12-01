(function () {
    const DEFAULT_SPONSOR_LOGO = "Images/rli_logo.png";
    const defaultColors = {
        blueBase: "#003576",
        orangeBase: "#ae5600",
        blueMarker: "#2ed8ff",
        orangeMarker: "#ffcd2e",
        inactiveMarker: "#000000"
    };
    const colorKeys = Object.keys(defaultColors);
    window.overlayColors = { ...defaultColors };
    let sponsorRotationTimer;
    let sponsorLogoIndex = 0;
    const isSponsorLogoPath = (logoPath) => {
        if (typeof logoPath !== "string") return false;
        if (/^Images\/teams\/[a-zA-Z0-9_-]+\.(png|jpe?g|gif|webp)$/i.test(logoPath)) return true;

        try {
            const url = new URL(logoPath);
            return url.protocol === "file:" &&
                /^[a-zA-Z0-9_-]+\.(png|jpe?g|gif|webp)$/i.test(url.pathname.split("/").pop() || "");
        } catch {
            return false;
        }
    };

    function showSponsorLogo(index) {
        const image = document.getElementById("sponsorLogo");
        if (!image) return;

        const logos = window.sponsorLogos || [];
        if (logos.length === 0) {
            image.src = DEFAULT_SPONSOR_LOGO;
            return;
        }

        sponsorLogoIndex = index % logos.length;
        image.src = logos[sponsorLogoIndex];
    }

    function setSponsorLogos(data) {
        const logos = data?.logos;
        if (!Array.isArray(logos) || logos.some((logo) =>
            !logo || !isSponsorLogoPath(logo.path))) {
            console.error("Received invalid sponsor logo settings.");
            return;
        }

        window.sponsorLogos = logos.map((logo) => logo.path);
        const rotationMs = Number.isInteger(data.rotationMs) && data.rotationMs >= 1000 && data.rotationMs <= 60000
            ? data.rotationMs
            : 10000;
        window.clearInterval(sponsorRotationTimer);
        showSponsorLogo(0);
        if (window.sponsorLogos.length > 1) {
            sponsorRotationTimer = window.setInterval(() => {
                showSponsorLogo(sponsorLogoIndex + 1);
            }, rotationMs);
        }
    }

    function getMarkerColor(team, won) {
        if (!won) return window.overlayColors.inactiveMarker;
        return team === "blue" ? window.overlayColors.blueMarker : window.overlayColors.orangeMarker;
    }

    function updateSeriesMarkers() {
        const blueWins = Number.isInteger(window.blueCount) ? window.blueCount : 0;
        const orangeWins = Number.isInteger(window.orangeCount) ? window.orangeCount : 0;
        for (let game = 1; game <= 5; game++) {
            const blueMarker = document.getElementById(`blueG${game}`);
            const orangeMarker = document.getElementById(`orangeG${game}`);
            if (blueMarker) blueMarker.style.color = getMarkerColor("blue", game <= blueWins);
            if (orangeMarker) orangeMarker.style.color = getMarkerColor("orange", game <= orangeWins);
        }
    }

    window.getOverlayMarkerColor = getMarkerColor;

    WsSubscribers2.subscribe("Settings", "OverlayColors", (colors) => {
        if (!colors || colorKeys.some((key) => !/^#[\da-f]{6}$/i.test(colors[key] || ""))) {
            console.error("Received invalid overlay color settings.");
            return;
        }

        window.overlayColors = Object.fromEntries(colorKeys.map((key) => [key, colors[key]]));
        const root = document.documentElement;
        root.style.setProperty("--overlay-blue-base", window.overlayColors.blueBase);
        root.style.setProperty("--overlay-orange-base", window.overlayColors.orangeBase);
        root.style.setProperty("--overlay-inactive-marker", window.overlayColors.inactiveMarker);
        updateSeriesMarkers();
    });
    WsSubscribers2.subscribe("Settings", "SponsorLogos", setSponsorLogos);

    function requestOverlaySettings() {
        if (WsSubscribers2.webSocketConnected) {
            WsSubscribers2.send("Settings", "RequestOverlayColors", null);
            WsSubscribers2.send("Settings", "RequestSponsorLogos", null);
        }
    }

    showSponsorLogo(0);
    document.addEventListener("DOMContentLoaded", () => {
        showSponsorLogo(sponsorLogoIndex);
        updateSeriesMarkers();
    }, { once: true });
    WsSubscribers2.subscribe("ws", "open", requestOverlaySettings);
    requestOverlaySettings();
})();
