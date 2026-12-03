const message = document.getElementById("my-message");
const searchingButt = document.getElementById("searching-button");
const cityInput = document.getElementById("city-input");
const searchForm = document.getElementById("search-form");
const citiesList = document.getElementById("List-of-cities");
const weatherInfoSection = document.getElementById("weather-info-ofCity");

const WEATHER_TYPES = [
  [[0], "صاف", "☀️"],
  [[1, 2], "کمی ابری", "⛅"],
  [[3], "ابری", "☁️"],
  [[45, 48], "مه", "🌫️"],
  [[51, 53, 55, 56, 57], "نم‌نم باران", "💧"],
  [[61, 63, 65, 66, 67], "باران", "🌧️"],
  [[71, 73, 75, 77], "برف", "❄️"],
  [[80, 81, 82], "رگبار باران", "🌧️"],
  [[85, 86], "رگبار برف", "🌨️"],
  [[95, 96, 99], "رعد و برق", "⛈️"]
];

function getWeatherType(code) {
    for (let row of WEATHER_TYPES) {
        if (row[0].indexOf(code) !== -1) {
        return { text: row[1], icon: row[2] };
        }
    }
    return { text: "نامشخص", icon: "❔" };
}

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

function fetchWeatherInfo(city){
    const url = "https://api.open-meteo.com/v1/forecast?latitude=" + city.latitude + "&longitude=" + city.longitude +
        "&current=temperature_2m,apparent_temperature,relative_humidity_2m," +
        "wind_speed_10m,weather_code,is_day" +
        "&daily=weather_code,temperature_2m_max,temperature_2m_min," +
        "precipitation_probability_max" +
        "&timezone=auto&forecast_days=7";
    return getJson(url);
}

function renderWeatherInfo(city, weatherInfo){
    const weatherType = getWeatherType(weatherInfo.weather_code);
    
}

function showMessageWhenSelectCity(city){
    citiesList.innerHTML = "";
    peygham = "شهر انتخاب‌شده: " + city.name + " (" + city.latitude + ", " + city.longitude + ")";
    showMessage(peygham);
}

function createButtonForCity(city){
    const button = document.createElement("button");
    let cityLabelOption = city.name;
    if (city.admin1) {
        cityLabelOption += `, ${city.admin1}`;
    }
    if (city.country) {
        cityLabelOption += `, ${city.country}`;
    }
    button.textContent = cityLabelOption;
    button.type = "button";
    button.addEventListener("click", function () {showMessageWhenSelectCity(city)});
    return button;
}

function showListof_cities(cities){
    for (let city of cities){
        let cityLabelOption = city.name;
        if (city.admin1) {
            cityLabelOption += `, ${city.admin1}`;
        }
        if (city.country) {
            cityLabelOption += `, ${city.country}`;
        }
        const item_of_ul = document.createElement("li");
        button = createButtonForCity(city);
        item_of_ul.appendChild(button);
        citiesList.appendChild(item_of_ul);
    }
}

async function handleSearch(event){
    event.preventDefault();
    const cityName = cityInput.value;
    citiesList.innerHTML = "";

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
        else if (cities.length === 1) {
            showMessageWhenSelectCity(cities[0]);
        }
        else{
            showMessage("چندین شهر پیدا شد. لطفا یک شهر را انتخاب نمایید.");
            showListof_cities(cities);
        }
    }
    catch (error) {
        showMessage("خطا در دریافت اطلاعات هواشناسی ! ");
    }

    searchingButt.disabled = false;
}

searchForm.addEventListener("submit", handleSearch);