//Variables for EVERYTHING
//Declare here if using across multiple function/need to keep the value for duration of series
//These will only refresh if source is refreshed or the values are set in code
var autoNames = true;
var timer = document.getElementById('timer');
var gameNumber = 1;
var gameText = document.getElementById('gameText');
var blueCount = 0;
var orangeCount = 0;
var connectCounter = 0;
var timeLeft = 0;
var nextScene;
var bestOF = 9;
var seriesTitle = "BO9";
var autoUpdate = false;
var currentBlueScore = 0;
var currentOrangeScore = 0;

var blueName = document.getElementById('blueTeamName');
var blueScore = document.getElementById('blueScore');
var blueImg = document.getElementById('blueImg');
var blue1 = document.getElementById('blueG1');
var blue2 = document.getElementById('blueG2');
var blue3 = document.getElementById('blueG3');
var blue4 = document.getElementById('blueG4');
var blue5 = document.getElementById('blueG5');

var orangeName = document.getElementById('orangeTeamName');
var orangeScore = document.getElementById('orangeScore');
var orangeImg = document.getElementById('orangeImg');
var Orange1 = document.getElementById('orangeG1');
var Orange2 = document.getElementById('orangeG2');
var Orange3 = document.getElementById('orangeG3');
var Orange4 = document.getElementById('orangeG4');
var Orange5 = document.getElementById('orangeG5');

function setIntegratedText(id, value) {
    const element = document.getElementById(id);
    if (element) {
        element.textContent = value;
    }
}

function getControllerDelay(setting, fallback) {
    const delay = window.broadcastSettings?.[setting];
    return Number.isInteger(delay) && delay >= 0 && delay <= 60000 ? delay : fallback;
}

function getControllerColor(setting, fallback) {
    const configuredColor = window.broadcastSettings?.[setting];
    if (configuredColor) {
        return configuredColor;
    }
    if (window.getOverlayMarkerColor) {
        const team = setting === "orangeMarker" ? "orange" : "blue";
        return window.getOverlayMarkerColor(team, setting !== "inactiveMarker");
    }
    return fallback;
}

function applyControllerMarkerColors() {
    for (let game = 1; game <= 5; game++) {
        const blueMarker = document.getElementById(`blueG${game}`);
        const orangeMarker = document.getElementById(`orangeG${game}`);
        if (blueMarker) {
            blueMarker.style.color = game <= blueCount
                ? getControllerColor("blueMarker", "#2ed8ff")
                : getControllerColor("inactiveMarker", "#617282");
        }
        if (orangeMarker) {
            orangeMarker.style.color = game <= orangeCount
                ? getControllerColor("orangeMarker", "#ffcd2e")
                : getControllerColor("inactiveMarker", "#617282");
        }
    }
}

window.applyControllerSettings = applyControllerMarkerColors;

function resizeControllerTeamNames() {
    $('#blueTeamNameArea').textfill({ innerTag: 'strong', maxFontPixels: 25, widthOnly: true });
    $('#orangeTeamNameArea').textfill({ innerTag: 'strong', maxFontPixels: 25, widthOnly: true });
}

window.addEventListener('resize', resizeControllerTeamNames);

function setControllerLogo(image, logoPath) {
    if (window.bridgeApi && typeof logoPath === "string" && logoPath.startsWith("Images/")) {
        window.bridgeApi.getLegacyAssetUrl(logoPath).then((imageUrl) => {
            image.src = imageUrl;
        }).catch((error) => console.error("Unable to load team logo:", error));
        return;
    }

    image.src = logoPath;
}

