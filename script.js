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

    const obj = new fabric.IText(text, {

        left: 40,
        top: canvas.getHeight() / 2 - 25,

        fontFamily: 'Noto Sans Devanagari',

        fontSize: 36,

        fontWeight: '900',

        fill: '#ffffff',

        stroke: '#000000',

        strokeWidth: 3,

        paintFirst: 'stroke',

        textAlign: 'left',

        direction: 'ltr',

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

function updateFont() {

    const obj = selectedText();

    if (!obj) return;

    obj.set({
        fontFamily: document.getElementById('fontSelect').value
    });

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

function setTextAlign(align = 'left') {
    const obj = selectedText();
    if (!obj) return;
    obj.set({ textAlign: align });
    canvas.renderAll();
    saveHistory();
}


/* =========================================
   TEXT NEON GLOW CONTROLS & CUSTOMIZER
========================================= */

function applyNeonPreset(color = '#00f0ff', intensity = 22) {
    let obj = selectedText();
    if (!obj) {
        addText();
        obj = selectedText();
    }
    if (!obj) return;

    const coreType = (document.getElementById('neonCoreType') && document.getElementById('neonCoreType').value) || 'white';
    let fill = '#ffffff';
    let stroke = color;
    let strokeWidth = 2;

    if (coreType === 'color') {
        fill = color;
        stroke = color;
        strokeWidth = 1;
    } else if (coreType === 'hollow') {
        fill = 'transparent';
        stroke = color;
        strokeWidth = 3;
    }

    obj.set({
        fill: fill,
        stroke: stroke,
        strokeWidth: strokeWidth,
        paintFirst: 'stroke',
        shadow: new fabric.Shadow({
            color: color,
            blur: intensity,
            offsetX: 0,
            offsetY: 0
        })
    });

    const colorInput = document.getElementById('neonColor');
    if (colorInput) colorInput.value = color;
    const blurInput = document.getElementById('neonBlur');
    if (blurInput) blurInput.value = intensity;
    const blurVal = document.getElementById('neonBlurVal');
    if (blurVal) blurVal.textContent = intensity + 'px';
    const strokeInput = document.getElementById('neonStroke');
    if (strokeInput) strokeInput.value = strokeWidth;
    const strokeVal = document.getElementById('neonStrokeVal');
    if (strokeVal) strokeVal.textContent = strokeWidth + 'px';

    canvas.renderAll();
    saveHistory();
    syncControls();
    showToast(`Neon glow applied: ${color}`);
}

function updateNeonColor(color) {
    const obj = selectedText();
    if (!obj) {
        showToast("Select text first");
        return;
    }

    const blur = (obj.shadow && obj.shadow.blur) ? obj.shadow.blur : 22;
    obj.set({
        shadow: new fabric.Shadow({
            color: color,
            blur: blur,
            offsetX: 0,
            offsetY: 0
        }),
        stroke: color
    });

    const coreType = (document.getElementById('neonCoreType') && document.getElementById('neonCoreType').value) || 'white';
    if (coreType === 'color') {
        obj.set({ fill: color });
    }

    canvas.renderAll();
    saveHistory();
}

function updateNeonBlur(blur) {
    const obj = selectedText();
    if (!obj) return;

    const color = (document.getElementById('neonColor') && document.getElementById('neonColor').value) || '#00f0ff';
    const b = Number(blur);

    if (b === 0) {
        obj.set({ shadow: null });
    } else {
        obj.set({
            shadow: new fabric.Shadow({
                color: (obj.shadow && obj.shadow.color) ? obj.shadow.color : color,
                blur: b,
                offsetX: 0,
                offsetY: 0
            })
        });
    }

    const valEl = document.getElementById('neonBlurVal');
    if (valEl) valEl.textContent = b + 'px';

    canvas.renderAll();
}

function updateNeonStroke(width) {
    const obj = selectedText();
    if (!obj) return;

    const w = Number(width);
    const color = (document.getElementById('neonColor') && document.getElementById('neonColor').value) || '#00f0ff';

    obj.set({
        strokeWidth: w,
        stroke: w > 0 ? color : ''
    });

    const valEl = document.getElementById('neonStrokeVal');
    if (valEl) valEl.textContent = w + 'px';

    canvas.renderAll();
}

function updateNeonCore(type) {
    const obj = selectedText();
    if (!obj) return;

    const color = (document.getElementById('neonColor') && document.getElementById('neonColor').value) || '#00f0ff';

    if (type === 'white') {
        obj.set({ fill: '#ffffff', stroke: color, strokeWidth: 2 });
    } else if (type === 'color') {
        obj.set({ fill: color, stroke: color, strokeWidth: 1 });
    } else if (type === 'hollow') {
        obj.set({ fill: 'transparent', stroke: color, strokeWidth: 3 });
    }

    canvas.renderAll();
    saveHistory();
    syncControls();
}

function toggleNeonGlow() {
    const obj = selectedText();
    if (!obj) {
        applyNeonPreset('#00f0ff');
        return;
    }

    if (obj.shadow && obj.shadow.blur > 0) {
        removeNeonGlow();
    } else {
        const color = (document.getElementById('neonColor') && document.getElementById('neonColor').value) || '#00f0ff';
        applyNeonPreset(color);
    }
}

function removeNeonGlow() {
    const obj = selectedText();
    if (!obj) return;

    obj.set({
        shadow: null,
        strokeWidth: 0,
        fill: '#ffffff'
    });

    const blurInput = document.getElementById('neonBlur');
    if (blurInput) blurInput.value = 0;
    const blurVal = document.getElementById('neonBlurVal');
    if (blurVal) blurVal.textContent = '0px';
    const strokeInput = document.getElementById('neonStroke');
    if (strokeInput) strokeInput.value = 0;
    const strokeVal = document.getElementById('neonStrokeVal');
    if (strokeVal) strokeVal.textContent = '0px';

    canvas.renderAll();
    saveHistory();
    showToast("Neon glow removed");
}


/* =========================================
   COLOR HELPER & SYNC CONTROLS
========================================= */

function toHexColor(colorStr) {
    if (!colorStr) return '#ffffff';
    if (typeof colorStr === 'string' && colorStr.startsWith('#')) {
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

    const activeObj = canvas.getActiveObject();
    if (activeObj && activeObj.type === 'image') {
        const op = activeObj.opacity !== undefined ? activeObj.opacity : 1;
        const slider = document.getElementById('imageOpacity');
        if (slider) slider.value = op;
        const valEl = document.getElementById('imageOpacityVal');
        if (valEl) valEl.textContent = Math.round(op * 100) + '%';
    }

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

    // Sync neon glow controls
    if (obj.shadow && obj.shadow.blur) {
        const shadowColor = toHexColor(obj.shadow.color);
        const colorInput = document.getElementById('neonColor');
        if (colorInput) colorInput.value = shadowColor;
        const blurInput = document.getElementById('neonBlur');
        if (blurInput) blurInput.value = obj.shadow.blur;
        const blurVal = document.getElementById('neonBlurVal');
        if (blurVal) blurVal.textContent = Math.round(obj.shadow.blur) + 'px';
    }
    const neonStrokeInput = document.getElementById('neonStroke');
    if (neonStrokeInput) neonStrokeInput.value = obj.strokeWidth || 0;
    const neonStrokeVal = document.getElementById('neonStrokeVal');
    if (neonStrokeVal) neonStrokeVal.textContent = (obj.strokeWidth || 0) + 'px';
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

    const styles = {

        news: {
            fill: '#ffd400',
            stroke: '#000000',
            strokeWidth: 5,
            fontFamily: 'Noto Sans Devanagari',
            fontWeight: '900',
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
            fontFamily: 'Noto Sans Devanagari',
            fontWeight: '900',
            backgroundColor: '#e62a20',
            shadow: null
        },

        poster: {
            fill: '#ffd400',
            stroke: '#050505',
            strokeWidth: 7,
            fontFamily: 'Anton',
            fontWeight: '900',
            backgroundColor: ''
        },

        neon: {
            fill: '#ffffff',
            stroke: '#00eaff',
            strokeWidth: 2,
            fontFamily: 'Inter',
            fontWeight: '900',
            shadow: {
                color: '#00eaff',
                blur: 18,
                offsetX: 0,
                offsetY: 0
            }
        }
    };

    obj.set(styles[type]);

    canvas.renderAll();
    syncControls();
    saveHistory();

    showToast("Style applied");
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
                top: 80,
                opacity: 1
            });

            canvas.add(img);
            canvas.sendObjectToBack(img);

            canvas.setActiveObject(img);

            canvas.renderAll();

            saveHistory();
            updateLayers();
            syncControls();
            openPanel('image');

            showToast("Image added — Opacity: 100%");
        });
    };

    reader.readAsDataURL(file);

    event.target.value = '';
}


