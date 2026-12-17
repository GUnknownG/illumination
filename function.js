// Navigation Functions
function showComputation() {
    document.getElementById('landing-page').style.display = 'none';
    document.getElementById('third-page').style.display = 'none';
    document.getElementById('fourth-page').style.display = 'none';
    document.getElementById('computation-page').style.display = 'block';
}

function showLanding() {
    document.getElementById('computation-page').style.display = 'none';
    document.getElementById('third-page').style.display = 'none';
    document.getElementById('fourth-page').style.display = 'none';
    document.getElementById('landing-page').style.display = 'flex';
}

function showThirdPage() {
    document.getElementById('computation-page').style.display = 'none';
    document.getElementById('fourth-page').style.display = 'none';
    document.getElementById('third-page').style.display = 'block';
    calculateResultsThirdPage();
}

function showFourthPage() {
    document.getElementById('third-page').style.display = 'none';
    document.getElementById('fourth-page').style.display = 'block';
    calculateFinalResults();
}

// Modal Functions para sa Table Popup
function openTableModal() {
    document.getElementById('table-modal').style.display = 'flex';
}

function closeTableModal() {
    document.getElementById('table-modal').style.display = 'none';
}

// Track whether summary modal is showing a live computation or a historical record
let isViewingHistoryRecord = false;
let currentSummarySnapshot = null;

function openSummaryModal() {
    isViewingHistoryRecord = false;
    window.openedSummaryFromHistory = false;
    const doneBtn = document.getElementById('summary-done-btn');
    if (doneBtn) {
        doneBtn.textContent = 'DONE';
        doneBtn.disabled = false;
    }
    populateSummarySheet();
    document.getElementById('summary-modal').style.display = 'flex';
}

function openSavedSummary(record) {
    if (!record) return;
    isViewingHistoryRecord = true;
    renderSummaryFromData(record);
    const doneBtn = document.getElementById('summary-done-btn');
    if (doneBtn) {
        doneBtn.textContent = 'DONE';
        doneBtn.disabled = false;
    }
    document.getElementById('summary-modal').style.display = 'flex';
}

function closeSummaryModal() {
    const summaryModal = document.getElementById('summary-modal');
    if (summaryModal) summaryModal.style.display = 'none';
    const shouldReopenHistory = isViewingHistoryRecord && window.openedSummaryFromHistory;
    isViewingHistoryRecord = false;
    window.openedSummaryFromHistory = false;
    if (shouldReopenHistory && typeof window.openHistoryModal === 'function') {
        window.openHistoryModal();
    }
}


async function confirmDoneSummary() {
    if (isViewingHistoryRecord) {
        closeSummaryModal();
        return;
    }

    const doneBtn = document.getElementById('summary-done-btn');
    if (doneBtn) {
        doneBtn.disabled = true;
        doneBtn.textContent = 'SAVING...';
    }

    try {
        if (typeof window.saveComputationToFirestore === 'function' && currentSummarySnapshot) {
            await window.saveComputationToFirestore(currentSummarySnapshot);
        }
    } catch (err) {
        console.error('Error saving computation to history:', err);
    } finally {
        if (doneBtn) {
            doneBtn.disabled = false;
            doneBtn.textContent = 'DONE';
        }
    }

    const locName = getSelectedLocationName();
    const lampName = getSelectedLampName();
    let msg = 'Computation completed and saved to history!';
    if (locName && lampName) {
        msg = `Computation for ${locName} (${lampName}) completed and saved to history!`;
    } else if (locName) {
        msg = `Computation for ${locName} completed and saved to history!`;
    } else if (lampName) {
        msg = `Computation using ${lampName} completed and saved to history!`;
    }
    alert(msg);
    closeSummaryModal();
    resetCalculator();
    showLanding();
}

// Room / Location Elements
const locationSelect = document.getElementById('room-location-select');
const customLocationRow = document.getElementById('custom-location-row');
const customLocationInput = document.getElementById('custom-location-input');
const luxHint = document.getElementById('recommended-lux-hint');

// Input Elements
const lengthInput = document.getElementById('length-input');
const widthInput = document.getElementById('width-input');
const areaOutput = document.getElementById('area-output');

