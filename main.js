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
  serviceChargeMode: 'divide', // 'divide' | 'fixed'
  meterType: 'postpaid',       // 'postpaid' | 'prepaid'
  rooms: [
    {
      id: 'room-1',
      name: 'Room 1',
      members: [
        { name: 'Sikto', rent: 4125, khalaBill: 800, wifi: 150, serviceCharge: 0 },
        { name: 'Bikash', rent: 4125, khalaBill: 800, wifi: 150, serviceCharge: 0 },
      ]
    },
    {
      id: 'room-2',
      name: 'Room 2',
      members: [
        { name: 'Sajal', rent: 3625, khalaBill: 800, wifi: 150, serviceCharge: 0 },
        { name: 'Redip', rent: 3625, khalaBill: 800, wifi: 150, serviceCharge: 0 },
      ]
    },
    {
      id: 'room-3',
      name: 'Room 3',
      members: [
        { name: 'Shanto', rent: 3500, khalaBill: 800, wifi: 150, serviceCharge: 0 },
        { name: 'Soham', rent: 3500, khalaBill: 800, wifi: 150, serviceCharge: 0 },
      ]
    },
    {
      id: 'room-4',
      name: 'Room 4',
      members: [
        { name: 'Proshanta', rent: 2500, khalaBill: 800, wifi: 150, serviceCharge: 0 },
      ]
    }
  ]
};

/**
 * Normalize legacy room-level config into per-member profile objects.
 */
function normalizeConfig(cfg) {
  if (!cfg || !Array.isArray(cfg.rooms)) return DEFAULT_CONFIG;
  return {
    serviceChargeMode: cfg.serviceChargeMode === 'fixed' ? 'fixed' : 'divide',
    meterType: cfg.meterType === 'prepaid' ? 'prepaid' : 'postpaid',
    rooms: cfg.rooms.map(room => ({
      id: room.id,
      name: room.name,
      members: (room.members || []).map(m => {
        if (typeof m === 'string') {
          return {
            name: m,
            rent: Number(room.roomRent) || 0,
            khalaBill: room.khalaBill != null ? Number(room.khalaBill) : 800,
            wifi: room.wifi != null ? Number(room.wifi) : 150,
            serviceCharge: 0,
          };
        }
        return {
          name: m.name || '',
          rent: Number(m.rent) || 0,
          khalaBill: m.khalaBill != null ? Number(m.khalaBill) : 800,
          wifi: m.wifi != null ? Number(m.wifi) : 150,
          serviceCharge: Number(m.serviceCharge) || 0,
        };
      }),
    })),
  };
}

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
    ...(process.platform === 'darwin' ? {
      titleBarStyle: 'hiddenInset',
      trafficLightPosition: { x: 20, y: 20 },
    } : {}),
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
      const parsed = JSON.parse(fs.readFileSync(configPath, 'utf8'));
      const normalized = normalizeConfig(parsed);
      // Persist migrated format if it was legacy
      if (parsed.rooms?.[0]?.members?.some(m => typeof m === 'string')) {
        fs.writeFileSync(configPath, JSON.stringify(normalized, null, 2), 'utf8');
      }
      return normalized;
    } catch (e) {
      console.error('Config read error:', e);
    }
  }
  // Write and return default config
  fs.writeFileSync(configPath, JSON.stringify(DEFAULT_CONFIG, null, 2), 'utf8');
  return DEFAULT_CONFIG;
});

// Save room configuration
ipcMain.handle('save-config', (_, newConfig) => {
  const configPath = path.join(DATA_DIR, 'config.json');
  try {
    const normalized = normalizeConfig(newConfig);
    fs.writeFileSync(configPath, JSON.stringify(normalized, null, 2), 'utf8');
    return true;
  } catch (e) {
    console.error('Config write error:', e);
    return false;
  }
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