/* =========================================
   IMAGE CONTROLS & OPACITY
========================================= */

function selectedImage() {
    const obj = canvas.getActiveObject();
    if (obj && obj.type === 'image') return obj;

    const objs = canvas.getObjects();
    for (let i = objs.length - 1; i >= 0; i--) {
        if (objs[i].type === 'image') {
            canvas.setActiveObject(objs[i]);
            return objs[i];
        }
    }
    return null;
}

function updateImageOpacity(val) {
    const img = selectedImage();
    if (!img) {
        showToast("Please import or select an image first");
        return;
    }
    const opacity = Math.max(0, Math.min(1, parseFloat(val)));
    img.set({ opacity });
    canvas.renderAll();

    const valEl = document.getElementById('imageOpacityVal');
    if (valEl) valEl.textContent = Math.round(opacity * 100) + '%';
    const slider = document.getElementById('imageOpacity');
    if (slider && parseFloat(slider.value) !== opacity) slider.value = opacity;
}

function setImageOpacity(val) {
    updateImageOpacity(val);
    saveHistory();
    showToast(`Image opacity: ${Math.round(val * 100)}%`);
}

function resetImageOpacity() {
    setImageOpacity(1.0);
}

function sendImageToBack() {
    const img = selectedImage();
    if (!img) {
        showToast("Please select an image");
        return;
    }
    canvas.sendObjectToBack(img);
    canvas.renderAll();
    saveHistory();
    updateLayers();
    showToast("Image sent to back");
}

function bringImageToFront() {
    const img = selectedImage();
    if (!img) {
        showToast("Please select an image");
        return;
    }
    canvas.bringObjectToFront(img);
    canvas.renderAll();
    saveHistory();
    updateLayers();
    showToast("Image brought to front");
}

