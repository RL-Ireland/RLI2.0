//Variables for EVERYTHING
//Declare here if using across multiple function/need to keep the value for duration of series
//These will only refresh if source is refreshed or the values are set in code
var autoNames = true;
var timer = document.getElementById('timer');
var gameNumber = 1;
var gameText = document.getElementById('gameText');
var blueCount = 0;
var orangeCount = 0;
var timeLeft = 0;
var bestOF = 9;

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

$(() => {
    WsSubscribers.init(49122, false);
    WsSubscribers.subscribe("game", "update_state", (d) => {
        var blueTeamName = d['game']['teams'][0]['name'];
        var orangeTeamName = d['game']['teams'][1]['name'];
        blueScore.innerHTML = (d['game']['teams'][0]['score']);
        orangeScore.innerHTML = (d['game']['teams'][1]['score']);
        if (gameNumber == 1) {
            gameText.innerHTML = ("GAME " + gameNumber);
        } else {
            gameText.innerHTML = ("GAME " + (gameNumber - 1));
        }
        $('#orangeTeamNameArea').textfill({ maxFontPixels: 25 });
        $('#blueTeamNameArea').textfill({ maxFontPixels: 25 });

        if (autoNames == true) {
            blueName.innerHTML = (blueTeamName);
            orangeName.innerHTML = (orangeTeamName);

            blueImg.src = "Images/rli_logo.png";
            orangeImg.src = "Images/rli_logo.png";
        }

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

        let bluePlayer1 = document.getElementById("bluePlayer1");
        let bluePlayer2 = document.getElementById("bluePlayer2");
        let bluePlayer3 = document.getElementById("bluePlayer3");
        let orangePlayer1 = document.getElementById("orangePlayer1");
        let orangePlayer2 = document.getElementById("orangePlayer2");
        let orangePlayer3 = document.getElementById("orangePlayer3");
        let bluePlayer4 = document.getElementById("bluePlayer4");
        let orangePlayer4 = document.getElementById("orangePlayer4");

        if (d['game']['hasWinner'] == false && timeLeft == 280) {
            orangePlayer1.style.visibility = 'hidden';
            orangePlayer2.style.visibility = 'hidden';
            orangePlayer3.style.visibility = 'hidden';
            orangePlayer4.style.visibility = 'hidden';
            bluePlayer1.style.visibility = 'hidden';
            bluePlayer2.style.visibility = 'hidden';
            bluePlayer3.style.visibility = 'hidden';
            bluePlayer4.style.visibility = 'hidden';
        }


        var blueMembers = 0;
        var orangeMembers = 0;
        const teamSizes = [0, 0];
        Object.values(d['players']).forEach((p) => { if (p.team == 0 || p.team == 1) teamSizes[p.team]++; });
        document.querySelector(".stats-container02").classList.toggle("stats-4v4", Math.max(...teamSizes) >= 4);
        if (d['game']['hasWinner'] == false && timeLeft < 200) {
            Object.keys(d['players']).forEach((id) => {
                if (d['players'][id].team == 0) {

                    blueMembers += 1;

                    let currentBluePlayer = document.getElementById("bluePlayer" + blueMembers);
                    currentBluePlayer.style.visibility = 'visible';


                    $(".stats-container .stats-container02 .stats-blue-player-area-" + blueMembers + " .stats-blue-name-area-" + blueMembers + " .stats-blue-name-text-" + blueMembers).text(d['players'][id].name);
                    $(".stats-container .stats-container02 .stats-blue-player-area-" + blueMembers + " .stats-blue-name-area-" + blueMembers + " .stats-blue-name-text-" + blueMembers).textfill({ maxFontPixels: 30, widthOnly: true });
                    $(".stats-container .stats-container02 .stats-blue-player-area-" + blueMembers + " .stats-blue-score-area-" + blueMembers + " .stats-blue-score-text-" + blueMembers).text(d['players'][id].score);
                    $(".stats-container .stats-container02 .stats-blue-player-area-" + blueMembers + " .stats-blue-goals-area-" + blueMembers + " .stats-blue-goals-text-" + blueMembers).text(d['players'][id].goals);
                    $(".stats-container .stats-container02 .stats-blue-player-area-" + blueMembers + " .stats-blue-shots-area-" + blueMembers + " .stats-blue-shots-text-" + blueMembers).text(d['players'][id].shots);
                    $(".stats-container .stats-container02 .stats-blue-player-area-" + blueMembers + " .stats-blue-assists-area-" + blueMembers + " .stats-blue-assists-text-" + blueMembers).text(d['players'][id].assists);
                    $(".stats-container .stats-container02 .stats-blue-player-area-" + blueMembers + " .stats-blue-saves-area-" + blueMembers + " .stats-blue-saves-text-" + blueMembers).text(d['players'][id].saves);
                    $(".stats-container .stats-container02 .stats-blue-player-area-" + blueMembers + " .stats-blue-demos-area-" + blueMembers + " .stats-blue-demos-text-" + blueMembers).text(d['players'][id].demos);

                } else if (d['players'][id].team == 1) {

                    orangeMembers += 1;
                    let currentOrangePlayer = document.getElementById("orangePlayer" + orangeMembers);
                    currentOrangePlayer.style.visibility = 'visible';

                    $(".stats-container .stats-container02 .stats-orange-player-area-" + orangeMembers + " .stats-orange-name-area-" + orangeMembers + " .stats-orange-name-text-" + orangeMembers).text(d['players'][id].name);
                    $(".stats-container .stats-container02 .stats-orange-player-area-" + orangeMembers + " .stats-orange-name-area-" + orangeMembers + " .stats-orange-name-text-" + orangeMembers).textfill({ maxFontPixels: 30, widthOnly: true });
                    $(".stats-container .stats-container02 .stats-orange-player-area-" + orangeMembers + " .stats-orange-score-area-" + orangeMembers + " .stats-orange-score-text-" + orangeMembers).text(d['players'][id].score);
                    $(".stats-container .stats-container02 .stats-orange-player-area-" + orangeMembers + " .stats-orange-goals-area-" + orangeMembers + " .stats-orange-goals-text-" + orangeMembers).text(d['players'][id].goals);
                    $(".stats-container .stats-container02 .stats-orange-player-area-" + orangeMembers + " .stats-orange-shots-area-" + orangeMembers + " .stats-orange-shots-text-" + orangeMembers).text(d['players'][id].shots);
                    $(".stats-container .stats-container02 .stats-orange-player-area-" + orangeMembers + " .stats-orange-assists-area-" + orangeMembers + " .stats-orange-assists-text-" + orangeMembers).text(d['players'][id].assists);
                    $(".stats-container .stats-container02 .stats-orange-player-area-" + orangeMembers + " .stats-orange-saves-area-" + orangeMembers + " .stats-orange-saves-text-" + orangeMembers).text(d['players'][id].saves);
                    $(".stats-container .stats-container02 .stats-orange-player-area-" + orangeMembers + " .stats-orange-demos-area-" + orangeMembers + " .stats-orange-demos-text-" + orangeMembers).text(d['players'][id].demos);

                }
            });
        }
    });

    WsSubscribers.subscribe("game", "match_ended", (e) => {
        let mainBg = document.getElementById("mainBg");
        var randomInt;
        var bgName;
        randomInt = randomIntFromInterval(1, 15);
        bgName = 'url("Images/' + randomInt + '.png")';
        mainBg.style.backgroundImage = bgName;

        if (e['winner_team_num'] == 0) {
            if (blueCount == 0) {
                blue1.style.color = window.getOverlayMarkerColor("blue", true);
                blueCount = 1;
            } else if (blueCount == 1) {
                blue2.style.color = window.getOverlayMarkerColor("blue", true);
                blueCount = 2;
            } else if (blueCount == 2) {
                blue3.style.color = window.getOverlayMarkerColor("blue", true);
                blueCount = 3;
            } else if (blueCount == 3) {
                blue4.style.color = window.getOverlayMarkerColor("blue", true);
                blueCount = 4;
            } else if (blueCount == 4) {
                blue5.style.color = window.getOverlayMarkerColor("blue", true);
                blueCount = 5;
            }
        } else {
            if (orangeCount == 0) {
                Orange1.style.color = window.getOverlayMarkerColor("orange", true);
                orangeCount = 1;
            } else if (orangeCount == 1) {
                Orange2.style.color = window.getOverlayMarkerColor("orange", true);
                orangeCount = 2;
            } else if (orangeCount == 2) {
                Orange3.style.color = window.getOverlayMarkerColor("orange", true);
                orangeCount = 3;
            } else if (orangeCount == 3) {
                Orange4.style.color = window.getOverlayMarkerColor("orange", true);
                orangeCount = 4;
            } else if (orangeCount == 4) {
                Orange5.style.color = window.getOverlayMarkerColor("orange", true);
                orangeCount = 5;
            }
        }
        gameNumber++;
    });

});

