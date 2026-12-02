
//==========================================================================================
// AUDIO SETUP
//==========================================================================================

let dspNode = null;
let dspNodeParams = null;
let jsonParams = null;

const dspName = "rain";
const instance = new FaustWasm2ScriptProcessor(dspName);

// Audio settings
const startVolume = 0.15;
const maxVolume = 0.6;

const instanceName = dspName;

if (typeof module === "undefined") {
    window[dspName] = instance;
} else {
    const exp = {};
    exp[dspName] = instance;
    module.exports = exp;
}

//==========================================================================================
// DSP INITIALIZATION
//==========================================================================================

let dspReady = false;

rain.createDSP(audioContext, 1024)
    .then(node => {

        dspNode = node;

        // IMPORTANT: Set volume to zero BEFORE connecting
        dspNode.setParamValue("/rain/volume", 0);
        dspNode.setParamValue("/rain/density", 600);

        dspNode.connect(audioContext.destination);

        console.log("Rain DSP initialized");
        console.log("Initial volume: 0");

        const jsonString = dspNode.getJSON();

        jsonParams = JSON.parse(jsonString)["ui"][0]["items"];
        dspNodeParams = jsonParams;

        console.log("DSP parameters:", dspNode.getParams());

        dspReady = true;

    })
    .catch(error => {
        console.error("DSP initialization error:", error);
    });


//==========================================================================================
// INTERACTIONS
//==========================================================================================

function accelerationChange(accx, accy, accz) {
    // Reserved for acceleration interactions
}

function rotationChange(rotx, roty, rotz) {
    // Reserved for rotation interactions
}

function mousePressed() {
    // Optional manual audio trigger
    // playAudio();
}

function deviceMoved() {
    movetimer = millis();
    statusLabels[2].style("color", "pink");
}

function deviceTurned() {
    threshVals[1] = turnAxis;
}

function deviceShaken() {
    shaketimer = millis();
    statusLabels[0].style("color", "pink");
}


//==========================================================================================
// PARAMETER FUNCTIONS
//==========================================================================================

function getMinMaxParam(address) {

    const exampleMinMaxParam = findByAddress(
        dspNodeParams,
        address
    );

    const [exampleMinValue, exampleMaxValue] =
        getParamMinMax(exampleMinMaxParam);

    console.log("Min value:", exampleMinValue);
    console.log("Max value:", exampleMaxValue);

    return [exampleMinValue, exampleMaxValue];
}


//==========================================================================================
// AUDIO INTERACTION
//==========================================================================================

let rainStopTimer = null;
let rainGrowTimer = null;

function playAudio() {

    if (!dspNode || !dspReady) {
        console.log("DSP is not ready");
        return;
    }

    if (audioContext.state === "suspended") {
        console.log("AudioContext is suspended");
        return;
    }

    // Stop previous audio timers
    clearInterval(rainGrowTimer);
    clearTimeout(rainStopTimer);

    // Configure rain sound
    dspNode.setParamValue("/rain/density", 100);
    dspNode.setParamValue("/rain/volume", 0);

    console.log("Rain triggered!");

    const startTime = performance.now();
    const duration = 2000;

    // Gradually increase volume
    rainGrowTimer = setInterval(() => {

        const elapsed = performance.now() - startTime;

        const progress = Math.min(
            elapsed / duration,
            1
        );

        const volume = startVolume +
            progress * (maxVolume - startVolume);

        dspNode.setParamValue("/rain/volume", volume);

        // Finish growing
        if (progress >= 1) {

            clearInterval(rainGrowTimer);

            // Stop after 300 ms
            rainStopTimer = setTimeout(() => {

                if (dspNode) {
                    dspNode.setParamValue("/rain/volume", 0);
                    console.log("Rain stopped");
                }

            }, 300);
        }

    }, 50);
}


//==========================================================================================
// FREE FALL DETECTION
//==========================================================================================

// Remember when free fall starts
let freeFallStart = null;

// Prevent repeated triggers
let lastFallTrigger = -Infinity;

// Minimum free-fall duration
const minFallDuration = 50;

// Free-fall acceleration threshold (m/s²)
const freeFallThreshold = 3;

// Cooldown time (milliseconds)
const triggerCooldown = 3000;


//==========================================================================================
// MOTION SENSOR
//==========================================================================================

window.addEventListener("devicemotion", function(event) {

    const acc = event.accelerationIncludingGravity;

    // Check sensor data
    if (
        !acc ||
        !Number.isFinite(acc.x) ||
        !Number.isFinite(acc.y) ||
        !Number.isFinite(acc.z)
    ) {
        console.log("Invalid motion sensor data");
        return;
    }

    // Calculate total acceleration
    const totalAcceleration = Math.sqrt(
        acc.x * acc.x +
        acc.y * acc.y +
        acc.z * acc.z
    );

    const now = performance.now();

    // Debug: Show acceleration
    console.log(
        "Acceleration:",
        totalAcceleration.toFixed(2),
        "m/s²"
    );


    // Detect free fall
    if (totalAcceleration < freeFallThreshold) {

        if (freeFallStart === null) {

            freeFallStart = now;

            console.log("Free fall started");

        }

    } else {

        // Free fall has ended
        if (freeFallStart !== null) {

            const fallDuration = now - freeFallStart;

            freeFallStart = null;

            console.log(
                "Free fall duration:",
                fallDuration.toFixed(0),
                "ms"
            );

            // Check trigger conditions
            if (
                fallDuration >= minFallDuration &&
                now - lastFallTrigger > triggerCooldown
            ) {

                lastFallTrigger = now;

                console.log("FREE FALL DETECTED!");

                playAudio();

            }
        }
    }

});

//==========================================================================================
// END
//==========================================================================================
