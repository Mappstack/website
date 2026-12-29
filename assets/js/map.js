(() => {
    const journeys = [
        [
            ["you", "page", "You choose a lemon cake and press Buy."],
            ["page", "desk", "The shop page passes your order on."],
            ["desk", "card", "The order desk asks the card company for $24."],
            ["card", "desk", "The card company says yes.", 0, "Paid"],
            ["desk", "book", "The order goes into the order book.", 1, "Saved"],
            ["desk", "kitchen", "The kitchen is told to bake.", 2, "Baking"],
            ["desk", "email", "A receipt is emailed to you.", 3, "Emailed"],
        ],
        [
            ["you", "page", "You choose a lemon cake and press Buy."],
            ["page", "desk", "The shop page passes your order on."],
            ["desk", "card", "The order desk asks the card company for $24."],
            ["card", "desk", "The card company says no.", 0, "Declined", true],
            ["desk", "book", "The order is kept, marked as not paid.", 1, "Kept"],
            ["desk", "page", "The shop page hears that the payment failed."],
            ["page", "you", "You try another card. Nothing is baked yet."],
        ],
    ];
    const notes = ["Paid", "Saved", "Baking", "Emailed"];
    const stage = document.querySelector('[data-role="stage"]');
    const find = name => stage.querySelector(`[data-role="${name}"]`);
    const [says, news, buy, controls, tabs] = ["says", "news", "buy", "controls", "journeys"].map(find);
    const playButton = stage.querySelector('[data-action="play"]');
    const maps = [...stage.querySelectorAll(".stage__map")];
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const readDuration = name => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name));
    const BaseMillis = 1100, WordMillis = 160;
    let journey = 0, step = -1, playing = false, timer = 0, frame = 0;

    function moveTraveler(map, from, to) {
        const forward = map.querySelector(`[data-edge="${from} ${to}"]`);
        const path = forward || map.querySelector(`[data-edge="${to} ${from}"]`);
        const traveler = map.querySelector(".traveler");
        path.classList.add("is-active");
        traveler.toggleAttribute("hidden", still.matches);
        const length = path.getTotalLength(), started = performance.now(), duration = readDuration("--duration-reveal");
        return now => {
            const share = duration ? Math.min(1, Math.max(0, now - started) / duration) : 1;
            const eased = share * share * (3 - 2 * share);
            const point = path.getPointAtLength(length * (forward ? eased : 1 - eased));
            traveler.setAttribute("cx", point.x);
            traveler.setAttribute("cy", point.y);
            return share < 1;
        };
    }

    function isDeclined() { return journey === 1 && step === journeys[1].length - 1; }

    function draw() {
        cancelAnimationFrame(frame);
        const steps = journeys[journey], current = steps[step];
        stage.classList.toggle("is-following", Boolean(current));
        stage.querySelectorAll(".is-active").forEach(part => part.classList.remove("is-active"));
        maps.forEach(map => map.querySelector(".traveler").setAttribute("hidden", ""));
        playButton.textContent = playing ? "Pause" : "Play";
        buy.textContent = !current ? "Buy" : isDeclined() ? "Try Again" : "Buy Again";
        news.replaceChildren(...notes.map((note, place) => {
            const item = document.createElement("li");
            const [, , , , line, failed] = steps.slice(0, step + 1).find(done => done[3] === place) || [];
            item.className = !line ? "" : failed ? "is-failed" : "is-done";
            item.textContent = line || note;
            return item;
        }));
        says.textContent = current ? current[2] : journey ? "Press Buy and watch the card get declined." : "Press Buy and watch the order travel.";
        if (!current) return;
        const [from, to] = current;
        maps.forEach(map => [from, to].forEach(id => map.querySelector(`[data-part="${id}"]`).classList.add("is-active")));
        const moves = maps.map(map => moveTraveler(map, from, to));
        const run = now => { if (moves.map(move => move(now)).some(Boolean)) frame = requestAnimationFrame(run); };
        run(performance.now());
    }

    function show(next) {
        clearTimeout(timer);
        const last = journeys[journey].length - 1;
        step = Math.min(last, Math.max(0, next));
        if (step === last) playing = false;
        draw();
        if (playing) timer = setTimeout(() => show(step + 1), BaseMillis + says.textContent.split(" ").length * WordMillis);
    }
    function choose(index) {
        journey = index;
        tabs.querySelectorAll("button").forEach((button, at) => {
            button.classList.toggle("is-selected", at === index);
            button.setAttribute("aria-pressed", String(at === index));
        });
        clearTimeout(timer);
        playing = false;
        step = -1;
        draw();
    }

    controls.hidden = tabs.hidden = buy.disabled = false;
    says.setAttribute("aria-live", "polite");
    buy.addEventListener("click", () => {
        if (isDeclined()) choose(0);
        playing = true;
        show(0);
    });
    tabs.addEventListener("click", event => {
        const button = event.target.closest("[data-journey]");
        if (button) choose(Number(button.dataset.journey));
    });
    controls.addEventListener("click", event => {
        const action = event.target.closest("[data-action]")?.dataset.action;
        if (!action) return;
        if (action === "play") {
            playing = !playing;
            show(playing && step === journeys[journey].length - 1 ? 0 : step);
        } else {
            playing = false;
            show(action === "next" ? step + 1 : step - 1);
        }
    });
    draw();
})();
