/* =========================================
   CANVAS
========================================= */

const canvas = new fabric.Canvas('canvas', {
    width: 540,
    height: 675,
    backgroundColor: '#080808',
    preserveObjectStacking: true,
    selection: true
});

/* =========================================
   CUSTOM DELETE CONTROL POINT (ON-CANVAS)
========================================= */

function renderDeleteControlPoint(ctx, left, top, styleOverride, fabricObject) {
    const size = this.cornerSize || 22;
    ctx.save();
    ctx.translate(left, top);
    const angleRad = ((fabricObject.angle || 0) * Math.PI) / 180;
    ctx.rotate(angleRad);

    // Outer circle shadow & fill
    ctx.beginPath();
    ctx.arc(0, 0, size / 2, 0, Math.PI * 2, false);
    ctx.fillStyle = '#ef4444';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    ctx.shadowBlur = 5;
    ctx.shadowOffsetX = 1;
    ctx.shadowOffsetY = 1;
    ctx.fill();

    // White outline ring
    ctx.shadowColor = 'transparent';
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();

    // White '✕' cross icon
    const cross = size * 0.28;
    ctx.beginPath();
    ctx.moveTo(-cross, -cross);
    ctx.lineTo(cross, cross);
    ctx.moveTo(cross, -cross);
    ctx.lineTo(-cross, cross);
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();

    ctx.restore();
}

function deleteControlAction(eventData, transformData) {
    const target = transformData ? transformData.target : canvas.getActiveObject();
    const c = (target && target.canvas) ? target.canvas : canvas;
    if (target && c) {
        c.remove(target);
        c.discardActiveObject();
        c.renderAll();
        if (typeof saveHistory === 'function') saveHistory();
        if (typeof updateLayers === 'function') updateLayers();
        if (typeof syncControls === 'function') syncControls();
        if (typeof showToast === 'function') showToast("Text box deleted");
    }
    return true;
}

if (typeof fabric !== 'undefined' && fabric.Control) {
    const deleteCornerControl = new fabric.Control({
        x: 0.5,
        y: -0.5,
        offsetY: -10,
        offsetX: 10,
        cursorStyle: 'pointer',
        mouseUpHandler: deleteControlAction,
        render: renderDeleteControlPoint,
        cornerSize: 22
    });

    if (fabric.Textbox && fabric.Textbox.prototype.controls) {
        fabric.Textbox.prototype.controls.deleteControl = deleteCornerControl;
    }
    if (fabric.Object && fabric.Object.prototype.controls) {
        fabric.Object.prototype.controls.deleteControl = deleteCornerControl;
    }
}

let zoom = 1;
let history = [];
let historyIndex = -1;
let restoring = false;


/* =========================================
   HISTORY
========================================= */

function saveHistory() {

    if (restoring) return;

    const json = JSON.stringify(canvas.toJSON(['name']));

    history = history.slice(0, historyIndex + 1);
    history.push(json);

    if (history.length > 30)
        history.shift();

    historyIndex = history.length - 1;
}

function undo() {

    if (historyIndex <= 0) return;

    historyIndex--;

    restoring = true;

    canvas.loadFromJSON(
        JSON.parse(history[historyIndex])
    ).then(() => {
        canvas.renderAll();
        restoring = false;
        updateLayers();
        syncControls();
    });
}

function redo() {

    if (historyIndex >= history.length - 1) return;

    historyIndex++;

    restoring = true;

    canvas.loadFromJSON(
        JSON.parse(history[historyIndex])
    ).then(() => {
        canvas.renderAll();
        restoring = false;
        updateLayers();
        syncControls();
    });
}


/* =========================================
   ADD TEXT
========================================= */

function addText(text = "खुद पर हमेशा भरोसा करने का हुनर सीख लो") {

    const obj = new fabric.Textbox(text, {

        left: canvas.getWidth() / 2 - 180,
        top: canvas.getHeight() / 2 - 50,

        width: 360,

        fontFamily: 'Noto Sans Devanagari',

        fontSize: 55,

        fontWeight: '900',

        fill: '#ffffff',

        stroke: '#000000',

        strokeWidth: 3,

        paintFirst: 'stroke',

        textAlign: 'center',

        shadow: {
            color: 'rgba(0,0,0,.8)',
            blur: 8,
            offsetX: 4,
            offsetY: 4
        },

        originX: 'left',
        originY: 'top',

        padding: 5,

        editable: true
    });

    obj.name = "Text";

    canvas.add(obj);
    canvas.setActiveObject(obj);
    canvas.renderAll();

    syncControls();
    saveHistory();
    updateLayers();

    showToast("Text added");
}


/* =========================================
   TEXT CONTROLS
========================================= */

function selectedText() {

    const obj = canvas.getActiveObject();

    if (!obj) return null;

    if (
        obj.type === 'textbox' ||
        obj.type === 'text' ||
        obj.type === 'i-text'
    )
        return obj;

    return null;
}

function updateText() {

    const obj = selectedText();

    if (!obj) return;

    obj.set({
        text: document.getElementById('textInput').value
    });

    canvas.renderAll();
    saveHistory();
}

function deleteActiveText() {

    const obj = selectedText() || canvas.getActiveObject();

    if (!obj) {
        showToast("Select a text box to delete");
        return;
    }

    canvas.remove(obj);
    canvas.discardActiveObject();
    canvas.renderAll();

    saveHistory();
    updateLayers();
    syncControls();

    showToast("Text box deleted");
}

