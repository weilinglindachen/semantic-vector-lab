const samples = {
  pets: {
    labels: ['貓', '狗'],
    vectors: [[3, 2], [2, 2.6]],
    insight: '方向很接近。模型通常會把出現在相似情境的詞，放得比較近。',
  },
  catcar: {
    labels: ['貓', '汽車'],
    vectors: [[3, 2], [-2, 3]],
    insight: '方向差得比較多。這只是教學示意，不代表所有模型都會得到一樣的結果。',
  },
  drinks: {
    labels: ['咖啡', '茶'],
    vectors: [[2.3, 2.8], [3.1, 1.7]],
    insight: '兩個方向滿接近的。它們常出現在相似的日常情境，模型可能因此學到相似表示。',
  },
};

const semanticWords = [
  { id: 'cat', label: '貓', category: 'animals', x: 120, y: 112 },
  { id: 'dog', label: '狗', category: 'animals', x: 168, y: 105 },
  { id: 'rabbit', label: '兔子', category: 'animals', x: 92, y: 151 },
  { id: 'hamster', label: '倉鼠', category: 'animals', x: 177, y: 157 },
  { id: 'tiger', label: '老虎', category: 'animals', x: 112, y: 194 },
  { id: 'fox', label: '狐狸', category: 'animals', x: 186, y: 126 },
  { id: 'coffee', label: '咖啡', category: 'drinks', x: 510, y: 98 },
  { id: 'tea', label: '茶', category: 'drinks', x: 560, y: 118 },
  { id: 'cocoa', label: '可可', category: 'drinks', x: 479, y: 145 },
  { id: 'juice', label: '果汁', category: 'drinks', x: 541, y: 174 },
  { id: 'latte', label: '拿鐵', category: 'drinks', x: 596, y: 91 },
  { id: 'water', label: '水', category: 'drinks', x: 613, y: 153 },
  { id: 'milk', label: '牛奶', category: 'drinks', x: 495, y: 189 },
  { id: 'car', label: '汽車', category: 'transport', x: 286, y: 276 },
  { id: 'bus', label: '公車', category: 'transport', x: 344, y: 259 },
  { id: 'train', label: '火車', category: 'transport', x: 405, y: 286 },
  { id: 'bicycle', label: '腳踏車', category: 'transport', x: 298, y: 329 },
  { id: 'motorcycle', label: '機車', category: 'transport', x: 371, y: 345 },
  { id: 'plane', label: '飛機', category: 'transport', x: 433, y: 324 },
];

const categoryLabels = { animals: '動物', drinks: '飲品', transport: '交通工具' };

const svg = document.querySelector('#vectorPlot');
const origin = { x: 320, y: 210 };
const scale = 45;
const minVectorLength = 0.05;
const state = { sample: 'pets', vectors: samples.pets.vectors.map((vector) => [...vector]), dragging: null };
const elements = {
  grid: document.querySelector('#gridLayer'),
  axes: document.querySelector('#axisLayer'),
  lineA: document.querySelector('#vectorA'),
  lineB: document.querySelector('#vectorB'),
  handleA: document.querySelector('#handleA'),
  handleB: document.querySelector('#handleB'),
  labelA: document.querySelector('#labelA'),
  labelB: document.querySelector('#labelB'),
  arc: document.querySelector('#angleArc'),
};

const mapElements = {
  points: document.querySelector('#semanticPoints'),
  links: document.querySelector('#neighborLinks'),
  selectedWord: document.querySelector('#selectedWord'),
  explanation: document.querySelector('#neighborExplanation'),
  neighborList: document.querySelector('#neighborList'),
};
const mapState = { category: 'all', selected: 'cat' };
const formulaElements = {
  equation: document.querySelector('#cosineFormula'),
  steps: document.querySelector('#formulaSteps'),
  dot: document.querySelector('#formulaDot'),
  lengths: document.querySelector('#formulaLengths'),
  result: document.querySelector('#formulaResult'),
  empty: document.querySelector('#formulaEmpty'),
};

function svgElement(name, attributes = {}) {
  const element = document.createElementNS('http://www.w3.org/2000/svg', name);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  return element;
}

