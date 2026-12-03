const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 5000;
const DATA_FILE = path.join(__dirname, 'data.json');

app.use(cors());
app.use(express.json());

/**
 * Read pantry items from local data.json file.
 * Initializes an empty array file if it does not exist.
 */
function readItems() {
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify([], null, 2), 'utf8');
    return [];
  }
  const raw = fs.readFileSync(DATA_FILE, 'utf8');
  if (!raw.trim()) {
    return [];
  }
  const parsed = JSON.parse(raw);
  return Array.isArray(parsed) ? parsed : [];
}

/**
 * Persist pantry items array to local data.json file.
 */
function writeItems(items) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(items, null, 2) + '\n', 'utf8');
}

/**
 * Validate YYYY-MM-DD date string corresponds to a real calendar date.
 */
function isValidDateString(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.get('/api/items', (_req, res) => {
  try {
    const items = readItems();
    const sorted = [...items].sort((a, b) =>
      String(a.expiryDate).localeCompare(String(b.expiryDate))
    );
    res.json(sorted);
  } catch (err) {
    console.error('Error reading pantry items:', err);
    res.status(500).json({ error: 'Failed to read pantry items' });
  }
});

app.post('/api/items', (req, res) => {
  try {
    const { name, category, quantity, expiryDate } = req.body || {};

    const cleanName = typeof name === 'string' ? name.trim() : '';
    const cleanCategory = typeof category === 'string' ? category.trim() : '';
    const cleanQuantity =
      typeof quantity === 'number'
        ? String(quantity)
        : typeof quantity === 'string'
        ? quantity.trim()
        : '';
    const cleanExpiry = typeof expiryDate === 'string' ? expiryDate.trim() : '';

    if (!cleanName) {
      return res.status(400).json({ error: 'Item name is required.' });
    }
    if (!cleanCategory) {
      return res.status(400).json({ error: 'Category is required.' });
    }
    if (!cleanQuantity) {
      return res.status(400).json({ error: 'Quantity is required.' });
    }
    if (!isValidDateString(cleanExpiry)) {
      return res
        .status(400)
        .json({ error: 'A valid expiryDate in YYYY-MM-DD format is required.' });
    }

    const newItem = {
      id: crypto.randomUUID(),
      name: cleanName,
      category: cleanCategory,
      quantity: cleanQuantity,
      expiryDate: cleanExpiry,
      createdAt: new Date().toISOString(),
    };

    const items = readItems();
    items.push(newItem);
    writeItems(items);

    res.status(201).json(newItem);
  } catch (err) {
    console.error('Error adding pantry item:', err);
    res.status(500).json({ error: 'Failed to add pantry item' });
  }
});

app.delete('/api/items/:id', (req, res) => {
  try {
    const { id } = req.params;
    const items = readItems();
    const index = items.findIndex((item) => item.id === id);

    if (index === -1) {
      return res.status(404).json({ error: 'Item not found.' });
    }

    const [removed] = items.splice(index, 1);
    writeItems(items);

    res.json({ message: 'Item deleted', item: removed });
  } catch (err) {
    console.error('Error deleting pantry item:', err);
    res.status(500).json({ error: 'Failed to delete pantry item' });
  }
});

app.listen(PORT, () => {
  console.log(`ShelfLife API running on http://localhost:${PORT}`);
});