wait(10000).then(() => {
    WsSubscribers.init(49122, false);
});
$(() => {
    WsSubscribers.subscribe("game", "update_state", (d) => {
        var blueTeamName = d['game']['teams'][0]['name'];
        var orangeTeamName = d['game']['teams'][1]['name'];
        blueScore.innerHTML = (d['game']['teams'][0]['score']);
        currentBlueScore = d['game']['teams'][0]['score'];
        currentOrangeScore = d['game']['teams'][1]['score'];
        orangeScore.innerHTML = (d['game']['teams'][1]['score']);
        gameText.innerHTML = ("GAME " + gameNumber);
        setIntegratedText("headerGameLabel", `GAME ${gameNumber} · ${seriesTitle}`);

        if (autoNames == true) {
            blueName.textContent = blueTeamName;
            orangeName.textContent = orangeTeamName;

            setControllerLogo(blueImg, "Images/rli_logo.png");
            setControllerLogo(orangeImg, "Images/rli_logo.png");
        }
        resizeControllerTeamNames();

        timeLeft = parseInt(d['game']['time_seconds']);
        var m = Math.floor(timeLeft / 60);
        var s = (timeLeft - (m * 60));
        if (s.toString().length < 2) {
            s = "0" + s;
        }
        var TimeLeft = m + ":" + s;
        if (d['game']['isOT'] == true) {
            TimeLeft = "+ " + TimeLeft;
        }
        timer.innerHTML = (TimeLeft);
        if (TimeLeft == 0 && d['game']['hasWinner'] == false) {
            nextScene = 'Scoreboard';
        }

    });

    WsSubscribers.subscribe("game", "match_ended", (e) => {
        if (e['winner_team_num'] == 0) {
            if (blueCount == 0) {
                blue1.style.color = getControllerColor("blueMarker", "#2ed8ff");
                blueCount = 1;
            } else if (blueCount == 1) {
                blue2.style.color = getControllerColor("blueMarker", "#2ed8ff");
                blueCount = 2;
            } else if (blueCount == 2) {
                blue3.style.color = getControllerColor("blueMarker", "#2ed8ff");
                blueCount = 3;
            } else if (blueCount == 3) {
                blue4.style.color = getControllerColor("blueMarker", "#2ed8ff");
                blueCount = 4;
            } else if (blueCount == 4) {
                blue5.style.color = getControllerColor("blueMarker", "#2ed8ff");
                blueCount = 5;
            }
        } else {
            if (orangeCount == 0) {
                Orange1.style.color = getControllerColor("orangeMarker", "#ffcd2e");
                orangeCount = 1;
            } else if (orangeCount == 1) {
                Orange2.style.color = getControllerColor("orangeMarker", "#ffcd2e");
                orangeCount = 2;
            } else if (orangeCount == 2) {
                Orange3.style.color = getControllerColor("orangeMarker", "#ffcd2e");
                orangeCount = 3;
            } else if (orangeCount == 3) {
                Orange4.style.color = getControllerColor("orangeMarker", "#ffcd2e");
                orangeCount = 4;
            } else if (orangeCount == 4) {
                Orange5.style.color = getControllerColor("orangeMarker", "#ffcd2e");
                orangeCount = 5;
            }
        }
        setIntegratedText("blueSeriesCount", blueCount);
        setIntegratedText("orangeSeriesCount", orangeCount);
        gameNumber++;
        setIntegratedText("headerGameLabel", `GAME ${gameNumber} · ${seriesTitle}`);
    });

    WsSubscribers.subscribe("game", "pre_countdown_begin", (e) => {
        async function startOfGameSceneChange() {
            await window.changeScene('Gameplay');
        }
        startOfGameSceneChange();
    });

    WsSubscribers.subscribe("game", "podium_start", (e) => {
        let scene = 'Scoreboard';
        async function getScene() {
            await window.getSceneInfo();
        }
        // should be gameplay scene at this point
        let currentScene = getScene();

        let isEndedScene = checkControllerSeriesScene();
        scene = checkControllerSeriesScene();
if (currentScene != scene) {
            wait(getControllerDelay("scoreboardTransitionMs", 2000)).then(() => {
                scene = 'Scoreboard';
                if (currentScene != nextScene) {
                    endOfGameSceneChange();
                }
            });
            wait(getControllerDelay("talkingTransitionMs", 10000)).then(() => {
                scene = 'Talking';
                if (scene == isEndedScene) {
                    callUpdate();
                    endOfGameSceneChange();
                }
            });
        }
        else {
            wait(getControllerDelay("scoreboardTransitionMs", 2000)).then(() => {
                scene = 'Scoreboard';
                if (currentScene != nextScene) {
                    endOfGameSceneChange();
                }
            });
        }
        async function endOfGameSceneChange() {
            await window.changeScene(scene);
        }
});

    WsSubscribers.subscribe("game", "goal_scored", (e) => {
if (e['goalspeed'] != 0 && e['goaltime'] != 0) {
            wait(getControllerDelay("replayTransitionMs", 2000)).then(() => {
                async function obsSceneChange() {
                    await window.changeScene('Replay');
                }
                obsSceneChange();
            });
        }
    });

    WsSubscribers.subscribe("game", "goal_scored", (e) => {
        let scene = 'Gameplay';
if (e['goalspeed'] == 0 && e['goaltime'] == 0) {
            if (timeLeft == 0 && (currentBlueScore != currentOrangeScore)) {
                scene = 'Scoreboard';
                wait(getControllerDelay("goalScoreboardTransitionMs", 1100)).then(() => { obsSceneChange(); });
                let isEnded = checkControllerSeriesScene();
                if (isEnded == 'Talking') {
                    scene = 'Talking';
                    wait(getControllerDelay("talkingTransitionMs", 10000)).then(() => { obsSceneChange(); }).then(callUpdate());
                }
            } else {
                obsSceneChange();
            }
            async function obsSceneChange() {
                await window.changeScene(scene);
            }
        }
    });
});