function fitImageToCanvas() {
    const img = selectedImage();
    if (!img) {
        showToast("Please select an image");
        return;
    }
    const cw = canvas.getWidth();
    const ch = canvas.getHeight();
    const scale = Math.max(cw / img.width, ch / img.height);
    img.scale(scale);
    img.set({
        left: (cw - img.width * scale) / 2,
        top: (ch - img.height * scale) / 2
    });
    canvas.renderAll();
    saveHistory();
    showToast("Image fitted to canvas");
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

function templateNews() {

    clearCanvas();

    canvas.backgroundColor = '#050607';

    addPosterText(
        'सरकारी डेटा क्या कहता है?',
        '#ffffff',
        54,
        45
    );

    addPosterText(
        'SC/ST ACT',
        '#ffd400',
        88,
        170
    );

    addPosterText(
        'के कितने मामले?',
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

canvas.on('text:changed', () => {
    syncControls();
    saveHistory();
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

    document.getElementById('zoomText').textContent =
        Math.round(zoom * 100) + '%';
}

function zoomOut() {

    zoom = Math.max(.3, zoom - .1);

    canvas.setZoom(zoom);

    document.getElementById('zoomText').textContent =
        Math.round(zoom * 100) + '%';
}

function fitCanvas() {

    const area = document.getElementById('canvasArea');

    if (!area) return;

    const availableWidth =
        area.clientWidth - 40;

    const availableHeight =
        area.clientHeight - 40;

    const cw = canvas.getWidth() || 540;
    const ch = canvas.getHeight() || 675;

    const scale = Math.min(
        availableWidth / cw,
        availableHeight / ch
    );

    zoom = Math.max(0.2, Math.min(scale, 1));

    canvas.setZoom(zoom);

    canvas.calcOffset();

    const zoomText = document.getElementById('zoomText');
    if (zoomText) {
        zoomText.textContent = Math.round(zoom * 100) + '%';
    }

    showToast("Canvas fitted");
}


/* =========================================
   POST STANDARDS (RECOMMENDED)
========================================= */

const POST_STANDARDS = {
    portrait: { width: 540, height: 675, label: '4:5 Portrait', desc: 'Instagram & FB Feed (Recommended)' },
    square: { width: 540, height: 540, label: '1:1 Square', desc: 'Classic Feed Post' },
    story: { width: 540, height: 960, label: '9:16 Vertical', desc: 'Story, Reel, TikTok' },
    landscape: { width: 640, height: 360, label: '16:9 Landscape', desc: 'Twitter / X, LinkedIn' }
};

let currentPostStandard = 'portrait';
let safeZoneGuides = [];

function setPostStandard(standard = 'portrait') {
    if (!POST_STANDARDS[standard]) return;
    currentPostStandard = standard;

    const std = POST_STANDARDS[standard];

    canvas.setDimensions({
        width: std.width,
        height: std.height
    });

    const selectEl = document.getElementById('standardSelect');
    if (selectEl) selectEl.value = standard;

    document.querySelectorAll('.standard-card').forEach(card => card.classList.remove('active'));
    const activeCard = document.getElementById('stdCard-' + standard);
    if (activeCard) activeCard.classList.add('active');

    if (safeZoneGuides.length > 0) {
        removeSafeZoneGuides();
        drawSafeZoneGuides();
    }

    fitCanvas();
    canvas.renderAll();
    saveHistory();
    showToast(`Standard set: ${std.label}`);
}

function removeSafeZoneGuides() {
    safeZoneGuides.forEach(g => canvas.remove(g));
    safeZoneGuides = [];
}

function drawSafeZoneGuides() {
    const w = canvas.getWidth();
    const h = canvas.getHeight();

    const topGuide = new fabric.Line([0, h * 0.12, w, h * 0.12], {
        stroke: '#38bdf8',
        strokeWidth: 1.5,
        strokeDashArray: [6, 4],
        selectable: false,
        evented: false
    });

    const bottomGuide = new fabric.Line([0, h * 0.88, w, h * 0.88], {
        stroke: '#38bdf8',
        strokeWidth: 1.5,
        strokeDashArray: [6, 4],
        selectable: false,
        evented: false
    });

    const guideLabel = new fabric.IText('SAFE ZONE GUIDES', {
        left: w / 2,
        top: h * 0.13,
        originX: 'center',
        originY: 'top',
        fontSize: 11,
        fontWeight: 'bold',
        fontFamily: 'Inter',
        fill: '#38bdf8',
        selectable: false,
        evented: false
    });

    safeZoneGuides = [topGuide, bottomGuide, guideLabel];
    safeZoneGuides.forEach(g => canvas.add(g));
}

function toggleSafeZone() {
    if (safeZoneGuides.length > 0) {
        removeSafeZoneGuides();
        showToast("Safe zone guides hidden");
    } else {
        drawSafeZoneGuides();
        showToast("Safe zone guides visible");
    }
    canvas.renderAll();
}


/* =========================================
   INTERACTIVE TEXT POST GENERATOR
========================================= */

function generateInteractivePost(type = 'tweet') {
    clearCanvas();
    const w = canvas.getWidth();
    const h = canvas.getHeight();

    if (type === 'tweet') {
        canvas.backgroundColor = '#0b0e14';

        const cardW = Math.min(w - 40, 480);
        const cardX = (w - cardW) / 2;
        const cardY = 50;

        const bgCard = new fabric.Rect({
            left: cardX,
            top: cardY,
            width: cardW,
            height: 440,
            fill: '#151922',
            rx: 16,
            ry: 16,
            stroke: '#283040',
            strokeWidth: 1.5,
            shadow: { color: 'rgba(0,0,0,0.5)', blur: 20, offsetX: 0, offsetY: 10 }
        });
        bgCard.name = "Tweet Card";
        canvas.add(bgCard);

        const avatar = new fabric.Circle({
            left: cardX + 20,
            top: cardY + 20,
            radius: 22,
            fill: '#3b82f6'
        });
        avatar.name = "Avatar";
        canvas.add(avatar);

        const avatarInitial = new fabric.IText('A', {
            left: cardX + 42,
            top: cardY + 42,
            originX: 'center',
            originY: 'center',
            fontSize: 20,
            fontWeight: '900',
            fill: '#ffffff'
        });
        avatarInitial.name = "Avatar Letter";
        canvas.add(avatarInitial);

        const nameText = new fabric.IText('Alex Rivera', {
            left: cardX + 74,
            top: cardY + 22,
            fontSize: 16,
            fontWeight: '800',
            fontFamily: 'Inter',
            fill: '#ffffff'
        });
        nameText.name = "Author Name";
        canvas.add(nameText);

        const checkBadge = new fabric.Circle({
            left: cardX + 172,
            top: cardY + 23,
            radius: 8,
            fill: '#1d9bf0'
        });
        const checkMark = new fabric.IText('✓', {
            left: cardX + 180,
            top: cardY + 31,
            originX: 'center',
            originY: 'center',
            fontSize: 10,
            fontWeight: 'bold',
            fill: '#ffffff'
        });
        canvas.add(checkBadge);
        canvas.add(checkMark);

        const handleText = new fabric.IText('@alexrivera', {
            left: cardX + 74,
            top: cardY + 42,
            fontSize: 13,
            fontFamily: 'Inter',
            fill: '#71767b'
        });
        handleText.name = "Handle";
        canvas.add(handleText);

        const xLogo = new fabric.IText('𝕏', {
            left: cardX + cardW - 35,
            top: cardY + 20,
            fontSize: 20,
            fontWeight: 'bold',
            fill: '#71767b'
        });
        canvas.add(xLogo);

        const tweetBody = new fabric.Textbox("The most underrated skill in 2026 is focusing on one single goal for 4 uninterrupted hours without touching your phone.\n\nEliminate distraction and you will outperform 99% of your peers.", {
            left: cardX + 20,
            top: cardY + 80,
            width: cardW - 40,
            fontSize: 18,
            fontFamily: 'Inter',
            fontWeight: '500',
            lineHeight: 1.45,
            fill: '#e7e9ea',
            textAlign: 'left',
            direction: 'ltr',
            editable: true
        });
        tweetBody.name = "Post Body";
        canvas.add(tweetBody);

        const timeStamp = new fabric.IText("10:42 AM · Sep 21, 2026 · 4.2M Views", {
            left: cardX + 20,
            top: cardY + 340,
            fontSize: 12,
            fontFamily: 'Inter',
            fill: '#71767b'
        });
        canvas.add(timeStamp);

        const divider = new fabric.Line([cardX + 18, cardY + 370, cardX + cardW - 18, cardY + 370], {
            stroke: '#283040',
            strokeWidth: 1
        });
        canvas.add(divider);

        const metrics = new fabric.IText("💬 1.4K      🔁 8.2K      ❤️ 38.5K      🔖 4.9K", {
            left: cardX + 20,
            top: cardY + 390,
            fontSize: 13,
            fontFamily: 'Inter',
            fontWeight: '600',
            fill: '#71767b'
        });
        metrics.name = "Engagement Bar";
        canvas.add(metrics);

    } else if (type === 'insight') {
        canvas.backgroundColor = '#07090e';

        const pillW = 160;
        const pill = new fabric.Rect({
            left: 40,
            top: 60,
            width: pillW,
            height: 34,
            rx: 17,
            ry: 17,
            fill: 'rgba(59, 130, 246, 0.15)',
            stroke: '#3b82f6',
            strokeWidth: 1.5
        });
        canvas.add(pill);

        const pillText = new fabric.IText('💡 MINDSET SHIFT', {
            left: 40 + pillW / 2,
            top: 77,
            originX: 'center',
            originY: 'center',
            fontSize: 11,
            fontWeight: '800',
            fontFamily: 'Inter',
            fill: '#60a5fa'
        });
        canvas.add(pillText);

        const headline = new fabric.Textbox("3 Uncomfortable Truths About Success", {
            left: 40,
            top: 115,
            width: w - 80,
            fontSize: 32,
            fontWeight: '900',
            fontFamily: 'Inter',
            fill: '#ffffff',
            lineHeight: 1.25
        });
        headline.name = "Headline";
        canvas.add(headline);

        const points = [
            { num: '01', title: 'Consistency beats motivation every day.' },
            { num: '02', title: 'Execution matters 10x more than ideas.' },
            { num: '03', title: 'Your network determines your net worth.' }
        ];

        let curY = 240;
        points.forEach((pt) => {
            const cardBg = new fabric.Rect({
                left: 40,
                top: curY,
                width: w - 80,
                height: 64,
                rx: 10,
                ry: 10,
                fill: '#121620',
                stroke: '#1e2638',
                strokeWidth: 1
            });
            canvas.add(cardBg);

            const numText = new fabric.IText(pt.num, {
                left: 55,
                top: curY + 32,
                originX: 'left',
                originY: 'center',
                fontSize: 16,
                fontWeight: '900',
                fontFamily: 'Inter',
                fill: '#3b82f6'
            });
            canvas.add(numText);

            const titleText = new fabric.Textbox(pt.title, {
                left: 95,
                top: curY + 20,
                width: w - 150,
                fontSize: 14,
                fontWeight: '600',
                fontFamily: 'Inter',
                fill: '#e2e8f0',
                editable: true
            });
            canvas.add(titleText);

            curY += 76;
        });

        const swipeBtn = new fabric.Rect({
            left: w - 170,
            top: h - 90,
            width: 130,
            height: 38,
            rx: 19,
            ry: 19,
            fill: '#3b82f6'
        });
        canvas.add(swipeBtn);

        const swipeText = new fabric.IText('Swipe Left ➔', {
            left: w - 105,
            top: h - 71,
            originX: 'center',
            originY: 'center',
            fontSize: 12,
            fontWeight: '800',
            fontFamily: 'Inter',
            fill: '#ffffff'
        });
        canvas.add(swipeText);

        const brandText = new fabric.IText('@alexrivera', {
            left: 40,
            top: h - 78,
            fontSize: 14,
            fontWeight: '700',
            fontFamily: 'Inter',
            fill: '#64748b'
        });
        canvas.add(brandText);

    } else if (type === 'poll') {
        canvas.backgroundColor = '#0d0e12';

        const badge = new fabric.Rect({
            left: w / 2 - 95,
            top: 50,
            width: 190,
            height: 32,
            rx: 16,
            ry: 16,
            fill: 'rgba(239, 68, 68, 0.15)',
            stroke: '#ef4444',
            strokeWidth: 1.5
        });
        canvas.add(badge);

        const badgeText = new fabric.IText('🔥 QUESTION OF THE DAY', {
            left: w / 2,
            top: 66,
            originX: 'center',
            originY: 'center',
            fontSize: 10,
            fontWeight: '900',
            fontFamily: 'Inter',
            fill: '#f87171'
        });
        canvas.add(badgeText);

        const question = new fabric.Textbox("“Would you rather earn $10K/month passive income or $50K/month working 60 hours a week?”", {
            left: 40,
            top: 110,
            width: w - 80,
            fontSize: 25,
            fontWeight: '800',
            fontFamily: 'Inter',
            lineHeight: 1.3,
            fill: '#ffffff',
            textAlign: 'center',
            editable: true
        });
        canvas.add(question);

        const optA = new fabric.Rect({
            left: 40,
            top: 290,
            width: w - 80,
            height: 70,
            rx: 12,
            ry: 12,
            fill: '#181e29',
            stroke: '#3b82f6',
            strokeWidth: 2
        });
        canvas.add(optA);

        const optAText = new fabric.IText('[A] $10,000 / mo (100% Passive)', {
            left: w / 2,
            top: 325,
            originX: 'center',
            originY: 'center',
            fontSize: 16,
            fontWeight: '700',
            fontFamily: 'Inter',
            fill: '#ffffff',
            editable: true
        });
        canvas.add(optAText);

        const optB = new fabric.Rect({
            left: 40,
            top: 380,
            width: w - 80,
            height: 70,
            rx: 12,
            ry: 12,
            fill: '#181e29',
            stroke: '#f59e0b',
            strokeWidth: 2
        });
        canvas.add(optB);

        const optBText = new fabric.IText('[B] $50,000 / mo (High Stress Grind)', {
            left: w / 2,
            top: 415,
            originX: 'center',
            originY: 'center',
            fontSize: 16,
            fontWeight: '700',
            fontFamily: 'Inter',
            fill: '#ffffff',
            editable: true
        });
        canvas.add(optBText);

        const callout = new fabric.IText('👇 Drop your choice in comments & tell us why!', {
            left: w / 2,
            top: 495,
            originX: 'center',
            originY: 'center',
            fontSize: 14,
            fontWeight: '800',
            fontFamily: 'Inter',
            fill: '#38bdf8',
            editable: true
        });
        canvas.add(callout);

    } else if (type === 'news') {
        canvas.backgroundColor = '#080808';

        const redBar = new fabric.Rect({
            left: 30,
            top: 45,
            width: w - 60,
            height: 48,
            rx: 6,
            ry: 6,
            fill: '#dc2626'
        });
        canvas.add(redBar);

        const redBarText = new fabric.IText('🔴 BREAKING NEWS UPDATE', {
            left: w / 2,
            top: 69,
            originX: 'center',
            originY: 'center',
            fontSize: 18,
            fontWeight: '900',
            fontFamily: 'Anton',
            fill: '#ffffff'
        });
        canvas.add(redBarText);

        const headline = new fabric.Textbox('MAJOR BREAKTHROUGH ANNOUNCED IN 2026', {
            left: 30,
            top: 115,
            width: w - 60,
            fontSize: 32,
            fontWeight: '900',
            fontFamily: 'Noto Sans Devanagari',
            fill: '#ffffff',
            lineHeight: 1.2,
            textAlign: 'center',
            editable: true
        });
        canvas.add(headline);

        const statBox = new fabric.Rect({
            left: 30,
            top: 240,
            width: w - 60,
            height: 120,
            rx: 10,
            ry: 10,
            fill: '#1a1805',
            stroke: '#ffd400',
            strokeWidth: 2
        });
        canvas.add(statBox);

        const statNum = new fabric.IText('+185%', {
            left: w / 2,
            top: 285,
            originX: 'center',
            originY: 'center',
            fontSize: 54,
            fontWeight: '900',
            fontFamily: 'Anton',
            fill: '#ffd400'
        });
        canvas.add(statNum);

        const statLabel = new fabric.IText('YEAR-OVER-YEAR ADOPTION RATE', {
            left: w / 2,
            top: 335,
            originX: 'center',
            originY: 'center',
            fontSize: 12,
            fontWeight: '800',
            fontFamily: 'Inter',
            fill: '#fef08a'
        });
        canvas.add(statLabel);

        const summary = new fabric.Textbox('Official nationwide metrics confirm exponential adoption across high-growth industries.', {
            left: 40,
            top: 390,
            width: w - 80,
            fontSize: 16,
            fontWeight: '600',
            fontFamily: 'Noto Sans Devanagari',
            fill: '#94a3b8',
            textAlign: 'center',
            editable: true
        });
        canvas.add(summary);

        const srcText = new fabric.IText('SOURCE: OFFICIAL 2026 DATA REPORT · POSTFORGE', {
            left: w / 2,
            top: h - 55,
            originX: 'center',
            originY: 'center',
            fontSize: 11,
            fontWeight: '800',
            fontFamily: 'Inter',
            fill: '#64748b'
        });
        canvas.add(srcText);

    } else if (type === 'quote') {
        canvas.backgroundColor = '#0b0c10';

        const quoteMark = new fabric.IText('“', {
            left: 45,
            top: 50,
            fontSize: 110,
            fontWeight: '900',
            fontFamily: 'serif',
            fill: '#ffd400'
        });
        canvas.add(quoteMark);

        const quoteText = new fabric.Textbox("“खुद पर हमेशा भरोसा करने का हुनर सीख लो, सहारे कितने भी सच्चे हों एक दिन साथ छोड़ ही जाते हैं।”", {
            left: 45,
            top: 160,
            width: w - 90,
            fontSize: 27,
            fontWeight: '800',
            fontFamily: 'Noto Sans Devanagari',
            lineHeight: 1.4,
            fill: '#ffffff',
            editable: true
        });
        canvas.add(quoteText);

        const author = new fabric.IText('— विचार मंथन', {
            left: 45,
            top: 360,
            fontSize: 20,
            fontWeight: '800',
            fontFamily: 'Noto Sans Devanagari',
            fill: '#ffd400',
            editable: true
        });
        canvas.add(author);

    } else if (type === 'rules') {
        canvas.backgroundColor = '#0a0d14';

        const title = new fabric.Textbox('⚡ 3 RULES FOR UNSTOPPABLE FOCUS', {
            left: 40,
            top: 55,
            width: w - 80,
            fontSize: 26,
            fontWeight: '900',
            fontFamily: 'Inter',
            fill: '#ffffff',
            textAlign: 'center',
            editable: true
        });
        canvas.add(title);

        const rules = [
            '1. Win the first 90 minutes of your morning.',
            '2. Put phone in another room during deep work.',
            '3. Never negotiate with your daily calendar.'
        ];

        let rY = 170;
        rules.forEach((rule) => {
            const rBox = new fabric.Rect({
                left: 40,
                top: rY,
                width: w - 80,
                height: 66,
                rx: 10,
                ry: 10,
                fill: '#141a26',
                stroke: '#2a354c',
                strokeWidth: 1.5
            });
            canvas.add(rBox);

            const rText = new fabric.Textbox(rule, {
                left: 60,
                top: rY + 21,
                width: w - 120,
                fontSize: 15,
                fontWeight: '700',
                fontFamily: 'Inter',
                fill: '#f1f5f9',
                editable: true
            });
            canvas.add(rText);

            rY += 82;
        });

        const prompt = new fabric.IText('📌 Save this post for when you need a reminder.', {
            left: w / 2,
            top: h - 80,
            originX: 'center',
            originY: 'center',
            fontSize: 13,
            fontWeight: '700',
            fontFamily: 'Inter',
            fill: '#60a5fa'
        });
        canvas.add(prompt);
    }

    canvas.renderAll();
    saveHistory();
    updateLayers();
    syncControls();
    showToast(`Interactive post: ${type}`);
}

function createCustomInteractivePost() {
    clearCanvas();
    const w = canvas.getWidth();
    const h = canvas.getHeight();

    const tag = (document.getElementById('itTag') && document.getElementById('itTag').value) || '💡 MINDSET SHIFT';
    const headline = (document.getElementById('itHeadline') && document.getElementById('itHeadline').value) || 'Headline';
    const body = (document.getElementById('itBody') && document.getElementById('itBody').value) || 'Main post text';
    const author = (document.getElementById('itAuthor') && document.getElementById('itAuthor').value) || 'Author';

    canvas.backgroundColor = '#0b0e14';

    const pill = new fabric.Rect({
        left: 40,
        top: 55,
        width: Math.min(240, tag.length * 11 + 30),
        height: 32,
        rx: 16,
        ry: 16,
        fill: 'rgba(59, 130, 246, 0.15)',
        stroke: '#3b82f6',
        strokeWidth: 1.5
    });
    canvas.add(pill);

    const pillText = new fabric.IText(tag, {
        left: 40 + pill.width / 2,
        top: 71,
        originX: 'center',
        originY: 'center',
        fontSize: 12,
        fontWeight: '800',
        fontFamily: 'Inter',
        fill: '#60a5fa'
    });
    canvas.add(pillText);

    const hlObj = new fabric.Textbox(headline, {
        left: 40,
        top: 105,
        width: w - 80,
        fontSize: 28,
        fontWeight: '900',
        fontFamily: 'Inter',
        fill: '#ffffff',
        lineHeight: 1.25,
        editable: true
    });
    canvas.add(hlObj);

    const bodyCard = new fabric.Rect({
        left: 40,
        top: 200,
        width: w - 80,
        height: 240,
        rx: 12,
        ry: 12,
        fill: '#151922',
        stroke: '#262f3f',
        strokeWidth: 1.5
    });
    canvas.add(bodyCard);

    const bodyObj = new fabric.Textbox(body, {
        left: 60,
        top: 220,
        width: w - 120,
        fontSize: 17,
        fontWeight: '500',
        fontFamily: 'Inter',
        lineHeight: 1.5,
        fill: '#e2e8f0',
        editable: true
    });
    canvas.add(bodyObj);

    const authObj = new fabric.IText(author, {
        left: 40,
        top: h - 65,
        fontSize: 14,
        fontWeight: '700',
        fontFamily: 'Inter',
        fill: '#94a3b8',
        editable: true
    });
    canvas.add(authObj);

    canvas.renderAll();
    saveHistory();
    updateLayers();
    syncControls();
    showToast("Custom text post created!");
}

function addVerifiedBadge() {
    const badge = new fabric.Circle({
        left: canvas.getWidth() / 2 - 12,
        top: canvas.getHeight() / 2 - 12,
        radius: 12,
        fill: '#1d9bf0'
    });
    const check = new fabric.IText('✓', {
        left: canvas.getWidth() / 2,
        top: canvas.getHeight() / 2,
        originX: 'center',
        originY: 'center',
        fontSize: 14,
        fontWeight: 'bold',
        fill: '#ffffff'
    });
    const group = new fabric.Group([badge, check], {
        left: canvas.getWidth() / 2 - 12,
        top: canvas.getHeight() / 2 - 12
    });
    group.name = "Verified Badge";
    canvas.add(group);
    canvas.setActiveObject(group);
    canvas.renderAll();
    saveHistory();
    updateLayers();
    showToast("Verified badge added");
}

function addEngagementBar() {
    const bar = new fabric.IText('💬 1.2K    🔁 6.4K    ❤️ 24.8K    🔖 3.1K', {
        left: canvas.getWidth() / 2,
        top: canvas.getHeight() - 75,
        originX: 'center',
        originY: 'center',
        fontSize: 14,
        fontWeight: '600',
        fontFamily: 'Inter',
        fill: '#71767b'
    });
    bar.name = "Engagement Bar";
    canvas.add(bar);
    canvas.setActiveObject(bar);
    canvas.renderAll();
    saveHistory();
    updateLayers();
    showToast("Engagement bar added");
}

function addSwipeIndicator() {
    const w = canvas.getWidth();
    const btn = new fabric.Rect({
        left: 0,
        top: 0,
        width: 130,
        height: 38,
        rx: 19,
        ry: 19,
        fill: '#3b82f6'
    });
    const text = new fabric.IText('Swipe Left ➔', {
        left: 65,
        top: 19,
        originX: 'center',
        originY: 'center',
        fontSize: 12,
        fontWeight: '800',
        fontFamily: 'Inter',
        fill: '#ffffff'
    });
    const group = new fabric.Group([btn, text], {
        left: w - 160,
        top: canvas.getHeight() - 85
    });
    group.name = "Swipe Button";
    canvas.add(group);
    canvas.setActiveObject(group);
    canvas.renderAll();
    saveHistory();
    updateLayers();
    showToast("Swipe indicator added");
}

function addDiscussionPrompt() {
    const prompt = new fabric.IText('👇 Drop your thoughts in the comments!', {
        left: canvas.getWidth() / 2,
        top: canvas.getHeight() - 65,
        originX: 'center',
        originY: 'center',
        fontSize: 14,
        fontWeight: '800',
        fontFamily: 'Inter',
        fill: '#38bdf8'
    });
    prompt.name = "Discussion Prompt";
    canvas.add(prompt);
    canvas.setActiveObject(prompt);
    canvas.renderAll();
    saveHistory();
    updateLayers();
    showToast("Discussion prompt added");
}


/* =========================================
   PANEL
========================================= */

function openPanel(type) {

    const panel =
        document.getElementById('rightPanel');

    if (window.innerWidth <= 800)
        panel.classList.toggle('open');

    document.querySelectorAll('.side-btn')
        .forEach(btn => btn.classList.remove('active'));

    const sectionMap = {
        'templates': 'templatesPanel',
        'standards': 'standardsPanel',
        'interactiveText': 'interactiveTextPanel',
        'image': 'imagePanel',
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

/* =========================================
   MOBILE BOTTOM NAVIGATION & CATEGORY SYSTEM
========================================= */

const MOBILE_CATEGORIES = {
    canvas: {
        title: '✦ Canvas & Templates',
        defaultPanel: 'templatesPanel',
        chips: [
            { label: '▦ Templates', target: 'templatesPanel' },
            { label: '📐 Post Standards', target: 'standardsPanel' },
            { label: '● Background', target: 'backgroundPanel' },
            { label: '💬 Text Post', target: 'interactiveTextPanel' },
            { label: '🖼 Frames', target: 'framesPanel' }
        ]
    },
    text: {
        title: '✦ Text & Fonts',
        defaultPanel: 'textPanel',
        chips: [
            { label: '✍ Text & Fonts', target: 'textPanel' },
            { label: '✦ Neon Glow', target: 'textPanel', subTarget: 'neonToggleBtn' },
            { label: '✨ Text Styles', target: 'stylesPanel' },
            { label: '💬 Text Post', target: 'interactiveTextPanel' }
        ]
    },
    tools: {
        title: '✦ Tools, Shapes & Layers',
        defaultPanel: 'shapesPanel',
        chips: [
            { label: '□ Shapes', target: 'shapesPanel' },
            { label: '🖼 Frames', target: 'framesPanel' },
            { label: '◐ Filters', target: 'filtersPanel' },
            { label: '☷ Layers', target: 'layersPanel' },
            { label: '▧ Image Opacity', target: 'imagePanel' }
        ]
    },
    image: {
        title: '✦ Imported Image & Opacity',
        defaultPanel: 'imagePanel',
        chips: [
            { label: '▧ Opacity & Arrange', target: 'imagePanel' },
            { label: '◐ Filters', target: 'filtersPanel' },
            { label: '☷ Layers', target: 'layersPanel' }
        ]
    }
};

let currentMobileCategory = 'canvas';

function toggleMobileCategory(category, button) {
    const panel = document.getElementById('rightPanel');

    // If tapping the already open category, toggle it closed/hidden
    if (panel.classList.contains('open') && currentMobileCategory === category) {
        hideMobilePanel();
        return;
    }

    openMobileCategory(category, button);
}

function openMobileCategory(category, button) {
    const config = MOBILE_CATEGORIES[category];
    if (!config) return;

    currentMobileCategory = category;

    // Update bottom nav active buttons
    document.querySelectorAll('.mobile-tool').forEach(btn => btn.classList.remove('active'));
    if (button) {
        button.classList.add('active');
    } else {
        const btn = document.getElementById('mobNav-' + category);
        if (btn) btn.classList.add('active');
    }

    // Update Category Header title
    const titleEl = document.getElementById('mobileCategoryTitle');
    if (titleEl) titleEl.textContent = config.title;

    // Render Sub-Navigation Chips
    const chipsRow = document.getElementById('mobileChipsRow');
    if (chipsRow) {
        chipsRow.innerHTML = '';
        config.chips.forEach((chip, idx) => {
            const chipBtn = document.createElement('button');
            chipBtn.className = 'mobile-chip' + (idx === 0 ? ' active' : '');
            chipBtn.textContent = chip.label;
            chipBtn.onclick = () => {
                document.querySelectorAll('.mobile-chip').forEach(c => c.classList.remove('active'));
                chipBtn.classList.add('active');
                scrollToPanelSection(chip.target, chip.subTarget);
            };
            chipsRow.appendChild(chipBtn);
        });
    }

    // Open right panel
    const panel = document.getElementById('rightPanel');
    panel.classList.add('open');

    // Scroll to default section
    setTimeout(() => {
        scrollToPanelSection(config.defaultPanel);
    }, 80);
}

function scrollToPanelSection(targetId, subTargetId) {
    const el = document.getElementById(targetId);
    if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        if (subTargetId) {
            const sub = document.getElementById(subTargetId);
            if (sub) {
                sub.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }
    }
}

function hideMobilePanel() {
    const panel = document.getElementById('rightPanel');
    if (panel) {
        panel.classList.remove('open');
    }
    document.querySelectorAll('.mobile-tool').forEach(btn => btn.classList.remove('active'));
    currentMobileCategory = null;
    showToast("Options hidden");
}

function mobilePanel(type, button) {
    if (['templates', 'standards', 'background'].includes(type)) {
        openMobileCategory('canvas');
        setTimeout(() => scrollToPanelSection(type + 'Panel'), 100);
        return;
    }
    if (['text', 'styles', 'interactiveText'].includes(type)) {
        openMobileCategory('text');
        const map = { text: 'textPanel', styles: 'stylesPanel', interactiveText: 'interactiveTextPanel' };
        setTimeout(() => scrollToPanelSection(map[type] || 'textPanel'), 100);
        return;
    }
    if (['shapes', 'frames', 'filters', 'layers'].includes(type)) {
        openMobileCategory('tools');
        setTimeout(() => scrollToPanelSection(type + 'Panel'), 100);
        return;
    }
    if (type === 'image') {
        openMobileCategory('image');
        setTimeout(() => scrollToPanelSection('imagePanel'), 100);
        return;
    }

    const panel = document.getElementById('rightPanel');
    panel.classList.add('open');
    const el = document.getElementById(type + 'Panel');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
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
    const guidesVisible = safeZoneGuides.length > 0;

    if (guidesVisible) {
        safeZoneGuides.forEach(g => g.visible = false);
    }

    canvas.setZoom(1);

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

    if (guidesVisible) {
        safeZoneGuides.forEach(g => g.visible = true);
    }

    canvas.setZoom(currentZoom);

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

        if (e.key === 'ArrowRight') activeObj.left += step;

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

const canvasAreaEl = document.getElementById('canvasArea');
if (canvasAreaEl) {
    canvasAreaEl.addEventListener('click', (e) => {
        if (window.innerWidth <= 800) {
            const panel = document.getElementById('rightPanel');
            if (panel && panel.classList.contains('open')) {
                if (e.target === canvasAreaEl || e.target.classList.contains('canvas-wrap')) {
                    hideMobilePanel();
                }
            }
        }
    });
}