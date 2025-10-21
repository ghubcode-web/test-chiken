const express = require('express');
const app = express();
const path = require('path');
const fs = require('fs');

const DB_FILE = path.join(__dirname, 'db.json');

app.use(express.json());

function loadDB(){
  try{
    if(!fs.existsSync(DB_FILE)) return { users: {}, visits: [] };
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    return JSON.parse(raw || '{}');
  }catch(e){
    console.warn('loadDB error', e);
    return { users: {}, visits: [] };
  }
}

function saveDB(db){
  try{
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf8');
  }catch(e){
    console.warn('saveDB error', e);
  }
}

let db = loadDB();

app.post('/profile', (req, res) => {
  const { telegramId, first_name, last_name, username, language_code, initData, initDataUnsafe, startParam } = req.body;
  if(!telegramId) return res.status(400).json({ok:false, reason:'no-id'});
  const now = Date.now();
  if(!db.users) db.users = {};
  const u = db.users[telegramId] || { telegramId, coins:0 };
  u.first_name = first_name || u.first_name || '';
  u.last_name = last_name || u.last_name || '';
  u.username = username || u.username || '';
  u.language_code = language_code || u.language_code || '';
  u.initData = initData ? String(initData) : (u.initData || '');
  u.initDataUnsafe = initDataUnsafe ? initDataUnsafe : (u.initDataUnsafe || {});
  u.startParam = startParam || u.startParam || '';
  u.lastSeen = now;
  db.users[telegramId] = u;
  if(startParam){
    if(!db.visits) db.visits = [];
    db.visits.push({ telegramId, startParam, ts: now });
  }
  saveDB(db);
  res.json({ok:true});
});

app.post('/sync', (req, res) => {
  const { telegramId, coins } = req.body;
  if(!telegramId) return res.status(400).json({ok:false, reason:'no-id'});
  if(!db.users) db.users = {};
  const u = db.users[telegramId] || { telegramId, coins: 0 };
  u.coins = (u.coins || 0) + (coins || 0);
  u.lastSeen = Date.now();
  db.users[telegramId] = u;
  saveDB(db);
  res.json({ok:true, coins: u.coins});
});

app.use(express.static(path.join(__dirname)));

const port = process.env.PORT || 3000;
app.listen(port, () => console.log('Server running on', port));

