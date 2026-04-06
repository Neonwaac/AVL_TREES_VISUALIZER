import { useEffect, useMemo, useState } from 'react';

const PYTHON_AVL_CODE_TEXT = `class TreeNode:
    def __init__(self, data):
        self.data = data
        self.left = None
        self.right = None
        self.height = 1

def getHeight(node):
    if not node:
        return 0
    return node.height

def getBalance(node):
    if not node:
        return 0
    return getHeight(node.left) - getHeight(node.right)

def rightRotate(y):
    print('Rotate right on node',y.data)
    x = y.left
    T2 = x.right
    x.right = y
    y.left = T2
    y.height = 1 + max(getHeight(y.left), getHeight(y.right))
    x.height = 1 + max(getHeight(x.left), getHeight(x.right))
    return x

def leftRotate(x):
    print('Rotate left on node',x.data)
    y = x.right
    T2 = y.left
    y.left = x
    x.right = T2
    x.height = 1 + max(getHeight(x.left), getHeight(x.right))
    y.height = 1 + max(getHeight(y.left), getHeight(y.right))
    return y

def insert(node, data):
    if not node:
        return TreeNode(data)

    if data < node.data:
        node.left = insert(node.left, data)
    elif data > node.data:
        node.right = insert(node.right, data)

    # Update the balance factor and balance the tree
    node.height = 1 + max(getHeight(node.left), getHeight(node.right))
    balance = getBalance(node)

    # Balancing the tree
    # Left Left
    if balance > 1 and getBalance(node.left) >= 0:
        return rightRotate(node)

    # Left Right
    if balance > 1 and getBalance(node.left) < 0:
        node.left = leftRotate(node.left)
        return rightRotate(node)

    # Right Right
    if balance < -1 and getBalance(node.right) <= 0:
        return leftRotate(node)

    # Right Left
    if balance < -1 and getBalance(node.right) > 0:
        node.right = rightRotate(node.right)
        return leftRotate(node)

    return node

def inOrderTraversal(node):
    if node is None:
        return
    inOrderTraversal(node.left)
    print(node.data, end=", ")
    inOrderTraversal(node.right)`;

const PYTHON_AVL_CODE = PYTHON_AVL_CODE_TEXT.split('\n');

const CODE_LINES = {
  INSERT_DEF: 38,
  EMPTY_CHECK: 39,
  RETURN_NEW_NODE: 40,
  COMPARE_LEFT: 42,
  INSERT_LEFT: 43,
  COMPARE_RIGHT: 44,
  INSERT_RIGHT: 45,
  UPDATE_HEIGHT: 48,
  CALC_BALANCE: 49,
  CASE_LL_IF: 53,
  CASE_LL_RETURN: 54,
  CASE_LR_IF: 57,
  CASE_LR_LEFT_ROTATE: 58,
  CASE_LR_RIGHT_ROTATE: 59,
  CASE_RR_IF: 62,
  CASE_RR_RETURN: 63,
  CASE_RL_IF: 66,
  CASE_RL_RIGHT_ROTATE: 67,
  CASE_RL_LEFT_ROTATE: 68,
  RETURN_NODE: 70,
};

const BLOCKS = {
  RIGHT_ROTATE_FN: [18, 26],
  LEFT_ROTATE_FN: [28, 36],
  INSERT_FN: [38, 70],
  CASE_LL: [52, 54],
  CASE_LR: [56, 59],
  CASE_RR: [61, 63],
  CASE_RL: [65, 68],
};

class AVLNode {
  constructor(value, id) {
    this.value = value;
    this.id = id;
    this.left = null;
    this.right = null;
    this.height = 1;
  }
}

function parseInputValues(raw) {
  return raw
    .split(',')
    .map((token) => token.trim())
    .filter((token) => token.length > 0)
    .map((token) => (/^-?\\d+(\\.\\d+)?$/.test(token) ? Number(token) : token));
}

function compareValues(a, b) {
  if (typeof a === 'number' && typeof b === 'number') {
    return a - b;
  }

  return String(a).localeCompare(String(b), undefined, {
    numeric: true,
    sensitivity: 'base',
  });
}

function getHeight(node) {
  return node ? node.height : 0;
}

function getBalance(node) {
  return node ? getHeight(node.left) - getHeight(node.right) : 0;
}

