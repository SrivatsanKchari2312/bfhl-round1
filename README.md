# BFHL Full Stack Round 1 — Node Hierarchy Processor

A REST API + frontend that accepts node edge arrays, builds tree hierarchies, detects cycles, and returns structured insights.

## Quick Start

```bash
npm install
npm start       # production
npm run dev     # with nodemon hot-reload
```

Visit `http://localhost:3000` for the frontend.
API endpoint: `POST http://localhost:3000/bfhl`


## Deploying to Vercel 

```bash
npm install -g vercel
vercel deploy
```

> **Note for Vercel**: The `vercel.json` is included. It routes all requests through `server.js`.

---

## API Reference

**POST /bfhl**

```json
// Request
{ "data": ["A->B", "A->C", "B->D", "X->Y", "Y->Z", "Z->X"] }

// Response
{
  "user_id": "johndoe_17091999",
  "email_id": "john.doe@college.edu",
  "college_roll_number": "21CS1001",
  "hierarchies": [
    { "root": "A", "tree": { "A": { "B": {}, "C": {} } }, "depth": 2 },
    { "root": "X", "tree": {}, "has_cycle": true }
  ],
  "invalid_entries": [],
  "duplicate_edges": [],
  "summary": { "total_trees": 1, "total_cycles": 1, "largest_tree_root": "A" }
}
```

## Validation Rules

| Input      | Status  | Reason                      |
|------------|---------|-----------------------------|
| `"A->B"`   | ✅ Valid |                              |
| `" A->B "` | ✅ Valid | Whitespace trimmed first     |
| `"hello"`  | ❌       | Not a node format            |
| `"1->2"`   | ❌       | Not uppercase letters        |
| `"AB->C"`  | ❌       | Multi-character parent       |
| `"A->A"`   | ❌       | Self-loop                    |
| `"A->"`    | ❌       | Missing child node           |