function updateFont() {

    const obj = selectedText();

    if (!obj) return;

    const font = document.getElementById('fontSelect').value;

    obj.set({
        fontFamily: font
    });

    if (document.fonts && document.fonts.load) {
        document.fonts.load(`55px "${font}"`).then(() => {
            canvas.renderAll();
        }).catch(() => {});
    }

    canvas.renderAll();
    saveHistory();
}

function updateFontSize() {

    const obj = selectedText();

    if (!obj) return;

    obj.set({
        fontSize: Number(
            document.getElementById('fontSize').value
        )
    });

    canvas.renderAll();
}

function updateColor() {

    const obj = selectedText();

    if (!obj) return;

    obj.set({
        fill: document.getElementById('textColor').value
    });

    canvas.renderAll();
    saveHistory();
}

function updateStroke() {

    const obj = selectedText();

    if (!obj) return;

    obj.set({
        stroke: document.getElementById('strokeColor').value
    });

    canvas.renderAll();
    saveHistory();
}

function updateStrokeWidth() {

    const obj = selectedText();

    if (!obj) return;

    obj.set({
        strokeWidth: Number(
            document.getElementById('strokeWidth').value
        )
    });

    canvas.renderAll();
}


/* =========================================
   COLOR HELPER & SYNC CONTROLS
========================================= */

function toHexColor(colorStr) {
    if (!colorStr) return '#ffffff';
    if (typeof colorStr !== 'string') return '#ffd400';
    if (colorStr.startsWith('#')) {
        if (colorStr.length === 4) {
            return '#' + colorStr[1] + colorStr[1] + colorStr[2] + colorStr[2] + colorStr[3] + colorStr[3];
        }
        return colorStr;
    }
    try {
        const dummy = document.createElement('div');
        dummy.style.color = colorStr;
        document.body.appendChild(dummy);
        const computed = getComputedStyle(dummy).color;
        document.body.removeChild(dummy);
        const match = computed.match(/\d+/g);
        if (match && match.length >= 3) {
            const hex = (x) => parseInt(x).toString(16).padStart(2, '0');
            return `#${hex(match[0])}${hex(match[1])}${hex(match[2])}`;
        }
    } catch (e) {}
    return '#ffffff';
}

function syncControls() {

    const obj = selectedText();

    if (!obj) return;

    document.getElementById('textInput').value =
        obj.text || '';

    document.getElementById('fontSelect').value =
        obj.fontFamily || 'Noto Sans Devanagari';

    document.getElementById('fontSize').value =
        obj.fontSize || 55;

    document.getElementById('textColor').value =
        toHexColor(obj.fill);

    document.getElementById('strokeColor').value =
        toHexColor(obj.stroke);

    document.getElementById('strokeWidth').value =
        obj.strokeWidth || 0;
}


/* =========================================
   TEXT STYLES
========================================= */

function applyStyle(type) {

    const obj = selectedText();

    if (!obj) {
        addText();
        return applyStyle(type);
    }

    function makeVerticalGradient(colorStops) {
        return new fabric.Gradient({
            type: 'linear',
            gradientUnits: 'percentage',
            coords: { x1: 0, y1: 0, x2: 0, y2: 1 },
            colorStops: colorStops
        });
    }

    const goldGrad = makeVerticalGradient([
        { offset: 0, color: '#fff9a6' },
        { offset: 0.35, color: '#facc15' },
        { offset: 0.75, color: '#d97706' },
        { offset: 1, color: '#78350f' }
    ]);

    const fireGrad = makeVerticalGradient([
        { offset: 0, color: '#ff5500' },
        { offset: 0.45, color: '#dc2626' },
        { offset: 1, color: '#7f1d1d' }
    ]);

    const greenGrad = makeVerticalGradient([
        { offset: 0, color: '#86efac' },
        { offset: 0.4, color: '#22c55e' },
        { offset: 1, color: '#14532d' }
    ]);

    const yellowGrad = makeVerticalGradient([
        { offset: 0, color: '#fef08a' },
        { offset: 0.4, color: '#eab308' },
        { offset: 1, color: '#a16207' }
    ]);

    const styles = {

        gold3d: {
            fill: goldGrad,
            stroke: '#4a0505',
            strokeWidth: 5,
            paintFirst: 'stroke',
            fontFamily: 'Yatra One',
            fontWeight: '900',
            backgroundColor: '',
            shadow: {
                color: '#260000',
                blur: 0,
                offsetX: 5,
                offsetY: 7
            }
        },

        fire3d: {
            fill: fireGrad,
            stroke: '#ffffff',
            strokeWidth: 6,
            paintFirst: 'stroke',
            fontFamily: 'Yatra One',
            fontWeight: '900',
            backgroundColor: '',
            shadow: {
                color: '#000000',
                blur: 0,
                offsetX: 6,
                offsetY: 8
            }
        },

        green3d: {
            fill: greenGrad,
            stroke: '#000000',
            strokeWidth: 5,
            paintFirst: 'stroke',
            fontFamily: 'Yatra One',
            fontWeight: '900',
            backgroundColor: '',
            shadow: {
                color: '#052e16',
                blur: 0,
                offsetX: 5,
                offsetY: 6
            }
        },

        yellow3d: {
            fill: yellowGrad,
            stroke: '#7f1d1d',
            strokeWidth: 5,
            paintFirst: 'stroke',
            fontFamily: 'Yatra One',
            fontWeight: '900',
            backgroundColor: '',
            shadow: {
                color: '#450a0a',
                blur: 0,
                offsetX: 5,
                offsetY: 7
            }
        },

        modak3d: {
            fill: '#ffd400',
            stroke: '#000000',
            strokeWidth: 6,
            paintFirst: 'stroke',
            fontFamily: 'Modak',
            fontWeight: '900',
            backgroundColor: '',
            shadow: {
                color: '#dc2626',
                blur: 0,
                offsetX: 6,
                offsetY: 6
            }
        },

        news: {
            fill: '#ffd400',
            stroke: '#000000',
            strokeWidth: 5,
            paintFirst: 'stroke',
            fontFamily: 'Noto Sans Devanagari',
            fontWeight: '900',
            backgroundColor: '',
            shadow: {
                color: '#000',
                blur: 5,
                offsetX: 5,
                offsetY: 5
            }
        },

        breaking: {
            fill: '#ffffff',
            stroke: '#000000',
            strokeWidth: 6,
            paintFirst: 'stroke',
            fontFamily: 'Noto Sans Devanagari',
            fontWeight: '900',
            backgroundColor: '#e62a20',
            shadow: null
        },

        poster: {
            fill: '#ffd400',
            stroke: '#050505',
            strokeWidth: 7,
            paintFirst: 'stroke',
            fontFamily: 'Anton',
            fontWeight: '900',
            backgroundColor: '',
            shadow: null
        },

        neon: {
            fill: '#ffffff',
            stroke: '#00eaff',
            strokeWidth: 2,
            paintFirst: 'stroke',
            fontFamily: 'Inter',
            fontWeight: '900',
            backgroundColor: '',
            shadow: {
                color: '#00eaff',
                blur: 18,
                offsetX: 0,
                offsetY: 0
            }
        }
    };

    if (styles[type]) {
        obj.set(styles[type]);
        const targetFont = styles[type].fontFamily;
        if (targetFont && document.fonts && document.fonts.load) {
            document.fonts.load(`55px "${targetFont}"`).then(() => {
                canvas.renderAll();
            }).catch(() => {});
        }
    }

    canvas.renderAll();
    syncControls();
    saveHistory();

    showToast("Style applied");
}

