const express = require('express');
const axios = require('axios');
const multer = require('multer');
const FormData = require('form-data');
const path = require('path');

const app = express();
const upload = multer({ storage: multer.memoryStorage() });

const PORT = process.env.PORT || 3000;
const API_URL = process.env.API_URL || 'http://localhost:5000';
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.urlencoded({ extended: true }));

/**
 * Convenience helper to fetch the gallery metadata 
 */
async function fetchPageData() {
  const imagesPromise = axios
    .get(`${API_URL}/images`)
    .then((res) => {
      if (!Array.isArray(res.data)) {
        return [];
      }
      return res.data.map((img) => {
        const safePath =
          img && typeof img.path === 'string' && img.path.startsWith('/uploads/')
            ? img.path
            : `/uploads/${img.filename}`;
        return {
          filename: img.filename,
          path: safePath,
          proxyUrl: `/proxy${safePath}`,
        };
      });
    })
    .catch(() => []);

  const images = await imagesPromise;

  return { images };
}

app.get('/', async (req, res) => {
  try {
    const data = await fetchPageData();
    res.render('index', {
      images: data.images,
      error: null,
    });
  } catch (err) {
    console.error('Failed to fetch page data:', err.message);
    res.status(500).render('index', {
      images: [],
      error: 'Unable to load page data. Please try again later.',
    });
    return;
  }
});

app.post('/upload', upload.single('image'), async (req, res) => {
  if (!req.file) {
    const data = await fetchPageData();
    return res.status(400).render('index', {
      images: data.images,
      error: 'No file provided.',
    });
  }

  const form = new FormData();
  form.append('image', req.file.buffer, req.file.originalname);

  try {
    await axios.post(`${API_URL}/upload`, form, {
      headers: form.getHeaders(),
      maxContentLength: Infinity,
      maxBodyLength: Infinity,
    });
    res.redirect('/');
  } catch (err) {
    console.error('Upload failed:', err.message);
    const data = await fetchPageData();
    res.status(500).render('index', {
      images: data.images,
      error: 'Image upload failed.',
    });
  }
});

/**
 * Proxy route so the browser can fetch image content even though the image-api
 * service is only exposed inside the cluster.
 */
app.get('/proxy/uploads/:filename', async (req, res) => {
  const filename = req.params.filename;
  try {
    const response = await axios.get(`${API_URL}/uploads/${filename}`, {
      responseType: 'stream',
    });
    res.setHeader('Content-Type', response.headers['content-type'] || 'image/jpeg');
    response.data.pipe(res);
  } catch (err) {
    console.error('Proxy fetch failed:', err.message);
    res.status(404).send('Image not found');
  }
});

app.get('/healthz', (req, res) => {
  res.json({ status: 'ok' });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`web-ui listening on port ${PORT}`);
  });
}

module.exports = { app, fetchPageData };
