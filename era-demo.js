// Browser adaptation of deslopper/era_lexicon.py, release v0.4.0rc1 (Apache-2.0).
// Deslopper copyright 2026 Siva Rajesh Kasa, Santhosh Kasa and Owais Makroo.
// This edition uses the published academic reference and three parser-free edits.
(() => {
  'use strict';
  const data = JSON.parse(document.getElementById('era-lookup').textContent);
  const functionWords = new Set(data.functionWords);
  const entries = data.terms.map(term => ({
    ...term,
    words: new Set(term.term.split(' ')),
    logRatio: Math.log((term.rate[2] + 1) / ((term.rate[0] + term.rate[1]) / 2 + 1))
  }));
  const lexical = new Set(entries.filter(t => ['w','b','t'].includes(t.type)).map(t => t.term));
  const opening = new Set(entries.filter(t => ['o1','o2'].includes(t.type)).map(t => t.term));

  function bump(counter, term) {
    counter.set(term, (counter.get(term) || 0) + 1);
  }

  function wordCounts(text) {
    const counts = new Map();
    const lower = text.toLowerCase();
    let recent = [];
    let lastEnd = 0;
    for (const match of lower.matchAll(/[\p{L}\p{N}_-]+/gu)) {
      if (!/^\s+$/u.test(lower.slice(lastEnd, match.index))) recent = [];
      lastEnd = match.index + match[0].length;
      if (!/^[a-z]+$/.test(match[0])) {
        recent = [];
        continue;
      }
      recent.push(match[0]);
      if (recent.length > 3) recent.shift();
      for (let i = 0; i < recent.length; i++) {
        const term = recent.slice(i).join(' ');
        if (lexical.has(term)) bump(counts, term);
      }
    }
    return counts;
  }

  function openerCounts(text) {
    const counts = new Map();
    for (const sentence of text.trim().split(/(?<=[.!?])\s+(?=[A-Z(\[])/u)) {
      const first = [];
      for (const match of sentence.matchAll(/[A-Za-z]+|[^\s]/gu)) {
        first.push(match[0].toLowerCase());
        if (first.length === 2) break;
      }
      for (let i = 1; i <= first.length; i++) {
        const term = first.slice(0, i).join(' ');
        if (opening.has(term)) bump(counts, term);
      }
    }
    return counts;
  }

  function punctuationCounts(text) {
    let semicolons = 0, depth = 0, previousSemicolon = -1;
    for (const m of text.matchAll(/[();]/g)) {
      if (m[0] === '(') depth++;
      if (m[0] === ')') depth--;
      if (m[0] !== ';') continue;
      const leftStart = previousSemicolon + 1;
      previousSemicolon = m.index;
      if (depth > 0) continue;
      const citationOnLeft = /(?:et al\.|\(\d{4}[a-z]?\)|\b\d{4}[a-z]?\)?)\s*$/u.test(text.slice(leftStart, m.index));
      const citationOnRight = citationOnLeft && /^\s*[A-Z][\p{L}\p{N}_\u00c0-\u024f'-]+(?: et al\.| &| and|\s*\(|,? \d{4})/u.test(text.slice(m.index + 1));
      if (!(citationOnLeft && citationOnRight)) semicolons++;
    }
    return new Map([
      ['semicolon', semicolons],
      ['colon', (text.match(/:/g) || []).length],
      ['comma_then_ing', (text.match(/,\s+[a-z]+ing(?![\p{L}\p{N}_])/gu) || []).length]
    ]);
  }

  function findings(text) {
    const words = wordCounts(text), openers = openerCounts(text), punctuation = punctuationCounts(text);
    const matches = [];
    for (const row of entries) {
      const opener = row.type === 'o1' || row.type === 'o2';
      const counts = opener ? openers : row.type === 'pu' ? punctuation : words;
      const uses = counts.get(row.term);
      if (uses) matches.push({row, uses, rank: Math.round(1000 * uses * row.logRatio), opener});
    }
    matches.sort((a, b) => b.rank - a.rank);
    const kept = [];
    const usedContent = new Set();
    const usedSets = new Set();
    for (const match of matches) {
      const setKey = [...match.row.words].sort().join(' ');
      const content = [...match.row.words].filter(w => !functionWords.has(w));
      if (usedSets.has(setKey) || content.some(w => usedContent.has(w))) continue;
      usedSets.add(setKey);
      content.forEach(w => usedContent.add(w));
      kept.push(match);
    }
    return kept;
  }

  // Propose only the published substitutions that do not require a syntax tree.
  // Edits are individual source ranges so untouched spacing and line breaks survive.
  function suggestedEdits(text) {
    const edits = [];
    for (const m of text.matchAll(/(?:^\s*|(?<=[.!?])\s+)(We|It)\s+therefore(?=\s+[a-z])/gu)) {
      const start = m.index + m[0].indexOf(m[1]);
      edits.push({start, end:m.index+m[0].length, replacement:'Therefore, ' + m[1].toLowerCase()});
    }
    for (const m of text.matchAll(/(?:^\s*|(?<=[.!?])\s+)(Taken together|Together),\s+(these|this|the|our|we|they|both|such)(?![\p{L}\p{N}_])/gu)) {
      const start = m.index + m[0].indexOf(m[1]);
      edits.push({start, end:m.index+m[0].length, replacement:m[2][0].toUpperCase()+m[2].slice(1)});
    }
    for (const m of text.matchAll(/(?<![\p{L}\p{N}_])((?:Table|Tables|Figure|Fig\.|Figures)\s+[A-Z]?\d+[a-z]?(?:\.\d+)?\s+)reports(?![\p{L}\p{N}_])/gu)) {
      edits.push({start:m.index, end:m.index+m[0].length, replacement:m[1]+'shows'});
    }
    return edits.sort((a,b) => a.start-b.start);
  }

  const form = document.getElementById('live-form');
  const input = document.getElementById('live-text');
  const status = document.getElementById('live-status');
  const evidence = document.getElementById('live-rows');
  const table = document.getElementById('live-table');
  const proposals = document.getElementById('live-edits');
  const undo = document.getElementById('undo-edit');
  const sample = document.getElementById('sample-text');
  const names = {colon:'Colon',semicolon:'Semicolon',comma_then_ing:'Comma followed by an -ing word'};
  const pretty = new Intl.NumberFormat('en', {maximumFractionDigits:2});
  let previous = null;
  let timer = null;

  function cell(row, tag, value) {
    const el = document.createElement(tag);
    if (tag === 'th') el.scope = 'row';
    el.textContent = value;
    row.append(el);
  }

  function render() {
    clearTimeout(timer);
    const text = input.value;
    const matches = findings(text);
    const edits = suggestedEdits(text);
    const hasText = Boolean(text.trim());
    sample.hidden = hasText;
    undo.hidden = previous === null;
    status.textContent = hasText
      ? (matches.length ? matches.length + (matches.length === 1 ? ' corpus match.' : ' corpus matches.') : 'No matches in the era lexicon.') +
        (edits.length ? ' Select an edit to apply it.' : ' No automatic word-choice edits apply.')
      : 'Paste a passage or load the example to see the comparison.';
    evidence.replaceChildren();
    table.hidden = !matches.length;
    for (const {row,uses,opener} of matches) {
      const tr = document.createElement('tr');
      const name = names[row.term] || row.term;
      cell(tr,'th',name + (opener ? ' (sentence opening)' : ''));
      cell(tr,'td',String(uses));
      row.rate.forEach(value => cell(tr,'td',pretty.format(value)));
      evidence.append(tr);
    }
    proposals.replaceChildren();
    for (const edit of edits) {
      const button = document.createElement('button');
      button.type = 'button';
      const from = text.slice(edit.start,edit.end);
      button.textContent = '“' + from + '” → “' + edit.replacement + '”';
      button.setAttribute('aria-label', 'Replace ' + from + ' with ' + edit.replacement);
      button.addEventListener('click', () => {
        if (input.value !== text) { render(); return; }
        previous = text;
        input.setRangeText(edit.replacement,edit.start,edit.end,'end');
        input.focus();
        render();
      });
      proposals.append(button);
    }
  }
  input.addEventListener('input', () => {
    clearTimeout(timer);
    previous = null;
    proposals.replaceChildren();
    evidence.replaceChildren();
    table.hidden = true;
    undo.hidden = true;
    status.textContent = 'Checking the passage…';
    timer = setTimeout(render, 140);
  });
  sample.addEventListener('click', () => {
    input.value = 'We therefore compare the two estimators on the same 24 papers. Table 2 reports the error for each estimator.';
    input.focus();
    render();
  });
  undo.addEventListener('click', () => {
    if (previous === null) return;
    input.value = previous;
    previous = null;
    input.focus();
    render();
  });
  document.getElementById('live-fallback').hidden = true;
  form.hidden = false;
  render();
})();