$('#update').click(function () {
    callUpdate()
});

$(".controller-container .controller-general-info .controller-tourney-abbrv-area .controller-button").click(function () {
    var i = document.getElementById("tourneyAbbrv").value.toUpperCase();
    $(".controller-container .rlis-overlay-tourney-area .rlis-overlay-tourney-top .rlis-overlay-tourney-info-area .rlis-overlay-tourney-text").text(i);
WsSubscribers2.send("tournament", "abbrv", i);
});

$(".controller-container .controller-general-info .controller-tourney-stage-area .controller-button01").click(function () {
    var i = document.getElementById("tourneyStage").value.toUpperCase();
    $(".controller-container .rlis-overlay-overlay-top .rlis-overlay-scoreboard .rlis-overlay-scoreboard-bottom .rlis-overlay-info-area .rlis-overlay-info-area-middle .rlis-overlay-stage-text").text(i);
    WsSubscribers2.send("tournament", "stage", i);
});

$("#connect").click(function () {
    var ip = document.getElementById("IP").value;
    var port = document.getElementById("port").value;
    var password = document.getElementById("password").value;

    var info = {
        ip: ip,
        port: port,
        password: password
    };
    async function connectToObs() {
        await window.connectToObs();
    }

    window.connectToObs(ip, port, password);
    WsSubscribers2.send("obs", "connect", info);
    connectCounter += 1;
    document.getElementById("authText").innerHTML = ('Connected');
});


$("#disconnect").click(function () {
    async function disconnectObs() {
        await window.disconnectObs();
    }
    window.disconnectObs();
    document.getElementById("authText").innerHTML = ('Disconnected');
});

$(".controller-container .controller-general-info .controller-no-series-area .button").click(function () {
    seriesTitle = "Show Match";
    bestOF = 1;
    window.currentSeriesFormat = "Show Match";
    WsSubscribers2.send("series", "none", seriesTitle);
    resetSeries(seriesTitle);
});

$(".controller-container .controller-general-info .controller-no-series-area .button01").click(function () {
    seriesTitle = "BO3";
    bestOF = 3;
    window.currentSeriesFormat = "Bo3";
    WsSubscribers2.send("series", "bo3", seriesTitle);
    resetSeries(seriesTitle);
});

$(".controller-container .controller-general-info .controller-no-series-area .button02").click(function () {
    seriesTitle = "BO5";
    bestOF = 5;
    window.currentSeriesFormat = "Bo5";
    WsSubscribers2.send("series", "bo5", seriesTitle);
    resetSeries(seriesTitle);
});

$(".controller-container .controller-general-info .controller-no-series-area .button03").click(function () {
    seriesTitle = "BO7";
    bestOF = 7;
    window.currentSeriesFormat = "Bo7";
    WsSubscribers2.send("series", "bo7", seriesTitle);
    resetSeries(seriesTitle);
});

$(".controller-container .controller-general-info .controller-no-series-area .button04").click(function () {
    seriesTitle = "BO9";
    bestOF = 9;
    window.currentSeriesFormat = "Bo9";
    WsSubscribers2.send("series", "bo9", seriesTitle);
    resetSeries(seriesTitle);
});