const heightInput = document.getElementById('height-input');
const workHeightInput = document.getElementById('work-height-input');
const hmOutput = document.getElementById('hm-output');
const lampNameInput = document.getElementById('lamp-name-input');

// Output Elements sa 3rd Page
const kValOutput = document.getElementById('k-val-output');
const kStatusNote = document.getElementById('k-status-note');
const interpolationSection = document.getElementById('interpolation-section');
const interpolationValuesBox = document.getElementById('interpolation-values-display');
const interpolationCalcOutput = document.getElementById('interpolation-calc-output');
const ufFinalOutput = document.getElementById('uf-final-output');

// Store latest interpolation / room index details for summary sheet
let lastSummaryMeta = {
    kVal: '-',
    x1: '-',
    x2: '-',
    y1: '-',
    y2: '-',
    ufInterp: '-',
    ufFinal: '-',
    eta: '0.85',
    nExact: '0.00',
    nRounded: 0,
    updActual: '0.00'
};

// Helper para kunin ang napiling Location Name
function getSelectedLocationName() {
    if (!locationSelect || !locationSelect.value) return '';
    if (locationSelect.value === 'Custom') {
        return customLocationInput ? customLocationInput.value.trim() : '';
    }
    return locationSelect.value;
}

// Helper para kunin ang inilagay na Lamp Name / Type
function getSelectedLampName() {
    return lampNameInput ? lampNameInput.value.trim() : '';
}

// Room / Location Selector Event Listener (ipinapakita ang recommended lux, pero mano-mano ang input ng E)
if (locationSelect) {
    locationSelect.addEventListener('change', () => {
        const selectedOption = locationSelect.options[locationSelect.selectedIndex];
        const val = locationSelect.value;
        const recLux = selectedOption.getAttribute('data-lux');

        if (val === 'Custom') {
            if (customLocationRow) customLocationRow.style.display = 'flex';
            if (luxHint) luxHint.style.display = 'none';
            if (customLocationInput) customLocationInput.focus();
        } else {
            if (customLocationRow) customLocationRow.style.display = 'none';
            if (customLocationInput) customLocationInput.value = '';

            if (recLux && luxHint) {
                luxHint.textContent = `💡 Recommended Illuminance for ${val}: ${recLux} lux`;
                luxHint.style.display = 'block';
            }
        }
    });
}

// Area & Mounting Height Computation
function calculateArea() {
    const length = parseFloat(lengthInput.value);
    const width = parseFloat(widthInput.value);
    if (!isNaN(length) && !isNaN(width)) {
        areaOutput.value = (length * width).toFixed(2);
    } else {
        areaOutput.value = '';
    }
}

function calculateHm() {
    const height = parseFloat(heightInput.value);
    const workHeight = parseFloat(workHeightInput.value);
    if (!isNaN(height) && !isNaN(workHeight)) {
        hmOutput.value = (height - workHeight).toFixed(2);
    } else {
        hmOutput.value = '';
    }
}

