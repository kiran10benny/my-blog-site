const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const multer = require('multer');

const app = express();
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log("Server running on port " + PORT);
});

// Middleware
app.use(cors());
app.use(express.json());

// Serve static files from the uploads directory
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Configure Multer for file uploads
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, path.join(__dirname, 'uploads/'));
    },
    filename: function (req, file, cb) {
        // Create unique filename preserving extension
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
});
const upload = multer({ storage: storage });

// Database Setup
const dbPath = path.resolve(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error opening database', err.message);
    } else {
        console.log('Connected to the SQLite database.');

        // Ensure posts table exists
        db.run(`CREATE TABLE IF NOT EXISTS posts (
            id TEXT PRIMARY KEY,
            slug TEXT,
            title TEXT,
            date TEXT,
            excerpt TEXT,
            content TEXT,
            imageUrl TEXT
        )`, (err) => {
            if (err) {
                console.error("Error creating posts table:", err.message);
            } else {
                console.log("Posts table initialized.");
            }
        });

        // Ensure subscribers table exists
        db.run(`CREATE TABLE IF NOT EXISTS subscribers (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT UNIQUE NOT NULL,
            subscribed_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`, (err) => {
            if (err) {
                console.error("Error creating subscribers table:", err.message);
            } else {
                console.log("Subscribers table initialized.");
            }
        });

        // Ensure messages table exists
        db.run(`CREATE TABLE IF NOT EXISTS messages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            first_name TEXT NOT NULL,
            last_name TEXT NOT NULL,
            email TEXT NOT NULL,
            message TEXT,
            sent_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`, (err) => {
            if (err) {
                console.error("Error creating messages table:", err.message);
            } else {
                console.log("Messages table initialized.");
            }
        });

        // Ensure pick_of_month table exists
        db.run(`CREATE TABLE IF NOT EXISTS pick_of_month (
            id INTEGER PRIMARY KEY,
            title TEXT NOT NULL,
            author TEXT NOT NULL,
            description TEXT NOT NULL,
            imageUrl TEXT
        )`, (err) => {
            if (err) {
                console.error("Error creating pick_of_month table:", err.message);
            } else {
                console.log("Pick of the Month table initialized.");
                db.run(`INSERT OR IGNORE INTO pick_of_month (id, title, author, description, imageUrl) 
                        VALUES (1, 'The Real Story', 'Sarah Williams', 'This is the space to describe the product. Write a short overview that includes important features, pricing and other relevant info for a potential buyer.', null)`);
            }
        });
    }
});

// --- API Endpoints ---

// Get all posts
app.get('/api/posts', (req, res) => {
    db.all("SELECT * FROM posts ORDER BY rowid DESC", [], (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(rows);
    });
});

// Single Image Upload Endpoint for Rich Text Editor
app.post('/api/upload-image', upload.single('image'), (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: "No image file provided" });
    }
    const imageUrl = `http://localhost:${PORT}/uploads/${req.file.filename}`;
    res.status(200).json({ url: imageUrl });
});

// Newsletter Subscription Endpoint
app.post('/api/subscribe', (req, res) => {
    const { email } = req.body;

    if (!email) {
        return res.status(400).json({ error: 'Email is required' });
    }

    db.run(`INSERT INTO subscribers (email) VALUES (?)`, [email], function (err) {
        if (err) {
            if (err.message.includes('UNIQUE constraint failed')) {
                return res.status(409).json({ error: 'Email already subscribed' });
            }
            return res.status(500).json({ error: 'Failed to subscribe' });
        }
        res.status(201).json({ message: 'Successfully subscribed!', id: this.lastID });
    });
});

// Get all subscribers
app.get('/api/subscribe', (req, res) => {
    db.all("SELECT * FROM subscribers ORDER BY id DESC", [], (err, rows) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json(rows);
    });
});

// Contact Form Endpoint
app.post('/api/contact', (req, res) => {
    const { firstName, lastName, email, message } = req.body;

    if (!firstName || !lastName || !email) {
        return res.status(400).json({ error: 'First name, last name, and email are required' });
    }

    db.run(
        `INSERT INTO messages (first_name, last_name, email, message) VALUES (?, ?, ?, ?)`,
        [firstName, lastName, email, message],
        function (err) {
            if (err) {
                return res.status(500).json({ error: 'Failed to send message' });
            }
            res.status(201).json({ message: 'Message sent successfully!', id: this.lastID });
        }
    );
});

// Get all contact messages
app.get('/api/contact', (req, res) => {
    db.all("SELECT * FROM messages ORDER BY id DESC", [], (err, rows) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json(rows);
    });
});

// Get Pick of the Month
app.get('/api/pick', (req, res) => {
    db.get("SELECT * FROM pick_of_month WHERE id = 1", [], (err, row) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json(row || {});
    });
});

// Update Pick of the Month
app.post('/api/pick', upload.single('bookImage'), (req, res) => {
    const { title, author, description } = req.body;
    let imageUrl = req.file ? `http://localhost:${PORT}/uploads/${req.file.filename}` : null;

    if (!title || !author || !description) {
        return res.status(400).json({ error: 'Title, author, and description are required' });
    }

    // If no new image is provided, keep the existing one
    if (!imageUrl) {
        db.get("SELECT imageUrl FROM pick_of_month WHERE id = 1", [], (err, row) => {
            if (err) {
                return res.status(500).json({ error: 'Database error' });
            }
            if (row && row.imageUrl) {
                imageUrl = row.imageUrl;
            }
            executeUpdate();
        });
    } else {
        executeUpdate();
    }

    function executeUpdate() {
        db.run(
            `INSERT OR REPLACE INTO pick_of_month (id, title, author, description, imageUrl) VALUES (1, ?, ?, ?, ?)`,
            [title, author, description, imageUrl],
            function (err) {
                if (err) {
                    return res.status(500).json({ error: 'Failed to update Pick of the Month' });
                }
                res.status(200).json({ message: 'Pick of the Month updated successfully!', imageUrl });
            }
        );
    }
});

// Get all posts
app.get('/api/posts', (req, res) => {
    db.all("SELECT * FROM posts ORDER BY rowid DESC", [], (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(rows);
    });
});

// Create a new post
app.post('/api/posts', upload.single('coverImage'), (req, res) => {
    const { id, slug, title, date, excerpt, content } = req.body;

    // Determine image URL
    // If a file was uploaded, use its path relative to the domain (e.g., /uploads/filename.jpg)
    // If not, we can provide a null or default image path if needed, we'll keep it null for now.
    const imageUrl = req.file ? `http://localhost:${PORT}/uploads/${req.file.filename}` : null;

    if (!id || !title) {
        return res.status(400).json({ error: "Missing required fields" });
    }

    const query = `INSERT INTO posts (id, slug, title, date, excerpt, content, imageUrl) VALUES (?, ?, ?, ?, ?, ?, ?)`;
    db.run(query, [id, slug, title, date, excerpt, content, imageUrl], function (err) {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.status(201).json({
            message: "Post created successfully",
            post: { id, slug, title, date, excerpt, content, imageUrl }
        });
    });
});

// Delete a post
app.delete('/api/posts/:id', (req, res) => {
    const id = req.params.id;

    db.run("DELETE FROM posts WHERE id = ?", id, function (err) {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        if (this.changes === 0) {
            res.status(404).json({ error: "Post not found" });
            return;
        }
        res.json({ message: "Post deleted successfully", id: id });
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