$("#bluePlus").click(function () {
    var i = 1;
    if (blueCount == 0) {
        blue1.style.color = getControllerColor("blueMarker", "#2ed8ff");
        blueCount = 1;
    } else if (blueCount == 1) {
        blue2.style.color = getControllerColor("blueMarker", "#2ed8ff");
        blueCount = 2;
    } else if (blueCount == 2) {
        blue3.style.color = getControllerColor("blueMarker", "#2ed8ff");
        blueCount = 3;
    } else if (blueCount == 3) {
        blue4.style.color = getControllerColor("blueMarker", "#2ed8ff");
        blueCount = 4;
    } else if (blueCount == 4) {
        blue5.style.color = getControllerColor("blueMarker", "#2ed8ff");
        blueCount = 5;
    }
    gameNumber += 1;
    gameText.innerHTML = ("GAME " + gameNumber);
    setIntegratedText("blueSeriesCount", blueCount);
    setIntegratedText("current-series-score-a-value", blueCount);
    setIntegratedText("headerGameLabel", `GAME ${gameNumber} · ${seriesTitle}`);
    WsSubscribers2.send("series", "BluePlus", i);
});
$("#blueMinus").click(function () {
    var i = 1;
    if (blueCount == 5) {
        blue5.style.color = getControllerColor("inactiveMarker", "#617282");
        blueCount = 4;
    } else if (blueCount == 4) {
        blue4.style.color = getControllerColor("inactiveMarker", "#617282");
        blueCount = 3;
    } else if (blueCount == 3) {
        blue3.style.color = getControllerColor("inactiveMarker", "#617282");
        blueCount = 2;
    } else if (blueCount == 2) {
        blue2.style.color = getControllerColor("inactiveMarker", "#617282");
        blueCount = 1;
    } else if (blueCount == 1) {
        blue1.style.color = getControllerColor("inactiveMarker", "#617282");
        blueCount = 0;
    }
    gameNumber -= 1;
    gameText.innerHTML = ("GAME " + gameNumber);
    setIntegratedText("blueSeriesCount", blueCount);
    setIntegratedText("current-series-score-a-value", blueCount);
    setIntegratedText("headerGameLabel", `GAME ${gameNumber} · ${seriesTitle}`);
    WsSubscribers2.send("series", "BlueMinus", i);
});
$("#orangePlus").click(function () {
    var i = 1;
    if (orangeCount == 0) {
        Orange1.style.color = getControllerColor("orangeMarker", "#ffcd2e");
        orangeCount = 1;
    } else if (orangeCount == 1) {
        Orange2.style.color = getControllerColor("orangeMarker", "#ffcd2e");
        orangeCount = 2;
    } else if (orangeCount == 2) {
        Orange3.style.color = getControllerColor("orangeMarker", "#ffcd2e");
        orangeCount = 3;
    } else if (orangeCount == 3) {
        Orange4.style.color = getControllerColor("orangeMarker", "#ffcd2e");
        orangeCount = 4;
    } else if (orangeCount == 4) {
        Orange5.style.color = getControllerColor("orangeMarker", "#ffcd2e");
        orangeCount = 5;
    }
    gameNumber += 1;
    gameText.innerHTML = ("GAME " + gameNumber);
    setIntegratedText("orangeSeriesCount", orangeCount);
    setIntegratedText("current-series-score-b-value", orangeCount);
    setIntegratedText("headerGameLabel", `GAME ${gameNumber} · ${seriesTitle}`);
    WsSubscribers2.send("series", "OrangePlus", i);
});
$("#orangeMinus").click(function () {
    var i = 1;
    if (orangeCount == 5) {
        Orange5.style.color = getControllerColor("inactiveMarker", "#617282");
        orangeCount = 4;
    } else if (orangeCount == 4) {
        Orange4.style.color = getControllerColor("inactiveMarker", "#617282");
        orangeCount = 3;
    } else if (orangeCount == 3) {
        Orange3.style.color = getControllerColor("inactiveMarker", "#617282");
        orangeCount = 2;
    } else if (orangeCount == 2) {
        Orange2.style.color = getControllerColor("inactiveMarker", "#617282");
        orangeCount = 1;
    } else if (orangeCount == 1) {
        Orange1.style.color = getControllerColor("inactiveMarker", "#617282");
        orangeCount = 0;
    }
    gameNumber -= 1;
    gameText.innerHTML = ("GAME " + gameNumber);
    setIntegratedText("orangeSeriesCount", orangeCount);
    setIntegratedText("current-series-score-b-value", orangeCount);
    setIntegratedText("headerGameLabel", `GAME ${gameNumber} · ${seriesTitle}`);
    WsSubscribers2.send("series", "OrangeMinus", i);
});