function add3DText(styleType = 'gold3d', customText) {
    const defaultTexts = {
        gold3d: 'लोग भगवान तक बदल लेते है',
        fire3d: 'हूतियों ने ढहाया !',
        green3d: 'सऊदी को चप्पल पहनकर',
        yellow3d: 'आज की सबसे बड़ी खबर',
        modak3d: 'कड़वा सच — जीवन का अनुभव'
    };

    const text = customText || defaultTexts[styleType] || 'लोग भगवान तक बदल लेते है';
    const isModak = styleType === 'modak3d';
    const font = isModak ? 'Modak' : 'Yatra One';

    const obj = new fabric.Textbox(text, {
        left: canvas.getWidth() / 2 - 210,
        top: canvas.getHeight() / 2 - 45,
        width: 420,
        fontFamily: font,
        fontSize: isModak ? 62 : 55,
        fontWeight: '900',
        textAlign: 'center',
        originX: 'left',
        originY: 'top',
        padding: 8,
        editable: true
    });

    obj.name = "3D Text";
    canvas.add(obj);
    canvas.setActiveObject(obj);

    applyStyle(styleType);

    if (document.fonts && document.fonts.load) {
        document.fonts.load(`60px "${font}"`).then(() => {
            canvas.renderAll();
        }).catch(() => {});
    }

    updateLayers();
    showToast("3D Post Text Added!");
}


/* =========================================
   SHAPES
========================================= */

function addShape(type = 'rect') {
    let shape;
    const colorInput = document.getElementById('shapeColor');
    const color = colorInput ? colorInput.value : '#ff2d20';

    if (type === 'rect') {
        shape = new fabric.Rect({
            left: 130, top: 230, width: 280, height: 180,
            fill: color, rx: 0, ry: 0
        });
        shape.name = "Rectangle Shape";
    } else if (type === 'rounded') {
        shape = new fabric.Rect({
            left: 130, top: 230, width: 280, height: 180,
            fill: color, rx: 20, ry: 20
        });
        shape.name = "Rounded Shape";
    } else if (type === 'pill') {
        shape = new fabric.Rect({
            left: 130, top: 260, width: 280, height: 80,
            fill: color, rx: 40, ry: 40
        });
        shape.name = "Pill Badge";
    } else if (type === 'circle') {
        shape = new fabric.Circle({
            left: 170, top: 210, radius: 100,
            fill: color
        });
        shape.name = "Circle Shape";
    } else if (type === 'triangle') {
        shape = new fabric.Triangle({
            left: 170, top: 210, width: 200, height: 180,
            fill: color
        });
        shape.name = "Triangle Shape";
    } else if (type === 'star') {
        const points = [];
        for (let i = 0; i < 10; i++) {
            const r = i % 2 === 0 ? 100 : 45;
            const a = (i * Math.PI) / 5 - Math.PI / 2;
            points.push({ x: 100 + r * Math.cos(a), y: 100 + r * Math.sin(a) });
        }
        shape = new fabric.Polygon(points, {
            left: 170, top: 210, fill: color
        });
        shape.name = "Star Shape";
    } else if (type === 'hexagon') {
        const points = [];
        for (let i = 0; i < 6; i++) {
            const a = (i * Math.PI) / 3;
            points.push({ x: 100 + 90 * Math.cos(a), y: 100 + 90 * Math.sin(a) });
        }
        shape = new fabric.Polygon(points, {
            left: 170, top: 210, fill: color
        });
        shape.name = "Hexagon Shape";
    } else if (type === 'badge') {
        const points = [];
        for (let i = 0; i < 16; i++) {
            const r = i % 2 === 0 ? 100 : 80;
            const a = (i * Math.PI) / 8;
            points.push({ x: 100 + r * Math.cos(a), y: 100 + r * Math.sin(a) });
        }
        shape = new fabric.Polygon(points, {
            left: 170, top: 210, fill: color
        });
        shape.name = "Badge Tag";
    } else if (type === 'line') {
        shape = new fabric.Rect({
            left: 70, top: 320, width: 400, height: 8,
            fill: color
        });
        shape.name = "Line Divider";
    }

    if (shape) {
        canvas.add(shape);
        canvas.setActiveObject(shape);
        canvas.renderAll();
        saveHistory();
        updateLayers();
        showToast("Shape added");
    }
}