// Utilization Factor Table Database
const ufTable = [
    { ceiling: 0.7, wall: 0.5, floor: 0.2, values: { 0.75: 0.43, 1: 0.49, 1.25: 0.55, 1.5: 0.60, 2: 0.66, 2.5: 0.71, 3: 0.75, 4: 0.80, 5: 0.83 } },
    { ceiling: 0.7, wall: 0.3, floor: 0.2, values: { 0.75: 0.35, 1: 0.41, 1.25: 0.47, 1.5: 0.52, 2: 0.59, 2.5: 0.65, 3: 0.69, 4: 0.75, 5: 0.78 } },
    { ceiling: 0.7, wall: 0.1, floor: 0.2, values: { 0.75: 0.29, 1: 0.35, 1.25: 0.41, 1.5: 0.46, 2: 0.53, 2.5: 0.59, 3: 0.63, 4: 0.70, 5: 0.74 } },
    { ceiling: 0.5, wall: 0.5, floor: 0.2, values: { 0.75: 0.38, 1: 0.44, 1.25: 0.49, 1.5: 0.53, 2: 0.59, 2.5: 0.63, 3: 0.66, 4: 0.70, 5: 0.73 } },
    { ceiling: 0.5, wall: 0.3, floor: 0.2, values: { 0.75: 0.31, 1: 0.37, 1.25: 0.42, 1.5: 0.46, 2: 0.53, 2.5: 0.58, 3: 0.61, 4: 0.66, 5: 0.70 } },
    { ceiling: 0.5, wall: 0.1, floor: 0.2, values: { 0.75: 0.27, 1: 0.32, 1.25: 0.37, 1.5: 0.41, 2: 0.48, 2.5: 0.53, 3: 0.57, 4: 0.62, 5: 0.66 } },
    { ceiling: 0.3, wall: 0.5, floor: 0.2, values: { 0.75: 0.30, 1: 0.37, 1.25: 0.41, 1.5: 0.45, 2: 0.52, 2.5: 0.57, 3: 0.60, 4: 0.65, 5: 0.69 } },
    { ceiling: 0.3, wall: 0.3, floor: 0.2, values: { 0.75: 0.28, 1: 0.33, 1.25: 0.38, 1.5: 0.41, 2: 0.47, 2.5: 0.51, 3: 0.54, 4: 0.59, 5: 0.62 } },
    { ceiling: 0.3, wall: 0.1, floor: 0.2, values: { 0.75: 0.24, 1: 0.29, 1.25: 0.34, 1.5: 0.37, 2: 0.43, 2.5: 0.48, 3: 0.51, 4: 0.56, 5: 0.59 } },
    { ceiling: 0, wall: 0, floor: 0, values: { 0.75: 0.19, 1: 0.23, 1.25: 0.27, 1.5: 0.30, 2: 0.35, 2.5: 0.39, 3: 0.42, 4: 0.46, 5: 0.48 } }
];

const standardIndices = [0.75, 1, 1.25, 1.5, 2, 2.5, 3, 4, 5];

function toggleInterpolationUI(show) {
    if (interpolationSection) interpolationSection.style.display = show ? "flex" : "none";
    if (interpolationValuesBox) interpolationValuesBox.style.display = show ? "block" : "none";
}