function renderSemanticMap() {
  mapElements.points.replaceChildren();
  semanticWords.forEach((word) => {
    const point = svgElement('g', {
      class: 'map-word',
      'data-word': word.id,
      'data-category': word.category,
      tabindex: '0',
      role: 'button',
      'aria-label': `${word.label}，${categoryLabels[word.category]}`,
    });
    point.append(svgElement('circle', { cx: word.x, cy: word.y, r: 7 }));
    const label = svgElement('text', { x: word.x + 11, y: word.y + 4 });
    label.textContent = word.label;
    point.append(label);
    point.addEventListener('click', () => selectMapWord(word.id));
    point.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      selectMapWord(word.id);
    });
    mapElements.points.append(point);
  });
  updateSemanticMap();
}

function selectMapWord(wordId) {
  mapState.selected = wordId;
  updateSemanticMap();
}

function updateSemanticMap() {
  const selected = semanticWords.find((word) => word.id === mapState.selected);
  const visibleWords = semanticWords.filter((word) => mapState.category === 'all' || word.category === mapState.category);
  const neighbors = visibleWords
    .filter((word) => word.id !== selected.id)
    .map((word) => ({
      ...word,
      distance: Math.hypot(word.x - selected.x, word.y - selected.y),
    }))
    .sort((first, second) => first.distance - second.distance)
    .slice(0, 3);
  const neighborIds = new Set(neighbors.map((word) => word.id));

  document.querySelectorAll('.map-word').forEach((point) => {
    const word = semanticWords.find((item) => item.id === point.dataset.word);
    const visible = mapState.category === 'all' || word.category === mapState.category;
    point.style.display = visible ? '' : 'none';
    point.classList.toggle('is-selected', word.id === selected.id);
    point.classList.toggle('is-neighbor', neighborIds.has(word.id));
  });

  mapElements.links.replaceChildren();
  neighbors.forEach((word) => {
    mapElements.links.append(svgElement('line', {
      x1: selected.x,
      y1: selected.y,
      x2: word.x,
      y2: word.y,
      class: 'neighbor-link',
    }));
  });

  document.querySelectorAll('.cluster-filter').forEach((button) => {
    const active = button.dataset.category === mapState.category;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  document.querySelectorAll('.cluster-name, .cluster-cloud').forEach((cluster) => {
    const category = cluster.classList.contains('name-animals') || cluster.classList.contains('cloud-animals')
      ? 'animals'
      : cluster.classList.contains('name-drinks') || cluster.classList.contains('cloud-drinks')
        ? 'drinks'
        : 'transport';
    cluster.style.display = mapState.category === 'all' || category === mapState.category ? '' : 'none';
  });

  mapElements.selectedWord.textContent = selected.label;
  mapElements.explanation.textContent = mapState.category === 'all'
    ? `在這張簡化地圖裡，${selected.label}附近有這些詞：`
    : `在「${categoryLabels[selected.category]}」群裡，${selected.label}附近有這些詞：`;
  mapElements.neighborList.replaceChildren(...neighbors.map((word) => {
    const chip = document.createElement('span');
    chip.className = 'neighbor-chip';
    chip.textContent = word.label;
    return chip;
  }));
}

function drawGrid() {
  for (let x = -5; x <= 5; x += 1) {
    const px = origin.x + x * scale;
    elements.grid.append(svgElement('line', { x1: px, y1: 30, x2: px, y2: 390, class: 'grid-line' }));
    if (x !== 0) {
      elements.axes.append(svgElement('line', { x1: px, y1: origin.y - 4, x2: px, y2: origin.y + 4, class: 'tick-line' }));
      const label = svgElement('text', { x: px, y: origin.y + 20, 'text-anchor': 'middle', class: 'tick-label' });
      label.textContent = x;
      elements.axes.append(label);
    }
  }
  for (let y = -4; y <= 4; y += 1) {
    const py = origin.y - y * scale;
    elements.grid.append(svgElement('line', { x1: 80, y1: py, x2: 560, y2: py, class: 'grid-line' }));
    if (y !== 0) {
      elements.axes.append(svgElement('line', { x1: origin.x - 4, y1: py, x2: origin.x + 4, y2: py, class: 'tick-line' }));
      const label = svgElement('text', { x: origin.x - 11, y: py + 3, 'text-anchor': 'end', class: 'tick-label' });
      label.textContent = y;
      elements.axes.append(label);
    }
  }
  elements.axes.append(svgElement('line', { x1: 80, y1: origin.y, x2: 560, y2: origin.y, class: 'axis-line' }));
  elements.axes.append(svgElement('line', { x1: origin.x, y1: 30, x2: origin.x, y2: 390, class: 'axis-line' }));
}

function toScreen([x, y]) {
  return { x: origin.x + x * scale, y: origin.y - y * scale };
}

function setLine(line, point) {
  line.setAttribute('x1', origin.x);
  line.setAttribute('y1', origin.y);
  line.setAttribute('x2', point.x);
  line.setAttribute('y2', point.y);
}

function updateArc(firstVector, secondVector) {
  const angleA = Math.atan2(-firstVector[1], firstVector[0]);
  const angleB = Math.atan2(-secondVector[1], secondVector[0]);
  const delta = Math.atan2(Math.sin(angleB - angleA), Math.cos(angleB - angleA));
  const radius = 35;
  const start = { x: origin.x + radius * Math.cos(angleA), y: origin.y + radius * Math.sin(angleA) };
  const end = { x: origin.x + radius * Math.cos(angleA + delta), y: origin.y + radius * Math.sin(angleA + delta) };
  elements.arc.setAttribute('d', `M ${start.x} ${start.y} A ${radius} ${radius} 0 0 ${delta >= 0 ? 1 : 0} ${end.x} ${end.y}`);
}

function updateReadout() {
  const [first, second] = state.vectors;
  const dot = first[0] * second[0] + first[1] * second[1];
  const magnitudeA = Math.hypot(...first);
  const magnitudeB = Math.hypot(...second);
  const hasDirection = magnitudeA >= minVectorLength && magnitudeB >= minVectorLength;
  const cosine = hasDirection ? Math.max(-1, Math.min(1, dot / (magnitudeA * magnitudeB))) : null;
  const angle = cosine === null ? null : Math.round(Math.acos(cosine) * 180 / Math.PI);
  document.querySelector('#similarityValue').textContent = cosine === null ? '—' : cosine.toFixed(2);
  document.querySelector('#similarityMeter').style.width = cosine === null ? '50%' : `${((cosine + 1) / 2) * 100}%`;
  document.querySelector('#angleValue').textContent = angle === null ? '—' : `${angle}°`;
  formulaElements.equation.hidden = cosine === null;
  formulaElements.steps.hidden = cosine === null;
  formulaElements.empty.hidden = cosine !== null;
  if (cosine !== null) {
    formulaElements.dot.textContent = `點積：${first[0].toFixed(1)}×${second[0].toFixed(1)} + ${first[1].toFixed(1)}×${second[1].toFixed(1)} = ${dot.toFixed(2)}`;
    formulaElements.lengths.textContent = `長度：‖A‖ = ${magnitudeA.toFixed(2)}，‖B‖ = ${magnitudeB.toFixed(2)}`;
    formulaElements.result.textContent = `相似度：${dot.toFixed(2)} ÷ (${magnitudeA.toFixed(2)} × ${magnitudeB.toFixed(2)}) ≈ ${cosine.toFixed(2)}`;
  }
  document.querySelector('#insightText').textContent = cosine === null
    ? '向量長度為 0 時沒有方向，請把端點移離原點再比較。'
    : cosine > 0.8
      ? samples[state.sample].insight
      : cosine > 0.35
        ? '方向有些接近，也有些不同。相似度是線索，不是語意的全部。'
        : '方向差得比較多。模型會從大量文字情境中學習這些差異。';
  document.querySelector('#coordsA').textContent = `(${first[0].toFixed(1)}, ${first[1].toFixed(1)})`;
  document.querySelector('#coordsB').textContent = `(${second[0].toFixed(1)}, ${second[1].toFixed(1)})`;
  [elements.handleA, elements.handleB].forEach((handle, index) => {
    const vector = state.vectors[index];
    handle.setAttribute('aria-description', `座標 ${vector[0].toFixed(1)}, ${vector[1].toFixed(1)}`);
  });
}

function render() {
  const [first, second] = state.vectors;
  const pointA = toScreen(first);
  const pointB = toScreen(second);
  setLine(elements.lineA, pointA);
  setLine(elements.lineB, pointB);
  elements.handleA.setAttribute('cx', pointA.x);
  elements.handleA.setAttribute('cy', pointA.y);
  elements.handleB.setAttribute('cx', pointB.x);
  elements.handleB.setAttribute('cy', pointB.y);
  elements.labelA.setAttribute('x', pointA.x + 11);
  elements.labelA.setAttribute('y', pointA.y - 12);
  elements.labelB.setAttribute('x', pointB.x + 11);
  elements.labelB.setAttribute('y', pointB.y - 12);
  if (Math.hypot(...first) >= minVectorLength && Math.hypot(...second) >= minVectorLength) updateArc(first, second);
  else elements.arc.setAttribute('d', '');
  updateReadout();
}

function setSample(sampleName) {
  state.sample = sampleName;
  state.vectors = samples[sampleName].vectors.map((vector) => [...vector]);
  const [labelA, labelB] = samples[sampleName].labels;
  elements.labelA.textContent = labelA;
  elements.labelB.textContent = labelB;
  elements.handleA.setAttribute('aria-label', `${labelA}的向量端點`);
  elements.handleB.setAttribute('aria-label', `${labelB}的向量端點`);
  document.querySelector('#legendA').textContent = labelA;
  document.querySelector('#legendB').textContent = labelB;
  document.querySelectorAll('.sample-button').forEach((button) => {
    const isActive = button.dataset.sample === sampleName;
    button.classList.toggle('is-active', isActive);
    button.setAttribute('aria-pressed', String(isActive));
  });
  render();
}

function moveHandle(index, event) {
  const point = svg.createSVGPoint();
  point.x = event.clientX;
  point.y = event.clientY;
  const localPoint = point.matrixTransform(svg.getScreenCTM().inverse());
  state.vectors[index] = [
    Math.max(-5, Math.min(5, (localPoint.x - origin.x) / scale)),
    Math.max(-4, Math.min(4, (origin.y - localPoint.y) / scale)),
  ];
  render();
}

drawGrid();
document.querySelectorAll('.sample-button').forEach((button) => {
  button.addEventListener('click', () => setSample(button.dataset.sample));
});

document.querySelector('#resetButton').addEventListener('click', () => setSample(state.sample));

document.querySelectorAll('.cluster-filter').forEach((button) => {
  button.addEventListener('click', () => {
    mapState.category = button.dataset.category;
    if (mapState.category !== 'all') {
      mapState.selected = semanticWords.find((word) => word.category === mapState.category).id;
    }
    updateSemanticMap();
  });
});

document.querySelectorAll('.dimension-button').forEach((button) => {
  button.addEventListener('click', () => {
    const dimension = button.dataset.dimension;
    document.querySelectorAll('.dimension-button').forEach((option) => {
      const isActive = option === button;
      option.classList.toggle('is-active', isActive);
      option.setAttribute('aria-pressed', String(isActive));
    });
    document.querySelectorAll('.dimension-view').forEach((view) => {
      view.hidden = view.dataset.view !== dimension;
    });
  });
});

[[elements.handleA, 0], [elements.handleB, 1]].forEach(([handle, index]) => {
  handle.addEventListener('pointerdown', (event) => {
    state.dragging = index;
    handle.setPointerCapture(event.pointerId);
  });
  handle.addEventListener('pointermove', (event) => {
    if (state.dragging === index) moveHandle(index, event);
  });
  handle.addEventListener('pointerup', () => { state.dragging = null; });
  handle.addEventListener('pointercancel', () => { state.dragging = null; });
  handle.addEventListener('keydown', (event) => {
    const step = event.shiftKey ? 0.5 : 0.2;
    const changes = { ArrowRight: [step, 0], ArrowLeft: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
    if (!changes[event.key]) return;
    event.preventDefault();
    state.vectors[index] = [
      Math.max(-5, Math.min(5, state.vectors[index][0] + changes[event.key][0])),
      Math.max(-4, Math.min(4, state.vectors[index][1] + changes[event.key][1])),
    ];
    render();
  });
});

setSample('pets');
renderSemanticMap();