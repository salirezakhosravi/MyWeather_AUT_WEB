const message = document.getElementById("my-message");
const searchingButt = document.getElementById("searching-button");

function showMessage(text){
    message.textContent = text;
}

async function getWeatherInfo_JSON(url){
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
    }
    return response.json();
}