function calculateResultsThirdPage() {
    const L = parseFloat(lengthInput.value) || 0;
    const W = parseFloat(widthInput.value) || 0;
    const hm = parseFloat(hmOutput.value) || 0;

    const ceilRef = parseFloat(document.getElementById('ceiling-ref').value);
    const wallRef = parseFloat(document.getElementById('wall-ref').value);

    if (L === 0 || W === 0 || hm === 0 || (L + W) === 0) {
        kValOutput.value = "Error";
        lastSummaryMeta.kVal = "Error";
        toggleInterpolationUI(false);
        return;
    }

    const K = (L * W) / (hm * (L + W));
    const kRounded = parseFloat(K.toFixed(2));
    kValOutput.value = kRounded.toFixed(2);
    lastSummaryMeta.kVal = kRounded.toFixed(2);

    if (isNaN(ceilRef) || isNaN(wallRef)) {
        kStatusNote.innerText = "*PLEASE ENTER CEILING & WALL REFLECTANCE ON 2ND PAGE";
        kStatusNote.style.color = "red";
        toggleInterpolationUI(false);
        return;
    }

    let matchedRow = ufTable.find(row => row.ceiling === ceilRef && row.wall === wallRef);
    
    if (!matchedRow) {
        kStatusNote.innerText = "*REFLECTANCE NOT FOUND IN TABLE";
        kStatusNote.style.color = "red";
        toggleInterpolationUI(false);
        return;
    }

    let ufValue = null;

    if (matchedRow.values[kRounded] !== undefined) {
        ufValue = matchedRow.values[kRounded];
        kStatusNote.innerText = "*ROOM INDEX IS IN THE TABLE";
        kStatusNote.style.color = "green";
        toggleInterpolationUI(false);
        ufFinalOutput.value = ufValue.toFixed(4);
        lastSummaryMeta.x1 = kRounded;
        lastSummaryMeta.x2 = kRounded;
        lastSummaryMeta.y1 = ufValue;
        lastSummaryMeta.y2 = ufValue;
        lastSummaryMeta.ufInterp = ufValue.toFixed(4);
        lastSummaryMeta.ufFinal = ufValue.toFixed(4);
    } else if (kRounded < standardIndices[0]) {
        ufValue = matchedRow.values[standardIndices[0]];
        kStatusNote.innerText = "*BELOW TABLE RANGE (USING MINIMUM TABLE VALUE AT K = 0.75)";
        kStatusNote.style.color = "orange";
        toggleInterpolationUI(false);
        ufFinalOutput.value = ufValue.toFixed(4);
        lastSummaryMeta.x1 = standardIndices[0];
        lastSummaryMeta.x2 = standardIndices[0];
        lastSummaryMeta.y1 = ufValue;
        lastSummaryMeta.y2 = ufValue;
        lastSummaryMeta.ufInterp = ufValue.toFixed(4);
        lastSummaryMeta.ufFinal = ufValue.toFixed(4);
    } else if (kRounded > standardIndices[standardIndices.length - 1]) {
        ufValue = matchedRow.values[standardIndices[standardIndices.length - 1]];
        kStatusNote.innerText = "*ABOVE TABLE RANGE (USING MAXIMUM TABLE VALUE AT K = 5.0)";
        kStatusNote.style.color = "orange";
        toggleInterpolationUI(false);
        ufFinalOutput.value = ufValue.toFixed(4);
        const lastIdx = standardIndices[standardIndices.length - 1];
        lastSummaryMeta.x1 = lastIdx;
        lastSummaryMeta.x2 = lastIdx;
        lastSummaryMeta.y1 = ufValue;
        lastSummaryMeta.y2 = ufValue;
        lastSummaryMeta.ufInterp = ufValue.toFixed(4);
        lastSummaryMeta.ufFinal = ufValue.toFixed(4);
    } else {
        kStatusNote.innerText = "*ROOM INDEX IS NOT IN TABLE (INTERPOLATING)";
        kStatusNote.style.color = "red";
        toggleInterpolationUI(true);

        let x1 = standardIndices[0];
        let x2 = standardIndices[1];

        for (let i = 0; i < standardIndices.length - 1; i++) {
            if (kRounded >= standardIndices[i] && kRounded <= standardIndices[i + 1]) {
                x1 = standardIndices[i];
                x2 = standardIndices[i + 1];
                break;
            }
        }

        const y1 = matchedRow.values[x1];
        const y2 = matchedRow.values[x2];

        if (document.getElementById('val-x1')) document.getElementById('val-x1').innerHTML = `<strong>${x1}</strong>`;
        if (document.getElementById('val-x2')) document.getElementById('val-x2').innerHTML = `<strong>${x2}</strong>`;
        if (document.getElementById('val-y1')) document.getElementById('val-y1').innerHTML = `<strong>${y1}</strong>`;
        if (document.getElementById('val-y2')) document.getElementById('val-y2').innerHTML = `<strong>${y2}</strong>`;

        ufValue = y1 + ((kRounded - x1) / (x2 - x1)) * (y2 - y1);

        if (interpolationCalcOutput) interpolationCalcOutput.value = ufValue.toFixed(4);
        ufFinalOutput.value = ufValue.toFixed(4);

        lastSummaryMeta.x1 = x1;
        lastSummaryMeta.x2 = x2;
        lastSummaryMeta.y1 = y1;
        lastSummaryMeta.y2 = y2;
        lastSummaryMeta.ufInterp = ufValue.toFixed(4);
        lastSummaryMeta.ufFinal = ufValue.toFixed(4);
    }
}

