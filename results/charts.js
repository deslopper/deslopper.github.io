// Both charts use the values printed in the page; the table also works without JavaScript.
const bars = document.querySelector('.bars');
const switcher = document.createElement('div');
switcher.className = 'chart-mobile-switch';
switcher.setAttribute('role', 'group');
switcher.setAttribute('aria-label', 'Stacked bar chart');
['Pangram labels', 'Saved revisions'].forEach((label, i) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.setAttribute('aria-pressed', String(i === 0));
  button.addEventListener('click', () => {
    bars.classList.toggle('outcomes', i === 1);
    for (const item of switcher.children) item.setAttribute('aria-pressed', String(item === button));
  });
  switcher.append(button);
});
bars.before(switcher);
bars.classList.add('enhanced');

const models = Array.from(document.querySelectorAll('#scores tbody tr'), row => {
  const [name, n, pangram, index, gptzero] = Array.from(row.cells, cell => cell.textContent);
  return {name, n: Number(n), pangram: Number(pangram), index: Number(index), gptzero: Number(gptzero)};
});
const metrics = [
  {key: 'pangram', label: 'Pangram AI fraction', color: '#08746c', dash: '', shape: d3.symbolCircle},
  {key: 'index', label: 'Slop index', color: '#ac4816', dash: '8 5', shape: d3.symbolSquare},
  {key: 'gptzero', label: 'GPTZero AI-highlighted fraction', color: '#624ba0', dash: '2 5', shape: d3.symbolDiamond},
];
const visibleMetrics = new Set(metrics.map(metric => metric.key));
const frame = document.querySelector('#radar');
const select = document.querySelector('#model-select');
const output = document.querySelector('#model-values');
for (const model of models) select.add(new Option(model.name, model.name));
function inspect(name) {
  const model = models.find(row => row.name === name);
  select.value = model.name;
  output.textContent = model.n + ' revisions · Pangram ' + model.pangram.toFixed(3) +
    ' · Slop index ' + model.index.toFixed(3) + ' · GPTZero ' + model.gptzero.toFixed(3);
  d3.select(frame).selectAll('.axis-name').classed('selected', d => d.name === model.name);
}
select.addEventListener('change', () => inspect(select.value));
document.querySelector('#model-readout').hidden = false;
const legend = d3.select('.radar-controls');
metrics.forEach(metric => {
  const button = legend.append('button').attr('type', 'button').attr('aria-pressed', 'true');
  const icon = button.append('svg').attr('viewBox', '0 0 34 12').attr('aria-hidden', 'true');
  icon.append('path').attr('d', 'M1,6H33').attr('stroke', metric.color)
    .attr('stroke-width', 2.5).attr('stroke-dasharray', metric.dash);
  icon.append('path').attr('d', d3.symbol(metric.shape, 36)()).attr('transform','translate(17,6)').attr('fill', metric.color);
  button.append('span').text(metric.label);
  button.on('click', () => {
    if (visibleMetrics.has(metric.key)) visibleMetrics.delete(metric.key);
    else visibleMetrics.add(metric.key);
    const visible = visibleMetrics.has(metric.key);
    button.attr('aria-pressed', String(visible));
    d3.select(frame).select('.series-' + metric.key).attr('display', visible ? null : 'none');
  });
});
function draw(width) {
  if (!width) return;
  const compact = width < 620;
  const height = compact ? Math.max(335, width * .90) : Math.min(580, width * .77);
  const radius = Math.min(height / 2 - 44, width / 2 - (compact ? 79 : 160));
  const svg = d3.select(frame).selectAll('svg').data([null]).join('svg')
    .attr('viewBox', [0, 0, width, height].join(' ')).attr('role', 'img')
    .attr('aria-label', 'Spider plot. Each spoke is an editing model. The scale runs from zero at the center to one at the outer circle. Exact values are given in the table.');
  svg.selectAll('*').remove();
  const chart = svg.append('g').attr('transform', 'translate(' + width / 2 + ',' + height / 2 + ')');
  const angle = i => 2 * Math.PI * i / models.length;
  const point = (i, r) => [Math.sin(angle(i)) * r, -Math.cos(angle(i)) * r];
  const grid = chart.append('g').attr('stroke', '#cbd6d3');
  [0.25, 0.50, 0.75, 1].forEach(value => {
    grid.append('circle').attr('r', radius * value).attr('fill','none');
  });
  models.forEach((model, i) => {
    const [x,y] = point(i, radius);
    grid.append('line').attr('x2', x).attr('y2', y);
  });
  const label = chart.selectAll('.axis-name').data(models).join('text').attr('class', 'axis-name')
    .attr('text-anchor', (_, i) => i === 0 ? 'middle' : Math.sin(angle(i)) > 0 ? 'start' : 'end')
    .attr('transform', (_, i) => 'translate(' + point(i, radius + 8).join(',') + ')')
    .on('click', (_, model) => inspect(model.name));
  label.each(function(model, i) {
    let lines = [model.name];
    if (compact) {
      const words = model.name.split(' ');
      lines = [words[0], words.slice(1).join(' ')];
    }
    if (compact && width < 370 && model.name.startsWith('Gemini')) lines = ['Gemini', model.name.split(' ')[1], 'High'];
    if (model.n < 24) lines.push(compact ? 'n = ' + model.n : model.n + ' revisions');
    const start = i === 0 ? -(lines.length-1)*13 : Math.cos(angle(i)) < -.5 ? 12 : 2-(lines.length-1)*6;
    d3.select(this).selectAll('tspan').data(lines).join('tspan')
      .attr('x', 0).attr('y', (_, j) => start + 13 * j).text(d => d);
  });
  for (const metric of metrics) {
    const series = chart.append('g').attr('class', 'series-' + metric.key)
      .attr('display', visibleMetrics.has(metric.key) ? null : 'none');
    const line = d3.lineRadial().angle((_,i) => angle(i)).radius(model => radius * model[metric.key]).curve(d3.curveLinearClosed);
    series.append('path').attr('d', line(models)).attr('fill','none').attr('stroke',metric.color)
      .attr('stroke-width',2.4).attr('stroke-dasharray',metric.dash).attr('stroke-linejoin','round');
    const dots = series.selectAll('g').data(models).join('g')
      .attr('transform',(model,i) => 'translate(' + point(i,radius * model[metric.key]).join(',') + ')')
      .on('click', (_,model) => inspect(model.name));
    dots.append('circle').attr('r',9).attr('fill','transparent');
    dots.append('path').attr('d', d3.symbol(metric.shape, compact ? 33 : 53)())
      .attr('fill',metric.color).attr('stroke','white').attr('stroke-width',1);
    dots.append('title').text(model => model.name + ' · ' + metric.label + ' ' + model[metric.key].toFixed(3));
  }
  for (const value of [.25,.5,.75,1]) {
    chart.append('text').attr('class','tick').attr('x', radius * value * .90).attr('y', radius * value * .435)
      .attr('text-anchor','middle').text(value.toFixed(2));
  }
  inspect(select.value);
}
draw(frame.clientWidth);
new ResizeObserver(entries => draw(entries[0].contentRect.width)).observe(frame);
