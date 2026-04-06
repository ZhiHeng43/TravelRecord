const express = require('express');
const multer = require('multer');
const axios = require('axios');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const app = express();







const PORT = process.env.PORT || 3001;

// Start server with error handling
const startServer = (port) => {
  const server = app.listen(port, () => {
    console.log(`Server running on port ${port}`);
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.log(`Port ${port} is already in use. Trying port ${port + 1}...`);
      server.close();
      startServer(port + 1);
    } else {
      console.error('Server error:', err);
    }
  });
};

startServer(3003);

// File upload configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname);
  }
});

const upload = multer({ storage });

// Load photos data
let photos = [];
const photosFile = 'photos.json';

const loadPhotos = () => {
  if (fs.existsSync(photosFile)) {
    const data = fs.readFileSync(photosFile, 'utf8');
    photos = JSON.parse(data);
  }
};

const savePhotos = () => {
  fs.writeFileSync(photosFile, JSON.stringify(photos, null, 2));
};

// Google Vision API configuration
const VISION_API_KEY = process.env.VISION_API_KEY;
const VISION_API_URL = 'https://vision.googleapis.com/v1/images:annotate';

const analyzeImage = async (imagePath) => {
  try {
    const imageContent = fs.readFileSync(imagePath, { encoding: 'base64' });

    const request = {
      requests: [
        {
          image: {
            content: imageContent
          },
          features: [
            { type: 'LABEL_DETECTION', maxResults: 10 },
            { type: 'LANDMARK_DETECTION', maxResults: 5 },
            { type: 'LOGO_DETECTION', maxResults: 5 },
            { type: 'WEB_DETECTION', maxResults: 5 }
          ]
        }
      ]
    };

    const response = await axios.post(
      `${VISION_API_URL}?key=${VISION_API_KEY}`,
      request
    );

    const analysis = response.data.responses[0];
    return analysis;
  } catch (error) {
    console.error('Error analyzing image:', error);
    return null;
  }
};

// API Routes
app.post('/upload', upload.single('photo'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    // Analyze image
    const analysis = await analyzeImage(req.file.path);

    // Create photo entry
    const photo = {
      id: Date.now().toString(),
      filename: req.file.filename,
      uploadTime: new Date().toISOString(),
      exif: {}, // Will be populated later
      analysis: analysis || {},
      userNotes: ''
    };

    photos.push(photo);
    savePhotos();

    res.json({ success: true, photo });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/photos', (req, res) => {
  res.json(photos);
});

app.get('/photo/:id', (req, res) => {
  const photo = photos.find(p => p.id === req.params.id);
  if (!photo) {
    return res.status(404).json({ error: 'Photo not found' });
  }
  res.json(photo);
});

app.put('/photo/:id', (req, res) => {
  const photo = photos.find(p => p.id === req.params.id);
  if (!photo) {
    return res.status(404).json({ error: 'Photo not found' });
  }

  photo.userNotes = req.body.userNotes || photo.userNotes;
  savePhotos();

  res.json({ success: true, photo });
});

// Manual analysis endpoint
app.post('/photo/:id/analyze', async (req, res) => {
  try {
    const photo = photos.find(p => p.id === req.params.id);
    if (!photo) {
      return res.status(404).json({ error: 'Photo not found' });
    }

    // Analyze image
    const analysis = await analyzeImage(path.join('uploads', photo.filename));
    if (analysis) {
      photo.analysis = analysis;
      savePhotos();
      res.json({ success: true, photo });
    } else {
      res.status(500).json({ error: 'Analysis failed' });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Start server
loadPhotos();
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

module.exports = app;