function calculateFinalResults() {
    const locName = getSelectedLocationName();
    const lampName = getSelectedLampName();
    const locBanner = document.getElementById('result-location-banner');
    const locNameSpan = document.getElementById('result-location-name');
    if (locBanner && locNameSpan) {
        const parts = [];
        if (locName) parts.push(`LOCATION: ${locName.toUpperCase()}`);
        if (lampName) parts.push(`LAMP: ${lampName.toUpperCase()}`);
        if (parts.length > 0) {
            locNameSpan.textContent = parts.join(' | ');
            locBanner.style.display = 'block';
        } else {
            locBanner.style.display = 'none';
        }
    }

    const E = parseFloat(document.getElementById('illuminance-input').value) || 0;
    const A = parseFloat(document.getElementById('area-output').value) || 0;
    const phi = parseFloat(document.getElementById('luminous-flux-input').value) || 0;
    const n = parseFloat(document.getElementById('n-lamp-input').value) || 1; 
    const eta = parseFloat(document.getElementById('eta-input').value) || 0.85;
    const uf = parseFloat(document.getElementById('uf-final-output').value) || 0;
    const P = parseFloat(document.getElementById('wattage-input').value) || 0;

    let denominator = n * phi * eta * uf;
    let N = 0;
    if (denominator > 0) {
        N = (E * A) / denominator;
    }

    const nLow = Math.floor(N);
    const nHigh = Math.ceil(N);
    if (nLow === nHigh) {
        document.getElementById('n-output').value = `${N.toFixed(2)} (${nHigh})`;
    } else {
        document.getElementById('n-output').value = `${N.toFixed(2)} (${nLow} or ${nHigh})`;
    }

    let UPD_actual = 0;
    let UPD_low = 0;
    let UPD_high = 0;
    if (A > 0) {
        UPD_actual = (P * N) / A;
        UPD_low = (P * nLow) / A;
        UPD_high = (P * nHigh) / A;
    }

    if (nLow === nHigh) {
        document.getElementById('upd-output').value = `${UPD_actual.toFixed(2)} (${UPD_high.toFixed(2)})`;
    } else {
        document.getElementById('upd-output').value = `${UPD_actual.toFixed(2)} (${UPD_low.toFixed(2)} - ${UPD_high.toFixed(2)})`;
    }

    lastSummaryMeta.eta = eta;
    lastSummaryMeta.ufFinal = uf > 0 ? uf.toFixed(4) : lastSummaryMeta.ufFinal;
    lastSummaryMeta.nExact = N.toFixed(2);
    lastSummaryMeta.nRounded = nHigh;
    lastSummaryMeta.updActual = UPD_actual.toFixed(2);
}


