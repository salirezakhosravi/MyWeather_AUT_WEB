const message = document.getElementById("my-message");
const searchingButt = document.getElementById("searching-button");
const cityInput = document.getElementById("city-input");
const searchForm = document.getElementById("search-form");
const citiesList = document.getElementById("List-of-cities");
const weatherInfoSection = document.getElementById("weather-info-ofCity");
const forcastInfoSection = document.getElementById("forecast-info-ofCity");
const recentCitiesSection = document.getElementById("recentCities");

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
    return getWeatherInfo_JSON(url);
}

function renderWeatherInfo(city, weatherInfo){
    const weatherType = getWeatherType(weatherInfo.weather_code);
    const temperature = document.createElement("div");
    temperature.className = "temperature";
    const span = '<span dir="ltr">' + Math.round(weatherInfo.temperature_2m) + "°C</span>";
    temperature.innerHTML = span;
    weatherInfoSection.innerHTML = "";
    let header_name = city.name;
    if (city.country){
        header_name += ", " + city.country;
    }

    const aparent_temperature = document.createElement("p");
    aparent_temperature.innerHTML = "دمای احساسی: " + '<span dir="ltr">' + Math.round(weatherInfo.apparent_temperature) + "°C</span>";

    const name_of_city = document.createElement("h2");
    name_of_city.textContent = header_name;

    const weather_icon = document.createElement("div");
    weather_icon.className = "weather-icon";
    weather_icon.textContent = weatherType.icon;
    
    const weather_name = document.createElement("p");
    weather_name.textContent = weatherType.text;
    
    const humidity = document.createElement("p");
    humidity.textContent = "رطوبت: " + weatherInfo.relative_humidity_2m + "٪";

    const wind_speed = document.createElement("p");
    wind_speed.textContent = "سرعت باد: " + weatherInfo.wind_speed_10m + " کیلومتر بر ساعت";

    weatherInfoSection.appendChild(name_of_city);
    weatherInfoSection.appendChild(weather_icon);
    weatherInfoSection.appendChild(weather_name);
    weatherInfoSection.appendChild(temperature);
    weatherInfoSection.appendChild(aparent_temperature);
    weatherInfoSection.appendChild(humidity);
    weatherInfoSection.appendChild(wind_speed);

    if(weatherInfo.is_day === 0){
        weatherInfoSection.className = "night";
    }
    else{
        weatherInfoSection.className = "";
    }

    weatherInfoSection.style.display = "block";
}

function renderForcastInfo(daily){
    forcastInfoSection.innerHTML = "";

    for (let i = 0; i < daily.time.length; i++){
        let dayName = "امروز";
        if (i >= 1){
            dayName = new Date(daily.time[i] + "T12:00").toLocaleString("fa-IR", { weekday: "long" });
        }

        const weatherType = getWeatherType(daily.weather_code[i]);
        const rainProbability = daily.precipitation_probability_max[i] + "%";

        const dayCard = document.createElement("div");
        dayCard.className = "day-card";

        const dayTitle = document.createElement("h3");
        dayTitle.textContent = dayName;

        const weatherIcon = document.createElement("div");
        weatherIcon.textContent = weatherType.icon;

        const rainProb = document.createElement("p");
        rainProb.textContent = "احتمال بارش: " + rainProbability;

        const max_temp = document.createElement("p");
        max_temp.innerHTML = "دمای بیشینه: " + '<span dir="ltr">' + Math.round(daily.temperature_2m_max[i]) + "°C</span>";

        const min_temp = document.createElement("p");
        min_temp.innerHTML = "دمای کمینه: " + '<span dir="ltr">' + Math.round(daily.temperature_2m_min[i]) + "°C</span>";

        dayCard.appendChild(dayTitle);
        dayCard.appendChild(weatherIcon);
        dayCard.appendChild(max_temp);
        dayCard.appendChild(min_temp);
        dayCard.appendChild(rainProb);

        forcastInfoSection.appendChild(dayCard);
    }

    forcastInfoSection.style.display = "grid";
}

async function showCardWhenSelectCity(city){
    citiesList.innerHTML = "";
    weatherInfoSection.style.display = "none";
    forcastInfoSection.style.display = "none";

    const key = "weather_" + city.latitude + "_" + city.longitude;
    const cachedData = JSON.parse(localStorage.getItem(key));
    let age = 0;
    if (cachedData) {
        age = new Date() - new Date(cachedData.savedAt);
    }
    const minutes = Math.floor(age / 60000);

    if (cachedData && age < 1800000) { // 30 minutes
        renderWeatherInfo(city, cachedData.data.current);
        renderForcastInfo(cachedData.data.daily);
        showMessage("داده از حافظه‌ی موقت است و " + minutes + " دقیقه پیش گرفته شده است.");
        updateRecentCities(city);
        return;
    }

    searchingButt.disabled = true;
    showMessage("در حال دریافت اطلاعات هواشناسی...");

    try {
        const data = await fetchWeatherInfo(city);
        localStorage.setItem(key, JSON.stringify({savedAt: new Date(), data: data}));
        renderWeatherInfo(city, data.current);
        renderForcastInfo(data.daily);
        showMessage("");
        updateRecentCities(city);
    }
    catch(error) {
        if (cachedData){
            renderWeatherInfo(city, cachedData.data.current);
            renderForcastInfo(cachedData.data.daily);
            showMessage("ارتباط برقرار نشد. داده قدیمی از حافظه موقت از نمایش داده می شود.");
            updateRecentCities(city);
        }
        else {
            showMessage("خطا در دریافت اطلاعات هواشناسی !");
        }
    }

    searchingButt.disabled = false;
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
    button.addEventListener("click", function () {showCardWhenSelectCity(city)});
    return button;
}

function showListof_cities(cities){
    for (let city of cities){
        const item_of_ul = document.createElement("li");
        const button = createButtonForCity(city);
        item_of_ul.appendChild(button);
        citiesList.appendChild(item_of_ul);
    }
}

function addRecentCitiesToUI(){
    recentCitiesSection.innerHTML = "";
    let recentCities = JSON.parse(localStorage.getItem("recentCities"));
    if (!recentCities) {
        recentCities = [];
    }
    for (let recentCity of recentCities) {
        const button = createButtonForCity(recentCity);
        recentCitiesSection.appendChild(button);
    }
}

function updateRecentCities(city){
    let recentCities = JSON.parse(localStorage.getItem("recentCities"));
    if (!recentCities) {
        recentCities = [];
    }
    recentCities = recentCities.filter(function (c) {
        return !(c.latitude === city.latitude && c.longitude === city.longitude);
    })
    recentCities.unshift(city);
    if (recentCities.length > 5) {
        recentCities.pop();
    }

    localStorage.setItem("recentCities", JSON.stringify(recentCities));

    addRecentCitiesToUI();
}

async function handleSearch(event){
    event.preventDefault();
    const cityName = cityInput.value;
    citiesList.innerHTML = "";
    weatherInfoSection.style.display = "none";
    forcastInfoSection.style.display = "none";

    if (/^\s*$/.test(cityName)){
        showMessage("نام شهر را وارد کنید.");
        return;
    }

    searchingButt.disabled = true;
    showMessage("در حال جستجو...");

    try {
        const cities = await searchCityWeather(cityName);
        if (cities.length === 0) {
            showMessage("شهری با این نام پیدا نشد");
        }
        else if (cities.length === 1) {
            await showCardWhenSelectCity(cities[0]);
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
addRecentCitiesToUI();