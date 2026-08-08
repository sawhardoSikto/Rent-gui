const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow;
const DATA_DIR = path.join(app.getPath('userData'), 'rent-data');

function ensureDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

/* ─────────────────────────────────────
   Default Room Configuration
   Edit these values to change rooms
   ───────────────────────────────────── */
const DEFAULT_CONFIG = {
  baseRent: 25000,
  serviceChargeDivisor: 7,
  rooms: [
    {
      id: 'room-1',
      name: 'Room 1',
      roomRent: 4125,   // 3875 + 250
      khalaBill: 800,
      wifi: 150,
      members: ['Sikto', 'Bikash']
    },
    {
      id: 'room-2',
      name: 'Room 2',
      roomRent: 3625,   // 3375 + 250
      khalaBill: 800,
      wifi: 150,
      members: ['Sajal', 'Redip']
    },
    {
      id: 'room-3',
      name: 'Room 3',
      roomRent: 3500,   // 3250 + 250
      khalaBill: 800,
      wifi: 150,
      members: ['Shanto', 'Soham']
    },
    {
      id: 'room-4',
      name: 'Room 4',
      roomRent: 2500,
      khalaBill: 800,
      wifi: 150,
      members: ['Proshanta']
    }
  ]
};

/* ─────────────────────────────────────
   Window Creation
   ───────────────────────────────────── */
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 960,
    minHeight: 680,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
    titleBarStyle: 'hiddenInset',
    trafficLightPosition: { x: 20, y: 20 },
    backgroundColor: '#FBF8F3',
    show: false,
  });

  mainWindow.loadFile(path.join(__dirname, 'src', 'index.html'));
  mainWindow.once('ready-to-show', () => mainWindow.show());
}

app.whenReady().then(() => {
  ensureDir(DATA_DIR);
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

/* ─────────────────────────────────────
   IPC Handlers — File System Database
   ───────────────────────────────────── */

// Get room configuration
ipcMain.handle('get-config', () => {
  const configPath = path.join(DATA_DIR, 'config.json');
  if (fs.existsSync(configPath)) {
    try {
      return JSON.parse(fs.readFileSync(configPath, 'utf8'));
    } catch (e) {
      console.error('Config read error:', e);
    }
  }
  // Write and return default config
  fs.writeFileSync(configPath, JSON.stringify(DEFAULT_CONFIG, null, 2), 'utf8');
  return DEFAULT_CONFIG;
});

// Get data for a specific month (e.g., "2026-07")
ipcMain.handle('get-month-data', (_, month) => {
  const filePath = path.join(DATA_DIR, `${month}.json`);
  if (fs.existsSync(filePath)) {
    try {
      return JSON.parse(fs.readFileSync(filePath, 'utf8'));
    } catch (e) {
      console.error('Month data read error:', e);
    }
  }
  return null;
});

// Save data for a specific month
ipcMain.handle('save-month-data', (_, month, data) => {
  const filePath = path.join(DATA_DIR, `${month}.json`);
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
    return true;
  } catch (e) {
    console.error('Month data write error:', e);
    return false;
  }
});

// Get all months that have data (for history)
ipcMain.handle('get-all-months', () => {
  ensureDir(DATA_DIR);
  try {
    const files = fs.readdirSync(DATA_DIR);
    return files
      .filter(f => /^\d{4}-\d{2}\.json$/.test(f))
      .map(f => f.replace('.json', ''))
      .sort()
      .reverse();
  } catch (e) {
    console.error('List months error:', e);
    return [];
  }
});

// Get data directory path (for user reference)
ipcMain.handle('get-data-path', () => {
  return DATA_DIR;
});

// Delete a specific month's data file
ipcMain.handle('delete-month-data', (_, month) => {
  const filePath = path.join(DATA_DIR, `${month}.json`);
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      return true;
    }
    return false;
  } catch (e) {
    console.error('Month data delete error:', e);
    return false;
  }
});