function updateHeight(node) {
  node.height = 1 + Math.max(getHeight(node.left), getHeight(node.right));
}

function leftRotate(x) {
  const y = x.right;
  const t2 = y.left;

  y.left = x;
  x.right = t2;

  updateHeight(x);
  updateHeight(y);

  return y;
}

function rightRotate(y) {
  const x = y.left;
  const t2 = x.right;

  x.right = y;
  y.left = t2;

  updateHeight(y);
  updateHeight(x);

  return x;
}

function serializeTree(node) {
  if (!node) {
    return null;
  }

  return {
    id: node.id,
    value: node.value,
    height: node.height,
    balance: getBalance(node),
    left: serializeTree(node.left),
    right: serializeTree(node.right),
  };
}

function formatCodeReference(codeLines, activeBlock) {
  if (activeBlock) {
    return `Lineas ${activeBlock[0]}-${activeBlock[1]}`;
  }

  if (!codeLines || codeLines.length === 0) {
    return 'Sin referencia';
  }

  if (codeLines.length === 1) {
    return `Linea ${codeLines[0]}`;
  }

  return `Lineas ${codeLines.join(', ')}`;
}

function addStep(steps, root, codeLines, message, options = {}) {
  const normalized = Array.isArray(codeLines) ? codeLines : [codeLines];
  const activeBlock = options.activeBlock || null;

  steps.push({
    tree: serializeTree(root),
    codeLines: normalized,
    activeBlock,
    codeReference: formatCodeReference(normalized, activeBlock),
    message,
    highlightedValues: options.highlightedValues || [],
  });
}

function reconnectSubtree(root, path, index, oldNode, newNode) {
  if (index === 0) {
    root = newNode;
  } else {
    const parent = path[index - 1];
    if (parent.left === oldNode) {
      parent.left = newNode;
    } else {
      parent.right = newNode;
    }
  }

  path[index] = newNode;
  return root;
}