function updateShapeColor() {
    const obj = canvas.getActiveObject();
    if (!obj) return;
    const color = document.getElementById('shapeColor').value;
    obj.set({ fill: color });
    canvas.renderAll();
    saveHistory();
}

function updateShapeStroke() {
    const obj = canvas.getActiveObject();
    if (!obj) return;
    const color = document.getElementById('shapeStrokeColor').value;
    obj.set({ stroke: color, strokeWidth: obj.strokeWidth || 3 });
    canvas.renderAll();
    saveHistory();
}

function updateShapeOpacity() {
    const obj = canvas.getActiveObject();
    if (!obj) return;
    const val = Number(document.getElementById('shapeOpacity').value);
    obj.set({ opacity: val });
    canvas.renderAll();
}


/* =========================================
   FRAMES & BORDERS
========================================= */

function removeExistingFrame() {
    const objs = canvas.getObjects();
    objs.filter(o => o.name && o.name.includes("Frame")).forEach(o => canvas.remove(o));
}

function addFrame(type) {
    removeExistingFrame();

    if (type === 'none') {
        canvas.renderAll();
        saveHistory();
        updateLayers();
        showToast("Frame removed");
        return;
    }

    if (type === 'news') {
        const topBar = new fabric.Rect({
            left: 0, top: 0, width: 540, height: 45,
            fill: '#e5251b', selectable: true
        });
        topBar.name = "News Top Frame";

        const bottomBar = new fabric.Rect({
            left: 0, top: 625, width: 540, height: 50,
            fill: '#ffd400', selectable: true
        });
        bottomBar.name = "News Bottom Frame";

        canvas.add(topBar, bottomBar);
        canvas.bringObjectToFront(topBar);
        canvas.bringObjectToFront(bottomBar);
    } else if (type === 'polaroid') {
        const outer = new fabric.Rect({
            left: 30, top: 30, width: 480, height: 615,
            fill: '#f6f6f4', rx: 12, ry: 12,
            shadow: { color: 'rgba(0,0,0,0.5)', blur: 25, offsetX: 0, offsetY: 10 },
            selectable: true
        });
        outer.name = "Polaroid Outer Frame";

        const inner = new fabric.Rect({
            left: 55, top: 55, width: 430, height: 450,
            fill: '#111318', rx: 4, ry: 4,
            selectable: true
        });
        inner.name = "Polaroid Inner Frame";

        canvas.add(outer, inner);
        canvas.sendObjectToBack(outer);
        canvas.sendObjectToBack(inner);
    } else if (type === 'gold') {
        const frame1 = new fabric.Rect({
            left: 15, top: 15, width: 510, height: 645,
            fill: 'transparent', stroke: '#ffd700', strokeWidth: 6,
            rx: 10, ry: 10, selectable: true
        });
        frame1.name = "Gold Frame Outer";

        const frame2 = new fabric.Rect({
            left: 27, top: 27, width: 486, height: 621,
            fill: 'transparent', stroke: '#ffae00', strokeWidth: 2,
            rx: 6, ry: 6, selectable: true
        });
        frame2.name = "Gold Frame Inner";

        canvas.add(frame1, frame2);
        canvas.bringObjectToFront(frame1);
        canvas.bringObjectToFront(frame2);
    } else if (type === 'neon') {
        const frame = new fabric.Rect({
            left: 20, top: 20, width: 500, height: 635,
            fill: 'transparent', stroke: '#00eaff', strokeWidth: 5,
            rx: 16, ry: 16,
            shadow: { color: '#00eaff', blur: 20, offsetX: 0, offsetY: 0 },
            selectable: true
        });
        frame.name = "Neon Frame";
        canvas.add(frame);
        canvas.bringObjectToFront(frame);
    } else if (type === 'vintage') {
        const leftBar = new fabric.Rect({
            left: 0, top: 0, width: 25, height: 675,
            fill: '#151518', selectable: true
        });
        leftBar.name = "Vintage Left Frame";

        const rightBar = new fabric.Rect({
            left: 515, top: 0, width: 25, height: 675,
            fill: '#151518', selectable: true
        });
        rightBar.name = "Vintage Right Frame";

        canvas.add(leftBar, rightBar);
        canvas.bringObjectToFront(leftBar);
        canvas.bringObjectToFront(rightBar);
    } else if (type === 'minimal') {
        const frame = new fabric.Rect({
            left: 25, top: 25, width: 490, height: 625,
            fill: 'transparent', stroke: '#ffffff', strokeWidth: 3,
            selectable: true
        });
        frame.name = "Minimal Line Frame";
        canvas.add(frame);
        canvas.bringObjectToFront(frame);
    }

    canvas.renderAll();
    saveHistory();
    updateLayers();
    showToast("Frame applied");
}


/* =========================================
   IMAGE UPLOAD
========================================= */

