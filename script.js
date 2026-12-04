// Get references to the HTML elements used by script.js file.
const message = document.getElementById("my-message");
const searchingButt = document.getElementById("searching-button");
const cityInput = document.getElementById("city-input");
const searchForm = document.getElementById("search-form");
const citiesList = document.getElementById("List-of-cities");
const weatherInfoSection = document.getElementById("weather-info-ofCity");
const forcastInfoSection = document.getElementById("forecast-info-ofCity");
const recentCitiesSection = document.getElementById("recentCities");

// Map Open-Meteo weather codes to their Persian descriptions and corresponding icons.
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

// Find the description and icon corresponding to a weather code.
function getWeatherType(code) {
    for (let row of WEATHER_TYPES) {
        if (row[0].indexOf(code) !== -1) {
        return { text: row[1], icon: row[2] };
        }
    }

    // Return a default value when the weather code is not found.
    return { text: "نامشخص", icon: "❔" };
}

// Display a message in the message area of the page.
function showMessage(text){
    message.textContent = text;
}

// Fetch JSON data from a URL and handle unsuccessful HTTP responses.
async function getWeatherInfo_JSON(url){
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
    }
    return response.json();
}

// Place types from the most important to the least important.
const FEATURE_PRIORITY = ["PPLC", "PPLA", "PPLA2", "PPLA3", "PPLA4", "PPL"];

// Return how important a place type is (smaller is better, unknown types are last).
function getFeaturePriority(city){
    const index = FEATURE_PRIORITY.indexOf(city.feature_code);
    if (index === -1) {
        return FEATURE_PRIORITY.length;
    }
    return index;
}

// Keep one result for each name + province + country, choosing the most important place type.
function removeDuplicateCities(cities){
    const uniqueCities = [];
    for (let city of cities) {
        let foundIndex = -1;
        for (let i = 0; i < uniqueCities.length; i++) {
            const other = uniqueCities[i];
            if (other.name === city.name && other.admin1 === city.admin1 && other.country === city.country) {
                foundIndex = i;
            }
        }
        if (foundIndex === -1) {
            uniqueCities.push(city);
        } else if (getFeaturePriority(city) < getFeaturePriority(uniqueCities[foundIndex])) {
            uniqueCities[foundIndex] = city;
        }
    }
    return uniqueCities;
}