function insertWithSteps(root, value, createNode, steps) {
  if (!root) {
    root = createNode(value);
    addStep(steps, root, [CODE_LINES.EMPTY_CHECK, CODE_LINES.RETURN_NEW_NODE], `No hay nodo raiz. ${value} se convierte en la raiz.`, {
      highlightedValues: [value],
      activeBlock: BLOCKS.INSERT_FN,
    });
    return root;
  }

  let current = root;
  let parent = null;
  const path = [];

  while (current) {
    path.push(current);
    const cmp = compareValues(value, current.value);

    if (cmp < 0) {
      addStep(steps, root, CODE_LINES.COMPARE_LEFT, `${value} es menor que ${current.value}, avanzamos al hijo izquierdo.`, {
        highlightedValues: [current.value, value],
        activeBlock: BLOCKS.INSERT_FN,
      });
      parent = current;
      current = current.left;
    } else if (cmp > 0) {
      addStep(steps, root, CODE_LINES.COMPARE_RIGHT, `${value} es mayor que ${current.value}, avanzamos al hijo derecho.`, {
        highlightedValues: [current.value, value],
        activeBlock: BLOCKS.INSERT_FN,
      });
      parent = current;
      current = current.right;
    } else {
      addStep(steps, root, [CODE_LINES.COMPARE_LEFT, CODE_LINES.COMPARE_RIGHT], `${value} ya existe. En AVL no se insertan duplicados.`, {
        highlightedValues: [value],
        activeBlock: BLOCKS.INSERT_FN,
      });
      return root;
    }
  }

  const newNode = createNode(value);

  if (compareValues(value, parent.value) < 0) {
    parent.left = newNode;
    addStep(steps, root, CODE_LINES.INSERT_LEFT, `Insertamos ${value} como hijo izquierdo de ${parent.value}.`, {
      highlightedValues: [parent.value, value],
      activeBlock: BLOCKS.INSERT_FN,
    });
  } else {
    parent.right = newNode;
    addStep(steps, root, CODE_LINES.INSERT_RIGHT, `Insertamos ${value} como hijo derecho de ${parent.value}.`, {
      highlightedValues: [parent.value, value],
      activeBlock: BLOCKS.INSERT_FN,
    });
  }

  for (let index = path.length - 1; index >= 0; index -= 1) {
    const node = path[index];

    updateHeight(node);
    addStep(steps, root, CODE_LINES.UPDATE_HEIGHT, `Actualizamos la altura de ${node.value} a ${node.height}.`, {
      highlightedValues: [node.value],
      activeBlock: BLOCKS.INSERT_FN,
    });

    const balance = getBalance(node);
    addStep(steps, root, CODE_LINES.CALC_BALANCE, `El factor de balance de ${node.value} es ${balance}.`, {
      highlightedValues: [node.value],
      activeBlock: BLOCKS.INSERT_FN,
    });

    if (balance > 1 && compareValues(value, node.left.value) < 0) {
      addStep(steps, root, [CODE_LINES.CASE_LL_IF, CODE_LINES.CASE_LL_RETURN], `Caso Left Left en ${node.value}: se necesita rotacion a la derecha.`, {
        highlightedValues: [node.value, node.left.value],
        activeBlock: BLOCKS.CASE_LL,
      });
      const rotated = rightRotate(node);
      root = reconnectSubtree(root, path, index, node, rotated);
      addStep(steps, root, CODE_LINES.CASE_LL_RETURN, `Rotacion derecha completada. ${rotated.value} queda arriba de ${node.value}.`, {
        highlightedValues: [rotated.value, node.value],
        activeBlock: BLOCKS.RIGHT_ROTATE_FN,
      });
    } else if (balance < -1 && compareValues(value, node.right.value) > 0) {
      addStep(steps, root, [CODE_LINES.CASE_RR_IF, CODE_LINES.CASE_RR_RETURN], `Caso Right Right en ${node.value}: se necesita rotacion a la izquierda.`, {
        highlightedValues: [node.value, node.right.value],
        activeBlock: BLOCKS.CASE_RR,
      });
      const rotated = leftRotate(node);
      root = reconnectSubtree(root, path, index, node, rotated);
      addStep(steps, root, CODE_LINES.CASE_RR_RETURN, `Rotacion izquierda completada. ${rotated.value} queda arriba de ${node.value}.`, {
        highlightedValues: [rotated.value, node.value],
        activeBlock: BLOCKS.LEFT_ROTATE_FN,
      });
    } else if (balance > 1 && compareValues(value, node.left.value) > 0) {
      addStep(steps, root, [CODE_LINES.CASE_LR_IF, CODE_LINES.CASE_LR_LEFT_ROTATE], `Caso Left Right en ${node.value}: primero izquierda en ${node.left.value}, luego derecha en ${node.value}.`, {
        highlightedValues: [node.value, node.left.value],
        activeBlock: BLOCKS.CASE_LR,
      });
      node.left = leftRotate(node.left);
      addStep(steps, root, CODE_LINES.CASE_LR_LEFT_ROTATE, `Primera rotacion lista: subarbol izquierdo de ${node.value} rotado a la izquierda.`, {
        highlightedValues: [node.value, node.left.value],
        activeBlock: BLOCKS.LEFT_ROTATE_FN,
      });
      const rotated = rightRotate(node);
      root = reconnectSubtree(root, path, index, node, rotated);
      addStep(steps, root, CODE_LINES.CASE_LR_RIGHT_ROTATE, `Segunda rotacion lista: ${rotated.value} queda como raiz del subarbol.`, {
        highlightedValues: [rotated.value],
        activeBlock: BLOCKS.RIGHT_ROTATE_FN,
      });
    } else if (balance < -1 && compareValues(value, node.right.value) < 0) {
      addStep(steps, root, [CODE_LINES.CASE_RL_IF, CODE_LINES.CASE_RL_RIGHT_ROTATE], `Caso Right Left en ${node.value}: primero derecha en ${node.right.value}, luego izquierda en ${node.value}.`, {
        highlightedValues: [node.value, node.right.value],
        activeBlock: BLOCKS.CASE_RL,
      });
      node.right = rightRotate(node.right);
      addStep(steps, root, CODE_LINES.CASE_RL_RIGHT_ROTATE, `Primera rotacion lista: subarbol derecho de ${node.value} rotado a la derecha.`, {
        highlightedValues: [node.value, node.right.value],
        activeBlock: BLOCKS.RIGHT_ROTATE_FN,
      });
      const rotated = leftRotate(node);
      root = reconnectSubtree(root, path, index, node, rotated);
      addStep(steps, root, CODE_LINES.CASE_RL_LEFT_ROTATE, `Segunda rotacion lista: ${rotated.value} queda como raiz del subarbol.`, {
        highlightedValues: [rotated.value],
        activeBlock: BLOCKS.LEFT_ROTATE_FN,
      });
    }
  }

  return root;
}