$('#autoNames').click(function () {
    if ($('#autoNames').prop('checked') == true) {
        autoNames = true;
        document.getElementById('update').style.visibility = 'hidden';
        WsSubscribers2.send("Scoreboard", "Names", autoNames);
    } else {
        autoNames = false;
        document.getElementById('update').style.visibility = 'visible';
        WsSubscribers2.send("Scoreboard", "Names", autoNames);
    }
});

$('#startAuto').click(function () {
    autoUpdate = true;
    document.getElementById('googleAuthText').innerHTML = ("Auto Update Enabled");
});

$('#stopAuto').click(function () {
    autoUpdate = false;
    document.getElementById('googleAuthText').innerHTML = ("Auto Update Stopped");
});

$('#sheetNames').click(function () {
    if ($('#sheetNames').prop('checked') == true) {
        autoNames = false;
        document.getElementById('update').style.visibility = 'visible';
        document.getElementById('startAuto').style.visibility = 'visible';
        document.getElementById('stopAuto').style.visibility = 'visible';
        document.getElementById('googleAuthText').style.visibility = 'visible';
    } else {
        autoNames = true;
        document.getElementById('update').style.visibility = 'hidden';
        document.getElementById('startAuto').style.visibility = 'hidden';
        document.getElementById('stopAuto').style.visibility = 'hidden';
        document.getElementById('googleAuthText').style.visibility = 'hidden';
    }
});

