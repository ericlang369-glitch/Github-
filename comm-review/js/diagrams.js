(function () {
  'use strict';

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function n(v) {
    return Math.round(v * 100) / 100;
  }

  function svg(vb, label, body) {
    return (
      '<svg class="diagram-svg" viewBox="' + vb + '" role="img" aria-label="' + esc(label) +
      '" xmlns="http://www.w3.org/2000/svg" style="font-family:var(--font-sans);display:block;width:100%;height:auto;">' +
      body +
      '</svg>'
    );
  }

  function rect(x, y, w, h, opts) {
    opts = opts || {};
    var rx = opts.rx != null ? opts.rx : 10;
    var fill = opts.fill || 'var(--surface)';
    var stroke = opts.stroke || 'var(--border)';
    var sw = opts.sw != null ? opts.sw : 1.25;
    var extra = '';
    if (opts.dash) extra += ' stroke-dasharray="' + opts.dash + '"';
    if (opts.fillOpacity != null) extra += ' fill-opacity="' + opts.fillOpacity + '"';
    if (opts.strokeOpacity != null) extra += ' stroke-opacity="' + opts.strokeOpacity + '"';
    if (opts.opacity != null) extra += ' opacity="' + opts.opacity + '"';
    return (
      '<rect x="' + n(x) + '" y="' + n(y) + '" width="' + n(w) + '" height="' + n(h) +
      '" rx="' + n(rx) + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + n(sw) + '"' + extra + '/>'
    );
  }

  function circle(cx, cy, r, opts) {
    opts = opts || {};
    var fill = opts.fill || 'var(--surface)';
    var stroke = opts.stroke || 'var(--border)';
    var sw = opts.sw != null ? opts.sw : 1.25;
    var extra = '';
    if (opts.dash) extra += ' stroke-dasharray="' + opts.dash + '"';
    if (opts.fillOpacity != null) extra += ' fill-opacity="' + opts.fillOpacity + '"';
    if (opts.strokeOpacity != null) extra += ' stroke-opacity="' + opts.strokeOpacity + '"';
    return (
      '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(r) +
      '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + n(sw) + '"' + extra + '/>'
    );
  }

  function line(x1, y1, x2, y2, opts) {
    opts = opts || {};
    var stroke = opts.stroke || 'var(--border-strong)';
    var sw = opts.sw != null ? opts.sw : 1.4;
    var extra = '';
    if (opts.dash) extra += ' stroke-dasharray="' + opts.dash + '"';
    if (opts.strokeOpacity != null) extra += ' stroke-opacity="' + opts.strokeOpacity + '"';
    if (opts.cap !== false) extra += ' stroke-linecap="round"';
    return (
      '<line x1="' + n(x1) + '" y1="' + n(y1) + '" x2="' + n(x2) + '" y2="' + n(y2) +
      '" stroke="' + stroke + '" stroke-width="' + n(sw) + '"' + extra + '/>'
    );
  }

  function path(d, opts) {
    opts = opts || {};
    var fill = opts.fill || 'none';
    var stroke = opts.stroke || 'var(--border-strong)';
    var sw = opts.sw != null ? opts.sw : 1.4;
    var extra = '';
    if (opts.dash) extra += ' stroke-dasharray="' + opts.dash + '"';
    if (opts.fillOpacity != null) extra += ' fill-opacity="' + opts.fillOpacity + '"';
    if (opts.strokeOpacity != null) extra += ' stroke-opacity="' + opts.strokeOpacity + '"';
    if (opts.cap !== false) extra += ' stroke-linecap="round" stroke-linejoin="round"';
    return '<path d="' + d + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + n(sw) + '"' + extra + '/>';
  }

  function text(x, y, str, opts) {
    opts = opts || {};
    var size = opts.size != null ? opts.size : 13;
    var weight = opts.weight != null ? opts.weight : 500;
    var fill = opts.fill || 'var(--text)';
    var anchor = opts.anchor || 'middle';
    var baseline = opts.baseline || 'central';
    var extra = '';
    if (opts.ls) extra += ' letter-spacing="' + opts.ls + '"';
    if (opts.opacity != null) extra += ' opacity="' + opts.opacity + '"';
    return (
      '<text x="' + n(x) + '" y="' + n(y) + '" font-size="' + n(size) + '" font-weight="' + weight +
      '" fill="' + fill + '" text-anchor="' + anchor + '" dominant-baseline="' + baseline + '"' + extra + '>' +
      esc(str) + '</text>'
    );
  }

  function arrowHead(tipX, tipY, angleRad, size, color) {
    var sz = size || 6.5;
    var spread = 0.5;
    var bx1 = tipX - sz * Math.cos(angleRad - spread);
    var by1 = tipY - sz * Math.sin(angleRad - spread);
    var bx2 = tipX - sz * Math.cos(angleRad + spread);
    var by2 = tipY - sz * Math.sin(angleRad + spread);
    return (
      '<polygon points="' + n(tipX) + ',' + n(tipY) + ' ' + n(bx1) + ',' + n(by1) + ' ' + n(bx2) + ',' + n(by2) +
      '" fill="' + (color || 'var(--border-strong)') + '"/>'
    );
  }

  function arrow(x1, y1, x2, y2, opts) {
    opts = opts || {};
    var color = opts.color || 'var(--border-strong)';
    var sw = opts.sw != null ? opts.sw : 1.5;
    var head = opts.head != null ? opts.head : 6.5;
    var ang = Math.atan2(y2 - y1, x2 - x1);
    var sx = opts.both ? x1 + (head * 0.7) * Math.cos(ang) : x1;
    var sy = opts.both ? y1 + (head * 0.7) * Math.sin(ang) : y1;
    var ex = x2 - (head * 0.7) * Math.cos(ang);
    var ey = y2 - (head * 0.7) * Math.sin(ang);
    var out = line(sx, sy, ex, ey, { stroke: color, sw: sw, dash: opts.dash, strokeOpacity: opts.strokeOpacity });
    out += arrowHead(x2, y2, ang, head, color);
    if (opts.both) out += arrowHead(x1, y1, ang + Math.PI, head, color);
    return out;
  }

  function curveArrow(x1, y1, cx, cy, x2, y2, opts) {
    opts = opts || {};
    var color = opts.color || 'var(--border-strong)';
    var sw = opts.sw != null ? opts.sw : 1.5;
    var head = opts.head != null ? opts.head : 6.5;
    var angEnd = Math.atan2(y2 - cy, x2 - cx);
    var d = 'M ' + n(x1) + ' ' + n(y1) + ' Q ' + n(cx) + ' ' + n(cy) + ' ' + n(x2) + ' ' + n(y2);
    var out = path(d, { stroke: color, sw: sw, dash: opts.dash, strokeOpacity: opts.strokeOpacity });
    out += arrowHead(x2, y2, angEnd, head, color);
    if (opts.both) {
      var angStart = Math.atan2(y1 - cy, x1 - cx);
      out += arrowHead(x1, y1, angStart, head, color);
    }
    return out;
  }

  function node(x, y, w, h, title, sub, opts) {
    opts = opts || {};
    var fill = opts.fill || 'var(--surface)';
    var stroke = opts.stroke || 'var(--border)';
    var sw = opts.sw != null ? opts.sw : 1.25;
    var tColor = opts.titleColor || 'var(--text)';
    var sColor = opts.subColor || 'var(--text-secondary)';
    var tSize = opts.titleSize != null ? opts.titleSize : 14;
    var sSize = opts.subSize != null ? opts.subSize : 11;
    var out = rect(x, y, w, h, { rx: opts.rx != null ? opts.rx : 11, fill: fill, stroke: stroke, sw: sw, dash: opts.dash, strokeOpacity: opts.strokeOpacity });
    var cx = x + w / 2;
    var subLines = sub ? String(sub).split('\n') : [];
    var sGap = sSize * 1.28;
    if (opts.top) {
      out += text(cx, y + h * 0.25, opts.top, { size: opts.topSize || 10.5, weight: 600, fill: opts.topColor || 'var(--text-muted)' });
      out += text(cx, y + h * 0.54, title, { size: tSize, weight: 700, fill: tColor });
      if (subLines.length === 1) {
        out += text(cx, y + h * 0.81, subLines[0], { size: sSize, weight: 500, fill: sColor });
      } else if (subLines.length > 1) {
        for (var si = 0; si < subLines.length; si++) {
          out += text(cx, y + h * 0.77 + (si - (subLines.length - 1) / 2) * sGap, subLines[si], { size: sSize, weight: 500, fill: sColor });
        }
      }
    } else if (subLines.length === 1) {
      out += text(cx, y + h * 0.36, title, { size: tSize, weight: 700, fill: tColor });
      out += text(cx, y + h * 0.69, subLines[0], { size: sSize, weight: 500, fill: sColor });
    } else if (subLines.length > 1) {
      out += text(cx, y + h * 0.28, title, { size: tSize, weight: 700, fill: tColor });
      var startY = y + h * 0.62 - ((subLines.length - 1) / 2) * sGap;
      for (var sj = 0; sj < subLines.length; sj++) {
        out += text(cx, startY + sj * sGap, subLines[sj], { size: sSize, weight: 500, fill: sColor });
      }
    } else {
      out += text(cx, y + h / 2, title, { size: tSize, weight: 700, fill: tColor });
    }
    return out;
  }

  function pill(cx, cy, w, h, label, opts) {
    opts = opts || {};
    var fill = opts.fill || 'var(--surface-subtle)';
    var stroke = opts.stroke || 'var(--border)';
    var color = opts.color || 'var(--text-secondary)';
    var size = opts.size != null ? opts.size : 11.5;
    var weight = opts.weight != null ? opts.weight : 600;
    return (
      rect(cx - w / 2, cy - h / 2, w, h, { rx: h / 2, fill: fill, stroke: stroke, sw: opts.sw != null ? opts.sw : 1, dash: opts.dash, strokeOpacity: opts.strokeOpacity }) +
      text(cx, cy, label, { size: size, weight: weight, fill: color })
    );
  }

  function frame(x, y, w, h, opts) {
    opts = opts || {};
    return rect(x, y, w, h, {
      rx: opts.rx != null ? opts.rx : 14,
      fill: opts.fill || 'var(--surface-subtle)',
      stroke: opts.stroke || 'var(--border)',
      sw: opts.sw != null ? opts.sw : 1,
      dash: opts.dash,
      strokeOpacity: opts.strokeOpacity
    });
  }

  var DIAGRAMS = {
    // 1. 拉斯韦尔 5W 线性链路 + 五研究领域标注
    '5w': function () {
      var cols = [
        { en: 'Who', cn: '谁', sub: '传者', field: '控制分析' },
        { en: 'Says What', cn: '说什么', sub: '信息', field: '内容分析' },
        { en: 'In Channel', cn: '何种渠道', sub: '媒介', field: '媒介分析' },
        { en: 'To Whom', cn: '对谁', sub: '受者', field: '受众分析' },
        { en: 'With Effect', cn: '有何效果', sub: '结果', field: '效果分析' }
      ];
      var w = 92, gap = 14, x0 = 22, y0 = 56, h = 68;
      var out = frame(10, 10, 540, 206, { rx: 16 });
      out += text(28, 32, '传播三要素：传者 · 信息 · 受者', { size: 12, weight: 600, fill: 'var(--text-secondary)', anchor: 'start' });
      out += pill(474, 32, 128, 22, '单向线性 · 无反馈', { fill: 'var(--warning-soft)', stroke: 'var(--warning)', strokeOpacity: 0.4, color: 'var(--warning)', size: 11 });

      for (var i = 0; i < cols.length; i++) {
        var c = cols[i];
        var x = x0 + i * (w + gap);
        var isCore = i === 0 || i === 1 || i === 3;
        out += node(x, y0, w, h, c.cn, c.sub, {
          top: c.en,
          topSize: 10,
          titleSize: 14,
          subSize: 10.5,
          fill: isCore ? 'var(--surface)' : 'var(--primary-soft)',
          stroke: isCore ? 'var(--border-strong)' : 'var(--primary-border)',
          topColor: isCore ? 'var(--text-muted)' : 'var(--primary)'
        });
        if (i < cols.length - 1) {
          out += arrow(x + w + 2, y0 + h / 2, x + w + gap - 2, y0 + h / 2, { color: 'var(--primary)', sw: 1.6, head: 5.8 });
        }
        out += line(x + w / 2, y0 + h + 2, x + w / 2, 140, { stroke: 'var(--border-strong)', sw: 1.1, dash: '3 3' });
        out += pill(x + w / 2, 154, 78, 26, c.field, { fill: 'var(--surface)', stroke: 'var(--primary-border)', color: 'var(--primary)', size: 11.5 });
      }

      out += rect(22, 180, 252, 24, { rx: 8, fill: 'var(--success-soft)', stroke: 'var(--success)', strokeOpacity: 0.35, sw: 1 });
      out += text(148, 192, '贡献：首拆过程 · 确立五大研究领域', { size: 11, weight: 600, fill: 'var(--success)' });
      out += rect(286, 180, 252, 24, { rx: 8, fill: 'var(--danger-soft)', stroke: 'var(--danger)', strokeOpacity: 0.35, sw: 1 });
      out += text(412, 192, '局限：单向无反馈 · 脱离社会网络', { size: 11, weight: 600, fill: 'var(--danger)' });
      return svg('0 0 560 226', '拉斯韦尔 5W 线性传播模式与五大研究领域', out);
    },

    // 2. 香农—韦弗模式
    'shannon-weaver': function () {
      var items = [
        { title: '信源', sub: 'Source', fill: 'var(--surface)', stroke: 'var(--border-strong)' },
        { title: '发射器', sub: '编码 Encode', fill: 'var(--surface)', stroke: 'var(--primary-border)' },
        { title: '信道', sub: 'Channel', fill: 'var(--primary-soft)', stroke: 'var(--primary)', tColor: 'var(--primary)' },
        { title: '接收器', sub: '解码 Decode', fill: 'var(--surface)', stroke: 'var(--primary-border)' },
        { title: '信宿', sub: 'Destination', fill: 'var(--surface)', stroke: 'var(--border-strong)' }
      ];
      var edgeLabels = [['讯息'], ['信号'], ['接收', '信号'], ['讯息']];
      var w = 82, gap = 28, x0 = 19, y0 = 64, h = 62;
      var out = frame(10, 10, 540, 250, { rx: 16 });
      out += text(280, 32, '香农—韦弗线性工程模式（引入编码、解码与噪音）', { size: 12.5, weight: 700, fill: 'var(--text-secondary)' });

      for (var i = 0; i < items.length; i++) {
        var it = items[i];
        var x = x0 + i * (w + gap);
        out += node(x, y0, w, h, it.title, it.sub, {
          fill: it.fill, stroke: it.stroke, titleColor: it.tColor, titleSize: 13.5, subSize: 10.2
        });
        if (i < items.length - 1) {
          var ax1 = x + w + 2;
          var ax2 = x + w + gap - 2;
          var mx = (ax1 + ax2) / 2;
          out += arrow(ax1, y0 + h / 2, ax2, y0 + h / 2, { color: 'var(--primary)', sw: 1.5, head: 5.5 });
          var el = edgeLabels[i];
          if (el.length === 1) {
            out += text(mx, y0 + h / 2 - 14, el[0], { size: 9.8, weight: 600, fill: 'var(--text-muted)' });
          } else {
            out += text(mx, y0 + h / 2 - 22, el[0], { size: 9.4, weight: 600, fill: 'var(--text-muted)' });
            out += text(mx, y0 + h / 2 - 11, el[1], { size: 9.4, weight: 600, fill: 'var(--text-muted)' });
          }
        }
      }

      // 发出 / 接收区分括号
      out += path('M 140 132 L 140 138 L 222 138 L 222 132', { stroke: 'var(--border-strong)', sw: 1 });
      out += text(181, 149, '发出讯息', { size: 10.5, fill: 'var(--text-muted)' });
      out += path('M 338 132 L 338 138 L 420 138 L 420 132', { stroke: 'var(--border-strong)', sw: 1 });
      out += text(379, 149, '接收讯息', { size: 10.5, fill: 'var(--text-muted)' });

      // 噪音源汇入信道
      var chCx = x0 + 2 * (w + gap) + w / 2;
      out += arrow(chCx, 174, chCx, y0 + h + 3, { color: 'var(--warning)', sw: 1.8, head: 6.5 });
      out += pill(chCx, 188, 120, 28, '噪音源（Noise）', { fill: 'var(--warning-soft)', stroke: 'var(--warning)', strokeOpacity: 0.55, color: 'var(--warning)', size: 12, weight: 700 });

      var noises = [
        { name: '物理噪声', note: '杂音 / 信号弱' },
        { name: '心理噪声', note: '情绪 / 偏见' },
        { name: '语义噪声', note: '语言符号差异' },
        { name: '生理噪声', note: '感官条件限制' }
      ];
      var nw = 118, ng = 12, nx0 = 26;
      for (var j = 0; j < noises.length; j++) {
        var nx = nx0 + j * (nw + ng);
        out += node(nx, 212, nw, 36, noises[j].name, noises[j].note, {
          rx: 9, fill: 'var(--surface)', stroke: 'var(--warning)', strokeOpacity: 0.35, titleSize: 11.5, subSize: 9.8, titleColor: 'var(--text)'
        });
      }
      return svg('0 0 560 268', '香农韦弗模式与四类噪音', out);
    },

    // 3. 德弗勒/施拉姆双向循环 + 竹内郁郎 + 丹斯螺旋
    'cybernetic-helix': function () {
      var out = frame(10, 10, 540, 304, { rx: 16 });

      // 左上：德弗勒 / 奥斯古德-施拉姆
      out += rect(22, 22, 250, 134, { rx: 12, fill: 'var(--surface)', stroke: 'var(--border)' });
      out += text(147, 38, '奥斯古德—施拉姆 / 德弗勒', { size: 12.5, weight: 700, fill: 'var(--text)' });
      out += text(147, 54, '双向循环 · 大众媒介介入反馈', { size: 10.2, fill: 'var(--text-muted)' });
      out += node(38, 82, 86, 48, '传者 / 受者', '编码 · 解码', { fill: 'var(--primary-soft)', stroke: 'var(--primary-border)', titleSize: 12, subSize: 10, titleColor: 'var(--primary)' });
      out += node(170, 82, 86, 48, '受者 / 传者', '解码 · 编码', { fill: 'var(--surface-subtle)', stroke: 'var(--border-strong)', titleSize: 12, subSize: 10 });
      out += curveArrow(126, 86, 147, 68, 168, 86, { color: 'var(--primary)', sw: 1.5, head: 5.5 });
      out += pill(147, 73, 34, 15, '讯息', { fill: 'var(--surface)', stroke: 'var(--primary-border)', color: 'var(--primary)', size: 9.5 });
      out += curveArrow(168, 126, 147, 142, 126, 126, { color: 'var(--success)', sw: 1.5, head: 5.5 });
      out += pill(147, 142, 34, 15, '反馈', { fill: 'var(--surface)', stroke: 'var(--success)', strokeOpacity: 0.45, color: 'var(--success)', size: 9.5 });

      // 右上：竹内郁郎模式
      out += rect(288, 22, 250, 134, { rx: 12, fill: 'var(--surface)', stroke: 'var(--border)' });
      out += text(413, 40, '竹内郁郎控制论模式', { size: 12.5, weight: 700, fill: 'var(--text)' });
      out += text(413, 57, '融合前二者 · 要素更完备', { size: 10.5, fill: 'var(--text-muted)' });
      out += node(299, 74, 64, 34, '发信方', '', { rx: 8, titleSize: 11 });
      out += arrow(365, 91, 379, 91, { color: 'var(--primary)', sw: 1.4, head: 4.8 });
      out += node(381, 74, 64, 34, '符号化', '', { rx: 8, fill: 'var(--primary-soft)', stroke: 'var(--primary-border)', titleSize: 11, titleColor: 'var(--primary)' });
      out += arrow(447, 91, 461, 91, { color: 'var(--primary)', sw: 1.4, head: 4.8 });
      out += node(463, 74, 64, 34, '解码/受方', '', { rx: 8, titleSize: 10.6 });
      out += pill(413, 122, 92, 20, '讯息 · 媒介', { fill: 'var(--surface-subtle)', stroke: 'var(--border)', size: 10.5 });
      out += path('M 495 110 L 495 139 L 331 139 L 331 113', { stroke: 'var(--success)', sw: 1.4, dash: '4 3' });
      out += arrowHead(331, 110, -Math.PI / 2, 5.5, 'var(--success)');
      out += text(413, 146, '持续反馈回路', { size: 9.8, weight: 600, fill: 'var(--success)' });

      // 下方：弗兰克·丹斯螺旋模式
      out += rect(22, 168, 516, 134, { rx: 12, fill: 'var(--surface)', stroke: 'var(--border)' });
      out += text(280, 187, '弗兰克·丹斯“螺旋”演进模式（Helical Model）', { size: 12.5, weight: 700, fill: 'var(--text)' });

      // 数学生成向上扩张的 3D 螺旋线
      var cx = 148;
      var turns = 3.5;
      var segs = 120;
      var ptsBack = [];
      var ptsFront = [];
      var lastX = 0, lastY = 0, prevX = 0, prevY = 0;
      for (var s = 0; s <= segs; s++) {
        var t = s / segs;
        var ang = t * turns * Math.PI * 2 - Math.PI / 2;
        var rx = 14 + t * 88;
        var ry = 3.5 + t * 11;
        var px = cx + rx * Math.cos(ang);
        var py = 274 - t * 62 + ry * Math.sin(ang);
        var isFront = Math.sin(ang) >= 0;
        var cmd = n(px) + ',' + n(py);
        if (s > 0) {
          var segD = 'M ' + n(prevX) + ' ' + n(prevY) + ' L ' + cmd;
          if (isFront) ptsFront.push(segD);
          else ptsBack.push(segD);
        }
        prevX = px; prevY = py;
        if (s === segs) { lastX = px; lastY = py; }
      }
      out += path(ptsBack.join(' '), { stroke: 'var(--primary)', sw: 1.5, strokeOpacity: 0.32 });
      out += path(ptsFront.join(' '), { stroke: 'var(--primary)', sw: 2.3 });
      // 末端向上箭头
      out += arrowHead(lastX, lastY - 1, -0.35, 7, 'var(--primary)');
      out += circle(cx, 274, 3.5, { fill: 'var(--primary)', stroke: 'var(--surface)', sw: 1 });
      out += text(cx, 289, '起点（既往经验）', { size: 9.8, fill: 'var(--text-muted)' });

      // 右侧要点卡片
      var bullets = [
        '非封闭原点循环，螺旋上升演化',
        '受先前传播影响，并持续塑造未来',
        '认知范围不断扩大，知识创造更多知识'
      ];
      for (var k = 0; k < bullets.length; k++) {
        var by = 218 + k * 26;
        out += circle(292, by, 3.5, { fill: 'var(--primary)', stroke: 'none' });
        out += text(304, by, bullets[k], { size: 11.8, weight: 500, fill: 'var(--text-secondary)', anchor: 'start' });
      }
      return svg('0 0 560 324', '控制论循环模式与丹斯螺旋演进对比图', out);
    },

    // 4. 拉扎斯菲尔德两级传播模式
    'two-step': function () {
      var out = frame(10, 10, 540, 240, { rx: 16 });
      out += text(139, 31, '第一级：信息传递', { size: 11, weight: 700, fill: 'var(--primary)' });
      out += text(342, 31, '第二级：解释、影响与调节', { size: 11, weight: 700, fill: 'var(--success)' });

      // 大众媒介
      out += node(26, 88, 104, 72, '大众媒介', 'Mass Media', { fill: 'var(--primary-soft)', stroke: 'var(--primary)', titleColor: 'var(--primary)', titleSize: 14.5, subSize: 10.5 });

      // 3 个意见领袖
      var leaders = [66, 124, 182];
      var audienceGroups = [
        [{ x: 378, y: 56 }, { x: 438, y: 66 }, { x: 496, y: 54 }],
        [{ x: 378, y: 116 }, { x: 444, y: 124 }, { x: 502, y: 114 }, { x: 416, y: 150 }],
        [{ x: 378, y: 184 }, { x: 442, y: 178 }, { x: 502, y: 188 }]
      ];
      // 受众内部社会网络连线
      var peerLinks = [
        [378, 56, 438, 66], [438, 66, 496, 54], [438, 66, 444, 124],
        [378, 116, 444, 124], [444, 124, 502, 114], [378, 116, 416, 150],
        [416, 150, 442, 178], [378, 184, 442, 178], [442, 178, 502, 188]
      ];
      out += rect(350, 44, 182, 162, { rx: 14, fill: 'var(--surface)', stroke: 'var(--border)', dash: '4 3' });
      out += text(441, 200, '嵌入式社会关系网络', { size: 10, fill: 'var(--text-muted)' });
      for (var p = 0; p < peerLinks.length; p++) {
        var pl = peerLinks[p];
        out += line(pl[0], pl[1], pl[2], pl[3], { stroke: 'var(--border-strong)', sw: 1, dash: '2 3' });
      }

      for (var i = 0; i < leaders.length; i++) {
        var ly = leaders[i];
        out += arrow(132, 124, 198, ly, { color: 'var(--primary)', sw: 1.6, head: 5.8 });
        out += pill(252, ly, 102, 34, '意见领袖 ' + (i + 1), { fill: 'var(--surface)', stroke: 'var(--primary-border)', color: 'var(--text)', size: 12, weight: 700, sw: 1.5 });
        var grp = audienceGroups[i];
        for (var j = 0; j < grp.length; j++) {
          if (j < 2 || i === 1 && j === 3) {
            out += arrow(305, ly, grp[j].x - 14, grp[j].y, { color: 'var(--success)', sw: 1.35, head: 5, strokeOpacity: 0.85 });
          }
          out += circle(grp[j].x, grp[j].y, 13, { fill: 'var(--success-soft)', stroke: 'var(--success)', strokeOpacity: 0.55, sw: 1.2 });
          out += text(grp[j].x, grp[j].y, '众', { size: 10, weight: 600, fill: 'var(--success)' });
        }
      }

      out += rect(26, 218, 506, 22, { rx: 8, fill: 'var(--surface)', stroke: 'var(--border)' });
      out += text(279, 229, '核心启示：受众具能动性 · 选择性吸收 · 奠定“媒介有限效果论”', { size: 11, weight: 600, fill: 'var(--text-secondary)' });
      return svg('0 0 560 260', '拉扎斯菲尔德两级传播模式', out);
    },

    // 5. 四功能对照 + 正负三功能
    'four-functions': function () {
      var rows = [
        { content: '新闻', action: '报道', fn: '监测环境', desc: '报告环境变化与动态' },
        { content: '言论', action: '劝服', fn: '协调社会', desc: '聚合意见促一致行动' },
        { content: '知识', action: '教育', fn: '传承遗产', desc: '传递规范与文化经验' },
        { content: '文艺', action: '娱乐', fn: '调节身心', desc: '休养生息与情绪舒缓' }
      ];
      var out = frame(10, 10, 540, 286, { rx: 16 });
      out += text(280, 30, '四功能说对照（拉斯韦尔 + 赖特）', { size: 12.5, weight: 700, fill: 'var(--text)' });
      out += text(124, 49, '传播内容 · 手段', { size: 10.5, weight: 600, fill: 'var(--text-muted)' });
      out += text(254, 49, '相对 · 双向', { size: 10.5, weight: 600, fill: 'var(--primary)' });
      out += text(412, 49, '社会功能', { size: 10.5, weight: 600, fill: 'var(--text-muted)' });

      for (var i = 0; i < rows.length; i++) {
        var r = rows[i];
        var y = 62 + i * 38;
        out += rect(28, y, 188, 30, { rx: 9, fill: 'var(--surface)', stroke: 'var(--border)' });
        out += text(82, y + 15, r.content, { size: 12.5, weight: 700, fill: 'var(--text)' });
        out += pill(170, y + 15, 58, 20, '“' + r.action + '”', { fill: 'var(--surface-subtle)', stroke: 'var(--border)', color: 'var(--text-secondary)', size: 10.5 });

        out += arrow(222, y + 15, 284, y + 15, { both: true, color: 'var(--primary)', sw: 1.4, head: 5 });

        out += rect(290, y, 242, 30, { rx: 9, fill: 'var(--primary-soft)', stroke: 'var(--primary-border)' });
        out += text(336, y + 15, r.fn, { size: 12.5, weight: 700, fill: 'var(--primary)' });
        out += text(448, y + 15, r.desc, { size: 10.5, fill: 'var(--text-secondary)' });
      }

      out += line(28, 222, 532, 222, { stroke: 'var(--border)', sw: 1, dash: '4 3' });
      out += text(280, 237, '正负三功能说（拉扎斯菲尔德 & 默顿）', { size: 12, weight: 700, fill: 'var(--text)' });

      out += node(28, 250, 158, 36, '＋ 授予地位', '正功能 · 产生知名度', { rx: 9, fill: 'var(--success-soft)', stroke: 'var(--success)', strokeOpacity: 0.4, titleColor: 'var(--success)', titleSize: 12, subSize: 9.8 });
      out += node(201, 250, 158, 36, '＋ 促进规范实行', '正功能 · 纳入协调劝服', { rx: 9, fill: 'var(--success-soft)', stroke: 'var(--success)', strokeOpacity: 0.4, titleColor: 'var(--success)', titleSize: 12, subSize: 9.8 });
      out += node(374, 250, 158, 36, '－ 麻醉精神', '负功能 · 疏于现实行动', { rx: 9, fill: 'var(--danger-soft)', stroke: 'var(--danger)', strokeOpacity: 0.4, titleColor: 'var(--danger)', titleSize: 12, subSize: 9.8 });

      return svg('0 0 560 306', '传播四功能对照与正负三功能说', out);
    },

    // 6. 四大奠基人 + 集大成者施拉姆架构星图
    'five-founders': function () {
      var out = frame(10, 10, 540, 286, { rx: 16 });
      var cx = 280, cy = 152;

      // 外围柔光轨道
      out += circle(cx, cy, 108, { fill: 'none', stroke: 'var(--primary-border)', sw: 1, dash: '4 4' });

      // 连线（从四大奠基人汇聚到施拉姆）
      var cards = [
        { x: 26, y: 54, w: 174, h: 66, title: '拉斯韦尔', sub: '5W 模式 · 政治传播 · 内容分析', tag: '政治学' },
        { x: 360, y: 54, w: 174, h: 66, title: '库尔特·卢因', sub: '场论 · 群体动力 · 把关人理论', tag: '心理学' },
        { x: 26, y: 186, w: 174, h: 66, title: '拉扎斯菲尔德', sub: '两级传播 · 实地调查法', tag: '社会学' },
        { x: 360, y: 186, w: 174, h: 66, title: '卡尔·霍夫兰', sub: '劝服传播 · 控制实验法', tag: '实验心理' }
      ];
      var tips = [
        { x1: 200, y1: 102, x2: 234, y2: 128 },
        { x1: 360, y1: 102, x2: 326, y2: 128 },
        { x1: 200, y1: 204, x2: 234, y2: 176 },
        { x1: 360, y1: 204, x2: 326, y2: 176 }
      ];
      for (var i = 0; i < cards.length; i++) {
        out += arrow(tips[i].x1, tips[i].y1, tips[i].x2, tips[i].y2, { color: 'var(--primary)', sw: 1.4, head: 5.5, strokeOpacity: 0.75 });
        out += node(cards[i].x, cards[i].y, cards[i].w, cards[i].h, cards[i].title, cards[i].sub, {
          top: cards[i].tag, topSize: 10, topColor: 'var(--primary)', titleSize: 14, subSize: 10.2,
          fill: 'var(--surface)', stroke: 'var(--border-strong)'
        });
      }

      // 中心施拉姆
      out += circle(cx, cy, 56, { fill: 'var(--primary-soft)', stroke: 'var(--primary)', sw: 2 });
      out += text(cx, cy - 16, '集大成者', { size: 10, weight: 700, fill: 'var(--primary)' });
      out += text(cx, cy + 2, '威尔伯·施拉姆', { size: 13.5, weight: 800, fill: 'var(--text)' });
      out += text(cx, cy + 20, '推动学科独立', { size: 10.2, weight: 600, fill: 'var(--text-secondary)' });

      // 顶部/底部理论渊源小徽
      out += pill(280, 30, 198, 22, '技术渊源：香农 & 韦弗（信息论）', { fill: 'var(--surface)', stroke: 'var(--border)', color: 'var(--text-secondary)', size: 10.5 });
      out += pill(280, 274, 206, 22, '社会互动渊源：库利（镜中我理论）', { fill: 'var(--surface)', stroke: 'var(--border)', color: 'var(--text-secondary)', size: 10.5 });
      return svg('0 0 560 306', '传播学四大奠基人与集大成者施拉姆架构星图', out);
    },

    // 7. 库利“镜中我”三阶段循环
    'looking-glass': function () {
      var out = frame(10, 10, 540, 240, { rx: 16 });
      // 顺时针弧线循环
      out += curveArrow(352, 74, 444, 90, 446, 152, { color: 'var(--primary)', sw: 1.8, head: 6.5 });
      out += curveArrow(358, 206, 280, 228, 202, 206, { color: 'var(--primary)', sw: 1.8, head: 6.5 });
      out += curveArrow(114, 152, 116, 90, 208, 74, { color: 'var(--primary)', sw: 1.8, head: 6.5 });

      // 中心镜像标识
      out += circle(280, 146, 40, { fill: 'var(--surface)', stroke: 'var(--primary-border)', sw: 1.5, dash: '3 3' });
      out += line(280, 118, 280, 174, { stroke: 'var(--primary)', sw: 1, strokeOpacity: 0.35 });
      out += text(280, 140, '镜中我', { size: 13.5, weight: 800, fill: 'var(--primary)' });
      out += text(280, 158, '社会互动', { size: 10, weight: 600, fill: 'var(--text-muted)' });

      // 3 阶段卡片
      out += node(196, 26, 168, 58, '① 想象形象', '想象自己在他人眼中的样子', { fill: 'var(--primary-soft)', stroke: 'var(--primary)', titleColor: 'var(--primary)', titleSize: 13.5, subSize: 10.5 });
      out += node(356, 156, 174, 58, '② 想象评价', '推测他人对该形象的态度评价', { fill: 'var(--surface)', stroke: 'var(--border-strong)', titleSize: 13.5, subSize: 10.5 });
      out += node(30, 156, 174, 58, '③ 自我感受与调整', '产生自豪/羞愧并修正行为', { fill: 'var(--success-soft)', stroke: 'var(--success)', strokeOpacity: 0.5, titleColor: 'var(--success)', titleSize: 13, subSize: 10.5 });

      out += pill(448, 108, 60, 18, '内在推断', { fill: 'var(--surface-subtle)', stroke: 'var(--border)', color: 'var(--primary)', size: 9.8 });
      out += text(280, 232, '情绪反馈 · 行为修正', { size: 10.5, weight: 600, fill: 'var(--text-secondary)' });
      out += pill(112, 108, 68, 18, '再进入互动', { fill: 'var(--surface-subtle)', stroke: 'var(--border)', color: 'var(--primary)', size: 9.8 });
      return svg('0 0 560 260', '库利镜中我三阶段循环图', out);
    },

    // 8. 人类五次传播革命时间轴
    'five-revolutions': function () {
      var stages = [
        { n: '1', name: '语言', time: '约十万年前', desc: '口语 · 面对面', side: -1 },
        { n: '2', name: '文字', time: '公元前3500年', desc: '石板/竹简/纸', side: 1 },
        { n: '3', name: '印刷', time: '15世纪', desc: '活字 · 可复制', side: -1 },
        { n: '4', name: '电子与视听', time: '19世纪—20世纪末', desc: 'KDKA · BBC', side: 1 },
        { n: '5', name: '网络与 AI', time: '20世纪末至今', desc: '互动 · 算法智能', side: -1, hot: true }
      ];
      var out = frame(10, 10, 540, 246, { rx: 16 });
      var yLine = 118;
      // 主时间轴线
      out += line(32, yLine, 514, yLine, { stroke: 'var(--border-strong)', sw: 2.2 });
      out += arrow(510, yLine, 532, yLine, { color: 'var(--primary)', sw: 2.2, head: 7 });

      var xs = [72, 174, 276, 378, 480];
      for (var i = 0; i < stages.length; i++) {
        var st = stages[i];
        var cx = xs[i];
        var cardW = 104, cardH = 60;
        var cardY = st.side === -1 ? yLine - 22 - cardH : yLine + 22;
        out += line(cx, yLine, cx, st.side === -1 ? cardY + cardH : cardY, { stroke: st.hot ? 'var(--primary)' : 'var(--border-strong)', sw: 1.3 });
        out += node(cx - cardW / 2, cardY, cardW, cardH, st.name, st.desc, {
          top: st.time,
          topSize: 9.6,
          topColor: st.hot ? 'var(--primary)' : 'var(--text-muted)',
          titleSize: 13,
          subSize: 10,
          fill: st.hot ? 'var(--primary-soft)' : 'var(--surface)',
          stroke: st.hot ? 'var(--primary)' : 'var(--border-strong)',
          titleColor: st.hot ? 'var(--primary)' : 'var(--text)'
        });
        out += circle(cx, yLine, st.hot ? 12 : 10, { fill: st.hot ? 'var(--primary)' : 'var(--surface)', stroke: st.hot ? 'var(--surface)' : 'var(--primary)', sw: 2 });
        out += text(cx, yLine, st.n, { size: 10.5, weight: 800, fill: st.hot ? 'var(--surface)' : 'var(--primary)' });
      }

      // 底部演进趋势胶囊
      var trends = ['即时性 ↑', '互动性 ↑', '去中心化 ↑', '多媒体融合', '数据驱动'];
      var tw = 92, tg = 10, tx0 = 30;
      for (var k = 0; k < trends.length; k++) {
        out += pill(tx0 + k * (tw + tg) + tw / 2, 228, tw, 24, trends[k], {
          fill: k === 4 ? 'var(--primary-soft)' : 'var(--surface)',
          stroke: k === 4 ? 'var(--primary-border)' : 'var(--border)',
          color: k === 4 ? 'var(--primary)' : 'var(--text-secondary)',
          size: 10.8
        });
      }
      return svg('0 0 560 266', '人类五次传播革命时间轴', out);
    },

    // 9. 麦克卢汉热媒介 vs 冷媒介双轴坐标图
    'hot-cool-media': function () {
      var out = frame(10, 10, 540, 276, { rx: 16 });
      var x0 = 64, y0 = 240, plotW = 460, plotH = 212;
      var yTop = y0 - plotH;

      // 左上冷媒介 / 右下热媒介象限软底
      out += rect(x0, yTop, plotW / 2, plotH / 2, { rx: 8, fill: 'var(--primary-soft)', stroke: 'none', fillOpacity: 0.9 });
      out += rect(x0 + plotW / 2, yTop + plotH / 2, plotW / 2, plotH / 2, { rx: 8, fill: 'var(--warning-soft)', stroke: 'none', fillOpacity: 0.9 });
      out += rect(x0, yTop, plotW, plotH, { rx: 8, fill: 'none', stroke: 'var(--border)', sw: 1 });
      out += line(x0 + plotW / 2, yTop, x0 + plotW / 2, y0, { stroke: 'var(--border-strong)', sw: 1, dash: '4 4' });
      out += line(x0, yTop + plotH / 2, x0 + plotW, yTop + plotH / 2, { stroke: 'var(--border-strong)', sw: 1, dash: '4 4' });

      // 坐标轴与箭头
      out += arrow(x0, y0, x0 + plotW + 8, y0, { color: 'var(--text-secondary)', sw: 1.5, head: 6 });
      out += arrow(x0, y0, x0, yTop - 8, { color: 'var(--text-secondary)', sw: 1.5, head: 6 });
      out += text(x0 + plotW / 2, 266, '信息量 / 清晰度（低 → 高）', { size: 11.5, weight: 700, fill: 'var(--text-secondary)' });
      out += '<text x="30" y="' + n(yTop + plotH / 2) + '" font-size="11.5" font-weight="700" fill="var(--text-secondary)" text-anchor="middle" dominant-baseline="central" transform="rotate(-90 30 ' + n(yTop + plotH / 2) + ')">受众参与度（低 → 高）</text>';

      // 对角权衡虚线
      out += line(x0 + 30, yTop + 42, x0 + plotW - 30, y0 - 42, { stroke: 'var(--text-muted)', sw: 1, dash: '5 5', strokeOpacity: 0.45 });

      // 象限标题（置顶/置底远离所有数据点胶囊）
      out += text(x0 + 115, yTop + 14, '冷媒介 · Cool Media', { size: 12.2, weight: 800, fill: 'var(--primary)' });
      out += text(x0 + 115, yTop + 29, '低清晰度 · 需主动补全', { size: 9.8, fill: 'var(--text-secondary)' });
      out += text(x0 + plotW - 115, y0 - 27, '热媒介 · Hot Media', { size: 12.2, weight: 800, fill: 'var(--warning)' });
      out += text(x0 + plotW - 115, y0 - 12, '高清晰度 · 被动接收', { size: 9.8, fill: 'var(--text-secondary)' });

      // 数据点（胶囊与象限标题留出充裕间距）
      var cool = [
        { x: 100, y: 90, t: '谈话' },
        { x: 158, y: 98, t: '电话' },
        { x: 214, y: 90, t: '漫画' },
        { x: 126, y: 124, t: '讲故事' },
        { x: 236, y: 124, t: '早期电视' }
      ];
      var hot = [
        { x: 324, y: 162, t: '广播' },
        { x: 382, y: 184, t: '报纸/杂志' },
        { x: 432, y: 156, t: '印刷文字' },
        { x: 472, y: 192, t: '照片' },
        { x: 496, y: 166, t: '电影' }
      ];
      for (var i = 0; i < cool.length; i++) {
        out += circle(cool[i].x, cool[i].y, 4.2, { fill: 'var(--primary)', stroke: 'var(--surface)', sw: 1.5 });
        out += pill(cool[i].x, cool[i].y - 16, cool[i].t.length * 11.5 + 14, 18, cool[i].t, { fill: 'var(--surface)', stroke: 'var(--primary-border)', color: 'var(--primary)', size: 10 });
      }
      for (var j = 0; j < hot.length; j++) {
        out += circle(hot[j].x, hot[j].y, 4.2, { fill: 'var(--warning)', stroke: 'var(--surface)', sw: 1.5 });
        out += pill(hot[j].x, hot[j].y - 16, hot[j].t.length * 11.5 + 14, 18, hot[j].t, { fill: 'var(--surface)', stroke: 'var(--warning)', strokeOpacity: 0.45, color: 'var(--warning)', size: 10 });
      }
      return svg('0 0 560 296', '麦克卢汉热媒介与冷媒介双轴坐标对比图', out);
    },

    // 10. 戈夫曼前/后台 -> 梅罗维茨区域重构
    'meyrowitz-stage': function () {
      var out = frame(10, 10, 540, 250, { rx: 16 });

      // 左面板：戈夫曼
      out += rect(24, 24, 198, 222, { rx: 12, fill: 'var(--surface)', stroke: 'var(--border)' });
      out += text(123, 44, '戈夫曼 · 物理场所', { size: 12.5, weight: 700, fill: 'var(--text)' });
      out += text(123, 60, '墙面隔离 · 行为边界清晰', { size: 10.2, fill: 'var(--text-muted)' });
      out += node(40, 78, 166, 66, '前台 Front Stage', '公开表演 · 遵循社会规范', { fill: 'var(--primary-soft)', stroke: 'var(--primary-border)', titleColor: 'var(--primary)', titleSize: 13, subSize: 10.2 });
      out += line(38, 158, 208, 158, { stroke: 'var(--text)', sw: 3 });
      out += pill(123, 158, 86, 18, '硬性物理隔离', { fill: 'var(--surface)', stroke: 'var(--border-strong)', color: 'var(--text-secondary)', size: 9.8 });
      out += node(40, 172, 166, 62, '后台 Back Stage', '私密放松 · 准备角色', { fill: 'var(--surface-subtle)', stroke: 'var(--border-strong)', titleSize: 13, subSize: 10.2 });

      // 中间箭头：电子媒介介入
      out += arrow(228, 146, 304, 146, { color: 'var(--primary)', sw: 2, head: 7 });
      out += pill(266, 120, 72, 22, '电子媒介', { fill: 'var(--primary-soft)', stroke: 'var(--primary-border)', color: 'var(--primary)', size: 10.5, weight: 700 });
      out += text(266, 168, '场所与情境脱钩', { size: 10, weight: 600, fill: 'var(--text-secondary)' });
      out += text(266, 183, 'No sense of place', { size: 9, fill: 'var(--text-muted)' });

      // 右面板：梅罗维茨
      out += rect(310, 24, 226, 222, { rx: 12, fill: 'var(--surface)', stroke: 'var(--border)' });
      out += text(423, 44, '梅罗维茨 · 媒介情境', { size: 12.5, weight: 700, fill: 'var(--text)' });
      out += text(423, 60, '信息流动重构 · 边界渗透', { size: 10.2, fill: 'var(--text-muted)' });
      out += node(326, 76, 194, 46, '前舞台', '正式演讲 · 政务公开', { rx: 9, fill: 'var(--surface-subtle)', stroke: 'var(--border-strong)', titleSize: 12.5, subSize: 10 });
      out += node(326, 132, 194, 52, '中间区 Middle Region', '后台渗入前台 · 半公开半私密', { rx: 9, fill: 'var(--primary-soft)', stroke: 'var(--primary)', dash: '4 3', titleColor: 'var(--primary)', titleSize: 12, subSize: 9.8 });
      out += node(326, 194, 194, 42, '深后台 Deep Backstage', '完全私人 · 受众难进入', { rx: 9, fill: 'var(--surface-subtle)', stroke: 'var(--border)', titleSize: 12, subSize: 9.8 });
      return svg('0 0 560 270', '戈夫曼前后台到梅罗维茨深后台中间区前舞台重构图', out);
    },

    // 11. 把关理论演进脉络
    'gatekeeping-evolution': function () {
      var steps = [
        { s: '1', name: '卢因', year: '1947', desc: '提出把关概念\n群体场论' },
        { s: '2', name: '怀特', year: '1950', desc: '“盖茨先生”\n个人主观筛选' },
        { s: '3', name: '麦克内利/巴斯', year: '双重链', desc: '多级过滤\n采集与加工' },
        { s: '4', name: '盖尔顿/鲁奇', year: '价值论', desc: '九大新闻价值\n三大选择假设' },
        { s: '5', name: '休梅克', year: '五层结构', desc: '微观→宏观\n系统化把关' }
      ];
      var out = frame(10, 10, 540, 240, { rx: 16 });
      out += text(280, 31, '把关理论演进脉络：从个人裁量到多层系统结构', { size: 12.5, weight: 700, fill: 'var(--text)' });

      var w = 96, gap = 10, x0 = 20;
      for (var i = 0; i < steps.length; i++) {
        var st = steps[i];
        var x = x0 + i * (w + gap);
        var y = 112 - i * 13;
        var h = 76;
        var lines = st.desc.split('\n');
        var isLast = i === steps.length - 1;
        out += rect(x, y, w, h, { rx: 10, fill: isLast ? 'var(--primary-soft)' : 'var(--surface)', stroke: isLast ? 'var(--primary)' : 'var(--border-strong)', sw: isLast ? 1.6 : 1.2 });
        out += pill(x + w / 2, y + 16, 56, 17, st.s + ' · ' + st.year, { fill: isLast ? 'var(--surface)' : 'var(--surface-subtle)', stroke: isLast ? 'var(--primary-border)' : 'var(--border)', color: isLast ? 'var(--primary)' : 'var(--text-muted)', size: 9.2 });
        out += text(x + w / 2, y + 36, st.name, { size: 11.8, weight: 700, fill: isLast ? 'var(--primary)' : 'var(--text)' });
        out += text(x + w / 2, y + 53, lines[0], { size: 9.8, fill: 'var(--text-secondary)' });
        out += text(x + w / 2, y + 66, lines[1], { size: 9.8, fill: 'var(--text-secondary)' });

        if (i < steps.length - 1) {
          out += arrow(x + w + 1, y + h / 2, x + w + gap - 1, y - 13 + h / 2, { color: 'var(--primary)', sw: 1.4, head: 4.8 });
        }
      }

      // 底部演进光谱箭头
      out += line(36, 214, 514, 214, { stroke: 'var(--border-strong)', sw: 1.8 });
      out += arrow(510, 214, 530, 214, { color: 'var(--primary)', sw: 1.8, head: 6.5 });
      out += text(36, 232, '个人主观 · 单点删减', { size: 10.5, weight: 600, fill: 'var(--text-muted)', anchor: 'start' });
      out += text(528, 232, '组织规范 · 社会系统制约', { size: 10.5, weight: 600, fill: 'var(--primary)', anchor: 'end' });
      return svg('0 0 560 260', '把关理论五个演进阶段脉络图', out);
    },

    // 12. 麦克内利与巴斯双重把关链
    'mcnally-bass': function () {
      var out = frame(10, 10, 540, 234, { rx: 16 });
      out += text(280, 31, '麦克内利多级把关与巴斯双重行动模型', { size: 12.5, weight: 700, fill: 'var(--text)' });

      // 原始事件池
      out += rect(22, 66, 68, 66, { rx: 10, fill: 'var(--surface)', stroke: 'var(--border)' });
      var dots = [[40, 84], [56, 82], [72, 88], [38, 104], [56, 100], [72, 106], [46, 118], [64, 118]];
      for (var d = 0; d < dots.length; d++) {
        out += circle(dots[d][0], dots[d][1], 4, { fill: 'var(--border-strong)', stroke: 'none' });
      }
      out += text(56, 146, '众多事件', { size: 10.5, weight: 600, fill: 'var(--text-muted)' });

      out += arrow(92, 99, 116, 99, { color: 'var(--primary)', sw: 1.5, head: 5.5 });

      // C1 记者
      out += node(118, 68, 86, 62, 'C1 记者', '采集与初选', { fill: 'var(--primary-soft)', stroke: 'var(--primary)', titleColor: 'var(--primary)', titleSize: 13, subSize: 10 });
      out += arrow(161, 132, 161, 162, { color: 'var(--danger)', sw: 1.3, head: 5, dash: '3 2' });
      out += text(161, 174, '未采纳信息', { size: 9.8, fill: 'var(--danger)' });

      out += arrow(206, 99, 232, 99, { color: 'var(--primary)', sw: 1.5, head: 5.5 });
      out += text(219, 86, '稿件', { size: 9.8, fill: 'var(--text-muted)' });

      // C2-C5 编辑部
      out += rect(234, 56, 206, 86, { rx: 12, fill: 'var(--surface)', stroke: 'var(--primary-border)', sw: 1.3, dash: '5 3' });
      out += text(337, 70, '编辑部加工链（C2 – C5）', { size: 10.5, weight: 700, fill: 'var(--primary)' });
      var gates = ['C2', 'C3', 'C4', 'C5'];
      for (var g = 0; g < gates.length; g++) {
        var gx = 248 + g * 46;
        out += rect(gx, 84, 38, 42, { rx: 8, fill: 'var(--surface-subtle)', stroke: 'var(--border-strong)' });
        out += text(gx + 19, 98, gates[g], { size: 11.5, weight: 700, fill: 'var(--text)' });
        out += text(gx + 19, 114, '编辑', { size: 9.5, fill: 'var(--text-muted)' });
        if (g < gates.length - 1) out += arrow(gx + 39, 105, gx + 46, 105, { color: 'var(--primary)', sw: 1.2, head: 4.2 });
      }
      out += arrow(337, 144, 337, 162, { color: 'var(--danger)', sw: 1.3, head: 5, dash: '3 2' });
      out += text(337, 174, '逐级删改 / 过滤', { size: 9.8, fill: 'var(--danger)' });

      // 输出到受众
      out += arrow(442, 99, 466, 99, { color: 'var(--success)', sw: 1.6, head: 5.5 });
      out += node(468, 68, 68, 62, '新闻', '触达受众', { fill: 'var(--success-soft)', stroke: 'var(--success)', strokeOpacity: 0.5, titleColor: 'var(--success)', titleSize: 13, subSize: 9.8 });

      // 巴斯双重把关底部括号
      out += path('M 118 192 L 118 199 L 204 199 L 204 192', { stroke: 'var(--primary)', sw: 1.4 });
      out += text(161, 212, '第一重：新闻采集', { size: 10.8, weight: 700, fill: 'var(--primary)' });
      out += path('M 234 192 L 234 199 L 440 199 L 440 192', { stroke: 'var(--success)', sw: 1.4 });
      out += text(337, 212, '第二重：新闻加工与输出', { size: 10.8, weight: 700, fill: 'var(--success)' });
      out += text(502, 212, '受众亦把关', { size: 10, fill: 'var(--text-muted)' });
      return svg('0 0 560 254', '麦克内利与巴斯双重把关链模型', out);
    },

    // 13. 休梅克五层同心圆把关模型
    'shoemaker-5layer': function () {
      var out = frame(10, 10, 540, 266, { rx: 16 });
      var cx = 148, cy = 144;
      var layers = [
        { r: 112, num: '5', title: '5. 社会体系层面', desc: '意识形态 · 政治经济制度', fill: 'var(--surface)', stroke: 'var(--border-strong)', y: 56 },
        { r: 90, num: '4', title: '4. 社会机构层面', desc: '受众 · 广告商 · 政府与利益方', fill: 'var(--surface-subtle)', stroke: 'var(--border-strong)', y: 99 },
        { r: 68, num: '3', title: '3. 组织层面', desc: '媒体所有权 · 编辑方针与体制', fill: 'var(--surface)', stroke: 'var(--primary-border)', y: 142 },
        { r: 46, num: '2', title: '2. 媒体惯例层面', desc: '新闻价值 · 截稿流程与规范', fill: 'var(--surface-subtle)', stroke: 'var(--primary-border)', y: 185 },
        { r: 25, num: '1', title: '1. 个体层面', desc: '个人价值观 · 职业素养', fill: 'var(--primary-soft)', stroke: 'var(--primary)', y: 228 }
      ];

      for (var i = 0; i < layers.length; i++) {
        var l = layers[i];
        out += circle(cx, cy, l.r, { fill: l.fill, stroke: l.stroke, sw: i === 4 ? 1.8 : 1.2 });
      }
      // 环内数字标签
      var numY = [cy - 101, cy - 79, cy - 57, cy - 35, cy];
      for (var j = 0; j < layers.length; j++) {
        out += text(cx, numY[j], layers[j].num, { size: 11, weight: 800, fill: j === 4 ? 'var(--primary)' : 'var(--text-secondary)' });
      }

      // 引线与右侧五层图例
      for (var k = 0; k < layers.length; k++) {
        var ly = layers[k];
        var anchorAngle = (-45 + k * 22) * Math.PI / 180;
        var sx = cx + ly.r * Math.cos(anchorAngle);
        var sy = cy + ly.r * Math.sin(anchorAngle);
        var midX = 278;
        out += path('M ' + n(sx) + ' ' + n(sy) + ' L ' + midX + ' ' + ly.y + ' L 296 ' + ly.y, { stroke: k >= 2 ? 'var(--primary)' : 'var(--border-strong)', sw: 1.15, strokeOpacity: 0.75 });
        out += circle(sx, sy, 3, { fill: k >= 2 ? 'var(--primary)' : 'var(--text-secondary)', stroke: 'var(--surface)', sw: 1 });
        out += rect(298, ly.y - 18, 232, 36, { rx: 9, fill: k === 4 ? 'var(--primary-soft)' : 'var(--surface)', stroke: k === 4 ? 'var(--primary)' : 'var(--border)' });
        out += text(312, ly.y - 6, ly.title, { size: 11.8, weight: 700, fill: k === 4 ? 'var(--primary)' : 'var(--text)', anchor: 'start' });
        out += text(312, ly.y + 9, ly.desc, { size: 10, fill: 'var(--text-secondary)', anchor: 'start' });
      }
      out += text(148, 267, '由微观到宏观 · 共同构成把关人', { size: 10, weight: 600, fill: 'var(--text-muted)' });
      return svg('0 0 560 286', '休梅克五层同心圆把关模型', out);
    },

    // 14. 六大传播制度光谱
    'press-theories': function () {
      var theories = [
        { name: '集权主义', desc: '事前审稿 · 服务当权', cx: 66, side: -1, tone: 'danger' },
        { name: '苏维埃模式', desc: '党民工具 · 宣传动员', cx: 152, side: 1, tone: 'danger' },
        { name: '国家发展优先', desc: '发展中国家 · 自主建设', cx: 238, side: -1, tone: 'warning' },
        { name: '社会责任论', desc: '公共利益 · 行业自律', cx: 324, side: 1, tone: 'primary' },
        { name: '民主参与论', desc: '获知 · 接近 · 反论权', cx: 410, side: -1, tone: 'primary' },
        { name: '自由主义', desc: '思想自由市场 · 第四权', cx: 494, side: 1, tone: 'success' }
      ];
      var out = frame(10, 10, 540, 260, { rx: 16 });
      out += text(280, 29, '六大传播制度光谱：从强管控到强自主多元', { size: 12.5, weight: 700, fill: 'var(--text)' });

      // 轴端说明移到上排卡片上方，彻底避开连线
      out += text(26, 49, '◀ 当权管控强 / 强调秩序', { size: 10, weight: 600, fill: 'var(--danger)', anchor: 'start' });
      out += text(534, 49, '媒介独立 / 公民参与强 ▶', { size: 10, weight: 600, fill: 'var(--primary)', anchor: 'end' });

      // 光谱三段柔色带
      var barY = 140;
      out += rect(26, barY - 7, 170, 14, { rx: 7, fill: 'var(--danger-soft)', stroke: 'var(--danger)', strokeOpacity: 0.3, sw: 1 });
      out += rect(200, barY - 7, 160, 14, { rx: 7, fill: 'var(--warning-soft)', stroke: 'var(--warning)', strokeOpacity: 0.3, sw: 1 });
      out += rect(364, barY - 7, 170, 14, { rx: 7, fill: 'var(--primary-soft)', stroke: 'var(--primary-border)', sw: 1 });

      for (var i = 0; i < theories.length; i++) {
        var t = theories[i];
        var cw = 114, ch = 50;
        var clampedX = Math.max(20, Math.min(540 - cw, t.cx - cw / 2));
        var cy = t.side === -1 ? 64 : 172;
        var fill = 'var(--' + t.tone + '-soft)';
        var stroke = 'var(--' + t.tone + ')';
        var col = 'var(--' + t.tone + ')';

        out += line(t.cx, barY, t.cx, t.side === -1 ? cy + ch : cy, { stroke: stroke, sw: 1.3, strokeOpacity: 0.7 });
        out += circle(t.cx, barY, 5, { fill: stroke, stroke: 'var(--surface)', sw: 1.5 });
        out += node(clampedX, cy, cw, ch, t.name, t.desc, {
          rx: 10, fill: fill, stroke: stroke, strokeOpacity: 0.45, titleColor: col, titleSize: 12, subSize: 9.4
        });
      }

      out += text(280, 248, '历史演进：集权 → 自由（第一修正案/弥尔顿/密尔）→ 社会责任/民主参与修正', { size: 10.2, fill: 'var(--text-muted)' });
      return svg('0 0 560 280', '六大传播制度光谱图', out);
    },

    // 15. 民主参与理论三角图
    'democratic-access': function () {
      var out = frame(10, 10, 540, 264, { rx: 16 });
      out += text(280, 30, '民主参与理论：三角传播关系与公民三大权利', { size: 12.5, weight: 700, fill: 'var(--text)' });

      // 三个顶点节点
      out += node(210, 52, 140, 48, '当权（政府）', '公共事务主体', { fill: 'var(--surface)', stroke: 'var(--border-strong)', titleSize: 13.5, subSize: 10 });
      out += node(44, 174, 140, 52, '大众（公民）', '表达与参与主体', { fill: 'var(--primary-soft)', stroke: 'var(--primary)', titleColor: 'var(--primary)', titleSize: 13.5, subSize: 10 });
      out += node(376, 174, 140, 52, '媒介', '公共信息平台', { fill: 'var(--surface)', stroke: 'var(--primary-border)', titleSize: 13.5, subSize: 10 });

      // 获知权 a: 大众 -> 当权（左侧直连）
      out += arrow(128, 172, 224, 102, { color: 'var(--primary)', sw: 1.7, head: 6.5 });
      out += pill(132, 128, 114, 24, '获知权 a · 直接知政', { fill: 'var(--surface)', stroke: 'var(--primary-border)', color: 'var(--primary)', size: 10.5 });

      // 获知权 b: 当权 -> 媒介 -> 大众
      out += arrow(336, 102, 432, 172, { color: 'var(--primary)', sw: 1.7, head: 6.5 });
      out += pill(426, 128, 118, 24, '获知权 b · 经媒介知情', { fill: 'var(--surface)', stroke: 'var(--primary-border)', color: 'var(--primary)', size: 10.5 });

      // 接近权: 大众 -> 媒介（上轨）
      out += arrow(186, 190, 374, 190, { color: 'var(--success)', sw: 1.7, head: 6.2 });
      out += pill(280, 176, 118, 22, '接近权 · 利用发声', { fill: 'var(--success-soft)', stroke: 'var(--success)', strokeOpacity: 0.45, color: 'var(--success)', size: 10.5 });

      // 反论权: 媒介 -> 大众（下轨）
      out += arrow(374, 212, 186, 212, { color: 'var(--warning)', sw: 1.7, head: 6.2, dash: '5 3' });
      out += pill(280, 225, 118, 22, '反论权 · 免费反驳', { fill: 'var(--warning-soft)', stroke: 'var(--warning)', strokeOpacity: 0.45, color: 'var(--warning)', size: 10.5 });

      // 底部对比小条
      out += rect(28, 244, 504, 22, { rx: 8, fill: 'var(--surface)', stroke: 'var(--border)' });
      out += text(280, 255, '辨析：反论权（事后 · 免费反驳）  vs  意见广告（事前 · 付费 · 偏报刊适用）', { size: 10.5, weight: 600, fill: 'var(--text-secondary)' });
      return svg('0 0 560 284', '民主参与理论当权媒介大众三角权利关系图', out);
    },

    // 16. 符号意义三角 + 客我/主我对照小徽
    'semiotic-triangle': function () {
      var out = frame(10, 10, 540, 254, { rx: 16 });
      out += text(196, 31, '符号意义三角（Symbol · Thought · Referent）', { size: 12, weight: 700, fill: 'var(--text)' });

      // 实线：直接关系
      out += line(196, 98, 96, 182, { stroke: 'var(--primary)', sw: 1.8 });
      out += line(196, 98, 296, 182, { stroke: 'var(--primary)', sw: 1.8 });
      // 虚线：间接约定关系
      out += line(128, 200, 264, 200, { stroke: 'var(--warning)', sw: 1.8, dash: '6 4' });

      out += pill(124, 134, 62, 20, '直接关系', { fill: 'var(--surface)', stroke: 'var(--primary-border)', color: 'var(--primary)', size: 9.8 });
      out += pill(268, 134, 62, 20, '直接关系', { fill: 'var(--surface)', stroke: 'var(--primary-border)', color: 'var(--primary)', size: 9.8 });
      out += pill(196, 217, 118, 20, '间接 · 任意 · 约定', { fill: 'var(--warning-soft)', stroke: 'var(--warning)', strokeOpacity: 0.45, color: 'var(--warning)', size: 9.8 });

      // 3 顶点
      out += node(132, 52, 128, 48, '思想 / 解释', 'Thought / 观念', { fill: 'var(--primary-soft)', stroke: 'var(--primary)', titleColor: 'var(--primary)', titleSize: 13, subSize: 9.8 });
      out += node(24, 178, 108, 48, '符号 / 能指', 'Symbol / 载体', { fill: 'var(--surface)', stroke: 'var(--border-strong)', titleSize: 12.5, subSize: 9.8 });
      out += node(260, 178, 108, 48, '对象 / 所指', 'Referent / 事物', { fill: 'var(--surface)', stroke: 'var(--border-strong)', titleSize: 12.5, subSize: 9.8 });

      // 右侧米德自我双面徽章
      out += line(376, 30, 376, 224, { stroke: 'var(--border)', sw: 1, dash: '4 4' });
      out += text(458, 31, '米德 · 符号互动自我', { size: 12, weight: 700, fill: 'var(--text)' });
      out += node(394, 54, 132, 60, '客我（Me）', '内化社会规范期待\n“应该成为怎样的人”', { fill: 'var(--surface)', stroke: 'var(--border-strong)', titleSize: 13, subSize: 9.5 });
      out += arrow(460, 118, 460, 148, { both: true, color: 'var(--primary)', sw: 1.5, head: 5.5 });
      out += text(498, 133, '自我对话', { size: 9.5, fill: 'var(--primary)' });
      out += node(394, 152, 132, 60, '主我（I）', '自发创造性反应\n“想成为怎样的人”', { fill: 'var(--primary-soft)', stroke: 'var(--primary)', titleColor: 'var(--primary)', titleSize: 13, subSize: 9.5 });

      out += rect(28, 236, 504, 21, { rx: 7, fill: 'var(--surface)', stroke: 'var(--border)' });
      out += text(280, 246.5, '符号三大特性：指代性（替代事物） · 任意性（无天然联系） · 约定性（社群共享确认）', { size: 10.2, weight: 600, fill: 'var(--text-secondary)' });
      return svg('0 0 560 274', '符号意义三角与米德客我主我对照图', out);
    },

    // 17. 认知均衡 ABX 三角 + 8 组符号态迷你表（含 PPT 王一博示例）
    'balance-abx': function () {
      var out = frame(10, 10, 540, 282, { rx: 16 });

      // 左三角：协调态 (+ + +)
      out += rect(22, 22, 250, 132, { rx: 12, fill: 'var(--success-soft)', stroke: 'var(--success)', strokeOpacity: 0.35 });
      out += pill(84, 38, 104, 20, '协调态 · 积为 ＋', { fill: 'var(--surface)', stroke: 'var(--success)', strokeOpacity: 0.5, color: 'var(--success)', size: 10.2 });
      out += line(147, 66, 86, 122, { stroke: 'var(--success)', sw: 1.7 });
      out += line(147, 66, 208, 122, { stroke: 'var(--success)', sw: 1.7 });
      out += line(86, 122, 208, 122, { stroke: 'var(--success)', sw: 1.7 });
      out += pill(108, 92, 20, 20, '＋', { fill: 'var(--surface)', stroke: 'var(--success)', color: 'var(--success)', size: 12 });
      out += pill(186, 92, 20, 20, '＋', { fill: 'var(--surface)', stroke: 'var(--success)', color: 'var(--success)', size: 12 });
      out += pill(147, 122, 20, 20, '＋', { fill: 'var(--surface)', stroke: 'var(--success)', color: 'var(--success)', size: 12 });
      out += pill(147, 62, 66, 22, '王一博', { fill: 'var(--surface)', stroke: 'var(--border-strong)', color: 'var(--text)', size: 11 });
      out += pill(68, 122, 54, 22, 'A 我', { fill: 'var(--surface)', stroke: 'var(--border-strong)', color: 'var(--text)', size: 11 });
      out += pill(224, 122, 62, 22, 'B 内娱1', { fill: 'var(--surface)', stroke: 'var(--border-strong)', color: 'var(--text)', size: 10.5 });
      out += text(147, 143, '喜欢他 ＋ 认同“内娱第一” → 均衡', { size: 9.8, fill: 'var(--text-secondary)' });

      // 右三角：不协调态 (- + +)
      out += rect(288, 22, 250, 132, { rx: 12, fill: 'var(--danger-soft)', stroke: 'var(--danger)', strokeOpacity: 0.35 });
      out += pill(356, 38, 114, 20, '不协调态 · 积为 －', { fill: 'var(--surface)', stroke: 'var(--danger)', strokeOpacity: 0.5, color: 'var(--danger)', size: 10.2 });
      out += line(413, 66, 352, 122, { stroke: 'var(--danger)', sw: 1.7, dash: '5 3' });
      out += line(413, 66, 474, 122, { stroke: 'var(--danger)', sw: 1.7 });
      out += line(352, 122, 474, 122, { stroke: 'var(--danger)', sw: 1.7 });
      out += pill(374, 92, 20, 20, '－', { fill: 'var(--surface)', stroke: 'var(--danger)', color: 'var(--danger)', size: 12 });
      out += pill(452, 92, 20, 20, '＋', { fill: 'var(--surface)', stroke: 'var(--success)', color: 'var(--success)', size: 12 });
      out += pill(413, 122, 20, 20, '＋', { fill: 'var(--surface)', stroke: 'var(--success)', color: 'var(--success)', size: 12 });
      out += pill(413, 62, 66, 22, '王一博', { fill: 'var(--surface)', stroke: 'var(--border-strong)', color: 'var(--text)', size: 11 });
      out += pill(334, 122, 54, 22, 'A 我', { fill: 'var(--surface)', stroke: 'var(--border-strong)', color: 'var(--text)', size: 11 });
      out += pill(490, 122, 62, 22, 'B 内娱1', { fill: 'var(--surface)', stroke: 'var(--border-strong)', color: 'var(--text)', size: 10.5 });
      out += text(413, 143, '不喜欢他 ＋ 他“内娱第一” → 紧张', { size: 9.8, fill: 'var(--text-secondary)' });

      // 8 组符号态迷你表（严格对应 PPT P41）
      out += rect(22, 166, 516, 114, { rx: 12, fill: 'var(--surface)', stroke: 'var(--border)' });
      out += text(280, 183, '全部 8 组三角符号态（顺序：王一博—A · 王一博—B · A—B）', { size: 11, weight: 700, fill: 'var(--text-secondary)' });

      var states = [
        { id: '1', s: '+  +  +', ok: true },
        { id: '2', s: '−  −  +', ok: true },
        { id: '3', s: '−  +  −', ok: true },
        { id: '4', s: '+  −  −', ok: true },
        { id: '5', s: '+  −  +', ok: false },
        { id: '6', s: '+  +  −', ok: false },
        { id: '7', s: '−  +  +', ok: false },
        { id: '8', s: '−  −  −', ok: false }
      ];
      var cw = 116, cg = 8, x0 = 36;
      for (var i = 0; i < states.length; i++) {
        var st = states[i];
        var col = i % 4;
        var row = Math.floor(i / 4);
        var x = x0 + col * (cw + cg);
        var y = 198 + row * 38;
        out += rect(x, y, cw, 30, { rx: 8, fill: st.ok ? 'var(--success-soft)' : 'var(--danger-soft)', stroke: st.ok ? 'var(--success)' : 'var(--danger)', strokeOpacity: 0.35, sw: 1 });
        out += text(x + 14, y + 15, st.id, { size: 10.5, weight: 700, fill: 'var(--text-muted)' });
        out += text(x + 62, y + 15, st.s, { size: 12.5, weight: 800, fill: st.ok ? 'var(--success)' : 'var(--danger)' });
        out += text(x + 104, y + 15, st.ok ? '均' : '失', { size: 9.8, weight: 700, fill: st.ok ? 'var(--success)' : 'var(--danger)' });
      }
      return svg('0 0 560 302', '认知均衡 ABX 三角与 8 组符号态迷你表', out);
    },

    // 18. 霍尔编码—成品—译码流程 + 三种译码立场
    'encoding-decoding': function () {
      var out = frame(10, 10, 540, 240, { rx: 16 });
      out += text(280, 31, '霍尔编码—译码理论（意义流通三阶段与三种译码立场）', { size: 12.5, weight: 700, fill: 'var(--text)' });

      // 左→中三阶段
      out += node(24, 96, 98, 66, '生产 / 编码', '制作者\n主流意识形态', { fill: 'var(--surface)', stroke: 'var(--border-strong)', titleSize: 12.5, subSize: 9.6 });
      out += arrow(124, 129, 146, 129, { color: 'var(--primary)', sw: 1.6, head: 5.5 });
      out += node(148, 96, 98, 66, '成品 Text', '符号信息\n话语规则主导', { fill: 'var(--primary-soft)', stroke: 'var(--primary)', titleColor: 'var(--primary)', titleSize: 12.5, subSize: 9.6 });
      out += arrow(248, 129, 270, 129, { color: 'var(--primary)', sw: 1.6, head: 5.5 });
      out += node(272, 96, 92, 66, '消费 / 译码', '受众三观\n多元解读', { fill: 'var(--surface)', stroke: 'var(--border-strong)', titleSize: 12.5, subSize: 9.6 });

      // 三条分支曲线 -> 3 种立场
      var stances = [
        { y: 58, name: '支配 / 霸权立场', desc: '完全按主导符码解读', tone: 'primary' },
        { y: 129, name: '协商 / 谈判立场', desc: '部分认同 · 部分保留', tone: 'warning' },
        { y: 200, name: '对抗 / 颠覆立场', desc: '作出相异 / 批判解读', tone: 'danger' }
      ];
      for (var i = 0; i < stances.length; i++) {
        var s = stances[i];
        var col = 'var(--' + s.tone + ')';
        out += curveArrow(366, 129, 386, s.y, 404, s.y, { color: col, sw: 1.6, head: 5.8 });
        out += node(406, s.y - 24, 130, 48, s.name, s.desc, { rx: 10, fill: 'var(--' + s.tone + '-soft)', stroke: col, strokeOpacity: 0.45, titleColor: col, titleSize: 11.8, subSize: 9.6 });
      }

      out += rect(24, 198, 340, 28, { rx: 8, fill: 'var(--surface)', stroke: 'var(--border)' });
      out += text(194, 212, '编码 ≠ 译码：意义在流通中被受众主动重构', { size: 10.8, weight: 600, fill: 'var(--text-secondary)' });
      return svg('0 0 560 260', '霍尔编码成品译码与三种译码立场分支图', out);
    },

    // 19. 约哈里窗口 2x2 四象限
    'johari-window': function () {
      var out = frame(10, 10, 540, 266, { rx: 16 });
      var gx = 122, gy = 58, cw = 186, ch = 84;

      // 列标题
      out += text(gx + cw / 2, 36, '自己知道', { size: 12.5, weight: 700, fill: 'var(--primary)' });
      out += text(gx + cw * 1.5, 36, '自己不知道', { size: 12.5, weight: 700, fill: 'var(--text-secondary)' });
      // 行标题
      out += text(68, gy + ch / 2, '他人知道', { size: 12.5, weight: 700, fill: 'var(--primary)' });
      out += text(68, gy + ch * 1.5, '他人不知道', { size: 12.5, weight: 700, fill: 'var(--text-secondary)' });

      // 四象限卡片（增大中缝留白以容纳扩张箭头，零文字遮挡）
      var gap = 14;
      var hw = cw - gap / 2;
      var hh = ch - gap / 2;
      out += node(gx, gy, hw, hh, '开放区（Open）', '沟通顺畅的基础\n随披露与反馈持续扩大', { rx: 12, fill: 'var(--primary-soft)', stroke: 'var(--primary)', sw: 1.6, titleColor: 'var(--primary)', titleSize: 13.5, subSize: 10 });
      out += node(gx + cw + gap / 2, gy, hw, hh, '盲目区（Blind）', '他人看见 · 自己未察觉\n需借“他人反馈”缩小', { rx: 12, fill: 'var(--warning-soft)', stroke: 'var(--warning)', strokeOpacity: 0.45, titleColor: 'var(--warning)', titleSize: 13.5, subSize: 10 });
      out += node(gx, gy + ch + gap / 2, hw, hh, '掩饰区（Hidden）', '自己知道 · 选择隐藏\n通过“自我披露”减少', { rx: 12, fill: 'var(--surface)', stroke: 'var(--border-strong)', titleSize: 13.5, subSize: 10 });
      out += node(gx + cw + gap / 2, gy + ch + gap / 2, hw, hh, '未知区（Unknown）', '双方皆不知的潜能\n与尚未显现的特质', { rx: 12, fill: 'var(--surface)', stroke: 'var(--border)', dash: '5 4', titleColor: 'var(--text-muted)', titleSize: 13.5, subSize: 10 });

      // 扩大开放区的双方向箭头（严格落在中缝内）
      out += arrow(gx + cw + 9, gy + hh / 2, gx + cw - 9, gy + hh / 2, { color: 'var(--warning)', sw: 2.2, head: 5.5 });
      out += arrow(gx + hw / 2, gy + ch + 9, gx + hw / 2, gy + ch - 9, { color: 'var(--primary)', sw: 2.2, head: 5.5 });

      // 底部操作说明
      out += pill(212, 250, 174, 24, '↑ 自我披露：缩小掩饰区', { fill: 'var(--primary-soft)', stroke: 'var(--primary-border)', color: 'var(--primary)', size: 10.8 });
      out += pill(404, 250, 174, 24, '← 他人反馈：缩小盲目区', { fill: 'var(--warning-soft)', stroke: 'var(--warning)', strokeOpacity: 0.45, color: 'var(--warning)', size: 10.8 });
      return svg('0 0 560 286', '约哈里窗口 2×2 四象限示意图', out);
    },

    // 20. 社会渗透“洋葱模型”同心层
    'social-penetration': function () {
      var out = frame(10, 10, 540, 260, { rx: 16 });
      var cx = 148, cy = 132;
      var rings = [
        { r: 102, stage: '① 定向阶段', desc: '表层交流 · 寒暄与基本资料', fill: 'var(--surface)', stroke: 'var(--border-strong)', y: 58 },
        { r: 78, stage: '② 探索性情感交换', desc: '兴趣爱好 · 浅层态度试探', fill: 'var(--surface-subtle)', stroke: 'var(--border-strong)', y: 104 },
        { r: 54, stage: '③ 情感交换阶段', desc: '私密情绪 · 脆弱面逐步显露', fill: 'var(--primary-soft)', stroke: 'var(--primary-border)', y: 150 },
        { r: 30, stage: '④ 稳定交换阶段', desc: '核心自我 · 高度信任亲密', fill: 'var(--primary)', stroke: 'var(--primary)', y: 196 }
      ];
      for (var i = 0; i < rings.length; i++) {
        out += circle(cx, cy, rings[i].r, { fill: rings[i].fill, stroke: rings[i].stroke, sw: 1.4 });
      }
      out += text(cx, cy, '核心', { size: 10.5, weight: 800, fill: 'var(--surface)' });

      // 广度弧箭头（外周话题范围）
      out += curveArrow(cx - 88, cy - 64, cx, cy - 122, cx + 88, cy - 64, { both: true, color: 'var(--primary)', sw: 1.5, head: 5.2 });
      out += pill(cx, 28, 122, 19, '广度 · 话题范围', { fill: 'var(--surface)', stroke: 'var(--primary-border)', color: 'var(--primary)', size: 10 });

      // 深度楔形箭头（穿透到核心）
      out += arrow(cx - 102, cy + 40, cx - 28, cy + 12, { color: 'var(--warning)', sw: 2, head: 6 });
      out += pill(cx - 60, cy + 56, 108, 19, '深度 · 私密程度', { fill: 'var(--warning-soft)', stroke: 'var(--warning)', strokeOpacity: 0.45, color: 'var(--warning)', size: 10 });

      // 右侧四阶段图例
      for (var k = 0; k < rings.length; k++) {
        var rg = rings[k];
        var sx = cx + rg.r - 4;
        var sy = cy + (k - 1.5) * 16;
        out += line(sx, sy, 294, rg.y, { stroke: k >= 2 ? 'var(--primary)' : 'var(--border-strong)', sw: 1.15, strokeOpacity: 0.75 });
        out += rect(296, rg.y - 18, 234, 36, { rx: 9, fill: k === 3 ? 'var(--primary-soft)' : 'var(--surface)', stroke: k === 3 ? 'var(--primary)' : 'var(--border)' });
        out += text(310, rg.y - 6, rg.stage, { size: 11.8, weight: 700, fill: k === 3 ? 'var(--primary)' : 'var(--text)', anchor: 'start' });
        out += text(310, rg.y + 9, rg.desc, { size: 10, fill: 'var(--text-secondary)', anchor: 'start' });
      }

      // 底部成本收益原则
      out += rect(24, 238, 246, 22, { rx: 8, fill: 'var(--success-soft)', stroke: 'var(--success)', strokeOpacity: 0.35 });
      out += text(147, 249, '回报 ＞ 成本 → 持续深入渗透', { size: 10.5, weight: 600, fill: 'var(--success)' });
      out += rect(286, 238, 244, 22, { rx: 8, fill: 'var(--danger-soft)', stroke: 'var(--danger)', strokeOpacity: 0.35 });
      out += text(408, 249, '成本 ＞ 回报 → 去渗透 / 倒退终止', { size: 10.5, weight: 600, fill: 'var(--danger)' });
      return svg('0 0 560 280', '社会渗透理论洋葱模型与四阶段', out);
    },

    // 21. 谢里夫社会判断连续体
    'social-judgment': function () {
      var out = frame(10, 10, 540, 248, { rx: 16 });
      out += text(280, 31, '谢里夫社会判断连续体（既有态度决定新信息落点）', { size: 12.5, weight: 700, fill: 'var(--text)' });

      // 参照点（锚点）指示
      out += pill(280, 62, 134, 24, '▼ 参照点 Anchor', { fill: 'var(--primary-soft)', stroke: 'var(--primary)', color: 'var(--primary)', size: 11, weight: 700 });
      out += line(280, 74, 280, 96, { stroke: 'var(--primary)', sw: 2 });

      // 对称五段连续体条
      var by = 96, bh = 52;
      var segs = [
        { x: 26, w: 104, name: '拒绝区', sub: 'Rejection', fill: 'var(--danger-soft)', stroke: 'var(--danger)', col: 'var(--danger)' },
        { x: 132, w: 72, name: '中立区', sub: 'Noncommit', fill: 'var(--surface)', stroke: 'var(--border-strong)', col: 'var(--text-secondary)' },
        { x: 206, w: 148, name: '接受区', sub: 'Acceptance', fill: 'var(--success-soft)', stroke: 'var(--success)', col: 'var(--success)' },
        { x: 356, w: 72, name: '中立区', sub: 'Noncommit', fill: 'var(--surface)', stroke: 'var(--border-strong)', col: 'var(--text-secondary)' },
        { x: 430, w: 104, name: '拒绝区', sub: 'Rejection', fill: 'var(--danger-soft)', stroke: 'var(--danger)', col: 'var(--danger)' }
      ];
      for (var i = 0; i < segs.length; i++) {
        var s = segs[i];
        out += rect(s.x, by, s.w, bh, { rx: 9, fill: s.fill, stroke: s.stroke, strokeOpacity: s.name === '中立区' ? 1 : 0.5, sw: s.name === '接受区' ? 1.8 : 1.2 });
        out += text(s.x + s.w / 2, by + 19, s.name, { size: 12.5, weight: 700, fill: s.col });
        out += text(s.x + s.w / 2, by + 36, s.sub, { size: 9.6, fill: 'var(--text-muted)' });
      }
      // 锚点上下端刻度三角（不贯穿“接受区”文字）
      out += '<polygon points="275,93 285,93 280,101" fill="var(--primary)"/>';
      out += '<polygon points="275,151 285,151 280,143" fill="var(--primary)"/>';

      // 同化效应（拉向锚点）
      out += curveArrow(214, 162, 240, 182, 272, 162, { color: 'var(--success)', sw: 1.7, head: 5.5 });
      out += curveArrow(346, 162, 320, 182, 288, 162, { color: 'var(--success)', sw: 1.7, head: 5.5 });
      out += pill(280, 196, 152, 24, '同化效应：感觉更近己方', { fill: 'var(--success-soft)', stroke: 'var(--success)', strokeOpacity: 0.4, color: 'var(--success)', size: 10.5 });

      // 对比效应（推向两端）
      out += curveArrow(134, 162, 92, 182, 42, 162, { color: 'var(--danger)', sw: 1.7, head: 5.5 });
      out += curveArrow(426, 162, 468, 182, 518, 162, { color: 'var(--danger)', sw: 1.7, head: 5.5 });
      out += pill(104, 196, 134, 24, '对比效应：感觉更极端', { fill: 'var(--danger-soft)', stroke: 'var(--danger)', strokeOpacity: 0.4, color: 'var(--danger)', size: 10.2 });
      out += pill(456, 196, 134, 24, '对比效应：感觉更极端', { fill: 'var(--danger-soft)', stroke: 'var(--danger)', strokeOpacity: 0.4, color: 'var(--danger)', size: 10.2 });

      out += rect(26, 224, 508, 22, { rx: 8, fill: 'var(--surface)', stroke: 'var(--border)' });
      out += text(280, 235, '启示：态度涉入度越高 → 拒绝区越大 → 说服越难；改变只能在接受区内渐进移动', { size: 10.5, weight: 600, fill: 'var(--text-secondary)' });
      return svg('0 0 560 268', '谢里夫社会判断连续体与同化对比效应图', out);
    },

    // 22. 纽曼沉默的螺旋
    'spiral-of-silence': function () {
      var out = frame(10, 10, 540, 264, { rx: 16 });
      var cx = 176, cy = 148;

      // 螺旋背景淡圆参考
      out += circle(cx, cy, 100, { fill: 'var(--surface)', stroke: 'var(--border)', sw: 1, dash: '3 4' });
      out += line(cx, cy - 110, cx, cy + 106, { stroke: 'var(--border-strong)', sw: 1, dash: '3 3' });
      out += text(cx, 30, '公开表达 ↑   多数扩声', { size: 10.5, weight: 700, fill: 'var(--primary)' });
      out += text(cx, 260, '趋向沉默 ↓   少数萎缩', { size: 10.5, weight: 600, fill: 'var(--text-muted)' });

      // 扩张螺旋（多数意见发声）
      var majPts = [];
      var majSegs = 130;
      var mLastX = 0, mLastY = 0, mPrevX = 0, mPrevY = 0;
      for (var i = 0; i <= majSegs; i++) {
        var t = i / majSegs;
        var ang = t * 2.55 * Math.PI * 2 - Math.PI / 2;
        var r = 10 + t * 84;
        var px = cx + r * Math.cos(ang);
        var py = cy + r * Math.sin(ang);
        majPts.push((i === 0 ? 'M ' : 'L ') + n(px) + ' ' + n(py));
        if (i === majSegs - 1) { mPrevX = px; mPrevY = py; }
        if (i === majSegs) { mLastX = px; mLastY = py; }
      }
      out += path(majPts.join(' '), { stroke: 'var(--primary)', sw: 2.6, strokeOpacity: 0.9 });
      out += arrowHead(mLastX, mLastY, Math.atan2(mLastY - mPrevY, mLastX - mPrevX), 7.5, 'var(--primary)');

      // 收缩虚线螺旋（少数意见沉默）
      var minPts = [];
      var minSegs = 90;
      var sLastX = 0, sLastY = 0, sPrevX = 0, sPrevY = 0;
      for (var j = 0; j <= minSegs; j++) {
        var tj = j / minSegs;
        var angj = tj * 1.9 * Math.PI * 2 + Math.PI / 2;
        var rj = 76 - tj * 62;
        var qx = cx + rj * Math.cos(angj);
        var qy = cy + rj * Math.sin(angj);
        minPts.push((j === 0 ? 'M ' : 'L ') + n(qx) + ' ' + n(qy));
        if (j === minSegs - 1) { sPrevX = qx; sPrevY = qy; }
        if (j === minSegs) { sLastX = qx; sLastY = qy; }
      }
      out += path(minPts.join(' '), { stroke: 'var(--danger)', sw: 1.6, dash: '5 4', strokeOpacity: 0.72 });
      out += arrowHead(sLastX, sLastY, Math.atan2(sLastY - sPrevY, sLastX - sPrevX), 6, 'var(--danger)');

      // 右侧说明栏：心理链 + 媒介三特性
      out += rect(316, 26, 218, 108, { rx: 12, fill: 'var(--surface)', stroke: 'var(--border)' });
      out += text(425, 45, '心理驱动与螺旋循环', { size: 12, weight: 700, fill: 'var(--text)' });
      var flow = ['害怕社会孤立', '观察评估意见气候', '多数勇敢发声 · 少数沉默', '循环强化公共意见'];
      for (var f = 0; f < flow.length; f++) {
        out += pill(425, 65 + f * 20, 190, 17, flow[f], {
          fill: f === 2 ? 'var(--primary-soft)' : 'var(--surface-subtle)',
          stroke: f === 2 ? 'var(--primary-border)' : 'var(--border)',
          color: f === 2 ? 'var(--primary)' : 'var(--text-secondary)',
          size: 9.8
        });
      }

      out += rect(316, 148, 218, 106, { rx: 12, fill: 'var(--surface)', stroke: 'var(--border)' });
      out += text(425, 167, '大众媒介三大特性', { size: 12, weight: 700, fill: 'var(--text)' });
      var traits = [
        { k: '累积性', v: '反复报道形成持续印象' },
        { k: '普及性', v: '广泛触达营造社会气候' },
        { k: '共鸣性', v: '报道口径高度趋同一致' }
      ];
      for (var tr = 0; tr < traits.length; tr++) {
        var ty = 191 + tr * 22;
        out += pill(356, ty, 60, 18, traits[tr].k, { fill: 'var(--warning-soft)', stroke: 'var(--warning)', strokeOpacity: 0.4, color: 'var(--warning)', size: 10 });
        out += text(394, ty, traits[tr].v, { size: 10, fill: 'var(--text-secondary)', anchor: 'start' });
      }
      return svg('0 0 560 284', '纽曼沉默的螺旋与媒介三大特性图', out);
    }
  };

  var KEYS = Object.keys(DIAGRAMS);

  window.CommDiagrams = {
    render: function (key) {
      if (!key || !Object.prototype.hasOwnProperty.call(DIAGRAMS, key)) return '';
      return DIAGRAMS[key]();
    },
    has: function (key) {
      return Boolean(key && Object.prototype.hasOwnProperty.call(DIAGRAMS, key));
    },
    list: function () {
      return KEYS.slice();
    }
  };
})();
