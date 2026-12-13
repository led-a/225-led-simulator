let vehicles = [];
let selectedVehicle = null;
let config = null;

async function loadVehicles() {
    try {
        const response = await fetch("vehicles/vehicles.json");
        vehicles = await response.json();
    } catch (e) {
        console.error("車両一覧の読み込み失敗:", e);
    }
}

function createVehicleButtons() {
    const container = document.getElementById("vehicleSelect");
    if (!container) return;

    container.innerHTML = "";

    if (!Array.isArray(vehicles)) return;

    vehicles.forEach(vehicle => {
        const btn = document.createElement("button");
        const iconContainer = document.createElement("div");
        iconContainer.className = "vehicleIcons";

        if (Array.isArray(vehicle.icons)) {
            vehicle.icons.forEach(icon => {
                const img = document.createElement("img");
                img.src = icon;
                img.className = "vehicleIcon";
                iconContainer.appendChild(img);
            });
        }

        const span = document.createElement("span");
        span.textContent = vehicle.name || vehicle.id || "車両";

        const description = document.createElement("small");
        description.className = "vehicleDescription";
        description.textContent = vehicle.description || "";

        const textContainer = document.createElement("div");
        textContainer.className = "vehicleText";

        textContainer.append(span, description);

        btn.append(iconContainer, textContainer);

        btn.addEventListener("click", async () => {
            await selectVehicle(vehicle);
        });
        container.appendChild(btn);
    });
}

async function loadConfig() {
    if (!selectedVehicle || !selectedVehicle.config) return;
    const response = await fetch(selectedVehicle.config);
    config = await response.json();
}

async function selectVehicle(vehicle) {
    try {
        const simulator = document.getElementById("simulator");
        if (!simulator) {
            console.error("シミュレーターが見つかりません");
            return;
        }

        if (simulator.dataset.loadingVehicle === "true") return;
        simulator.dataset.loadingVehicle = "true";

        document.body.classList.add("simulatorMode");
        selectedVehicle = vehicle;

        try {
            simulator.hidden = false;

            await loadConfig();

            if (config && config.hasScroll) {
                await loadFont();
            }

            await startVehicle();

            if (typeof setExplanation === "function") {
                setExplanation();
            }

            if (config && config.setSwitchingTime) {
                const jaInput = document.querySelector("#jaTime input");
                const enInput = document.querySelector("#enTime input");
                const infoInput = document.querySelector("#infoTime input");
                const carInput = document.querySelector("#carNumberTime input");

                if (jaInput && config.jaTime !== undefined) {
                    jaInput.value = config.jaTime;
                }
                if (enInput && config.enTime !== undefined) {
                    enInput.value = config.enTime;
                }
                if (infoInput && config.infoTime !== undefined) {
                    infoInput.value = config.infoTime;
                }
                if (carInput && config.carNumberTime !== undefined) {
                    carInput.value = config.carNumberTime;
                }
            }

            if (config && config.hasReferenceSite) {
                if (typeof setReferenceSite === "function") {
                    setReferenceSite();
                }
            } else {
                const refEl = document.getElementById("referenceSite");
                if (refEl) refEl.hidden = true;
            }

            if (typeof triggerAutoTransfer === "function") {
                triggerAutoTransfer();
            }
            
        } finally {
            delete simulator.dataset.loadingVehicle;
        }
    } catch (error) {
        console.error("車両選択エラー:", error);

        if (typeof mobileLog === "function") {
            mobileLog("[車両選択エラー]");
            mobileLog("名前:", error?.name);
            mobileLog("メッセージ:", error?.message);
            mobileLog("スタック:", error?.stack);
            mobileLog("エラー全体:", error);
        }

        alert(
            "車両データの読み込みに失敗しました: " +
            (error?.message || error)
        );
    }
}


async function initVehicles() {
    await loadVehicles();
    createVehicleButtons();
}


function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