function calculateResultsThirdPage() {
    const L = parseFloat(lengthInput.value) || 0;
    const W = parseFloat(widthInput.value) || 0;
    const H = parseFloat(heightInput.value) || 0;
    const rawWorkH = workHeightInput ? workHeightInput.value.trim() : '';
    const hasWorkH = rawWorkH !== '' && !isNaN(parseFloat(rawWorkH));
    const workH = hasWorkH ? parseFloat(rawWorkH) : 0;
    const hmComputed = hasWorkH ? (H - workH) : 0;
    const divisorHeight = (hasWorkH && hmComputed > 0) ? hmComputed : H;

    const ceilRef = parseFloat(document.getElementById('ceiling-ref').value);
    const wallRef = parseFloat(document.getElementById('wall-ref').value);

    if (L === 0 || W === 0 || divisorHeight === 0 || (L + W) === 0) {
        kValOutput.value = "Error";
        lastSummaryMeta.kVal = "Error";
        toggleInterpolationUI(false);
        return;
    }

    const K = (L * W) / (divisorHeight * (L + W));
    const kRounded = parseFloat(K.toFixed(2));
    kValOutput.value = kRounded.toFixed(2);
    lastSummaryMeta.kVal = kRounded.toFixed(2);

    if (isNaN(ceilRef) || isNaN(wallRef)) {
        kStatusNote.innerText = "*PLEASE ENTER CEILING & WALL REFLECTANCE ON 2ND PAGE";
        kStatusNote.style.color = "red";
        toggleInterpolationUI(false);
        return;
    }

    let matchedRow = ufTable.find(row => row.ceiling === ceilRef && row.wall === wallRef);
    
    if (!matchedRow) {
        kStatusNote.innerText = "*REFLECTANCE NOT FOUND IN TABLE";
        kStatusNote.style.color = "red";
        toggleInterpolationUI(false);
        return;
    }

    let ufValue = null;

    if (matchedRow.values[kRounded] !== undefined) {
        ufValue = matchedRow.values[kRounded];
        kStatusNote.innerText = "*ROOM INDEX IS IN THE TABLE";
        kStatusNote.style.color = "green";
        toggleInterpolationUI(false);
        ufFinalOutput.value = ufValue.toFixed(4);
        lastSummaryMeta.x1 = kRounded;
        lastSummaryMeta.x2 = kRounded;
        lastSummaryMeta.y1 = ufValue;
        lastSummaryMeta.y2 = ufValue;
        lastSummaryMeta.ufInterp = ufValue.toFixed(4);
        lastSummaryMeta.ufFinal = ufValue.toFixed(4);
    } else if (kRounded < standardIndices[0]) {
        ufValue = matchedRow.values[standardIndices[0]];
        kStatusNote.innerText = "*BELOW TABLE RANGE (USING MINIMUM TABLE VALUE AT K = 0.75)";
        kStatusNote.style.color = "orange";
        toggleInterpolationUI(false);
        ufFinalOutput.value = ufValue.toFixed(4);
        lastSummaryMeta.x1 = standardIndices[0];
        lastSummaryMeta.x2 = standardIndices[0];
        lastSummaryMeta.y1 = ufValue;
        lastSummaryMeta.y2 = ufValue;
        lastSummaryMeta.ufInterp = ufValue.toFixed(4);
        lastSummaryMeta.ufFinal = ufValue.toFixed(4);
    } else if (kRounded > standardIndices[standardIndices.length - 1]) {
        ufValue = matchedRow.values[standardIndices[standardIndices.length - 1]];
        kStatusNote.innerText = "*ABOVE TABLE RANGE (USING MAXIMUM TABLE VALUE AT K = 5.0)";
        kStatusNote.style.color = "orange";
        toggleInterpolationUI(false);
        ufFinalOutput.value = ufValue.toFixed(4);
        const lastIdx = standardIndices[standardIndices.length - 1];
        lastSummaryMeta.x1 = lastIdx;
        lastSummaryMeta.x2 = lastIdx;
        lastSummaryMeta.y1 = ufValue;
        lastSummaryMeta.y2 = ufValue;
        lastSummaryMeta.ufInterp = ufValue.toFixed(4);
        lastSummaryMeta.ufFinal = ufValue.toFixed(4);
    } else {
        kStatusNote.innerText = "*ROOM INDEX IS NOT IN TABLE (INTERPOLATING)";
        kStatusNote.style.color = "red";
        toggleInterpolationUI(true);

        let x1 = standardIndices[0];
        let x2 = standardIndices[1];

        for (let i = 0; i < standardIndices.length - 1; i++) {
            if (kRounded >= standardIndices[i] && kRounded <= standardIndices[i + 1]) {
                x1 = standardIndices[i];
                x2 = standardIndices[i + 1];
                break;
            }
        }

        const y1 = matchedRow.values[x1];
        const y2 = matchedRow.values[x2];

        if (document.getElementById('val-x1')) document.getElementById('val-x1').innerHTML = `<strong>${x1}</strong>`;
        if (document.getElementById('val-x2')) document.getElementById('val-x2').innerHTML = `<strong>${x2}</strong>`;
        if (document.getElementById('val-y1')) document.getElementById('val-y1').innerHTML = `<strong>${y1}</strong>`;
        if (document.getElementById('val-y2')) document.getElementById('val-y2').innerHTML = `<strong>${y2}</strong>`;

        ufValue = y1 + ((kRounded - x1) / (x2 - x1)) * (y2 - y1);

        if (interpolationCalcOutput) interpolationCalcOutput.value = ufValue.toFixed(4);
        ufFinalOutput.value = ufValue.toFixed(4);

        lastSummaryMeta.x1 = x1;
        lastSummaryMeta.x2 = x2;
        lastSummaryMeta.y1 = y1;
        lastSummaryMeta.y2 = y2;
        lastSummaryMeta.ufInterp = ufValue.toFixed(4);
        lastSummaryMeta.ufFinal = ufValue.toFixed(4);
    }
}

