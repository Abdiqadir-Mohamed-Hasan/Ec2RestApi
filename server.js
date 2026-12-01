const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// In-memory sample data
let items = [
  { id: 1, name: "First Item", description: "Sample item hosted on AWS EC2" },
  { id: 2, name: "Second Item", description: "Another sample item" }
];
let nextId = 3;

// API info endpoint (root "/" serves public/index.html)
app.get("/api", (req, res) => {
  res.json({
    message: "REST API is running on AWS EC2!",
    endpoints: {
      health: "GET /health",
      listItems: "GET /api/items",
      getItem: "GET /api/items/:id",
      createItem: "POST /api/items",
      updateItem: "PUT /api/items/:id",
      deleteItem: "DELETE /api/items/:id"
    }
  });
});

// Health check
app.get("/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// GET all items
app.get("/api/items", (req, res) => {
  res.json(items);
});

// GET single item
app.get("/api/items/:id", (req, res) => {
  const item = items.find((i) => i.id === Number(req.params.id));
  if (!item) return res.status(404).json({ error: "Item not found" });
  res.json(item);
});

// POST create item
app.post("/api/items", (req, res) => {
  const { name, description = "" } = req.body;
  if (!name) return res.status(400).json({ error: "name is required" });

  const newItem = { id: nextId++, name, description };
  items.push(newItem);
  res.status(201).json(newItem);
});

// PUT update item
app.put("/api/items/:id", (req, res) => {
  const item = items.find((i) => i.id === Number(req.params.id));
  if (!item) return res.status(404).json({ error: "Item not found" });

  if (req.body.name !== undefined) item.name = req.body.name;
  if (req.body.description !== undefined) item.description = req.body.description;
  res.json(item);
});

// DELETE item
app.delete("/api/items/:id", (req, res) => {
  const index = items.findIndex((i) => i.id === Number(req.params.id));
  if (index === -1) return res.status(404).json({ error: "Item not found" });

  const [deleted] = items.splice(index, 1);
  res.json({ deleted });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on http://0.0.0.0:${PORT}`);
});
