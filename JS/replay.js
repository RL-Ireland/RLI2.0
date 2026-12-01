//Variables for EVERYTHING
//Declare here if using across multiple function/need to keep the value for duration of series
//These will only refresh if source is refreshed or the values are set in code
var autoNames = true;
var timer = document.getElementById('timer');
var gameNumber = 1;
var gameText = document.getElementById('gameText');
var blueCount = 0;
var orangeCount = 0;
var assistBoolean = false;
var replayBanner = document.getElementById("replayBanner");
var assistArea = document.getElementById("assistArea");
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
        gameText.innerHTML = ("GAME " + gameNumber);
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


        //Spectating Specific Variables
        var blueMembers = 0;
        var orangeMembers = 0;
        let bluePlayerBoost1 = document.getElementById("bluePlayerBoost1");
        let bluePlayerBoost2 = document.getElementById("bluePlayerBoost2");
        let bluePlayerBoost3 = document.getElementById("bluePlayerBoost3");
        let orangePlayerBoost1 = document.getElementById("orangePlayerBoost1");
        let orangePlayerBoost2 = document.getElementById("orangePlayerBoost2");
        let orangePlayerBoost3 = document.getElementById("orangePlayerBoost3");

        let bluePlayer1 = document.getElementById("bluePlayerName1");
        let bluePlayer2 = document.getElementById("bluePlayerName2");
        let bluePlayer3 = document.getElementById("bluePlayerName3");
        let orangePlayer1 = document.getElementById("orangePlayerName1");
        let orangePlayer2 = document.getElementById("orangePlayerName2");
        let orangePlayer3 = document.getElementById("orangePlayerName3");
        let activeBlue = "linear-gradient(to right, #001024, #004478)";
        let inactiveBlue = "linear-gradient(to right, #003576, #007ad8)";
        let activeOrange = "linear-gradient(to left, #683400, #b45500)";
        let inactiveOrange = "linear-gradient(to left, #ae5600, #f77400)";
        let demoedBlue = "linear-gradient(to left, #bbbbbb, #525252)";
        let demoedOrange = "linear-gradient(to left, #525252, #bbbbbb)";
        let testActiveBlue = "linear-gradient(to left, #bbbbbb, #525252)";
        let testActiveOrange = "linear-gradient(to left, #ae5600, #f77400)";

        Object.keys(d['players']).forEach((id) => {
            if (d['players'][id].team == 0) {
                blueMembers += 1;
                let blueSpectating = document.getElementById("bluePlayerName" + blueMembers);
                if (d['game']['isReplay'] == false) {
                    blueSpectating.style.visibility = 'visible';
                }

                var gradientAmount = "linear-gradient(to left, #2c2c2c " + (100 - d['players'][id].boost) + "%, #ffa500 0%, #e09100)";
                $(".rlis-overlay-container .rlis-overlay-overlay-top .rlis-overlay-top-left-spacer .rlis-overlay-blue-names .rlis-overlay-blue-name-area" + blueMembers + " .rlis-overlay-blue-name-text" + blueMembers).text(d['players'][id].name);

                if (d['players'][id].id == d['game']['target']) {
                    orangePlayer1.style.background = inactiveOrange;
                    orangePlayer2.style.background = inactiveOrange;
                    orangePlayer3.style.background = inactiveOrange;
                    if ((blueMembers - 3) == 0) {
                        bluePlayer3.style.background = activeBlue;
                        bluePlayer2.style.background = inactiveBlue;
                        bluePlayer1.style.background = inactiveBlue;
                    } else if ((blueMembers - 3) == -1) {
                        bluePlayer2.style.background = activeBlue;
                        bluePlayer3.style.background = inactiveBlue;
                        bluePlayer1.style.background = inactiveBlue;
                    } else if ((blueMembers - 3) == -2) {
                        bluePlayer1.style.background = activeBlue;
                        bluePlayer3.style.background = inactiveBlue;
                        bluePlayer2.style.background = inactiveBlue;
                    }
                }

                if (blueMembers == 1) {
                    bluePlayerBoost1.style.background = gradientAmount;
                } else if (blueMembers == 2) {
                    bluePlayerBoost2.style.background = gradientAmount;
                } else if (blueMembers == 3) {
                    bluePlayerBoost3.style.background = gradientAmount;
                }

            } else if (d['players'][id].team == 1) {
                orangeMembers += 1;
                let orangeSpectating = document.getElementById("orangePlayerName" + orangeMembers);
                if (d['game']['isReplay'] == false) {
                    orangeSpectating.style.visibility = 'visible';
                }

                var gradientAmount = "linear-gradient(to right, #2c2c2c " + (100 - d['players'][id].boost) + "%, #ffa500 0%, #e09100)";
                $(".rlis-overlay-container .rlis-overlay-overlay-top .rlis-overlay-top-right-spacer .rlis-overlay-orange-names .rlis-overlay-orange-name-area" + orangeMembers + " .rlis-overlay-orange-name-text" + orangeMembers).text(d['players'][id].name);

                if (d['players'][id].id == d['game']['target']) {
                    bluePlayer1.style.background = inactiveBlue;
                    bluePlayer2.style.background = inactiveBlue;
                    bluePlayer3.style.background = inactiveBlue;
                    if ((orangeMembers - 3) == 0) {
                        orangePlayer3.style.background = activeOrange;
                        orangePlayer2.style.background = inactiveOrange;
                        orangePlayer1.style.background = inactiveOrange;
                    } else if ((orangeMembers - 3) == -1) {
                        orangePlayer2.style.background = activeOrange;
                        orangePlayer3.style.background = inactiveOrange;
                        orangePlayer1.style.background = inactiveOrange;
                    } else if ((orangeMembers - 3) == -2) {
                        orangePlayer1.style.background = activeOrange;
                        orangePlayer2.style.background = inactiveOrange;
                        orangePlayer3.style.background = inactiveOrange;
                    }
                }

                if (orangeMembers == 1) {
                    orangePlayerBoost1.style.background = gradientAmount;
                } else if (orangeMembers == 2) {
                    orangePlayerBoost2.style.background = gradientAmount;
                } else if (orangeMembers == 3) {
                    orangePlayerBoost3.style.background = gradientAmount;
                }
            }

            if (d['game']['isReplay'] == true) {
                orangePlayer1.style.visibility = 'hidden';
                orangePlayer2.style.visibility = 'hidden';
                orangePlayer3.style.visibility = 'hidden';
                bluePlayer1.style.visibility = 'hidden';
                bluePlayer2.style.visibility = 'hidden';
                bluePlayer3.style.visibility = 'hidden';
            }
            if (d['game']['hasWinner'] == true) {
                orangePlayer1.style.visibility = 'hidden';
                orangePlayer2.style.visibility = 'hidden';
                orangePlayer3.style.visibility = 'hidden';
                bluePlayer1.style.visibility = 'hidden';
                bluePlayer2.style.visibility = 'hidden';
                bluePlayer3.style.visibility = 'hidden';
            }
        });

        blueMembers = 0;
        orangeMembers = 0;
        Object.keys(d['players']).forEach((id) => {
            if (d['players'][id].team == 0) {
                blueMembers += 1;
                if (blueMembers == 1) {
                    if (d['players'][id].isDead == true) {
                        bluePlayer1.style.background = demoedBlue;
                    }
                } else if (blueMembers == 2) {
                    if (d['players'][id].isDead == true) {
                        bluePlayer2.style.background = demoedBlue;
                    }
                } else if (blueMembers == 3) {
                    if (d['players'][id].isDead == true) {
                        bluePlayer3.style.background = demoedBlue;
                    }
                }
            } else if (d['players'][id].team == 1) {
                orangeMembers += 1;
                if (orangeMembers == 1) {
                    if (d['players'][id].isDead == true) {
                        orangePlayer1.style.background = demoedOrange;
                    }
                } else if (orangeMembers == 2) {
                    if (d['players'][id].isDead == true) {
                        orangePlayer2.style.background = demoedOrange;
                    }
                } else if (orangeMembers == 3) {
                    if (d['players'][id].isDead == true) {
                        orangePlayer3.style.background = demoedOrange;
                    }
                }
            }
        });
    });

    WsSubscribers.subscribe("game", "match_ended", (e) => {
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

    WsSubscribers.subscribe("game", "goal_scored", (e) => {
        var scorer = " " + e['scorer']['name'];
        $(".rlis-overlay-container .overlay-overlay-bottom .overlay-replay-banner .overlay-replay-stats-area .overlay-scored-by-area .overlay-scored-by-player-name").text(scorer);
        if (e['scorer']['teamnum'] == 0) {
            var gradientAmount = "linear-gradient(to top, #003576, #0000 85%)";
            replayBanner.style.background = gradientAmount;
        } else {
            var gradientAmount = "linear-gradient(to top, #ae5600, #0000 85%)";
            replayBanner.style.background = gradientAmount;
        }
        if (e['assister']['name'] == "") {
            $(".rlis-overlay-container .overlay-overlay-bottom .overlay-replay-banner .overlay-replay-stats-area .overlay-assist-area .overlay-assist-player-name").text("None");
            assistArea.style.visibility = "hidden";
            assistBoolean = false;
        } else {
            var assister = " " + e['assister']['name'];
            $(".rlis-overlay-container .overlay-overlay-bottom .overlay-replay-banner .overlay-replay-stats-area .overlay-assist-area .overlay-assist-player-name").text(assister);
            assistBoolean = true;
        }
        var goalSpeed = " " + Math.round(e['goalspeed']) + " KM/H";
        $(".rlis-overlay-container .overlay-overlay-bottom .overlay-replay-banner .overlay-replay-stats-area .overlay-speed-area .overlay-speed-value").text(goalSpeed);
    });

    //replay start
    WsSubscribers.subscribe("game", "goal_scored", (e) => {
        if (e['goalspeed'] != 0 && e['goaltime'] != 0) {
            if (assistBoolean == false) {
                assistArea.style.visibility = "hidden";
            }
        }
    });

    //replay end
    WsSubscribers.subscribe("game", "goal_scored", (e) => {
        if (e['goalspeed'] == 0 && e['goaltime'] == 0) {
            assistArea.style.visibility = "visible";
        }
    });

});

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
    $(".rlis-overlay-container .rlis-overlay-overlay-top .rlis-overlay-scoreboard .rlis-overlay-scoreboard-bottom .rlis-overlay-info-area .rlis-overlay-info-area-right .rlis-overlay-info-right-text").text(seriesType);
}

$(() => {
    WsSubscribers2.subscribe("tournament", "abbrv", (e) => {
        $(".rlis-overlay-container .rlis-overlay-tourney-area .rlis-overlay-tourney-top .rlis-overlay-tourney-info-area .rlis-overlay-tourney-text").text(e);
    });

    WsSubscribers2.subscribe("tournament", "stage", (e) => {
        $(".rlis-overlay-container .rlis-overlay-overlay-top .rlis-overlay-scoreboard .rlis-overlay-scoreboard-bottom .rlis-overlay-info-area .rlis-overlay-info-area-middle .rlis-overlay-stage-text").text(e);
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