function uploadImage(event) {

    const file = event.target.files[0];

    if (!file) return;

    const reader = new FileReader();

    reader.onload = function(e) {

        fabric.Image.fromURL(e.target.result).then(img => {

            img.name = "Image";

            const maxWidth = 440;
            const maxHeight = 500;

            const scale = Math.min(
                maxWidth / img.width,
                maxHeight / img.height,
                1
            );

            img.scale(scale);

            img.set({
                left: canvas.getWidth()/2 - (img.width * scale)/2,
                top: 80
            });

            canvas.add(img);
            canvas.sendObjectToBack(img);

            canvas.setActiveObject(img);

            canvas.renderAll();

            saveHistory();
            updateLayers();

            showToast("Image added");
        });
    };

    reader.readAsDataURL(file);

    event.target.value = '';
}


/* =========================================
   IMAGE FILTERS
========================================= */

function filterImage(type) {

    const obj = canvas.getActiveObject();

    if (!obj || obj.type !== 'image') {

        showToast("Select an image first");

        return;
    }

    let filter = null;

    if (type === 'gray')
        filter = new fabric.filters.Grayscale();

    if (type === 'sepia')
        filter = new fabric.filters.Sepia();

    if (type === 'contrast')
        filter = new fabric.filters.Contrast({
            contrast: .5
        });

    if (type === 'bright')
        filter = new fabric.filters.Brightness({
            brightness: .25
        });

    if (type === 'dramatic') {

        obj.filters = [
            new fabric.filters.Contrast({
                contrast: .7
            }),
            new fabric.filters.Saturation({
                saturation: .25
            })
        ];

        obj.applyFilters();
        canvas.renderAll();

        saveHistory();

        return;
    }

    obj.filters = filter ? [filter] : [];

    obj.applyFilters();

    canvas.renderAll();

    saveHistory();
}


/* =========================================
   BACKGROUND
========================================= */

function setBackground(color) {

    canvas.backgroundImage = null;

    canvas.backgroundColor = color;

    canvas.renderAll();

    saveHistory();

    const hex = toHexColor(color);
    const input = document.getElementById('bgColor');
    if (input) input.value = hex;
    const label = document.getElementById('bgColorHex');
    if (label) label.textContent = hex.toUpperCase();

    showToast("Background updated");
}

function setGradientBackground(color1, color2) {

    canvas.backgroundImage = null;

    const grad = new fabric.Gradient({
        type: 'linear',
        coords: { x1: 0, y1: 0, x2: 540, y2: 675 },
        colorStops: [
            { offset: 0, color: color1 },
            { offset: 1, color: color2 }
        ]
    });

    canvas.backgroundColor = grad;

    canvas.renderAll();

    saveHistory();

    showToast("Gradient set");
}

function uploadBackgroundImage(event) {

    const file = event.target.files[0];

    if (!file) return;

    const reader = new FileReader();

    reader.onload = function(e) {

        fabric.Image.fromURL(e.target.result).then(img => {

            const scale = Math.max(540 / img.width, 675 / img.height);

            img.scale(scale);

            img.set({
                left: 270 - (img.width * scale) / 2,
                top: 337.5 - (img.height * scale) / 2
            });

            canvas.backgroundImage = img;

            canvas.renderAll();

            saveHistory();

            showToast("BG Image set");
        });
    };

    reader.readAsDataURL(file);

    event.target.value = '';
}


/* =========================================
   TEMPLATES
========================================= */

function clearCanvas() {

    canvas.clear();

    canvas.backgroundColor = '#080808';

    canvas.renderAll();

    updateLayers();
}

function templateDefaultQuote() {

    clearCanvas();

    canvas.backgroundColor = '#080808';

    addPosterText(
        '“खुद पर हमेशा भरोसा',
        '#ffffff',
        52,
        140
    );

    addPosterText(
        'करने का हुनर सीख लो”',
        '#ffd400',
        56,
        225
    );

    addBox(
        35,
        340,
        470,
        60,
        '#ff2d20'
    );

    addPosterText(
        'POSTFORGE',
        '#ffffff',
        32,
        352,
        'Inter'
    );

    saveHistory();
}

function templateGold3D() {

    clearCanvas();

    canvas.backgroundColor = '#070202';

    // Subtitle top
    addPosterText(
        'कड़वा सच — जीवन का अनुभव',
        '#ff9800',
        30,
        95,
        'Noto Sans Devanagari'
    );

    // 3D Gold Headline (Image 1 Style)
    const goldText = new fabric.Textbox('लोग भगवान\nतक बदल लेते है', {
        left: 25,
        top: 190,
        width: 490,
        fontFamily: 'Yatra One',
        fontSize: 66,
        fontWeight: '900',
        textAlign: 'center',
        paintFirst: 'stroke',
        stroke: '#4a0505',
        strokeWidth: 6,
        shadow: {
            color: '#260000',
            blur: 0,
            offsetX: 6,
            offsetY: 8
        },
        editable: true
    });

    goldText.set('fill', new fabric.Gradient({
        type: 'linear',
        gradientUnits: 'percentage',
        coords: { x1: 0, y1: 0, x2: 0, y2: 1 },
        colorStops: [
            { offset: 0, color: '#fff9a6' },
            { offset: 0.35, color: '#facc15' },
            { offset: 0.75, color: '#d97706' },
            { offset: 1, color: '#78350f' }
        ]
    }));
    goldText.name = "3D Gold Post";
    canvas.add(goldText);

    // Bottom Decorative Pill Badge
    addBox(40, 480, 460, 75, '#1e0505');
    const bottomPill = canvas.getObjects().slice(-1)[0];
    if (bottomPill) {
        bottomPill.set({ rx: 38, ry: 38, stroke: '#d97706', strokeWidth: 2 });
    }

    addPosterText('✦ TRUTH OF LIFE ✦', '#ffd400', 32, 500, 'Yatra One');

    if (document.fonts && document.fonts.load) {
        document.fonts.load('66px "Yatra One"').then(() => {
            canvas.renderAll();
        }).catch(() => {});
    }

    canvas.renderAll();
    saveHistory();
    updateLayers();
    showToast("3D Gold Post Template Loaded");
}