function showScreenSmoothly(showElement, hideElement, onComplete) {
    return new Promise(resolve => {
        if (!showElement || !hideElement) {
            if (typeof onComplete === "function") {
                onComplete();
            }
            resolve();
            return;
        }

        const duration = 400;
        const reducedMotion = window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches;

        showElement.classList.remove(
            "screen-transition-in",
            "screen-transition-out"
        );

        hideElement.classList.remove(
            "screen-transition-in",
            "screen-transition-out"
        );

        if (reducedMotion) {
            hideElement.hidden = true;
            showElement.hidden = false;

            if (typeof onComplete === "function") {
                onComplete();
            }

            resolve();
            return;
        }

        let finished = false;
        let fallbackTimer = null;
        let cleanupTimer = null;

        const cleanupShowAnimation = event => {
            if (
                event &&
                (
                    event.target !== showElement ||
                    event.animationName !== "screenFadeIn"
                )
            ) {
                return;
            }

            showElement.removeEventListener(
                "animationend",
                cleanupShowAnimation
            );

            if (cleanupTimer !== null) {
                clearTimeout(cleanupTimer);
                cleanupTimer = null;
            }

            showElement.classList.remove("screen-transition-in");
        };

        const finish = () => {
            if (finished) return;
            finished = true;

            if (fallbackTimer !== null) {
                clearTimeout(fallbackTimer);
                fallbackTimer = null;
            }

            hideElement.removeEventListener(
                "transitionend",
                onTransitionEnd
            );

            hideElement.hidden = true;

            hideElement.classList.remove(
                "screen-transition-in",
                "screen-transition-out"
            );

            showElement.classList.remove(
                "screen-transition-in",
                "screen-transition-out"
            );

            showElement.hidden = false;

            void showElement.offsetWidth;

            showElement.addEventListener(
                "animationend",
                cleanupShowAnimation
            );

            showElement.classList.add("screen-transition-in");

            cleanupTimer = setTimeout(() => {
                cleanupShowAnimation();
            }, duration + 100);

            if (typeof onComplete === "function") {
                onComplete();
            }

            resolve();
        };

        const onTransitionEnd = event => {
            if (event.target !== hideElement) return;
            if (event.propertyName !== "opacity") return;

            finish();
        };

        hideElement.addEventListener(
            "transitionend",
            onTransitionEnd
        );

        void hideElement.offsetWidth;

        hideElement.classList.add("screen-transition-out");

        fallbackTimer = setTimeout(() => {
            finish();
        }, duration + 100);
    });
}


function showLoading() {
    const loading = document.getElementById("loading");
    if (!loading) return;

    loading.hidden = false;
    loading.classList.remove("loading-visible");

    requestAnimationFrame(() => {
        requestAnimationFrame(() => {
            loading.classList.add("loading-visible");
        });
    });
}

function hideLoading() {
    const loading = document.getElementById("loading");
    if (!loading || loading.hidden) return;

    loading.classList.remove("loading-visible");

    let finished = false;
    let timeoutId;

    const finish = () => {
        if (finished) return;
        finished = true;

        clearTimeout(timeoutId);
        loading.removeEventListener("transitionend", onTransitionEnd);
        loading.hidden = true;
    };

    const onTransitionEnd = event => {
        if (
            event.target === loading &&
            event.propertyName === "opacity"
        ) {
            finish();
        }
    };

    loading.addEventListener("transitionend", onTransitionEnd);
    timeoutId = setTimeout(finish, 350);
}


window.loadConfig = loadConfig;
window.selectVehicle = selectVehicle;
window.initVehicles = initVehicles;

window.vehiclesReady = initVehicles().then(async () => {
    // この構成では vehicles/vehicles.json の1件を起動時に自動選択する。
    // E259系専用版などへ流用するときは vehicles/ 以下のデータと一覧を差し替える。
    if (!Array.isArray(vehicles) || vehicles.length !== 1) {
        throw new Error("vehicles/vehicles.json には使用する車両を1件だけ登録してください。");
    }
    await selectVehicle(vehicles[0]);
});