function renderSummaryFromData(data) {
    document.getElementById('sum-l').textContent = data.lDisplay || '-';
    document.getElementById('sum-w').textContent = data.wDisplay || '-';
    document.getElementById('sum-h').textContent = data.hDisplay || '-';
    document.getElementById('sum-work-h').textContent = data.workHDisplay || '-';

    const hmEl = document.getElementById('sum-hm');
    const hmRowEl = document.getElementById('sum-hm-row');
    if (hmEl) {
        hmEl.textContent = data.hmDisplay || '0.0m';
    }
    if (hmRowEl) {
        hmRowEl.style.display = '';
    }

    document.getElementById('sum-area').textContent = data.areaDisplay || '-';

    document.getElementById('sum-rho-ceil').textContent = data.rhoCeil ?? '-';
    document.getElementById('sum-rho-wall').textContent = data.rhoWall ?? '-';
    document.getElementById('sum-rho-work').textContent = data.rhoWork ?? '-';

    document.getElementById('sum-location').textContent = (data.location || 'LOCATION').toUpperCase();
    document.getElementById('sum-lux').textContent = data.luxDisplay || '-';
    document.getElementById('sum-lamp-name').textContent = data.lampName || 'SELECTED LAMP';
    document.getElementById('sum-flux').textContent = data.fluxDisplay || '-';

    document.getElementById('sum-k-num').textContent = data.kNum || '-';
    document.getElementById('sum-k-den').textContent = data.kDen || '-';
    document.getElementById('sum-k-val').textContent = data.kVal || '-';

    document.getElementById('sum-y1').textContent = data.y1 ?? '-';
    document.getElementById('sum-y2').textContent = data.y2 ?? '-';
    document.getElementById('sum-x1').textContent = data.x1 ?? '-';
    document.getElementById('sum-x2').textContent = data.x2 ?? '-';
    document.getElementById('sum-uf-interp').textContent = data.ufInterp ?? '-';

    document.getElementById('sum-uf-final').textContent = data.ufFinal ?? '-';
    document.getElementById('sum-eta').textContent = data.eta ?? '-';

    document.getElementById('sum-n-num').textContent = data.nNum || '-';
    document.getElementById('sum-n-den').textContent = data.nDen || '-';
    document.getElementById('sum-n-exact').textContent = data.nExact ?? '-';
    document.getElementById('sum-n-final').textContent = data.nFinalLabel || '-';

        document.getElementById('sum-upd-num').textContent = data.updNum || '-';
    document.getElementById('sum-upd-den').textContent = data.updDen || '-';
    document.getElementById('sum-upd-val').textContent = data.updVal || '-';

    const updOrBlock = document.getElementById('sum-upd-or-block');
    if (updOrBlock) {
        if (data.hasUpdRange) {
            updOrBlock.style.display = 'inline-flex';
            document.getElementById('sum-upd-num-2').textContent = data.updNum2 || '-';
            document.getElementById('sum-upd-den-2').textContent = data.updDen2 || '-';
            document.getElementById('sum-upd-val-2').textContent = data.updVal2 || '-';
        } else {
            updOrBlock.style.display = 'none';
        }
    }
}