function templateThumbnail3D() {

    clearCanvas();

    canvas.backgroundColor = '#0b0c10';

    // Top box
    addBox(20, 40, 500, 110, '#000000');
    const topBox = canvas.getObjects().slice(-1)[0];
    if (topBox) {
        topBox.set({ rx: 14, ry: 14, stroke: '#22c55e', strokeWidth: 3 });
    }

    // Top Green 3D Text (Image 2 Top)
    const topText = new fabric.Textbox('सऊदी को चप्पल पहनकर', {
        left: 25,
        top: 64,
        width: 490,
        fontFamily: 'Yatra One',
        fontSize: 44,
        fontWeight: '900',
        textAlign: 'center',
        paintFirst: 'stroke',
        stroke: '#000000',
        strokeWidth: 5,
        shadow: {
            color: '#052e16',
            blur: 0,
            offsetX: 4,
            offsetY: 6
        },
        editable: true
    });
    topText.set('fill', new fabric.Gradient({
        type: 'linear',
        gradientUnits: 'percentage',
        coords: { x1: 0, y1: 0, x2: 0, y2: 1 },
        colorStops: [
            { offset: 0, color: '#86efac' },
            { offset: 0.45, color: '#22c55e' },
            { offset: 1, color: '#14532d' }
        ]
    }));
    topText.name = "3D Green Headline";
    canvas.add(topText);

    // Bottom 3D Flame Red with White Outline (Image 2 Bottom)
    const redText = new fabric.Textbox('हूतियों ने ढहाया !', {
        left: 20,
        top: 220,
        width: 500,
        fontFamily: 'Yatra One',
        fontSize: 68,
        fontWeight: '900',
        textAlign: 'center',
        paintFirst: 'stroke',
        stroke: '#ffffff',
        strokeWidth: 7,
        shadow: {
            color: '#000000',
            blur: 0,
            offsetX: 7,
            offsetY: 9
        },
        editable: true
    });
    redText.set('fill', new fabric.Gradient({
        type: 'linear',
        gradientUnits: 'percentage',
        coords: { x1: 0, y1: 0, x2: 0, y2: 1 },
        colorStops: [
            { offset: 0, color: '#ff5500' },
            { offset: 0.5, color: '#dc2626' },
            { offset: 1, color: '#7f1d1d' }
        ]
    }));
    redText.name = "3D Red Headline";
    canvas.add(redText);

    // Subtitle
    addPosterText('आज की सबसे बड़ी UPDATE', '#ffd400', 36, 410, 'Noto Sans Devanagari');

    // Bottom Breaking Bar
    addBox(20, 520, 500, 85, '#e5251b');
    addPosterText('BREAKING NEWS 2026', '#ffffff', 40, 540, 'Anton');

    if (document.fonts && document.fonts.load) {
        document.fonts.load('68px "Yatra One"').then(() => {
            canvas.renderAll();
        }).catch(() => {});
    }

    canvas.renderAll();
    saveHistory();
    updateLayers();
    showToast("3D News Thumbnail Template Loaded");
}

function templateNews() {

    clearCanvas();

    canvas.backgroundColor = '#050607';

    addPosterText(
        'मेहनत इतनी खामोशी से करो कि सफलता शोर मचा दे।',
        '#ffd400',
        54,
        45
    );
    addPosterText(
        'सफलता एक दिन में नहीं, हर दिन की मेहनत से मिलती है।',
        '#ffffff',
        52,
        285
    );

    addBox(
        25,
        380,
        490,
        90,
        '#e82c20'
    );

    addPosterText(
        '2019 — 2023',
        '#ffffff',
        42,
        397
    );

    saveHistory();
}

function templateRed() {

    clearCanvas();

    canvas.backgroundColor = '#080808';

    addBox(
        25,
        35,
        490,
        130,
        '#e3261b'
    );

    addPosterText(
        'बड़ी खबर',
        '#ffffff',
        75,
        60
    );

    addPosterText(
        'आज की सबसे बड़ी UPDATE',
        '#ffd400',
        44,
        215
    );

    addPosterText(
        'जानिए पूरी कहानी',
        '#ffffff',
        42,
        300
    );

    saveHistory();
}

function templateYellow() {

    clearCanvas();

    canvas.backgroundColor = '#080808';

    addPosterText(
        'VIRAL',
        '#ffd400',
        105,
        100
    );

    addPosterText(
        'POST',
        '#ffffff',
        110,
        220
    );

    addPosterText(
        'आज की बड़ी बात',
        '#ffd400',
        42,
        370
    );

    saveHistory();
}

function templateNeon() {

    clearCanvas();

    canvas.backgroundColor = '#090b13';

    addPosterText(
        'TRENDING',
        '#ffffff',
        78,
        150,
        'Inter'
    );

    addPosterText(
        'NOW',
        '#00eaff',
        105,
        260,
        'Anton'
    );

    saveHistory();
}

function templateClean() {

    clearCanvas();

    canvas.backgroundColor = '#ffffff';

    addPosterText(
        '“अपने विचारों को',
        '#111111',
        50,
        150
    );

    addPosterText(
        'आवाज़ दें।”',
        '#111111',
        65,
        250
    );

    addPosterText(
        '— POSTFORGE',
        '#777777',
        25,
        370,
        'Inter'
    );

    saveHistory();
}

