window.CLReports = (function () {
  const C = CLClassroom, U = CLClassUI;
  const { el, field, button, actions } = U;
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const TONES = ['primary', 'teal', 'amber', 'violet', 'rose', 'muted'];

  const numeric = value => value == null || value === '' ? null : (Number.isFinite(Number(value)) ? Number(value) : null);
  const average = values => {
    const list = (values || []).map(numeric).filter(value => value != null);
    return list.length ? list.reduce((sum, value) => sum + value, 0) / list.length : null;
  };
  const number = value => {
    const n = numeric(value);
    return n == null ? '—' : String(Number(n.toFixed(2)));
  };
  const percent = (part, whole) => numeric(whole) > 0 && numeric(part) != null ? 100 * numeric(part) / numeric(whole) : null;
  const formatPercent = value => {
    const n = numeric(value);
    return n == null ? '—' : Math.round(n) + '%';
  };
  const safeTone = tone => TONES.indexOf(tone) !== -1 ? tone : 'primary';

  function svg(tag, attributes) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [key, value] of Object.entries(attributes || {})) {
      if (value != null) node.setAttribute(key, String(value));
    }
    return node;
  }

  function download(name, text, type) {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const link = el('a', null, { href: url, download: name });
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  function csv(name, rows) {
    const text = rows.map(row => row.map(value => {
      const string = String(value ?? '');
      return '"' + (/^[=+@\-\t\r]/.test(string) ? "'" + string : string).replace(/"/g, '""') + '"';
    }).join(',')).join('\r\n');
    download(name, '\ufeff' + text, 'text/csv;charset=utf-8');
  }

  function emptyState(parent, title, description) {
    const box = el('div', null, { class: 'cl-empty-state', role: 'status' });
    box.append(el('strong', title));
    if (description) box.append(el('p', description));
    parent.append(box);
    return box;
  }

  function chartCard(parent, title, subtitle) {
    const card = el('section', null, { class: 'card cl-panel cl-chart-card' });
    card.append(el('h3', title));
    if (subtitle) card.append(el('p', subtitle, { class: 'cl-chart-sub' }));
    parent.append(card);
    return card;
  }

  function badge(text, tone) {
    return el('span', text, { class: 'cl-badge cl-badge-' + safeTone(tone) });
  }

  function personCell(title, subtitle) {
    const box = el('div', null, { class: 'cl-person' });
    box.append(el('strong', title));
    if (subtitle) box.append(el('span', subtitle, { class: 'cl-muted' }));
    return box;
  }

  function metrics(parent, values) {
    const grid = el('div', null, { class: 'cl-metrics' });
    for (const item of values) {
      const spec = Array.isArray(item) ? { label: item[0], value: item[1], hint: item[2] } : item;
      const tone = spec.tone ? ' cl-metric-' + safeTone(spec.tone) : '';
      const tile = el('div', null, { class: 'cl-metric' + tone });
      tile.append(el('span', spec.label, { class: 'cl-metric-label' }));
      tile.append(el('strong', spec.formatted != null ? spec.formatted : (spec.display != null ? spec.display : number(spec.value))));
      if (spec.hint) tile.append(el('span', spec.hint, { class: 'cl-metric-hint' }));
      grid.append(tile);
    }
    parent.append(grid);
    return grid;
  }

  function donut(parent, title, segments, options) {
    const settings = options || {};
    const card = chartCard(parent, title, settings.subtitle);
    const list = (segments || []).map((segment, index) => ({
      label: String(segment.label || ''),
      value: Math.max(0, numeric(segment.value) || 0),
      tone: safeTone(segment.tone || TONES[index % TONES.length])
    }));
    const total = list.reduce((sum, segment) => sum + segment.value, 0);
    if (!total) {
      emptyState(card, settings.emptyTitle || 'Chưa có dữ liệu', settings.emptyDescription || 'Số liệu sẽ xuất hiện khi có bản ghi.');
      return card;
    }
    const centerValue = settings.centerValue != null ? String(settings.centerValue) : String(total);
    const centerLabel = settings.centerLabel || 'tổng';
    const summary = list.map(segment => segment.label + ': ' + segment.value + ' (' + formatPercent(percent(segment.value, total)) + ')').join(', ');
    const chart = svg('svg', { viewBox: '0 0 120 120', class: 'cl-donut-chart', role: 'img', 'aria-label': title + '. ' + summary });
    const tooltip = svg('title');
    tooltip.textContent = summary;
    chart.append(tooltip);
    const radius = 44;
    const circumference = 2 * Math.PI * radius;
    chart.append(svg('circle', { class: 'cl-donut-track', cx: 60, cy: 60, r: radius, fill: 'none', 'stroke-width': 14 }));
    let offset = 0;
    for (const segment of list) {
      if (!segment.value) continue;
      const length = circumference * segment.value / total;
      const arc = svg('circle', {
        class: 'cl-donut-seg cl-tone-' + segment.tone,
        cx: 60, cy: 60, r: radius, fill: 'none', 'stroke-width': 14,
        'stroke-dasharray': length + ' ' + (circumference - length),
        'stroke-dashoffset': -offset,
        transform: 'rotate(-90 60 60)'
      });
      const tip = svg('title');
      tip.textContent = segment.label + ': ' + segment.value + ' (' + formatPercent(percent(segment.value, total)) + ')';
      arc.append(tip);
      chart.append(arc);
      offset += length;
    }
    const valueText = svg('text', { x: 60, y: 57, class: 'cl-donut-value', 'text-anchor': 'middle' });
    valueText.textContent = centerValue;
    const captionText = svg('text', { x: 60, y: 74, class: 'cl-donut-caption', 'text-anchor': 'middle' });
    captionText.textContent = centerLabel;
    chart.append(valueText, captionText);

    const layout = el('div', null, { class: 'cl-donut-layout' });
    layout.append(chart);
    const legend = el('ul', null, { class: 'cl-legend' });
    for (const segment of list) {
      const item = el('li');
      item.append(el('span', null, { class: 'cl-legend-dot cl-tone-' + segment.tone, 'aria-hidden': 'true' }));
      const text = el('span', null, { class: 'cl-legend-text' });
      text.append(el('span', segment.label), el('strong', segment.value + ' · ' + formatPercent(percent(segment.value, total))));
      item.append(text);
      legend.append(item);
    }
    layout.append(legend);
    card.append(layout);
    return card;
  }

  function columnChart(parent, title, values, options) {
    const settings = options || {};
    const card = chartCard(parent, title, settings.subtitle);
    const data = (values || []).map((entry, index) => ({
      label: String(entry[0]),
      value: Math.max(0, numeric(entry[1]) || 0),
      tone: safeTone(entry[2] || (settings.tones && settings.tones[index]) || 'primary')
    }));
    const total = data.reduce((sum, entry) => sum + entry.value, 0);
    if (!data.length || (settings.emptyWhenZero && total === 0)) {
      emptyState(card, settings.emptyTitle || 'Chưa có dữ liệu', settings.emptyDescription || 'Số liệu sẽ xuất hiện khi có bản ghi.');
      return card;
    }
    const W = 360, H = 220, left = 38, right = 12, top = 22, bottom = 46;
    const plotW = W - left - right, plotH = H - top - bottom;
    const maxRaw = Math.max(1, ...data.map(entry => entry.value));
    const tickCount = Math.min(4, Math.max(1, Math.ceil(maxRaw)));
    const max = Math.ceil(maxRaw / tickCount) * tickCount;
    const summary = data.map(entry => entry.label + ': ' + number(entry.value)).join(', ');
    const chart = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'cl-column-svg', role: 'img', 'aria-label': title + '. ' + summary });
    const tooltip = svg('title');
    tooltip.textContent = summary;
    chart.append(tooltip);
    for (let i = 0; i <= tickCount; i += 1) {
      const y = top + plotH - plotH * i / tickCount;
      chart.append(svg('line', { x1: left, x2: W - right, y1: y, y2: y, class: 'cl-axis-grid' }));
      const tick = svg('text', { x: left - 6, y: y + 3, 'text-anchor': 'end', class: 'cl-axis-label' });
      tick.textContent = number(max * i / tickCount);
      chart.append(tick);
    }
    const slot = plotW / data.length;
    const barWidth = Math.min(44, slot * 0.56);
    data.forEach((entry, index) => {
      const center = left + slot * (index + 0.5);
      const height = plotH * entry.value / max;
      const y = top + plotH - height;
      const bar = svg('rect', {
        x: center - barWidth / 2, y: y, width: barWidth, height: Math.max(0, height), rx: 4,
        class: 'cl-column-bar cl-tone-' + entry.tone
      });
      const tip = svg('title');
      tip.textContent = entry.label + ': ' + number(entry.value);
      bar.append(tip);
      chart.append(bar);
      const value = svg('text', { x: center, y: Math.max(top + 10, y - 6), 'text-anchor': 'middle', class: 'cl-column-value' });
      value.textContent = number(entry.value);
      chart.append(value);
      const short = entry.label.length > 11 ? entry.label.slice(0, 10) + '…' : entry.label;
      const label = svg('text', { x: center, y: top + plotH + 20, 'text-anchor': 'middle', class: 'cl-axis-label cl-axis-x' });
      label.textContent = short;
      const labelTip = svg('title');
      labelTip.textContent = entry.label;
      label.append(labelTip);
      chart.append(label);
    });
    card.append(chart);
    return card;
  }

  function bars(parent, title, values, options) {
    const settings = options || {};
    const card = chartCard(parent, title, settings.subtitle);
    const data = (values || []).map((entry, index) => {
      if (Array.isArray(entry)) {
        return { label: String(entry[0]), value: numeric(entry[1]), tone: safeTone(settings.tone || TONES[0]) };
      }
      return { label: String(entry.label), value: numeric(entry.value), tone: safeTone(entry.tone || (settings.tones && settings.tones[index]) || settings.tone || TONES[0]) };
    }).filter(entry => entry.value != null);
    if (!data.length) {
      emptyState(card, settings.emptyTitle || 'Chưa có dữ liệu', settings.emptyDescription || 'Số liệu sẽ xuất hiện khi có bản ghi.');
      return card;
    }
    const max = settings.max != null ? Number(settings.max) : Math.max(1, ...data.map(entry => entry.value));
    const list = el('div', null, { class: 'cl-bars' });
    for (const entry of data) {
      const row = el('div', null, { class: 'cl-bar-row' });
      const head = el('div', null, { class: 'cl-bar-head' });
      head.append(el('span', entry.label, { class: 'cl-bar-label' }));
      head.append(el('strong', settings.format ? settings.format(entry.value) : number(entry.value), { class: 'cl-bar-value' }));
      const track = el('div', null, { class: 'cl-bar-track', 'aria-hidden': 'true' });
      const fill = el('div', null, { class: 'cl-bar-fill cl-tone-' + entry.tone });
      fill.style.width = Math.max(0, Math.min(100, max > 0 ? entry.value / max * 100 : 0)) + '%';
      track.append(fill);
      row.append(head, track);
      list.append(row);
    }
    card.append(list);
    return card;
  }

  function stackedBars(parent, title, rows, options) {
    const settings = options || {};
    const card = chartCard(parent, title, settings.subtitle);
    const data = (rows || []).map((row, rowIndex) => ({
      label: String(row.label || ''),
      parts: (row.parts || []).map((part, index) => ({
        label: String(part.label || ''),
        value: Math.max(0, numeric(part.value) || 0),
        tone: safeTone(part.tone || TONES[(rowIndex + index) % TONES.length])
      }))
    }));
    const totals = data.map(row => row.parts.reduce((sum, part) => sum + part.value, 0));
    const maxTotal = Math.max(0, ...totals);
    if (!data.length || maxTotal === 0) {
      emptyState(card, settings.emptyTitle || 'Chưa có dữ liệu', settings.emptyDescription || 'Số liệu sẽ xuất hiện khi có bản ghi.');
      return card;
    }
    const legendItems = [];
    const seen = new Set();
    for (const row of data) {
      for (const part of row.parts) {
        if (!seen.has(part.label)) {
          seen.add(part.label);
          legendItems.push({ label: part.label, tone: part.tone });
        }
      }
    }
    const legend = el('ul', null, { class: 'cl-legend cl-legend-inline' });
    for (const item of legendItems) {
      const li = el('li');
      li.append(el('span', null, { class: 'cl-legend-dot cl-tone-' + item.tone, 'aria-hidden': 'true' }), el('span', item.label));
      legend.append(li);
    }
    card.append(legend);
    const list = el('div', null, { class: 'cl-stack-list' });
    data.forEach((row, rowIndex) => {
      const total = totals[rowIndex];
      const wrap = el('div', null, { class: 'cl-stack-row' });
      const head = el('div', null, { class: 'cl-bar-head' });
      head.append(el('span', row.label, { class: 'cl-bar-label' }), el('strong', String(total), { class: 'cl-bar-value' }));
      const track = el('div', null, { class: 'cl-stack-track', role: 'img', 'aria-label': row.label + ': ' + row.parts.map(part => part.label + ' ' + part.value).join(', ') });
      for (const part of row.parts) {
        if (!part.value) continue;
        const segment = el('span', null, { class: 'cl-stack-seg cl-tone-' + part.tone, title: part.label + ': ' + part.value });
        segment.style.width = (part.value / maxTotal * 100) + '%';
        track.append(segment);
      }
      wrap.append(head, track);
      list.append(wrap);
    });
    card.append(list);
    return card;
  }

  function table(parent, options) {
    const rows = options.rows || [];
    if (!rows.length) {
      emptyState(parent, options.emptyTitle || 'Chưa có dữ liệu', options.emptyDescription || '');
      return null;
    }
    const wrap = el('div', null, { class: 'cl-table-wrap' });
    const node = el('table', null, { class: 'cl-data-table' });
    node.append(el('caption', options.caption || options.title || 'Bảng dữ liệu', { class: 'visually-hidden' }));
    const head = el('thead');
    const headRow = el('tr');
    for (const column of options.columns) {
      headRow.append(el('th', column.label, { scope: 'col', class: column.className || null }));
    }
    head.append(headRow);
    const body = el('tbody');
    for (const row of rows) {
      const tr = el('tr');
      for (const column of options.columns) {
        const td = el('td', null, { 'data-label': column.label, class: column.className || null });
        const value = column.value(row);
        if (value && value.nodeType) td.append(value);
        else td.textContent = value == null || value === '' ? '—' : String(value);
        tr.append(td);
      }
      body.append(tr);
    }
    node.append(head, body);
    wrap.append(node);
    parent.append(wrap);
    return node;
  }

  // Backwards-compatible helper used by the admin course editor.
  function chart(parent, title, values) {
    return bars(parent, title, values);
  }

  function distribution(scores) {
    const bins = [['<4', 0], ['4–5,4', 0], ['5,5–6,9', 0], ['7–8,4', 0], ['8,5–10', 0]];
    for (const score of scores) {
      const value = numeric(score);
      if (value == null) continue;
      bins[value < 4 ? 0 : value < 5.5 ? 1 : value < 7 ? 2 : value < 8.5 ? 3 : 4][1] += 1;
    }
    return bins;
  }

  function stats(root) {
    const courseList = CLAPI.coursesForCurrentInstructor();
    if (!courseList.length) {
      emptyState(root, 'Chưa có khóa học phụ trách', 'Tài khoản của bạn chưa được phân công vào nhóm môn nào đang mở.');
      return;
    }
    const filters = el('section', null, { class: 'card cl-panel cl-filter-panel' });
    filters.append(el('h2', 'Bộ lọc & ngưỡng cảnh báo'));
    const filterGrid = el('div', null, { class: 'cl-filter-grid' });
    filters.append(filterGrid);
    root.append(filters);
    const config = CLStore.getObject('systemConfig', CL_DATA.systemConfig) || {};
    const course = field(filterGrid, 'Khóa học', courseList[0].id, { choices: courseList.map(row => [row.id, row.title]) });
    const weak = field(filterGrid, 'Ngưỡng điểm cảnh báo', config.weakStudentScoreThreshold ?? 5, { type: 'number', min: 0, max: 10, step: '.1' });
    const missing = field(filterGrid, 'Ngưỡng số bài chưa nộp', config.weakStudentMissingLimit ?? 2, { type: 'number', min: 1 });
    const days = field(filterGrid, 'Số ngày không hoạt động', config.inactiveDaysAlert ?? 7, { type: 'number', min: 1 });
    const only = field(filterGrid, 'Chỉ hiện sinh viên cần cảnh báo', false, { type: 'checkbox' });
    const report = el('div', null, { class: 'cl-report' });
    root.append(report);

    function draw() {
      report.replaceChildren();
      const courseId = course.value;
      const courseRow = C.find('courses', courseId);
      const courseTitle = courseRow?.shortTitle || courseRow?.title || courseId;
      const tasks = C.published('assignments').filter(row => row.courseId === courseId);
      const exams = C.published('exams').filter(row => row.courseId === courseId);
      const lectures = C.published('classLectures').filter(row => row.courseId === courseId);
      const submissions = C.rows('assignmentSubmissions').filter(row => tasks.some(task => task.id === row.assignmentId));
      const attempts = C.rows('examAttempts').filter(row => row.autoGraded && exams.some(exam => exam.id === row.examId));
      const students = C.rows('accounts').filter(row => row.role === 'student' && ['active', 'approved'].includes(row.status) &&
        ((row.targetCourseIds || []).includes(courseId) || submissions.some(item => item.studentId === row.id) || attempts.some(item => item.studentId === row.id)));
      const weakThreshold = numeric(weak.value) != null ? numeric(weak.value) : numeric(config.weakStudentScoreThreshold);
      const missingLimit = Math.max(1, numeric(missing.value) ?? numeric(config.weakStudentMissingLimit) ?? 2);
      const inactiveDays = Math.max(1, numeric(days.value) ?? numeric(config.inactiveDaysAlert) ?? 7);

      const data = students.map(student => {
        const work = submissions.filter(item => item.studentId === student.id);
        const tests = attempts.filter(item => item.studentId === student.id);
        const assignment = average(work.filter(row => row.status === 'graded').map(row => {
          const task = tasks.find(item => item.id === row.assignmentId);
          return task && task.maxScore > 0 && numeric(row.score) != null ? numeric(row.score) * 10 / task.maxScore : null;
        }));
        const exam = average(tests.filter(row => row.maxScore > 0).map(row => numeric(row.score) * 10 / row.maxScore));
        const mean = average([assignment, exam]);
        const absent = tasks.filter(task => !work.some(row => row.assignmentId === task.id));
        const timestamps = [student.joinedAt, ...work.flatMap(row => [row.submittedAt, row.updatedAt]), ...tests.flatMap(row => [row.submittedAt, row.updatedAt])]
          .map(Date.parse).filter(Number.isFinite);
        const last = timestamps.length ? Math.max(...timestamps) : 0;
        const marks = CLStore.read('lecture-marks-' + student.id, {}) || {};
        const read = lectures.filter(lecture => marks[lecture.id] === 'read').length;
        const reasons = [
          mean != null && mean < weakThreshold && { label: 'Điểm thấp', tone: 'rose' },
          absent.length >= missingLimit && { label: 'Thiếu ' + absent.length + ' bài', tone: 'primary' },
          last > 0 && Date.now() - last > inactiveDays * 86400000 && { label: 'Ít hoạt động', tone: 'amber' }
        ].filter(Boolean);
        return { student, work, tests, assignment, exam, mean, absent, reasons, read };
      });
      const scores = data.map(item => item.mean).filter(value => value != null);
      const studentIds = new Set(students.map(student => student.id));
      const submissionPairs = new Set(submissions
        .map(item => item.assignmentId + '|' + item.studentId)
        .filter(key => studentIds.has(key.split('|')[1])));
      const expected = students.length * tasks.length;
      const submittedCount = submissionPairs.size;
      const lateCount = new Set(submissions
        .filter(row => row.late || row.status === 'late')
        .map(row => row.assignmentId + '|' + row.studentId)
        .filter(key => studentIds.has(key.split('|')[1]))).size;
      const onTimeCount = Math.max(0, submittedCount - lateCount);
      const missingCount = Math.max(0, expected - submittedCount);
      const rate = percent(submittedCount, expected);
      const warningCount = data.filter(row => row.reasons.length).length;
      const materialValues = [];
      for (const task of tasks) {
        const mean = average(submissions.filter(row => row.assignmentId === task.id && row.status === 'graded').map(row => task.maxScore > 0 && numeric(row.score) != null ? numeric(row.score) * 10 / task.maxScore : null));
        if (mean != null) materialValues.push({ label: task.title, value: mean, tone: 'primary' });
      }
      for (const exam of exams) {
        const mean = average(attempts.filter(row => row.examId === exam.id && row.maxScore > 0).map(row => numeric(row.score) * 10 / row.maxScore));
        if (mean != null) materialValues.push({ label: exam.title, value: mean, tone: 'teal' });
      }
      const visible = data.filter(row => !only.checked || row.reasons.length);

      const toolbar = el('div', null, { class: 'cl-report-toolbar' });
      const heading = el('div');
      heading.append(el('h2', 'Báo cáo · ' + courseTitle), el('p', 'Chỉ số tính trực tiếp từ học liệu, bài nộp và lượt kiểm tra đã đăng của khóa học.', { class: 'cl-muted' }));
      toolbar.append(heading);
      toolbar.append(button('Xuất báo cáo CSV', () => csv('calculuslab-' + courseId + '.csv', [
        ['Sinh viên', 'Mã sinh viên', 'Điểm bài tập', 'Điểm kiểm tra', 'Điểm TB', 'Đã đọc', 'Cảnh báo'],
        ...visible.map(row => [
          row.student.name,
          row.student.studentCode || row.student.code || '',
          number(row.assignment),
          number(row.exam),
          number(row.mean),
          lectures.length ? row.read + '/' + lectures.length : '—',
          row.reasons.map(reason => reason.label).join('; ')
        ])
      ])));
      report.append(toolbar);

      metrics(report, [
        { label: 'Sĩ số', value: students.length, hint: tasks.length + ' bài tập · ' + exams.length + ' đề đã đăng', tone: 'primary' },
        { label: 'Tỉ lệ nộp bài', value: rate, formatted: formatPercent(rate), hint: submittedCount + '/' + expected + ' lượt dự kiến', tone: 'teal' },
        { label: 'Lượt kiểm tra', value: attempts.length, hint: exams.length ? exams.length + ' đề đã đăng' : 'Chưa có đề đã đăng', tone: 'violet' },
        { label: 'Điểm TB / 10', value: average(scores), hint: scores.length + ' điểm đã chấm', tone: 'amber' },
        { label: 'Cần cảnh báo', value: warningCount, hint: data.length ? formatPercent(percent(warningCount, data.length)) + ' sĩ số' : '—', tone: warningCount ? 'rose' : 'teal' },
        { label: 'Học liệu đã đăng', value: lectures.length + tasks.length + exams.length, hint: lectures.length + ' bài giảng · ' + tasks.length + ' bài tập · ' + exams.length + ' đề', tone: 'primary' }
      ]);

      const figures = el('div', null, { class: 'cl-dashboard-grid' });
      report.append(figures);
      donut(figures, 'Tiến độ nộp bài tập', [
        { label: 'Đúng hạn / đã nộp', value: onTimeCount, tone: 'primary' },
        { label: 'Nộp muộn', value: lateCount, tone: 'amber' },
        { label: 'Chưa nộp', value: missingCount, tone: 'muted' }
      ], {
        subtitle: submittedCount + ' lượt đã nộp trên ' + expected + ' lượt dự kiến',
        centerValue: formatPercent(rate),
        centerLabel: 'đã nộp',
        emptyTitle: 'Chưa có bài tập để theo dõi',
        emptyDescription: 'Đăng bài tập cho khóa học và đảm bảo có sinh viên trong lớp để tính tỉ lệ nộp.'
      });
      columnChart(figures, 'Phổ điểm (thang 10)', distribution(scores), {
        emptyWhenZero: true,
        emptyTitle: 'Chưa có điểm',
        emptyDescription: 'Điểm sẽ xuất hiện sau khi bài tập được chấm hoặc sinh viên nộp bài kiểm tra.'
      });
      bars(figures, 'Điểm trung bình theo học liệu', materialValues, {
        max: 10,
        format: value => number(value) + '/10',
        emptyTitle: 'Chưa có kết quả chấm',
        emptyDescription: 'Chưa có bài tập nào được chấm hoặc lượt kiểm tra nào hoàn tất cho khóa học này.'
      });

      const tablePanel = el('section', null, { class: 'card cl-panel' });
      tablePanel.append(el('h2', only.checked ? 'Sinh viên cần cảnh báo' : 'Danh sách sinh viên & cảnh báo'));
      report.append(tablePanel);
      table(tablePanel, {
        caption: 'Danh sách sinh viên khóa ' + courseTitle,
        columns: [
          { label: 'Sinh viên', value: row => personCell(row.student.name, [row.student.studentCode || row.student.code, row.student.className].filter(Boolean).join(' · ')) },
          { label: 'Điểm bài tập', value: row => number(row.assignment) },
          { label: 'Điểm kiểm tra', value: row => number(row.exam) },
          { label: 'Điểm TB', value: row => number(row.mean) },
          { label: 'Đã đọc', value: row => lectures.length ? row.read + '/' + lectures.length : '—' },
          {
            label: 'Cảnh báo',
            value: row => {
              if (!row.reasons.length) return badge('Ổn định', 'teal');
              const list = el('div', null, { class: 'cl-badge-row' });
              for (const reason of row.reasons) list.append(badge(reason.label, reason.tone));
              return list;
            }
          }
        ],
        rows: visible,
        emptyTitle: only.checked ? 'Không có sinh viên cần cảnh báo' : 'Chưa có sinh viên trong khóa học',
        emptyDescription: only.checked ? 'Hãy tắt bộ lọc cảnh báo hoặc điều chỉnh ngưỡng để xem toàn bộ lớp.' : 'Sinh viên đang hoạt động thuộc khóa học này sẽ xuất hiện khi được duyệt hoặc có bài nộp.'
      });

      if (visible.length) {
        const detailPanel = el('section', null, { class: 'card cl-panel' });
        detailPanel.append(el('h2', 'Chi tiết theo sinh viên'));
        report.append(detailPanel);
        for (const row of visible) {
          const detail = el('details', null, { class: 'cl-subsection cl-student-detail' });
          const summary = el('summary');
          summary.append(el('strong', row.student.name), el('span', ' · TB ' + number(row.mean) + (row.reasons.length ? ' · ' + row.reasons.map(reason => reason.label).join(', ') : ' · Ổn định')));
          detail.append(summary);
          detail.append(el('p', 'Bài tập: ' + number(row.assignment) + ' · Kiểm tra: ' + number(row.exam) + ' · Đọc: ' + row.read + '/' + lectures.length));
          for (const work of row.work) {
            const task = tasks.find(item => item.id === work.assignmentId);
            detail.append(el('p', (task?.title || work.assignmentId) + ' · ' + (work.status === 'graded' ? number(work.score) + '/' + (task?.maxScore ?? '?') + (work.feedback ? ' · ' + work.feedback : '') : 'Chưa chấm')));
          }
          for (const test of row.tests) {
            const exam = exams.find(item => item.id === test.examId);
            detail.append(el('p', (exam?.title || test.examId) + ' · ' + number(test.score) + '/' + number(test.maxScore)));
          }
          if (row.absent.length) detail.append(el('p', 'Chưa nộp: ' + row.absent.map(task => task.title).join(', ')));
          actions(detail, button('Gửi nhắc nhở', async () => {
            CLAPI.requireInstructor(courseId);
            await C.notify(row.student.id, 'student', 'Nhắc học tập', row.reasons.map(reason => reason.label).join(' · ') || 'Hãy kiểm tra các học liệu của khóa.', courseId);
            U.status('Đã gửi nhắc nhở.');
          }));
          detailPanel.append(detail);
        }
      }
    }

    for (const input of [course, weak, missing, days, only]) input.onchange = draw;
    draw();
  }

  if (document.body.dataset.classPage === 'stats') {
    document.addEventListener('DOMContentLoaded', () => U.boot(['teacher', 'admin'], stats));
  }
  return { average, number, percent, formatPercent, metrics, chart, bars, columnChart, donut, stackedBars, table, emptyState, badge, person: personCell, distribution, csv, download };
})();
