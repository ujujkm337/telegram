const express = require('express');
const cors = require('cors');
const bodyParser = require = require('body-parser');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors()); // Разрешаем запросы с других доменов (с вашего HTML)
app.use(bodyParser.json());

// --- БАЗА ДАННЫХ (В ПАМЯТИ) ---
// Внимание: При перезапуске сервера Render данные исчезнут.
const users = [
    { username: 'Admin', password: '123', bio: 'Главный администратор чата.', lastOnline: new Date().toISOString() },
    { username: 'TestUser', password: '123', bio: 'Тестовый пользователь для демонстрации.', lastOnline: new Date().toISOString() }
];     // { username, password, bio, lastOnline }
const messages = [
    { id: 1, username: 'Admin', text: 'Добро пожаловать в общий чат! Это тестовое сообщение от сервера.', timestamp: new Date().toISOString(), type: 'text' }
];  // { id, username, text, timestamp, type: 'text' | 'image' | 'file' }
let msgIdCounter = 2; // Счетчик начинается после первого тестового сообщения

// --- ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ ---

// Простое представление пользователя для ответа
const getUserData = (user) => ({
    username: user.username,
    bio: user.bio,
    lastOnline: user.lastOnline
});

// --- РОУТЫ ---

// 1. Регистрация
app.post('/register', (req, res) => {
    const { username, password } = req.body;
    
    if (!username || !password) {
        return res.status(400).json({ message: 'Нужен логин и пароль' });
    }
    
    const exists = users.find(u => u.username === username);
    if (exists) {
        return res.status(400).json({ message: 'Пользователь уже существует' });
    }

    const newUser = { 
        username, 
        password, 
        bio: `Привет! Я новый пользователь ${username}.`, 
        lastOnline: new Date().toISOString()
    };
    users.push(newUser);
    console.log(`[AUTH] Новый пользователь: ${username}`);
    
    res.status(201).json({ 
        message: 'Успешно', 
        username, 
        token: 'fake-jwt-token-' + Date.now() 
    });
});

// 2. Вход (Обновляем статус online)
app.post('/login', (req, res) => {
    const { username, password } = req.body;
    
    const user = users.find(u => u.username === username && u.password === password);
    
    if (!user) {
        return res.status(401).json({ message: 'Неверный логин или пароль' });
    }
    
    // Обновляем статус online
    user.lastOnline = new Date().toISOString();
    
    console.log(`[AUTH] Вход: ${username}`);
    res.json({ 
        message: 'Вход выполнен', 
        username, 
        token: 'fake-jwt-token-' + Date.now() 
    });
});

// 3. Получить сообщения (Long Polling имитация)
app.get('/messages', (req, res) => {
    const sinceId = parseInt(req.query.since) || 0;
    
    // Отдаем только новые сообщения
    const newMessages = messages.filter(m => m.id > sinceId);
    
    res.json({ 
        messages: newMessages,
        totalUsers: users.length 
    });
});

// 4. Отправить сообщение (Поддержка text и image/file)
app.post('/messages', (req, res) => {
    const { username, text, type = 'text' } = req.body;
    
    if (!text || (type !== 'text' && type !== 'image' && type !== 'file')) {
        return res.status(400).json({ message: 'Неверный формат сообщения' });
    }

    const msg = {
        id: msgIdCounter++,
        username: username || 'Аноним',
        text,
        timestamp: new Date().toISOString(),
        type // 'text', 'image' или 'file'
    };
    
    messages.push(msg);
    
    // Храним только последние 100 сообщений
    if (messages.length > 100) messages.shift();
    
    res.status(201).json(msg);
});

// 5. Поиск пользователей по имени
app.get('/users', (req, res) => {
    const query = req.query.q ? req.query.q.toLowerCase() : '';
    
    // Ищем пользователей, чье имя содержит поисковый запрос
    const foundUsers = users
        .filter(u => u.username.toLowerCase().includes(query))
        .map(getUserData); // Отдаем только безопасные данные

    res.json({ users: foundUsers });
});

// 6. Получить профиль пользователя
app.get('/profile/:username', (req, res) => {
    const username = req.params.username;
    const user = users.find(u => u.username === username);

    if (!user) {
        return res.status(404).json({ message: 'Пользователь не найден' });
    }

    res.json({ user: getUserData(user) });
});

// 7. Тестовый роут
app.get('/', (req, res) => {
    res.send('Telegram Clone Backend is Running!');
});

app.listen(PORT, () => {
    console.log(`Сервер запущен на порту ${PORT}`);
});