const obs = new OBSWebSocket();

window.connectToObs = async function(ip, port, password) {
    try {
        await obs.connect(`ws://${ip}:${port}`, password, { rpcVersion: 1 });
        document.getElementById("authText").innerHTML = "Connected";
    } catch (error) {
        console.error("Failed to connect", error.code, error.message);
        document.getElementById("authText").innerHTML = "Failed to connect";
    }
};

window.getSceneInfo = async function() {
    try {
        return await obs.call("GetCurrentProgramScene");
    } catch (error) {
        console.error("Failed to get info", error.code, error.message);
        document.getElementById("authText").innerHTML = "Failed to get info";
        return null;
    }
};

window.changeScene = async function(newSceneName) {
    try {
        await obs.call("SetCurrentProgramScene", { sceneName: newSceneName });
    } catch (error) {
        console.error("Failed to change scene", error.code, error.message);
        document.getElementById("authText").innerHTML = "Failed to change scene";
    }
};

window.disconnectObs = async function() {
    try {
        await obs.disconnect();
        document.getElementById("authText").innerHTML = "Disconnected";
    } catch (error) {
        console.error("Failed to disconnect", error.code, error.message);
        document.getElementById("authText").innerHTML = "Failed to disconnect";
    }
};