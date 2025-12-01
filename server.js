const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors()); // Разрешаем запросы с других доменов (с вашего HTML)
app.use(bodyParser.json());

// --- БАЗА ДАННЫХ (В ПАМЯТИ) ---
// Внимание: При перезапуске сервера Render (бесплатный тариф засыпает), данные исчезнут.
// Для постоянного хранения нужно подключить MongoDB или PostgreSQL.
const users = [];     // { username, password }
const messages = [];  // { id, username, text, timestamp }
let msgIdCounter = 1;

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

    users.push({ username, password });
    console.log(`[AUTH] Новый пользователь: ${username}`);
    
    res.status(201).json({ 
        message: 'Успешно', 
        username, 
        token: 'fake-jwt-token-' + Date.now() 
    });
});

// 2. Вход
app.post('/login', (req, res) => {
    const { username, password } = req.body;
    
    const user = users.find(u => u.username === username && u.password === password);
    
    if (!user) {
        return res.status(401).json({ message: 'Неверный логин или пароль' });
    }
    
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

// 4. Отправить сообщение
app.post('/messages', (req, res) => {
    const { username, text } = req.body;
    
    if (!text) return res.status(400).json({ message: 'Пустое сообщение' });

    const msg = {
        id: msgIdCounter++,
        username: username || 'Аноним',
        text,
        timestamp: new Date()
    };
    
    messages.push(msg);
    
    // Храним только последние 100 сообщений, чтобы память не переполнилась
    if (messages.length > 100) messages.shift();
    
    res.status(201).json(msg);
});

// 5. Тестовый роут
app.get('/', (req, res) => {
    res.send('Telegram Clone Backend is Running!');
});

app.listen(PORT, () => {
    console.log(`Сервер запущен на порту ${PORT}`);
});