function generateSteps(values) {
  const steps = [];
  let root = null;
  let nodeCounter = 1;

  const createNode = (value) => {
    const node = new AVLNode(value, nodeCounter);
    nodeCounter += 1;
    return node;
  };

  values.forEach((value, index) => {
    addStep(steps, root, CODE_LINES.INSERT_DEF, `Paso ${index + 1}: iniciamos la insercion de ${value}.`, {
      highlightedValues: [value],
      activeBlock: BLOCKS.INSERT_FN,
    });
    root = insertWithSteps(root, value, createNode, steps);
    addStep(steps, root, CODE_LINES.RETURN_NODE, `Insercion de ${value} finalizada.`, {
      highlightedValues: [value],
      activeBlock: BLOCKS.INSERT_FN,
    });
  });

  if (steps.length === 0) {
    addStep(steps, root, CODE_LINES.INSERT_DEF, 'Ingresa valores y presiona iniciar para comenzar.');
  }

  return steps;
}

function buildTreeLayout(tree) {
  if (!tree) {
    return { nodes: [], edges: [], width: 760, height: 260 };
  }

  const nodes = [];
  const edgeLinks = [];
  let order = 0;
  let maxDepth = 0;

  const visit = (node, depth, parentId = null) => {
    if (!node) {
      return;
    }

    visit(node.left, depth + 1, node.id);

    const x = 90 + order * 95;
    const y = 80 + depth * 110;
    order += 1;

    maxDepth = Math.max(maxDepth, depth);
    nodes.push({ ...node, x, y });

    if (parentId !== null) {
      edgeLinks.push({ from: parentId, to: node.id });
    }

    visit(node.right, depth + 1, node.id);
  };

  visit(tree, 0, null);

  const byId = new Map(nodes.map((node) => [node.id, node]));
  const edges = edgeLinks
    .map((edge) => {
      const parent = byId.get(edge.from);
      const child = byId.get(edge.to);
      if (!parent || !child) {
        return null;
      }

      return {
        id: `${edge.from}-${edge.to}`,
        x1: parent.x,
        y1: parent.y,
        x2: child.x,
        y2: child.y,
      };
    })
    .filter(Boolean);

  const width = Math.max(760, order * 95 + 100);
  const height = Math.max(260, (maxDepth + 1) * 120 + 100);

  return { nodes, edges, width, height };
}

function TreeCanvas({ tree, highlightedValues }) {
  const { nodes, edges, width, height } = useMemo(() => buildTreeLayout(tree), [tree]);

  const highlighted = new Set((highlightedValues || []).map((value) => String(value)));

  return (
    <div className="tree-wrapper">
      {!tree ? (
        <div className="empty-tree">El arbol aparecera aqui cuando inicies la visualizacion.</div>
      ) : (
        <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
          {edges.map((edge) => (
            <line
              key={edge.id}
              x1={edge.x1}
              y1={edge.y1}
              x2={edge.x2}
              y2={edge.y2}
              className="tree-edge"
            />
          ))}

          {nodes.map((node) => {
            const isHot = highlighted.has(String(node.value));
            return (
              <g key={node.id}>
                <circle
                  cx={node.x}
                  cy={node.y}
                  r="29"
                  className={isHot ? 'tree-node node-hot' : 'tree-node'}
                />
                <text x={node.x} y={node.y + 5} textAnchor="middle" className="node-value">
                  {String(node.value)}
                </text>
                <text x={node.x} y={node.y + 45} textAnchor="middle" className="node-meta">
                  h={node.height} bf={node.balance}
                </text>
              </g>
            );
          })}
        </svg>
      )}
    </div>
  );
}

