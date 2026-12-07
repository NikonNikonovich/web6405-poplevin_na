const COINS_API_URL = "http://localhost:8000/coins";
const CATALOG_UPDATE_INTERVAL = 5 * 60 * 1000; // 5 минут
let catalogRequestIsRunning = false;

function createCell(text, alignment) {
    const cell = document.createElement("td");
    cell.className = `coin-table__cell coin-table__cell--${alignment}`;
    cell.textContent = text;
    return cell;
}

function createCoinRow(coin) {
    const row = document.createElement("tr");
    row.className = "coin-table__row";

    const photoCell = createCell("", "center");
    if (coin.image) {
        const link = document.createElement("a");
        if (coin.detailsLink) link.href = coin.detailsLink;

        const image = document.createElement("img");
        image.src = coin.image;
        image.alt = coin.imageAlt || coin.nominal;
        image.className = "thumb";
        link.append(image);
        photoCell.append(link);
    } else {
        photoCell.textContent = "Нет фото";
    }
    row.append(photoCell);

    row.append(
        createCell(coin.nominal, "left"),
        createCell(String(coin.year), "center"),
        createCell(coin.material, "center"),
        createCell(coin.edge, "center"),
        createCell(coin.weight, "right"),
        createCell(coin.diameter, "right"),
        createCell(coin.mintage, "right")
    );

    return row;
}

function renderCoins(coins) {
    if (!Array.isArray(coins)) {
        throw new TypeError("Ответ сервера должен содержать массив монет в поле data.");
    }

    const tableBody = document.getElementById("coins-table-body");
    const fragment = document.createDocumentFragment();
    coins.forEach((coin) => fragment.append(createCoinRow(coin)));

    tableBody.replaceChildren(fragment);
    if (coins.length === 0) {
        const emptyRow = document.createElement("tr");
        emptyRow.className = "coin-table__row";
        const emptyCell = createCell("Сервер не вернул записи каталога.", "center");
        emptyCell.colSpan = 8;
        emptyRow.append(emptyCell);
        tableBody.append(emptyRow);
    }
}

function showCatalogStatus(message, isError = false) {
    const status = document.getElementById("coins-status");
    const retryButton = document.getElementById("coins-retry");
    status.textContent = message;
    status.classList.toggle("catalog-status__message--error", isError);
    retryButton.hidden = !isError;
    status.hidden = !message;
}

async function loadCoins() {
    if (catalogRequestIsRunning) return;
    catalogRequestIsRunning = true;
    showCatalogStatus("Обновляем каталог с сервера...");

    try {
        const response = await fetch(COINS_API_URL, { cache: "no-store" });
        if (!response.ok) {
            throw new Error(`Сервер вернул статус ${response.status}`);
        }

        const result = await response.json();
        renderCoins(result.data);
        showCatalogStatus("");
    } catch (error) {
        console.error("Не удалось загрузить каталог:", error);
        showCatalogStatus(
            "Не удалось получить данные. Убедитесь, что mock-json-server запущен на порту 8000, и повторите запрос.",
            true
        );
    } finally {
        catalogRequestIsRunning = false;
    }
}

document.addEventListener("DOMContentLoaded", () => {
    const retryButton = document.getElementById("coins-retry");
    retryButton.addEventListener("click", loadCoins);

    loadCoins();
    window.setInterval(loadCoins, CATALOG_UPDATE_INTERVAL);
});
