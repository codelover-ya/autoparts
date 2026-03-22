/**
 * CropperLite — lightweight image cropper, no dependencies
 */
(function(global) {
  'use strict';

  function CropperLite(img, options) {
    this.img       = img;
    this.options   = options || {};
    this.aspectRatio = options.aspectRatio || 1;
    this.previewEl   = options.preview ? document.querySelector(options.preview) : null;
    this._naturalW   = 0;
    this._naturalH   = 0;
    this._scale      = 1;
    this._cropBox    = { x: 0, y: 0, w: 0, h: 0 };
    this._dragging   = false;
    this._resizing   = false;
    this._dragStart  = null;
    this._init();
  }

  CropperLite.prototype._init = function() {
    var self = this;
    var container = this.img.parentElement;

    // Wrap
    this._wrap = document.createElement('div');
    this._wrap.style.cssText = 'position:relative;display:inline-block;width:100%;line-height:0;';
    container.insertBefore(this._wrap, this.img);
    this._wrap.appendChild(this.img);

    var imgEl = this.img;
    function onLoad() {
      self._naturalW = imgEl.naturalWidth;
      self._naturalH = imgEl.naturalHeight;
      self._buildCanvas();
    }
    if (imgEl.complete && imgEl.naturalWidth) { onLoad(); }
    else { imgEl.onload = onLoad; }
  };

  CropperLite.prototype._buildCanvas = function() {
    var self = this;
    if (this._canvas) this._canvas.remove();

    var maxW = this._wrap.offsetWidth || 600;
    var scaleW = maxW / this._naturalW;
    var scaleH = (window.innerHeight * 0.55) / this._naturalH;
    this._scale = Math.min(scaleW, scaleH, 1);

    var dw = Math.round(this._naturalW * this._scale);
    var dh = Math.round(this._naturalH * this._scale);

    this.img.style.cssText = 'display:block;width:' + dw + 'px;height:' + dh + 'px;';

    // Overlay canvas
    var cv = document.createElement('canvas');
    cv.width  = dw;
    cv.height = dh;
    cv.style.cssText = 'position:absolute;top:0;left:0;cursor:crosshair;touch-action:none;';
    this._wrap.appendChild(cv);
    this._canvas = cv;
    this._ctx    = cv.getContext('2d');

    // Initial crop box — 80% centered
    var bw = Math.round(dw * 0.8);
    var bh = Math.round(bw / this.aspectRatio);
    if (bh > dh * 0.9) { bh = Math.round(dh * 0.9); bw = Math.round(bh * this.aspectRatio); }
    this._cropBox = {
      x: Math.round((dw - bw) / 2),
      y: Math.round((dh - bh) / 2),
      w: bw, h: bh
    };

    this._draw();
    this._bindEvents();
  };

  CropperLite.prototype._draw = function() {
    var cv = this._canvas, ctx = this._ctx;
    var b  = this._cropBox;
    ctx.clearRect(0, 0, cv.width, cv.height);

    // Dim overlay
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.clearRect(b.x, b.y, b.w, b.h);

    // Border
    ctx.strokeStyle = '#dc1e1e';
    ctx.lineWidth   = 2;
    ctx.strokeRect(b.x, b.y, b.w, b.h);

    // Grid
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth   = 0.5;
    for (var i = 1; i < 3; i++) {
      var gx = b.x + b.w * i / 3, gy = b.y + b.h * i / 3;
      ctx.beginPath(); ctx.moveTo(gx, b.y); ctx.lineTo(gx, b.y + b.h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(b.x, gy); ctx.lineTo(b.x + b.w, gy); ctx.stroke();
    }

    // Corner handles
    var hs = 8;
    ctx.fillStyle = '#dc1e1e';
    [[b.x, b.y],[b.x+b.w, b.y],[b.x, b.y+b.h],[b.x+b.w, b.y+b.h]].forEach(function(c) {
      ctx.fillRect(c[0]-hs/2, c[1]-hs/2, hs, hs);
    });

    this._updatePreview();
  };

  CropperLite.prototype._updatePreview = function() {
    if (!this.previewEl || !this.img.src) return;
    var b = this._cropBox, s = this._scale;
    var sx = b.x / s, sy = b.y / s, sw = b.w / s, sh = b.h / s;
    var pw = this.previewEl.offsetWidth || 160;
    var ph = this.previewEl.offsetHeight || pw;
    var pcv = this.previewEl.querySelector('canvas');
    if (!pcv) {
      pcv = document.createElement('canvas');
      pcv.style.cssText = 'display:block;width:100%;height:100%;';
      this.previewEl.appendChild(pcv);
    }
    pcv.width = pw; pcv.height = ph;
    var pctx = pcv.getContext('2d');
    pctx.clearRect(0, 0, pw, ph);
    var tmpImg = new Image();
    var self = this;
    tmpImg.onload = function() { pctx.drawImage(tmpImg, sx, sy, sw, sh, 0, 0, pw, ph); };
    tmpImg.src = self.img.src;
  };

  CropperLite.prototype._pos = function(e) {
    var r = this._canvas.getBoundingClientRect();
    var src = e.touches ? e.touches[0] : e;
    return { x: src.clientX - r.left, y: src.clientY - r.top };
  };

  CropperLite.prototype._inHandle = function(p) {
    var b = this._cropBox, hs = 12;
    var corners = [
      { x: b.x,     y: b.y,     dir: 'nw' },
      { x: b.x+b.w, y: b.y,     dir: 'ne' },
      { x: b.x,     y: b.y+b.h, dir: 'sw' },
      { x: b.x+b.w, y: b.y+b.h, dir: 'se' },
    ];
    for (var i = 0; i < corners.length; i++) {
      var c = corners[i];
      if (Math.abs(p.x - c.x) < hs && Math.abs(p.y - c.y) < hs) return c.dir;
    }
    return null;
  };

  CropperLite.prototype._inBox = function(p) {
    var b = this._cropBox;
    return p.x > b.x && p.x < b.x+b.w && p.y > b.y && p.y < b.y+b.h;
  };

  CropperLite.prototype._bindEvents = function() {
    var self = this, cv = this._canvas;

    function down(e) {
      e.preventDefault();
      var p = self._pos(e);
      var h = self._inHandle(p);
      if (h) {
        self._resizing = h;
        self._dragStart = { p: p, box: Object.assign({}, self._cropBox) };
      } else if (self._inBox(p)) {
        self._dragging = true;
        self._dragStart = { p: p, box: Object.assign({}, self._cropBox) };
      }
    }
    function move(e) {
      if (!self._dragging && !self._resizing) return;
      e.preventDefault();
      var p = self._pos(e);
      var dx = p.x - self._dragStart.p.x, dy = p.y - self._dragStart.p.y;
      var ob = self._dragStart.box, b = self._cropBox;
      var cw = self._canvas.width, ch = self._canvas.height;

      if (self._dragging) {
        b.x = Math.max(0, Math.min(cw - b.w, ob.x + dx));
        b.y = Math.max(0, Math.min(ch - b.h, ob.y + dy));
      } else {
        var dir = self._resizing;
        var nx = ob.x, ny = ob.y, nw = ob.w, nh = ob.h;
        if (dir === 'se') { nw = Math.max(40, ob.w + dx); nh = nw / self.aspectRatio; }
        if (dir === 'sw') { nw = Math.max(40, ob.w - dx); nh = nw / self.aspectRatio; nx = ob.x + ob.w - nw; }
        if (dir === 'ne') { nw = Math.max(40, ob.w + dx); nh = nw / self.aspectRatio; ny = ob.y + ob.h - nh; }
        if (dir === 'nw') { nw = Math.max(40, ob.w - dx); nh = nw / self.aspectRatio; nx = ob.x + ob.w - nw; ny = ob.y + ob.h - nh; }
        // clamp
        if (nx < 0) { nx = 0; } if (ny < 0) { ny = 0; }
        if (nx + nw > cw) nw = cw - nx;
        if (ny + nh > ch) nh = ch - ny;
        b.x = nx; b.y = ny; b.w = Math.round(nw); b.h = Math.round(nh);
      }
      self._draw();
    }
    function up() { self._dragging = false; self._resizing = false; self._dragStart = null; }

    cv.addEventListener('mousedown',  down);
    cv.addEventListener('mousemove',  move);
    cv.addEventListener('mouseup',    up);
    cv.addEventListener('touchstart', down, { passive: false });
    cv.addEventListener('touchmove',  move, { passive: false });
    cv.addEventListener('touchend',   up);
  };

  CropperLite.prototype.setAspectRatio = function(ratio) {
    this.aspectRatio = ratio;
    var b = this._cropBox;
    var cw = this._canvas.width, ch = this._canvas.height;
    b.h = Math.round(b.w / ratio);
    if (b.h > ch) { b.h = ch; b.w = Math.round(b.h * ratio); }
    if (b.x + b.w > cw) b.x = cw - b.w;
    if (b.y + b.h > ch) b.y = ch - b.h;
    this._draw();
  };

  CropperLite.prototype.setCropBoxData = function(data) {
    if (data.left !== undefined) this._cropBox.x = data.left;
    if (data.top  !== undefined) this._cropBox.y = data.top;
    this._draw();
  };

  CropperLite.prototype.getCanvasData = function() {
    return { left: 0, top: 0, width: this._canvas.width, height: this._canvas.height };
  };

  CropperLite.prototype.getCropBoxData = function() {
    return { left: this._cropBox.x, top: this._cropBox.y, width: this._cropBox.w, height: this._cropBox.h };
  };

  CropperLite.prototype.getCroppedCanvas = function(opts) {
    var b  = this._cropBox, s = this._scale;
    var sx = b.x / s, sy = b.y / s, sw = b.w / s, sh = b.h / s;
    var tw = opts && opts.width  ? opts.width  : Math.round(sw);
    var th = opts && opts.height ? opts.height : Math.round(sh);
    var cv = document.createElement('canvas');
    cv.width = tw; cv.height = th;
    var ctx = cv.getContext('2d');
    var tmpImg = new Image();
    tmpImg.src = this.img.src;
    ctx.drawImage(tmpImg, sx, sy, sw, sh, 0, 0, tw, th);
    return cv;
  };

  CropperLite.prototype.destroy = function() {
    if (this._canvas) this._canvas.remove();
    if (this._wrap && this._wrap.parentNode) {
      this._wrap.parentNode.insertBefore(this.img, this._wrap);
      this._wrap.remove();
    }
    this.img.style.cssText = '';
  };

  global.Cropper = CropperLite;

})(window);