function App() {
  const [inputText, setInputText] = useState('A,B,C,D,E,F');
  const [steps, setSteps] = useState([
    {
      tree: null,
      codeLines: [CODE_LINES.INSERT_DEF],
      activeBlock: null,
      codeReference: `Linea ${CODE_LINES.INSERT_DEF}`,
      message: 'Ingresa valores y haz clic en Iniciar visualizacion.',
      highlightedValues: [],
    },
  ]);
  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [delayMs, setDelayMs] = useState(1300);

  const currentStep = steps[stepIndex] || steps[0];

  useEffect(() => {
    if (!isPlaying) {
      return undefined;
    }

    if (stepIndex >= steps.length - 1) {
      setIsPlaying(false);
      return undefined;
    }

    const timer = window.setTimeout(() => {
      setStepIndex((prev) => Math.min(prev + 1, steps.length - 1));
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [isPlaying, stepIndex, steps.length, delayMs]);

  const startVisualization = () => {
    const values = parseInputValues(inputText);

    if (values.length === 0) {
      setSteps([
        {
          tree: null,
          codeLines: [CODE_LINES.INSERT_DEF],
          activeBlock: null,
          codeReference: `Linea ${CODE_LINES.INSERT_DEF}`,
          message: 'Primero escribe valores separados por comas.',
          highlightedValues: [],
        },
      ]);
      setStepIndex(0);
      setIsPlaying(false);
      return;
    }

    const builtSteps = generateSteps(values);
    setSteps(builtSteps);
    setStepIndex(0);
    setIsPlaying(false);
  };

  const visibleLog = steps.slice(0, stepIndex + 1);

  return (
    <div className="app-shell">
      <header className="hero">
        <h1>VISUALIZADOR DE ARBOLES AVL</h1>
      </header>

      <section className="controls-panel">
        <label htmlFor="values-input">Ingresar valores (separados por comas)</label>
        <input
          id="values-input"
          value={inputText}
          onChange={(event) => setInputText(event.target.value)}
          placeholder="Ejemplo: A,B,C o 2,3,5"
        />
        <div className="controls-row">
          <button onClick={startVisualization}>Iniciar visualizacion</button>
          <button
            onClick={() => setStepIndex((prev) => Math.max(prev - 1, 0))}
            disabled={stepIndex === 0}
          >
            Paso anterior
          </button>
          <button
            onClick={() => setStepIndex((prev) => Math.min(prev + 1, steps.length - 1))}
            disabled={stepIndex >= steps.length - 1}
          >
            Siguiente paso
          </button>
          <button onClick={() => setIsPlaying((prev) => !prev)} disabled={steps.length <= 1}>
            {isPlaying ? 'Pausar reproduccion' : 'Reproduccion automatica'}
          </button>
          <label className="delay-control" htmlFor="delay-range">
            Retardo: {delayMs} ms
          </label>
          <input
            id="delay-range"
            type="range"
            min="400"
            max="2500"
            step="100"
            value={delayMs}
            onChange={(event) => setDelayMs(Number(event.target.value))}
          />
        </div>
      </section>

      <main className="main-grid">
        <section className="panel tree-panel">
          <h2>Visualizacion del arbol</h2>
          <TreeCanvas tree={currentStep.tree} highlightedValues={currentStep.highlightedValues} />
        </section>

        <section className="panel code-panel">
          <h2>Codigo Python AVL</h2>
          <pre>
            {PYTHON_AVL_CODE.map((line, idx) => {
              const lineNumber = idx + 1;
              const isActiveLine = (currentStep.codeLines || []).includes(lineNumber);
              const hasBlock = Array.isArray(currentStep.activeBlock);
              const inBlock =
                hasBlock &&
                lineNumber >= currentStep.activeBlock[0] &&
                lineNumber <= currentStep.activeBlock[1];

              const classNames = [
                'code-line',
                inBlock ? 'block-line' : '',
                isActiveLine ? 'active-line' : '',
              ]
                .filter(Boolean)
                .join(' ');

              return (
                <div key={lineNumber} className={classNames}>
                  <span className="line-number">{String(lineNumber).padStart(2, '0')}</span>
                  <span>{line}</span>
                </div>
              );
            })}
          </pre>
        </section>

        <section className="panel log-panel">
          <h2>Registro de explicaciones</h2>
          <p className="current-message">{currentStep.message}</p>
          <p className="code-reference">Referencia de codigo: {currentStep.codeReference}</p>
          <div className="log-list">
            {visibleLog.map((item, idx) => (
              <p key={`${idx}-${item.message}`} className={idx === stepIndex ? 'log-item current-log' : 'log-item'}>
                {idx + 1}. [{item.codeReference}] {item.message}
              </p>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

export default App;
