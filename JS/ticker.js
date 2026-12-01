(function () {
    const track = document.querySelector(".ticker-track");
    const content = document.getElementById("tickerContent");
    const duplicate = document.getElementById("tickerContentDuplicate");

    if (!track || !content || !duplicate) {
        return;
    }

    function refreshTicker() {
        duplicate.replaceChildren(
            ...Array.from(content.querySelectorAll(".scrollText"), (item) => {
                const clone = item.cloneNode(true);
                clone.removeAttribute("id");
                return clone;
            })
        );

        const durationSeconds = Math.max(12, content.getBoundingClientRect().width / 90);
        track.style.setProperty("--ticker-duration", `${durationSeconds}s`);
    }

    window.updateBroadcastTicker = function (texts) {
        if (!Array.isArray(texts)) {
            console.error("Ticker text must be an array.");
            return;
        }

        const items = content.querySelectorAll('[id^="scrollText"]');
        items.forEach((item, index) => {
            item.textContent = String(texts[index] ?? "").toUpperCase();
        });
        refreshTicker();
    };

    refreshTicker();
    window.addEventListener("resize", refreshTicker);
})();
