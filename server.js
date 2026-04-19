const express = require('express');
const mongoose = require('mongoose');
const multer = require('multer');
const path = require('path');
const cors = require('cors');
const app = express();

// ================= Middleware =================
// Serve static files (HTML, JS, CSS) from the root and public folder
app.use(express.static(__dirname));  
app.use('/public', express.static(path.join(__dirname, 'public')));
app.use(express.json({ limit: '10mb' }));
app.use(cors());

// ================= Multer Setup =================
const storage = multer.diskStorage({
    destination: './public/uploads/',
    filename: (req, file, cb) => {
        cb(null, Date.now() + '-' + file.originalname);
    }
});
const upload = multer({ storage });

// ================= MongoDB Connection =================
mongoose.connect('mongodb://localhost:27017/garbage_app')
    .then(() => console.log('✅ MongoDB Connected'))
    .catch(err => console.error('❌ MongoDB Connection Error:', err));

// ================= Database Schemas =================
const reportSchema = new mongoose.Schema({
    image: String, 
    location: Object, // Stores { address: "..." }
    status: { type: String, default: 'pending' },
    resolver: { type: String, default: 'Unassigned' }, 
    pointsAwarded: { type: Number, default: 0 }, 
    createdAt: { type: Date, default: Date.now }
});
const Report = mongoose.model('Report', reportSchema);

const rewardSchema = new mongoose.Schema({
    name: String,
    points: Number,
    image: String,
    stock: { type: Number, default: 10 }
});
const Reward = mongoose.model('Reward', rewardSchema);

// ================= Seed Data =================
async function seed() {
    try {
        await Reward.deleteMany({}); 
        await Reward.insertMany([
            { name: 'Gift Voucher', points: 500, image: '/public/images/bag.webp', stock: 10 },
            { name: 'Premium Book', points: 500, image: '/public/images/book.webp', stock: 10 },
            { name: 'Daily Cloth', points: 500, image: '/public/images/cloth.webp', stock: 10 },
            { name: 'Earphones', points: 500, image: '/public/images/earphone.webp', stock: 10 },
            { name: 'Smart Watch', points: 200, image: '/public/images/watch.webp', stock: 15 },
            { name: 'Sports Shoes', points: 1000, image: '/public/images/shoe.webp', stock: 5 }
        ]);
        console.log('✅ Rewards Cleared and Re-seeded');
    } catch (err) {
        console.error('❌ Seeding Error:', err);
    }
}
seed();

// ================= API Routes =================

// 1. Submit a Report
app.post('/api/report', upload.single('image'), async (req, res) => {
    try {
        // Parse location safely
        let locationData = {};
        if (req.body.location) {
            locationData = typeof req.body.location === 'string' 
                ? JSON.parse(req.body.location) 
                : req.body.location;
        }

        const report = new Report({
            image: `/public/uploads/${req.file.filename}`, // Save full relative path
            location: locationData
        });

        await report.save();
        res.json({ success: true, message: "Report saved successfully" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, error: "Failed to save report" });
    }
});

// 2. Get All Reports (Latest first)
app.get('/api/reports', async (req, res) => {
    try {
        const reports = await Report.find().sort({ createdAt: -1 });
        res.json(reports);
    } catch (err) {
        res.status(500).json({ error: "Fetch failed" });
    }
});

// 3. Update Report Status (Mark Cleaned)
app.put('/api/reports/:id', async (req, res) => {
    try {
        const { status, resolver, pointsAwarded } = req.body;
        const updated = await Report.findByIdAndUpdate(
            req.params.id,
            { status, resolver, pointsAwarded },
            { new: true }
        );
        res.json(updated);
    } catch (err) {
        res.status(500).json({ error: "Update failed" });
    }
});

// 4. Delete a Report
app.delete('/api/reports/:id', async (req, res) => {
    try {
        await Report.findByIdAndDelete(req.params.id);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: "Delete failed" });
    }
});

// 5. Get Rewards
app.get('/api/rewards', async (req, res) => {
    try {
        const rewards = await Reward.find();
        res.json(rewards);
    } catch (err) {
        res.status(500).json({ error: "Fetch rewards failed" });
    }
});

// ================= Start Server =================
const PORT = 5000;
app.listen(PORT, () => {
    console.log(`🚀 Server running at http://localhost:${PORT}`);
});