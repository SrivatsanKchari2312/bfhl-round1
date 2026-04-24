const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ── FILL IN YOUR DETAILS ──────────────────────────────────────────────────────
const USER_ID = "SrivatsanK_23122005";          
const EMAIL_ID = "sk6026@srmist.edu.in";           
const COLLEGE_ROLL_NUMBER = "RA2311003012289";        
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Validates a single entry.
 * Returns the trimmed valid edge string, or null if invalid.
 */
function validateEntry(entry) {
  const trimmed = String(entry).trim();
  // Must be exactly X->Y where X, Y are single uppercase A-Z
  if (!/^[A-Z]->[A-Z]$/.test(trimmed)) return null;
  const [parent, child] = trimmed.split('->');
  if (parent === child) return null; // Self-loop → invalid
  return trimmed;
}


 // Core function.

function processData(data) {
  const invalidEntries = [];
  const duplicateEdges = [];
  const seenEdges = new Set();
  const validEdges = [];

  // Step 1: Validate & deduplicate 
  for (const entry of data) {
    const original = String(entry);
    const valid = validateEntry(original);

    if (valid === null) {
      invalidEntries.push(original);
    } else {
      if (seenEdges.has(valid)) {
        if (!duplicateEdges.includes(valid)) {
          duplicateEdges.push(valid);
        }
      } else {
        seenEdges.add(valid);
        validEdges.push(valid);
      }
    }
  }

  // Step 2: Build directed graph
  const childrenMap = {};    
  const parentOf = {};       
  const allNodesOrdered = []; 
  const allNodesSet = new Set();

  function addNode(n) {
    if (!allNodesSet.has(n)) {
      allNodesSet.add(n);
      allNodesOrdered.push(n);
    }
  }

  for (const edge of validEdges) {
    const [parent, child] = edge.split('->');
    addNode(parent);
    addNode(child);

    if (parentOf[child] !== undefined) {

      continue;
    }

    parentOf[child] = parent;
    if (!childrenMap[parent]) childrenMap[parent] = [];
    childrenMap[parent].push(child);
  }

  // Step 3: Find connected components (undirected BFS) 
  const visited = new Set();
  const components = [];

  function bfsComponent(start) {
    const component = [];
    const queue = [start];
    visited.add(start);
    while (queue.length > 0) {
      const node = queue.shift();
      component.push(node);
    
      const neighbors = new Set([
        ...(childrenMap[node] || []),
        ...(parentOf[node] ? [parentOf[node]] : []),
      ]);
      for (const neighbor of neighbors) {
        if (!visited.has(neighbor) && allNodesSet.has(neighbor)) {
          visited.add(neighbor);
          queue.push(neighbor);
        }
      }
    }
    return component;
  }

  for (const node of allNodesOrdered) {
    if (!visited.has(node)) {
      components.push(bfsComponent(node));
    }
  }

  // Step 4: Process each component : detect cycle, build tree, calc depth
  const hierarchies = [];

  for (const component of components) {
    const componentSet = new Set(component);

    const roots = component.filter(n => !parentOf[n] || !componentSet.has(parentOf[n]));

    const root = roots.length > 0
      ? roots.slice().sort()[0]
      : component.slice().sort()[0];

    let cycleFound = false;
    const dfsSeen = new Set();
    const recStack = new Set();

    function detectCycle(node) {
      if (cycleFound) return;
      dfsSeen.add(node);
      recStack.add(node);

      for (const kid of (childrenMap[node] || [])) {
        if (!componentSet.has(kid)) continue;
        if (!dfsSeen.has(kid)) {
          detectCycle(kid);
        } else if (recStack.has(kid)) {
          cycleFound = true;
          return;
        }
      }
      recStack.delete(node);
    }

    for (const node of component) {
      if (!dfsSeen.has(node)) detectCycle(node);
    }

    if (cycleFound) {
      hierarchies.push({ root, tree: {}, has_cycle: true });
    } else {
      function buildTree(node) {
        const kids = childrenMap[node] || [];
        const subtree = {};
        for (const kid of kids) {
          subtree[kid] = buildTree(kid);
        }
        return subtree;
      }

      function calcDepth(node) {
        const kids = childrenMap[node] || [];
        if (kids.length === 0) return 1;
        return 1 + Math.max(...kids.map(calcDepth));
      }

      const tree = { [root]: buildTree(root) };
      const depth = calcDepth(root);

      hierarchies.push({ root, tree, depth });
    }
  }

  // Step 5: Build summary 
  const nonCyclicTrees = hierarchies.filter(h => !h.has_cycle);
  const totalTrees = nonCyclicTrees.length;
  const totalCycles = hierarchies.filter(h => h.has_cycle).length;

  let largestTreeRoot = '';
  if (nonCyclicTrees.length > 0) {
    const sorted = nonCyclicTrees.slice().sort((a, b) =>
      b.depth !== a.depth ? b.depth - a.depth : a.root.localeCompare(b.root)
    );
    largestTreeRoot = sorted[0].root;
  }

  return {
    hierarchies,
    invalid_entries: invalidEntries,
    duplicate_edges: duplicateEdges,
    summary: { total_trees: totalTrees, total_cycles: totalCycles, largest_tree_root: largestTreeRoot },
  };
}

// Route 

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.post('/bfhl', (req, res) => {
  const { data } = req.body;

  if (!Array.isArray(data)) {
    return res.status(400).json({ error: '"data" must be an array of strings.' });
  }

  const result = processData(data);

  return res.status(200).json({
    user_id: USER_ID,
    email_id: EMAIL_ID,
    college_roll_number: COLLEGE_ROLL_NUMBER,
    ...result,
  });
});

//  Start
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 BFHL server running at http://localhost:${PORT}`);
});