function wait(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

function resetSeries(seriesType) {
    let i = 1;
    while (i <= 5) {
        let currentBlueGame = document.getElementById("blueG" + i);
        let currentOrangeGame = document.getElementById("orangeG" + i);
        switch (bestOF) {
            case 1:
                if (i > 1) {
                    currentBlueGame.style.visibility = "hidden";
                    currentOrangeGame.style.visibility = "hidden";
                }
                else {
                    currentBlueGame.style.visibility = "visible";
                    currentOrangeGame.style.visibility = "visible";
                }
                break;
            case 3:
                if (i > 2) {
                    currentBlueGame.style.visibility = "hidden";
                    currentOrangeGame.style.visibility = "hidden";
                }
                else {
                    currentBlueGame.style.visibility = "visible";
                    currentOrangeGame.style.visibility = "visible";
                }
                break;
            case 5:
                if (i > 3) {
                    currentBlueGame.style.visibility = "hidden";
                    currentOrangeGame.style.visibility = "hidden";
                }
                else {
                    currentBlueGame.style.visibility = "visible";
                    currentOrangeGame.style.visibility = "visible";
                }
                break;
            case 7:
                if (i > 4) {
                    currentBlueGame.style.visibility = "hidden";
                    currentOrangeGame.style.visibility = "hidden";
                }
                else {
                    currentBlueGame.style.visibility = "visible";
                    currentOrangeGame.style.visibility = "visible";
                }
                break;
            case 9:
                if (i > 5) {
                    currentBlueGame.style.visibility = "hidden";
                    currentOrangeGame.style.visibility = "hidden";
                }
                else {
                    currentBlueGame.style.visibility = "visible";
                    currentOrangeGame.style.visibility = "visible";
                }
                break;
        }
        currentBlueGame.style.color = getControllerColor("inactiveMarker", "#617282");
        currentOrangeGame.style.color = getControllerColor("inactiveMarker", "#617282");
        i++;
    }
    gameNumber = 1;
    blueCount = 0;
    orangeCount = 0;
    setIntegratedText("blueSeriesCount", blueCount);
    setIntegratedText("orangeSeriesCount", orangeCount);
    setIntegratedText("current-series-score-a-value", blueCount);
    setIntegratedText("current-series-score-b-value", orangeCount);
    const formatSelect = document.getElementById("current-series-format-select");
    if (formatSelect) {
        formatSelect.value = ({
        "Show Match": "Show Match",
        BO3: "Bo3",
        BO5: "Bo5",
        BO7: "Bo7",
        BO9: "Bo9"
        })[seriesType] || "Bo9";
    }
    setIntegratedText("headerGameLabel", `GAME ${gameNumber} · ${seriesTitle}`);
    gameText.innerHTML = ("GAME " + gameNumber);
    $(".controller-container .rlis-overlay-overlay-top .rlis-overlay-scoreboard .rlis-overlay-scoreboard-bottom .rlis-overlay-info-area .rlis-overlay-info-area-right .rlis-overlay-info-right-text").text(seriesType);
}

window.setSeriesFormatFromSetup = function (format) {
    const formatSettings = {
        "Show Match": { title: "Show Match", bestOf: 1 },
        Bo3: { title: "BO3", bestOf: 3 },
        Bo5: { title: "BO5", bestOf: 5 },
        Bo7: { title: "BO7", bestOf: 7 },
        Bo9: { title: "BO9", bestOf: 9 }
    };
    const selected = formatSettings[format];
    if (!selected) {
        return;
    }

    seriesTitle = selected.title;
    bestOF = selected.bestOf;
    window.currentSeriesFormat = format;
    resetSeries(seriesTitle);
};

function checkControllerSeriesScene() {
    switch (bestOF) {
        case 1:
            if (blueCount == 1 || orangeCount == 1) {
                scene = 'Talking';
                //updateSheet();
                callUpdate();
                window.scheduleSeriesRotation?.();
                return scene;
            }
            else {
                scene = 'Scoreboard';
                return scene;
            }
            break;
        case 3:
            if (blueCount == 2 || orangeCount == 2) {
                scene = 'Talking';
                //updateSheet();
                callUpdate();
                window.scheduleSeriesRotation?.();
                return scene;
            }
            else {
                scene = 'Scoreboard';
                return scene;
            }
            break;
        case 5:
            if (blueCount == 3 || orangeCount == 3) {
                scene = 'Talking';
                //updateSheet();
                callUpdate();
                window.scheduleSeriesRotation?.();
                return scene;
            }
            else {
                scene = 'Scoreboard';
                return scene;
            }
            break;
        case 7:
            if (blueCount == 4 || orangeCount == 4) {
                scene = 'Talking';
                //updateSheet();
                callUpdate();
                window.scheduleSeriesRotation?.();
                return scene;
            }
            else {
                scene = 'Scoreboard';
                return scene;
            }
            break;
        case 9:
            if (blueCount == 5 || orangeCount == 5) {
                scene = 'Talking';
                //updateSheet();
                callUpdate();
                window.scheduleSeriesRotation?.();
                return scene;
            }
            else {
                scene = 'Scoreboard';
                return scene;
            }
            break;
    }
}


function applyControllerSeriesData(result) {
    document.getElementById('googleAuthText').innerHTML = "Auto Update Enabled";
    WsSubscribers2.send("Games", "Info", result);
    blueName.textContent = result['currentSeries']['teamA']['name'].toUpperCase();
    orangeName.textContent = result['currentSeries']['teamB']['name'].toUpperCase();
    resizeControllerTeamNames();
    setControllerLogo(blueImg, result['currentSeries']['teamA']['logo']);
    setControllerLogo(orangeImg, result['currentSeries']['teamB']['logo']);
}

var autoRun = window.setInterval(function () {
    if (autoUpdate == true) {
        if (window.isIntegratedControlApp && typeof window.getOverlayData === "function") {
            applyControllerSeriesData(window.getOverlayData());
            return;
        }

        let i = 1;
        WsSubscribers2.send("Data", "request", i);
        WsSubscribers2.subscribe("Data", "receive", (d) => {
            applyControllerSeriesData(d);
        });
    }
}, 30000);

function callUpdate() {
    if (window.isIntegratedControlApp && typeof window.getOverlayData === "function") {
        applyControllerSeriesData(window.getOverlayData());
        return;
    }

    let i = 1;
    WsSubscribers2.send("Data", "request", i);
    WsSubscribers2.subscribe("Data", "receive", (d) => {
        applyControllerSeriesData(d);
    });
}
