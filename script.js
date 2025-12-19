const boardElement = document.getElementById('board');
const shuffleBtn = document.getElementById('shuffle-btn');
const solveBtn = document.getElementById('solve-btn');
const stopBtn = document.getElementById('stop-btn');
const message = document.getElementById('message');
const stepDisplay = document.getElementById('step-count');

let tiles = []; 
const size = 4;
let stepCount = 0;
let isSolving = false;

function initGame() {
    tiles = [...Array(size * size).keys()].map(x => (x + 1) % (size * size));
    render();
}

function render() {
    boardElement.innerHTML = '';
    tiles.forEach((val, index) => {
        const tileDiv = document.createElement('div');
        tileDiv.className = `tile ${val === 0 ? 'empty' : ''}`;
        tileDiv.textContent = val === 0 ? '' : val;
        boardElement.appendChild(tileDiv);
    });
}

// 1. Мангеттенська відстань (Евристика для A*)
function getHeuristic(state) {
    let dist = 0;
    for (let i = 0; i < state.length; i++) {
        if (state[i] !== 0) {
            const target = (state[i] - 1 + 16) % 16;
            dist += Math.abs((i % 4) - (target % 4)) + Math.abs(Math.floor(i/4) - Math.floor(target/4));
        }
    }
    return dist;
}

function getNeighbors(index) {
    const neighbors = [];
    const row = Math.floor(index / size);
    const col = index % size;
    if (row > 0) neighbors.push(index - size);
    if (row < size - 1) neighbors.push(index + size);
    if (col > 0) neighbors.push(index - 1);
    if (col < size - 1) neighbors.push(index + 1);
    return neighbors;
}

// 2. Головна логіка бота
async function startBot() {
    if (isSolving) return; // Заборона повторного запуску
    
    isSolving = true;
    solveBtn.disabled = true;
    shuffleBtn.disabled = true;
    stopBtn.disabled = false;
    stepCount = 0;
    stepDisplay.textContent = stepCount;
    message.textContent = "Бот аналізує шлях...";

    // Спрощена черга пріоритетів для A*
    let openList = [{
        state: [...tiles],
        path: [],
        g: 0, // пройдений шлях
        h: getHeuristic(tiles) // прогноз
    }];
    
    let visited = new Set([tiles.toString()]);

    while (openList.length > 0 && isSolving) {
        // Сортуємо за f = g + h (найменша вартість)
        openList.sort((a, b) => (a.g + a.h) - (b.g + b.h));
        const current = openList.shift();

        if (current.h === 0) {
            message.textContent = "Шлях знайдено! Виконую...";
            await executePath(current.path);
            finishGame();
            return;
        }

        const emptyIdx = current.state.indexOf(0);
        for (const neighborIdx of getNeighbors(emptyIdx)) {
            let nextState = [...current.state];
            [nextState[emptyIdx], nextState[neighborIdx]] = [nextState[neighborIdx], nextState[emptyIdx]];
            
            const sStr = nextState.toString();
            if (!visited.has(sStr)) {
                visited.add(sStr);
                openList.push({
                    state: nextState,
                    path: [...current.path, neighborIdx],
                    g: current.g + 1,
                    h: getHeuristic(nextState)
                });
            }
        }
        
        // Обмеження пам'яті, щоб браузер не впав при дуже складних розкладах
        if (openList.length > 3000) openList.splice(1500); 
        
        // Маленька пауза для "дихання" браузера під час розрахунків
        if (openList.length % 100 === 0) await new Promise(r => setTimeout(r, 0));
    }
}

async function executePath(path) {
    for (const moveIdx of path) {
        if (!isSolving) break;
        const emptyIdx = tiles.indexOf(0);
        [tiles[emptyIdx], tiles[moveIdx]] = [tiles[moveIdx], tiles[emptyIdx]];
        stepCount++;
        stepDisplay.textContent = stepCount;
        render();
        await new Promise(r => setTimeout(r, 150)); // Швидкість анімації
    }
}

function stopBot() {
    isSolving = false;
    finishGame();
    message.textContent = "Бота зупинено.";
}

function finishGame() {
    isSolving = false;
    solveBtn.disabled = false;
    shuffleBtn.disabled = false;
    stopBtn.disabled = true;
    if (getHeuristic(tiles) === 0) {
        message.textContent = "Пазл зібрано!";
    }
}

function shuffle() {
    if (isSolving) return;
    stepCount = 0;
    stepDisplay.textContent = stepCount;
    for (let i = 0; i < 150; i++) {
        const emptyIdx = tiles.indexOf(0);
        const neighbors = getNeighbors(emptyIdx);
        const rand = neighbors[Math.floor(Math.random() * neighbors.length)];
        [tiles[emptyIdx], tiles[rand]] = [tiles[rand], tiles[emptyIdx]];
    }
    render();
    message.textContent = "Поле перемішано.";
}

// Події
shuffleBtn.onclick = shuffle;
solveBtn.onclick = startBot;
stopBtn.onclick = stopBot;

initGame();
//.       python3 -m http.server 8080
//запуск сервера завдяки пайтон