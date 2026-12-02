const message = document.getElementById("my-message");
const searchingButt = document.getElementById("searching-button");
const cityInput = document.getElementById("city-input");
const searchForm = document.getElementById("search-form");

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

async function searchCityWeather(cityName){
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityName)}&count=5&language=fa`;
    const weatherData = await getWeatherInfo_JSON(url);
    return weatherData.results || [];
}

async function handleSearch(event){
    event.preventDefault();
    const cityName = cityInput.value;

    if (/^\s*$/.test(cityName)){
        showMessage("نام شهر را وارد کنید.");
        return;
    }

    searchingButt.disabled = true;
    showMessage("در حال جستجو...");

    try {
        const cities = await searchCityWeather(cityName);
        if (cities.length === 0) {
            showMessage("شهری با نام مورد نظر شما یافت نشد !");
        }
        else{
            showMessage("تعداد شهر های یافت شده: "+cities.length);
        }
    }
    catch (error) {
        showMessage("خطا در دریافت اطلاعات هواشناسی ! ");
    }

    searchingButt.disabled = false;
}

searchForm.addEventListener("submit", handleSearch);