function templateDark() {

    clearCanvas();

    canvas.backgroundColor = '#111111';

    addBox(
        30,
        100,
        480,
        10,
        '#ff2d20'
    );

    addPosterText(
        'LATEST',
        '#ff2d20',
        70,
        160,
        'Anton'
    );

    addPosterText(
        'UPDATE',
        '#ffffff',
        85,
        270,
        'Anton'
    );

    saveHistory();
}


/* =========================================
   POSTER HELPERS
========================================= */

function addPosterText(
    text,
    color,
    size,
    top,
    font = 'Noto Sans Devanagari'
) {

    const obj = new fabric.Textbox(text, {

        left: 35,

        top,

        width: 470,

        fontFamily: font,

        fontSize: size,

        fontWeight: '900',

        fill: color,

        textAlign: 'center',

        stroke: '#000000',

        strokeWidth: 2,

        paintFirst: 'stroke',

        shadow: {
            color: 'rgba(0,0,0,.65)',
            blur: 4,
            offsetX: 3,
            offsetY: 3
        },

        editable: true
    });

    obj.name = "Headline";

    canvas.add(obj);
}

function addBox(x,y,w,h,color) {

    const rect = new fabric.Rect({

        left:x,

        top:y,

        width:w,

        height:h,

        fill:color,

        rx:8,

        ry:8
    });

    rect.name = "Banner";

    canvas.add(rect);
}


/* =========================================
   LAYERS
========================================= */

function updateLayers() {

    const list = document.getElementById('layers');

    list.innerHTML = '';

    const objects = canvas.getObjects();

    const activeObj = canvas.getActiveObject();

    document.getElementById('layerCount').textContent =
        objects.length;

    [...objects].reverse().forEach((obj,index) => {

        const div = document.createElement('div');

        const isActive = activeObj === obj;

        div.className = 'layer' + (isActive ? ' active' : '');

        let icon = '□';

        if (obj.type === 'textbox' ||
            obj.type === 'text' ||
            obj.type === 'i-text') {

            icon = 'T';
        }

        if (obj.type === 'image')
            icon = '▧';

        const canvasIdx = objects.length - 1 - index;

        div.innerHTML = `
            <div class="layer-icon">${icon}</div>
            <div class="layer-name" style="flex:1;">
                ${obj.name || obj.type || 'Layer'}
            </div>
            <div class="layer-actions" style="display:flex; gap:4px;" onclick="event.stopPropagation()">
                <button title="Move Up" onclick="moveLayerUp(${canvasIdx})" style="background:none;border:none;color:#888;cursor:pointer;font-size:12px;">▲</button>
                <button title="Move Down" onclick="moveLayerDown(${canvasIdx})" style="background:none;border:none;color:#888;cursor:pointer;font-size:12px;">▼</button>
                <button title="Toggle Visibility" onclick="toggleLayerVis(${canvasIdx})" style="background:none;border:none;color:#888;cursor:pointer;font-size:12px;">${obj.visible !== false ? '👁' : '🚫'}</button>
                <button title="Delete Layer" onclick="deleteLayer(${canvasIdx})" style="background:none;border:none;color:#ff5555;cursor:pointer;font-size:12px;">✕</button>
            </div>
        `;

        div.onclick = () => {

            canvas.setActiveObject(obj);

            canvas.renderAll();

            syncControls();

            updateLayers();
        };

        list.appendChild(div);
    });
}

function moveLayerUp(idx) {
    const objs = canvas.getObjects();
    if (idx < objs.length - 1) {
        canvas.bringObjectForward(objs[idx]);
        canvas.renderAll();
        saveHistory();
        updateLayers();
    }
}

function moveLayerDown(idx) {
    const objs = canvas.getObjects();
    if (idx > 0) {
        canvas.sendObjectBackwards(objs[idx]);
        canvas.renderAll();
        saveHistory();
        updateLayers();
    }
}

function toggleLayerVis(idx) {
    const objs = canvas.getObjects();
    if (objs[idx]) {
        objs[idx].visible = !objs[idx].visible;
        canvas.renderAll();
        saveHistory();
        updateLayers();
    }
}

function deleteLayer(idx) {
    const objs = canvas.getObjects();
    if (objs[idx]) {
        canvas.remove(objs[idx]);
        canvas.renderAll();
        saveHistory();
        updateLayers();
    }
}


/* =========================================
   EVENTS
========================================= */

canvas.on('selection:created', () => {
    syncControls();
    updateLayers();
});

canvas.on('selection:updated', () => {
    syncControls();
    updateLayers();
});

canvas.on('selection:cleared', () => {
    updateLayers();
});

canvas.on('object:modified', () => {

    saveHistory();
    updateLayers();

});

canvas.on('object:added', () => {

    updateLayers();

});

canvas.on('object:removed', () => {

    updateLayers();

});


/* =========================================
   ZOOM
========================================= */

function zoomIn() {

    zoom += .1;

    canvas.setZoom(zoom);
    canvas.setDimensions({
        width: 540 * zoom,
        height: 675 * zoom
    });

    document.getElementById('zoomText').textContent =
        Math.round(zoom * 100) + '%';
}

function zoomOut() {

    zoom = Math.max(.2, zoom - .1);

    canvas.setZoom(zoom);
    canvas.setDimensions({
        width: 540 * zoom,
        height: 675 * zoom
    });

    document.getElementById('zoomText').textContent =
        Math.round(zoom * 100) + '%';
}

