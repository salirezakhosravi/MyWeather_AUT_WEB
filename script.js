const message = document.getElementById("my-message");
const searchingButt = document.getElementById("searching-button");
const cityInput = document.getElementById("city-input");
const searchForm = document.getElementById("search-form");
const citiesList = document.getElementById("List-of-cities");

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