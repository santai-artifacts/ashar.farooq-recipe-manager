const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'recipes.json');

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// --- Simple JSON-file persistence (no DB in this runtime) ---
function loadRecipes() {
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch {
    return null;
  }
}

function saveRecipes(recipes) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(recipes, null, 2));
}

// Seed with a couple of real recipes on first run so the gallery isn't empty
const SEED = [
  {
    id: 'seed-1',
    title: 'Garlic Butter Weeknight Pasta',
    author: 'Mara',
    description: 'A 20-minute pantry pasta that tastes like you tried much harder than you did.',
    image: 'https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&w=1200&q=80',
    time: 20,
    servings: 2,
    ingredients: [
      '200g spaghetti',
      '4 tbsp butter',
      '4 cloves garlic, thinly sliced',
      '1/2 tsp chili flakes',
      'Handful of parsley, chopped',
      '50g parmesan, grated',
      'Salt & black pepper'
    ],
    steps: [
      'Boil the spaghetti in well-salted water until al dente. Reserve a cup of pasta water.',
      'Melt butter over medium heat, add garlic and chili flakes, cook until fragrant and just golden.',
      'Toss the drained pasta into the pan with a splash of pasta water and the parmesan.',
      'Stir until glossy, finish with parsley, and season to taste.'
    ],
    createdAt: '2026-06-28T10:00:00.000Z'
  },
  {
    id: 'seed-2',
    title: 'Smoky Black Bean Tacos',
    author: 'Diego',
    description: 'Crispy-edged black beans with charred corn — vegetarian, but nobody will complain.',
    image: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=1200&q=80',
    time: 25,
    servings: 4,
    ingredients: [
      '2 cans black beans, drained',
      '1 tsp smoked paprika',
      '1 tsp cumin',
      '1 cup corn kernels',
      '8 corn tortillas',
      '1 avocado, sliced',
      'Lime wedges & cilantro'
    ],
    steps: [
      'Sauté beans with paprika and cumin until the edges crisp, mashing some for texture.',
      'Char the corn in a dry hot pan until spotty and sweet.',
      'Warm the tortillas over an open flame or in a dry skillet.',
      'Build tacos with beans, corn, avocado, cilantro, and a big squeeze of lime.'
    ],
    createdAt: '2026-07-01T18:30:00.000Z'
  }
];

let recipes = loadRecipes();
if (!recipes) {
  recipes = SEED;
  saveRecipes(recipes);
}

// --- API ---
app.get('/api/recipes', (req, res) => {
  // Newest first
  const sorted = [...recipes].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json(sorted);
});

app.get('/api/recipes/:id', (req, res) => {
  const recipe = recipes.find(r => r.id === req.params.id);
  if (!recipe) return res.status(404).json({ error: 'Recipe not found' });
  res.json(recipe);
});

app.post('/api/recipes', (req, res) => {
  const b = req.body || {};
  const title = (b.title || '').trim();
  const author = (b.author || '').trim();

  if (!title) return res.status(400).json({ error: 'A recipe title is required.' });
  if (!author) return res.status(400).json({ error: 'Please add your name as the author.' });

  const cleanList = (val) => {
    if (Array.isArray(val)) return val.map(s => String(s).trim()).filter(Boolean);
    return String(val || '')
      .split('\n')
      .map(s => s.trim())
      .filter(Boolean);
  };

  const ingredients = cleanList(b.ingredients);
  const steps = cleanList(b.steps);

  if (ingredients.length === 0) return res.status(400).json({ error: 'Add at least one ingredient.' });
  if (steps.length === 0) return res.status(400).json({ error: 'Add at least one step.' });

  const recipe = {
    id: 'r-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
    title,
    author,
    description: (b.description || '').trim(),
    image: (b.image || '').trim(),
    time: Number(b.time) > 0 ? Number(b.time) : null,
    servings: Number(b.servings) > 0 ? Number(b.servings) : null,
    ingredients,
    steps,
    createdAt: new Date().toISOString()
  };

  recipes.push(recipe);
  saveRecipes(recipes);
  res.status(201).json(recipe);
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Recipe showcase running on http://0.0.0.0:${PORT}`);
});