// Search for cities by name using the Open-Meteo Geocoding API.
async function searchCityWeather(cityName){
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityName)}&count=5&language=fa`;
    const weatherData = await getWeatherInfo_JSON(url);

    // Return the search results without duplicates, or an empty array if no results exist.
    return removeDuplicateCities(weatherData.results || []);
}

// Build the forecast API URL and request current weather and daily forecast data.
function fetchWeatherInfo(city){
    const url = "https://api.open-meteo.com/v1/forecast?latitude=" + city.latitude + "&longitude=" + city.longitude +
        "&current=temperature_2m,apparent_temperature,relative_humidity_2m," +
        "wind_speed_10m,weather_code,is_day" +
        "&daily=weather_code,temperature_2m_max,temperature_2m_min," +
        "precipitation_probability_max" +
        "&timezone=auto&forecast_days=7";
    return getWeatherInfo_JSON(url);
}

// Create and display the current weather information of the selected city.
function renderWeatherInfo(city, weatherInfo){
    const weatherType = getWeatherType(weatherInfo.weather_code);

    // Create the current temperature element and display it.
    const temperature = document.createElement("div");
    temperature.className = "temperature";
    const span = '<span dir="ltr">' + Math.round(weatherInfo.temperature_2m) + "°C</span>";
    temperature.innerHTML = span;

    weatherInfoSection.innerHTML = "";
    let header_name = city.name;
    if (city.country){
        header_name += ", " + city.country;
    }

    // Create an element for the apparent temperature.
    const aparent_temperature = document.createElement("p");
    aparent_temperature.innerHTML = "دمای احساسی: " + '<span dir="ltr">' + Math.round(weatherInfo.apparent_temperature) + "°C</span>";

    // Create the city name heading.
    const name_of_city = document.createElement("h2");
    name_of_city.textContent = header_name;

    // Create the weather icon and description elements.
    const weather_icon = document.createElement("div");
    weather_icon.className = "weather-icon";
    weather_icon.textContent = weatherType.icon;
    

    const weather_name = document.createElement("p");
    weather_name.textContent = weatherType.text;
    
    // Create elements for humidity and wind speed.
    const humidity = document.createElement("p");
    humidity.textContent = "رطوبت: " + "%" + weatherInfo.relative_humidity_2m;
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

    // Make the current weather section visible.
    weatherInfoSection.style.display = "block";
}

// Create and display the seven-day weather forecast.
function renderForcastInfo(daily){

    // Clear the previous forecast before rendering the new one.
    forcastInfoSection.innerHTML = "";

    // Create one forecast card for each day.
    for (let i = 0; i < daily.time.length; i++){

        let dayName = "امروز";
        if (i >= 1){
            dayName = new Date(daily.time[i] + "T12:00").toLocaleString("fa-IR", { weekday: "long" });
        }

        const weatherType = getWeatherType(daily.weather_code[i]);
        const rainProbability =  "%" + daily.precipitation_probability_max[i];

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

        // Add the completed card to the forecast section.
        forcastInfoSection.appendChild(dayCard);
    }

    // Display the forecast section using its CSS Grid layout.
    forcastInfoSection.style.display = "grid";
}

// Display weather information for a selected city, using cached data when available.
async function showCardWhenSelectCity(city){

    // Clear previous search results and hide the previous weather information.
    citiesList.innerHTML = "";
    weatherInfoSection.style.display = "none";
    forcastInfoSection.style.display = "none";

    // Create a unique cache key based on the city's geographical coordinates. 
    const key = "weather_" + city.latitude + "_" + city.longitude;
    const cachedData = JSON.parse(localStorage.getItem(key));

    // Calculate how many minutes have passed since the cached data was saved.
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

    // Disable the search button while requesting updated weather data.
    searchingButt.disabled = true;
    showMessage("در حال دریافت اطلاعات هواشناسی...");

    try {
        // Fetch fresh weather data and save it in local storage with its saving time.
        const data = await fetchWeatherInfo(city);
        localStorage.setItem(key, JSON.stringify({savedAt: new Date(), data: data}));
        renderWeatherInfo(city, data.current);
        renderForcastInfo(data.daily);
        showMessage("");

        // Add the selected city to the recent cities list. 
        updateRecentCities(city);
    }
    catch(error) {
        // Use cached data as a fallback if the request fails.
        if (cachedData){
            renderWeatherInfo(city, cachedData.data.current);
            renderForcastInfo(cachedData.data.daily);
            showMessage("ارتباط برقرار نشد. داده قدیمی از حافظه موقت نمایش داده می شود.");
            updateRecentCities(city);
        }
        else {
            showMessage("خطا در دریافت اطلاعات هواشناسی !");
        }
    }

    // Enable the search button again after the request is completed.
    searchingButt.disabled = false;
}

// Create a button for a city.
function createButtonForCity(city){
    const button = document.createElement("button");

    // Build the button label.
    let cityLabelOption = city.name;
    if (city.admin1) {
        cityLabelOption += `, ${city.admin1}`;
    }
    if (city.country) {
        cityLabelOption += `, ${city.country}`;
    }
    button.textContent = cityLabelOption;
    button.type = "button";

    // Display the selected city's weather when its button is clicked.
    button.addEventListener("click", function () {showCardWhenSelectCity(city)});
    return button;
}

// Display all matching cities as selectable buttons inside the results list.
function showListof_cities(cities){
    for (let city of cities){
        const item_of_ul = document.createElement("li");
        const button = createButtonForCity(city);
        item_of_ul.appendChild(button);
        citiesList.appendChild(item_of_ul);
    }
}

// Load recently searched cities from local storage and display them as buttons.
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

// Update the recent cities list by moving the selected city to the beginning.
function updateRecentCities(city){
    let recentCities = JSON.parse(localStorage.getItem("recentCities"));
    if (!recentCities) {
        recentCities = [];
    }

    // Remove the selected city if it already exists, using its coordinates for comparison.
    recentCities = recentCities.filter(function (c) {
        return !(c.latitude === city.latitude && c.longitude === city.longitude);
    })

    // Add the selected city to the beginning of the list.
    recentCities.unshift(city);

    // Keep only the five most recently selected cities.
    if (recentCities.length > 5) {
        recentCities.pop();
    }

    // Save the updated list and refresh its display.
    localStorage.setItem("recentCities", JSON.stringify(recentCities));

    addRecentCitiesToUI();
}

// Handle form submission and searching for cities matching the entered name.
async function handleSearch(event){
    // Prevent the browser from reloading the page when the form is submitted.
    event.preventDefault();

    const cityName = cityInput.value;

    citiesList.innerHTML = "";
    weatherInfoSection.style.display = "none";
    forcastInfoSection.style.display = "none";

    // Check whether the input contains only whitespace characters.
    if (/^\s*$/.test(cityName)){
        showMessage("نام شهر را وارد کنید.");
        return;
    }

    // Disable the search button while searching is in progress.
    searchingButt.disabled = true;
    showMessage("در حال جستجو...");

    try {
        const cities = await searchCityWeather(cityName);
        if (cities.length === 0) {
            // Display a message when no matching cities are found.
            showMessage("شهری با این نام پیدا نشد");
        }
        else if (cities.length === 1) {
            // Display weather information immediately when there is only one result.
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

    // Enable the search button again after the search operation is completed.
    searchingButt.disabled = false;
}

// Listen for form submissions and execute the search handler.
searchForm.addEventListener("submit", handleSearch);

// Display the recently searched cities when the page loads first.
addRecentCitiesToUI();