function randomIntFromInterval(min, max) {
    return Math.floor(Math.random() * (max - min + 1) + min);
};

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
        currentBlueGame.style.color = window.getOverlayMarkerColor("blue", false);
        currentOrangeGame.style.color = window.getOverlayMarkerColor("blue", false);
        i++;
    }
    gameNumber = 1;
    blueCount = 0;
    orangeCount = 0;
    gameText.innerHTML = ("GAME " + gameNumber);
    $(".stats-container .rlis-overlay-overlay-top .rlis-overlay-scoreboard .rlis-overlay-scoreboard-bottom .rlis-overlay-info-area .rlis-overlay-info-area-right .rlis-overlay-info-right-text").text(seriesType);
}

$(() => {
    WsSubscribers2.subscribe("tournament", "abbrv", (e) => {
        $(".stats-container .rlis-overlay-tourney-area .rlis-overlay-tourney-top .rlis-overlay-tourney-info-area .rlis-overlay-tourney-text").text(e);
    });

    WsSubscribers2.subscribe("tournament", "stage", (e) => {
        $(".stats-container .rlis-overlay-overlay-top .rlis-overlay-scoreboard .rlis-overlay-scoreboard-bottom .rlis-overlay-info-area .rlis-overlay-info-area-middle .rlis-overlay-stage-text").text(e);
    });

    WsSubscribers2.subscribe("series", "none", (e) => {
        var i = "Show Match";
        bestOF = 1;
        resetSeries(i);
    });

    WsSubscribers2.subscribe("series", "bo3", (e) => {
        var i = "BO3";
        bestOF = 3;
        resetSeries(i);
    });

    WsSubscribers2.subscribe("series", "bo5", (e) => {
        var i = "BO5";
        bestOF = 5;
        resetSeries(i);
    });

    WsSubscribers2.subscribe("series", "bo7", (e) => {
        var i = "BO7";
        bestOF = 7;
        resetSeries(i);
    });

    WsSubscribers2.subscribe("series", "bo9", (e) => {
        var i = "BO9";
        bestOF = 9;
        resetSeries(i);
    });

    WsSubscribers2.subscribe("series", "BluePlus", (e) => {
        if (blueCount == 0) {
            blue1.style.color = window.getOverlayMarkerColor("blue", true);
            blueCount = 1;
        } else if (blueCount == 1) {
            blue2.style.color = window.getOverlayMarkerColor("blue", true);
            blueCount = 2;
        } else if (blueCount == 2) {
            blue3.style.color = window.getOverlayMarkerColor("blue", true);
            blueCount = 3;
        } else if (blueCount == 3) {
            blue4.style.color = window.getOverlayMarkerColor("blue", true);
            blueCount = 4;
        } else if (blueCount == 4) {
            blue5.style.color = window.getOverlayMarkerColor("blue", true);
            blueCount = 5;
        }
        gameNumber += 1;
        gameText.innerHTML = ("GAME " + gameNumber);
    });
    WsSubscribers2.subscribe("series", "BlueMinus", (e) => {
        if (blueCount == 5) {
            blue5.style.color = window.getOverlayMarkerColor("blue", false);
            blueCount = 4;
        } else if (blueCount == 4) {
            blue4.style.color = window.getOverlayMarkerColor("blue", false);
            blueCount = 3;
        } else if (blueCount == 3) {
            blue3.style.color = window.getOverlayMarkerColor("blue", false);
            blueCount = 2;
        } else if (blueCount == 2) {
            blue2.style.color = window.getOverlayMarkerColor("blue", false);
            blueCount = 1;
        } else if (blueCount == 1) {
            blue1.style.color = window.getOverlayMarkerColor("blue", false);
            blueCount = 0;
        }
        gameNumber -= 1;
        gameText.innerHTML = ("GAME " + gameNumber);
    });
    WsSubscribers2.subscribe("series", "OrangePlus", (e) => {
        if (orangeCount == 0) {
            Orange1.style.color = window.getOverlayMarkerColor("orange", true);
            orangeCount = 1;
        } else if (orangeCount == 1) {
            Orange2.style.color = window.getOverlayMarkerColor("orange", true);
            orangeCount = 2;
        } else if (orangeCount == 2) {
            Orange3.style.color = window.getOverlayMarkerColor("orange", true);
            orangeCount = 3;
        } else if (orangeCount == 3) {
            Orange4.style.color = window.getOverlayMarkerColor("orange", true);
            orangeCount = 4;
        } else if (orangeCount == 4) {
            Orange5.style.color = window.getOverlayMarkerColor("orange", true);
            orangeCount = 5;
        }
        gameNumber += 1;
        gameText.innerHTML = ("GAME " + gameNumber);
    });
    WsSubscribers2.subscribe("series", "OrangeMinus", (e) => {
        if (orangeCount == 5) {
            Orange5.style.color = window.getOverlayMarkerColor("blue", false);
            orangeCount = 4;
        } else if (orangeCount == 4) {
            Orange4.style.color = window.getOverlayMarkerColor("blue", false);
            orangeCount = 3;
        } else if (orangeCount == 3) {
            Orange3.style.color = window.getOverlayMarkerColor("blue", false);
            orangeCount = 2;
        } else if (orangeCount == 2) {
            Orange2.style.color = window.getOverlayMarkerColor("blue", false);
            orangeCount = 1;
        } else if (orangeCount == 1) {
            Orange1.style.color = window.getOverlayMarkerColor("blue", false);
            orangeCount = 0;
        }
        gameNumber -= 1;
        gameText.innerHTML = ("GAME " + gameNumber);
    });

    WsSubscribers2.subscribe("Scoreboard", "Names", (e) => {
        autoNames = e;
    });

    WsSubscribers2.subscribe("Games", "Info", (e) => {
        autoNames = false;
        blueName.innerHTML = e['currentSeries']['teamA']['name'].toUpperCase();
        orangeName.innerHTML = e['currentSeries']['teamB']['name'].toUpperCase();
        $('#blueTeamNameArea').textfill({ maxFontPixels: 25, widthOnly: true });
        $('#orangeTeamNameArea').textfill({ maxFontPixels: 25, widthOnly: true });
        blueImg.src = e['currentSeries']['teamA']['logo'];
        orangeImg.src = e['currentSeries']['teamB']['logo'];
    });
});