function fitCanvas() {

    const area = document.getElementById('canvasArea');

    if (!area) return;

    const isMobile = window.innerWidth <= 900;
    const paddingX = isMobile ? 24 : 40;
    const paddingY = isMobile ? 86 : 40;

    const availableWidth =
        area.clientWidth - paddingX;

    const availableHeight =
        area.clientHeight - paddingY;

    if (availableWidth <= 0 || availableHeight <= 0) return;

    const scale = Math.min(
        availableWidth / 540,
        availableHeight / 675
    );

    zoom = Math.max(0.15, Math.min(scale, 1));

    canvas.setZoom(zoom);
    canvas.setDimensions({
        width: 540 * zoom,
        height: 675 * zoom
    });

    canvas.calcOffset();

    const zoomText = document.getElementById('zoomText');
    if (zoomText) {
        zoomText.textContent = Math.round(zoom * 100) + '%';
    }

    showToast("Canvas fitted");
}


/* =========================================
   PANEL
========================================= */

function closeRightPanel() {
    const panel = document.getElementById('rightPanel');
    if (panel) {
        panel.classList.remove('open');
    }
    document
        .querySelectorAll('.mobile-tool')
        .forEach(x => x.classList.remove('active'));
}

function openPanel(type) {

    const panel =
        document.getElementById('rightPanel');

    if (window.innerWidth <= 900 && panel)
        panel.classList.toggle('open');

    document.querySelectorAll('.side-btn')
        .forEach(btn => btn.classList.remove('active'));

    const sectionMap = {
        'templates': 'templatesPanel',
        'text': 'textPanel',
        'styles': 'stylesPanel',
        'shapes': 'shapesPanel',
        'frames': 'framesPanel',
        'filters': 'filtersPanel',
        'layers': 'layersPanel',
        'background': 'backgroundPanel'
    };

    const targetId = sectionMap[type];

    if (targetId) {
        const el = document.getElementById(targetId);
        if (el) {
            el.scrollIntoView({ behavior: 'smooth' });
        }
    }
}

function mobilePanel(type, button) {

    const panel =
        document.getElementById('rightPanel');

    const wasActive = button && button.classList.contains('active') && panel && panel.classList.contains('open');

    if (wasActive) {
        closeRightPanel();
        return;
    }

    document
        .querySelectorAll('.mobile-tool')
        .forEach(x => x.classList.remove('active'));

    if (button) button.classList.add('active');

    if (panel) {
        panel.classList.add('open');
    }

    setTimeout(() => {

        const sectionMap = {
            'templates': 'templatesPanel',
            'text': 'textPanel',
            'styles': 'stylesPanel',
            'shapes': 'shapesPanel',
            'frames': 'framesPanel',
            'filters': 'filtersPanel',
            'layers': 'layersPanel',
            'background': 'backgroundPanel'
        };

        const targetId = sectionMap[type];

        if (targetId) {
            const el = document.getElementById(targetId);
            if (el) {
                el.scrollIntoView({ behavior: 'smooth' });
            }
        }

    }, 100);
}


/* =========================================
   PREVIEW
========================================= */

function togglePreview() {

    canvas.discardActiveObject();

    canvas.renderAll();

    updateLayers();

    showToast("Preview mode");

}


/* =========================================
   EXPORT
========================================= */

function exportPNG() {

    const currentZoom = zoom;

    canvas.setZoom(1);
    canvas.setDimensions({ width: 540, height: 675 });

    canvas.discardActiveObject();

    canvas.renderAll();

    const dataURL = canvas.toDataURL({
        format: 'png',
        multiplier: 2
    });

    const link = document.createElement('a');

    link.download =
        'postforge-design.png';

    link.href = dataURL;

    link.click();

    canvas.setZoom(currentZoom);
    canvas.setDimensions({
        width: 540 * currentZoom,
        height: 675 * currentZoom
    });

    canvas.renderAll();

    showToast("PNG exported");
}


/* =========================================
   TOAST
========================================= */

function showToast(message) {

    const toast =
        document.getElementById('toast');

    toast.textContent = message;

    toast.classList.add('show');

    setTimeout(() => {
        toast.classList.remove('show');
    },1500);
}


/* =========================================
   KEYBOARD SHORTCUTS
========================================= */

document.addEventListener('keydown', e => {

    const activeEl = document.activeElement;

    const isInputFocused = activeEl && (
        activeEl.tagName === 'INPUT' ||
        activeEl.tagName === 'TEXTAREA' ||
        activeEl.isContentEditable
    );

    const activeObj = canvas.getActiveObject();

    const isEditingFabricText = activeObj && activeObj.isEditing;

    if (isInputFocused || isEditingFabricText) {
        return;
    }

    if (
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === 'z'
    ) {

        e.preventDefault();

        if (e.shiftKey)
            redo();
        else
            undo();
    }

    if (e.key === 'Delete' || e.key === 'Backspace') {

        if (activeObj) {

            canvas.remove(activeObj);

            canvas.renderAll();

            saveHistory();
            updateLayers();
        }
    }

    if (
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === 'd'
    ) {

        e.preventDefault();

        if (!activeObj) return;

        activeObj.clone().then(cloned => {

            cloned.set({
                left: cloned.left + 20,
                top: cloned.top + 20
            });

            canvas.add(cloned);

            canvas.setActiveObject(cloned);

            canvas.renderAll();

            saveHistory();
            updateLayers();
        });
    }

    if (activeObj && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {

        e.preventDefault();

        const step = e.shiftKey ? 10 : 1;

        if (e.key === 'ArrowUp') activeObj.top -= step;

        if (e.key === 'ArrowDown') activeObj.top += step;

        if (e.key === 'ArrowLeft') activeObj.left -= step;

        if (e.key === 'ArrowRight') activeObj.right -= step;

        canvas.renderAll();

        saveHistory();
    }
});


/* =========================================
   INITIAL DESIGN
========================================= */

templateDefaultQuote();

setTimeout(() => {

    fitCanvas();

},200);

window.addEventListener('resize', fitCanvas);