function populateSummarySheet() {
    calculateResultsThirdPage();
    calculateFinalResults();

    const L = parseFloat(lengthInput.value) || 0;
    const W = parseFloat(widthInput.value) || 0;
    const H = parseFloat(heightInput.value) || 0;
    const rawWorkH = workHeightInput ? workHeightInput.value.trim() : '';
    const hasWorkH = rawWorkH !== '' && !isNaN(parseFloat(rawWorkH));
    const workH = hasWorkH ? parseFloat(rawWorkH) : 0;
    const A = parseFloat(areaOutput.value) || (L * W);

    let hmDisplay = '0.0m';
    let hmForDen = H;
    if (hasWorkH) {
        const computedHm = H - workH;
        hmDisplay = `${computedHm.toFixed(2)}m`;
        if (computedHm > 0) {
            hmForDen = computedHm.toFixed(2);
        }
    }

    const ceilRef = parseFloat(document.getElementById('ceiling-ref').value);
    const wallRef = parseFloat(document.getElementById('wall-ref').value);
    const workRef = parseFloat(document.getElementById('work-ref').value);

    const locName = getSelectedLocationName() || 'LOCATION';
    const lampName = getSelectedLampName() || 'SELECTED LAMP';
    const E = parseFloat(document.getElementById('illuminance-input').value) || 0;
    const phi = parseFloat(document.getElementById('luminous-flux-input').value) || 0;
    const n = parseFloat(document.getElementById('n-lamp-input').value) || 1;
    const P = parseFloat(document.getElementById('wattage-input').value) || 0;
    const eta = parseFloat(document.getElementById('eta-input').value) || 0.85;
    const uf = parseFloat(ufFinalOutput.value) || 0;

    const kNum = (L * W).toFixed(2);
    const kDen = `${hmForDen}(${L}+${W})`;
    const ufFinalStr = uf > 0 ? uf.toFixed(4) : lastSummaryMeta.ufFinal;
    const nNum = `${E}lux × ${A.toFixed(2)}m^2`;
    const nDen = `${n}×${phi}×${eta}×${ufFinalStr}`;
    const nExactNum = parseFloat(lastSummaryMeta.nExact) || 0;
    const nLow = Math.floor(nExactNum);
    const nHigh = Math.ceil(nExactNum);
    const nFinalLabel = nLow === nHigh
        ? `${nHigh} (${lampName})`
        : `${nLow} or ${nHigh} (${lampName})`;


    const aDisplay = Number.isInteger(A) ? `${A}m^2` : `${A.toFixed(2)}m^2`;
    const updLow = A > 0 ? ((P * nLow) / A).toFixed(3) : '0.000';
    const updHigh = A > 0 ? ((P * nHigh) / A).toFixed(3) : '0.000';

    const hasUpdRange = nLow !== nHigh;
    const updNum = `(${P}W)(${hasUpdRange ? nLow : nHigh})`;
    const updDen = aDisplay;
    const updVal = `${hasUpdRange ? updLow : updHigh}W/m^2`;

    const updNum2 = `(${P}W)(${nHigh})`;
    const updDen2 = aDisplay;
    const updVal2 = `${updHigh}W/m^2`;

    currentSummarySnapshot = {
        lDisplay: `${L}m`,
        wDisplay: `${W}m`,
        hDisplay: `${H}m`,
        workHDisplay: `${workH}m`,
        hmDisplay: hmDisplay,
        areaDisplay: `${A.toFixed(2)}m^2`,
        rhoCeil: isNaN(ceilRef) ? '-' : ceilRef,
        rhoWall: isNaN(wallRef) ? '-' : wallRef,
        rhoWork: isNaN(workRef) ? '-' : workRef,
        location: locName.toUpperCase(),
        luxDisplay: `${E} lux`,
        lampName: lampName,
        fluxDisplay: `${phi} lm`,
        kNum: kNum,
        kDen: kDen,
        kVal: lastSummaryMeta.kVal,
        y1: lastSummaryMeta.y1,
        y2: lastSummaryMeta.y2,
        x1: lastSummaryMeta.x1,
        x2: lastSummaryMeta.x2,
        ufInterp: lastSummaryMeta.ufInterp,
        ufFinal: ufFinalStr,
        eta: eta,
        nNum: nNum,
        nDen: nDen,
        nExact: lastSummaryMeta.nExact,
        nRounded: lastSummaryMeta.nRounded,
        nFinalLabel: nFinalLabel,
        hasUpdRange: hasUpdRange,
        updNum: updNum,
        updDen: updDen,
        updVal: updVal,
        updNum2: updNum2,
        updDen2: updDen2,
        updVal2: updVal2,
        updActual: lastSummaryMeta.updActual
    };

    renderSummaryFromData(currentSummarySnapshot);
}


function completeCalculation() {
    openSummaryModal();
}

function resetCalculator() {
    const allInputs = document.querySelectorAll('#computation-page input, #third-page input, #fourth-page input');
    allInputs.forEach(input => {
        if (input.id !== 'eta-input') {
            input.value = '';
        }
    });

    if (locationSelect) locationSelect.selectedIndex = 0;
    if (customLocationRow) customLocationRow.style.display = 'none';
    if (luxHint) luxHint.style.display = 'none';
    currentSummarySnapshot = null;
}

if (lengthInput && widthInput) {
    lengthInput.addEventListener('input', calculateArea);
    widthInput.addEventListener('input', calculateArea);
}

if (heightInput && workHeightInput) {
    heightInput.addEventListener('input', calculateHm);
    workHeightInput.addEventListener('input', calculateHm);
}
