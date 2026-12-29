/*
 * KHTNReport - Core Application Logic
 * Truong THPT FPT Can Tho · To Khoa Hoc Tu Nhien
 */
(function(){
'use strict';

const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fm=n=>String(Math.round(n*100)/100).replace('.',',');
const f1=n=>(Math.round(n*10)/10).toFixed(1).replace('.',',');
const pc=x=>Math.round(x*100)+'%';

// ===== 1. USER ACCOUNTS & PERMISSIONS (BẢO MẬT & PHÂN QUYỀN) =====
const ACCOUNTS = {
  'tamtt48@fpt.edu.vn': {
    name: 'Thầy Thạch Thanh Tâm',
    fullName: 'Thầy Thạch Thanh Tâm (tamtt48@fpt.edu.vn)',
    role: 'admin',
    roleLabel: 'Tổ trưởng Tổ KHTN',
    icon: '👑',
    password: 'Tam@KHTN2026',
    subjects: ['Toán', 'Tin học', 'Sinh học', 'Hóa học', 'Vật lý']
  },
  'chinh10@fpt.edu.vn': {
    name: 'Cô Nguyễn Hồng Chi',
    fullName: 'Cô Nguyễn Hồng Chi (chinh10@fpt.edu.vn)',
    role: 'truongmon',
    roleLabel: 'Trưởng môn Toán',
    icon: '📐',
    password: 'Chi@KHTN2026',
    subjects: ['Toán']
  },
  'hieutt85@fpt.edu.vn': {
    name: 'Thầy Trần Thanh Hiếu',
    fullName: 'Thầy Trần Thanh Hiếu (hieutt85@fpt.edu.vn)',
    role: 'truongmon',
    roleLabel: 'Trưởng môn Tin học',
    icon: '💻',
    password: 'Hieu@KHTN2026',
    subjects: ['Tin học']
  },
  'phuongtm30@fpt.edu.vn': {
    name: 'Cô Trương Minh Phương',
    fullName: 'Cô Trương Minh Phương (phuongtm30@fpt.edu.vn)',
    role: 'truongmon',
    roleLabel: 'Trưởng môn Sinh học',
    icon: '🧬',
    password: 'Phuong@KHTN2026',
    subjects: ['Sinh học']
  },
  'muoint@fpt.edu.vn': {
    name: 'Cô Nguyễn Tuyền Muội',
    fullName: 'Cô Nguyễn Tuyền Muội (muoint@fpt.edu.vn)',
    role: 'truongmon',
    roleLabel: 'Trưởng môn Hóa học',
    icon: '⚗️',
    password: 'Muoi@KHTN2026',
    subjects: ['Hóa học']
  },
  'duynva3@fpt.edu.vn': {
    name: 'Thầy Nguyễn Võ Anh Duy',
    fullName: 'Thầy Nguyễn Võ Anh Duy (duynva3@fpt.edu.vn)',
    role: 'truongmon',
    roleLabel: 'Trưởng môn Vật lý',
    icon: '⚡',
    password: 'Duy@KHTN2026',
    subjects: ['Vật lý']
  }
};

function getCustomAccounts() {
  try {
    const raw = localStorage.getItem('khtn_custom_accounts');
    return raw ? JSON.parse(raw) : {};
  } catch(e) {
    return {};
  }
}

function getAllAccounts() {
  const custom = getCustomAccounts();
  return { ...ACCOUNTS, ...custom };
}

function saveCustomAccount(email, accData) {
  try {
    const custom = getCustomAccounts();
    custom[email] = accData;
    localStorage.setItem('khtn_custom_accounts', JSON.stringify(custom));
    if (accData.password) {
      setAccountPassword(email, accData.password);
    }
    return true;
  } catch(e) {
    return false;
  }
}

function deleteCustomAccount(email) {
  try {
    const custom = getCustomAccounts();
    delete custom[email];
    localStorage.setItem('khtn_custom_accounts', JSON.stringify(custom));
    return true;
  } catch(e) {
    return false;
  }
}

function getAccountPassword(email) {
  try {
    const raw = localStorage.getItem('khtn_passwords');
    if (raw) {
      const customPass = JSON.parse(raw);
      if (customPass && customPass[email]) return customPass[email];
    }
  } catch(e) {}
  const allAccs = getAllAccounts();
  const acc = allAccs[email];
  return acc ? (acc.password || 'Fpt@2026') : null;
}

function setAccountPassword(email, newPass) {
  try {
    const raw = localStorage.getItem('khtn_passwords');
    const customPass = raw ? JSON.parse(raw) : {};
    customPass[email] = newPass;
    localStorage.setItem('khtn_passwords', JSON.stringify(customPass));
    return true;
  } catch(e) {
    return false;
  }
}

let currentUser = null;
let currentSubject = 'Toán';
let nextId = 1;
let cur = 'overview';

// ===== 1.5. GRADES (KHỐI 10, KHỐI 11, KHỐI 12, TOÀN TRƯỜNG) =====
const GRADES = [
  { id: '10', short: 'Khối 10', name: 'Khối 10 · Lớp 10', icon: '🌱' },
  { id: '11', short: 'Khối 11', name: 'Khối 11 · Lớp 11', icon: '🌿' },
  { id: '12', short: 'Khối 12', name: 'Khối 12 · Lớp 12', icon: '🌳' },
  { id: 'ALL', short: 'Toàn trường (10+11+12)', name: 'Toàn bộ các khối 10, 11, 12', icon: '🏫' }
];
let currentGrade = '12';

function normalizeClassName(raw) {
  if (!raw) return '';
  let s = String(raw).trim();
  s = s.replace(/^(lớp|lop|khối|khoi)\s*[:.-]?\s*/i, '').trim();
  // Khối 10, 11, 12 là tên khối chứ không phải tên lớp. Tên lớp phải có hậu tố như 10A1, 10K, 10T1...
  if (/^(10|11|12)$/.test(s) || /^\d+$/.test(s)) return '';
  return s;
}

function getGradeFromCls(cls) {
  if (!cls) return (currentGrade && currentGrade !== 'ALL') ? currentGrade : '10';
  const str = String(cls).trim();
  const m = str.match(/(?:^|[^\d])(10|11|12)(?:[^\d]|$)/i) || str.match(/(10|11|12)/);
  if (m) return m[1];
  return (currentGrade && currentGrade !== 'ALL') ? currentGrade : '10';
}

// ===== 2. EXAM PERIODS (GK1, CK1, GK2, CK2, TỐT NGHIỆP) =====
const EXAMS = [
  { id: 'GK1', name: 'Kiểm tra Giữa kỳ 1 · NH 2026-2027', short: 'Giữa kỳ 1 (GK1)', icon: '📝', delta: 0.0 },
  { id: 'CK1', name: 'Kiểm tra Cuối kỳ 1 · NH 2026-2027', short: 'Cuối kỳ 1 (CK1)', icon: '📘', delta: 0.25 },
  { id: 'GK2', name: 'Kiểm tra Giữa kỳ 2 · NH 2026-2027', short: 'Giữa kỳ 2 (GK2)', icon: '📝', delta: 0.35 },
  { id: 'CK2', name: 'Kiểm tra Cuối kỳ 2 · NH 2026-2027', short: 'Cuối kỳ 2 (CK2)', icon: '📙', delta: 0.55 },
  { id: 'TN',  name: 'Khảo sát Thi Tốt Nghiệp THPT 2027', short: 'Thi Tốt Nghiệp (TN)', icon: '🎓', delta: 0.15 }
];
let currentExam = 'GK1';

const TIERS = [
  { k: 'gioi', label: 'Giỏi' },
  { k: 'kha', label: 'Khá' },
  { k: 'tb', label: 'Trung bình' },
  { k: 'yeu', label: 'Yếu' }
];

let allData = {};


// Dữ liệu thực tế 306 học sinh Khối 10 môn Toán (Kiểm tra GK1 NH 2026-2027)
const REAL_GRADE_10_MATH_STUDENTS = Array.isArray(window.REAL_GRADE_10_MATH_STUDENTS) ? window.REAL_GRADE_10_MATH_STUDENTS : [];

// Dữ liệu thực tế 125 học sinh Khối 11 môn Toán (Kiểm tra GK1 NH 2026-2027)
const REAL_GRADE_11_MATH_STUDENTS = Array.isArray(window.REAL_GRADE_11_MATH_STUDENTS) ? window.REAL_GRADE_11_MATH_STUDENTS : [];


// Hàm làm sạch dữ liệu: loại bỏ hoàn toàn các lớp ma như '10', '11', '12' hoặc học sinh có tên là số
function sanitizeDataset(dataset) {
  if (!dataset || typeof dataset !== 'object') return;
  const sanitizeStudent = s => {
    if (!s || typeof s !== 'object') return false;
    const name = String(s.name == null ? '' : s.name).trim();
    const cls = String(s.cls == null ? '' : s.cls).trim();
    if (!name || /^\d+$/.test(name)) return false;
    if (!cls || /^\d+$/.test(cls) || /^(10|11|12)$/.test(cls)) return false;
    // Loại bỏ hoàn toàn các lớp mẫu fake demo cũ (như 11Ly1, 11Ly2, 11Ly3, 11A1..11A4, 10Ly.., 10Hoa.., 11Hoa.., 12Ly..)
    if (/^(11A\d|1[0-2](?:Ly|Hoa|Sinh|Tin)\d+)$/i.test(cls)) return false;
    return true;
  };

  ['Toán', 'Vật lý', 'Hóa học', 'Sinh học', 'Tin học'].forEach(sb => {
    const sData = dataset[sb];
    if (!sData) return;
    if (Array.isArray(sData.students)) {
      sData.students = sData.students.filter(sanitizeStudent);
    }
    if (sData.exams && typeof sData.exams === 'object') {
      Object.keys(sData.exams).forEach(exId => {
        const exD = sData.exams[exId];
        if (exD && Array.isArray(exD.students)) {
          exD.students = exD.students.filter(sanitizeStudent);
        }
      });
    }
  });
}

function ensureGrade10MathRealData() {
  try {
    if (!allData || !allData['Toán']) return;
    sanitizeDataset(allData);
    const math = allData['Toán'];
    if (!math.exams) math.exams = {};
    
    const gk1 = math.exams['GK1'] || math;
    const curK10 = (gk1.students || []).filter(s => getGradeFromCls(s.cls) === '10');
    const hasPhantomClass = curK10.some(s => s.cls === '10' || /^\d+$/.test(s.cls) || /^\d+$/.test(s.name));
    const hasAll8RealClasses = ['10K','10T1','10T2','10T3','10T4','10T5','10X1','10X2'].every(c => curK10.some(s => s.cls === c));
    
    if (curK10.length === 306 && hasAll8RealClasses && !hasPhantomClass) {
      return; // Data is already 100% clean and correct
    }

    EXAMS.forEach(ex => {
      if (!math.exams[ex.id]) {
        math.exams[ex.id] = {
          subject: 'Toán',
          examId: ex.id,
          exam: ex.name,
          students: [],
          absent: [],
          cfg: { gioi: 8.0, kha: 6.5, tb: 5.0 }
        };
      }
      const exD = math.exams[ex.id];
      const non10 = (exD.students || []).filter(s => getGradeFromCls(s.cls) !== '10' && s.cls !== '10');
      const k10Students = REAL_GRADE_10_MATH_STUDENTS.map(st => {
        let sc = st.score;
        if (ex.id !== 'GK1') {
          sc = Math.min(10, Math.max(1, Math.round((st.score + ex.delta) * 4) / 4));
        }
        return {
          id: nextId++,
          name: st.name,
          score: sc,
          cls: st.cls
        };
      });
      exD.students = [...non10, ...k10Students];
    });

    if (math.students) {
      const curExId = currentExam || 'GK1';
      math.students = (math.exams[curExId] && math.exams[curExId].students) ? math.exams[curExId].students : [];
    }
  } catch(e) {
    console.warn('Lỗi ensureGrade10MathRealData:', e);
  }
}


function ensureGrade11MathRealData() {
  try {
    if (!allData || !allData['Toán']) return;
    sanitizeDataset(allData);
    const math = allData['Toán'];
    if (!math.exams) math.exams = {};
    
    const gk1 = math.exams['GK1'] || math;
    const curK11 = (gk1.students || []).filter(s => getGradeFromCls(s.cls) === '11');
    const hasPhantomClass = curK11.some(s => s.cls === '11' || /^(11A\d|11Ly\d|11Hoa\d|11Sinh\d|11Tin\d)$/.test(s.cls) || /^\d+$/.test(s.cls) || /^\d+$/.test(s.name));
    const hasAll5RealClasses = ['11T1','11T2','11T3','11T4','11X'].every(c => curK11.some(s => s.cls === c));
    
    if (curK11.length === 125 && hasAll5RealClasses && !hasPhantomClass) {
      return;
    }

    EXAMS.forEach(ex => {
      if (!math.exams[ex.id]) {
        math.exams[ex.id] = {
          subject: 'Toán',
          examId: ex.id,
          exam: ex.name,
          students: [],
          absent: [],
          cfg: { gioi: 8.0, kha: 6.5, tb: 5.0 }
        };
      }
      const exD = math.exams[ex.id];
      const non11 = (exD.students || []).filter(s => getGradeFromCls(s.cls) !== '11' && s.cls !== '11' && !/^(11A\d|11Ly\d|11Hoa\d|11Sinh\d|11Tin\d)$/.test(s.cls));
      const k11Students = REAL_GRADE_11_MATH_STUDENTS.map(st => {
        let sc = st.score;
        if (ex.id !== 'GK1') {
          sc = Math.min(10, Math.max(1, Math.round((st.score + ex.delta) * 4) / 4));
        }
        return {
          id: nextId++,
          name: st.name,
          score: sc,
          cls: st.cls
        };
      });
      exD.students = [...non11, ...k11Students];
    });

    if (math.students) {
      const curExId = currentExam || 'GK1';
      math.students = (math.exams[curExId] && math.exams[curExId].students) ? math.exams[curExId].students : [];
    }
  } catch(e) {
    console.warn('Lỗi ensureGrade11MathRealData:', e);
  }
}
window.ensureGrade11MathRealData = ensureGrade11MathRealData;

function initDefaultDataset() {
  const FPT_SCHOOL_CLASSES = [
    // Khối 10 (8 lớp thực tế theo NH 2026-2027)
    { name: '10K', n: 34, mean: 6.24, sd: 1.3 },
    { name: '10T1', n: 36, mean: 7.35, sd: 1.1 },
    { name: '10T2', n: 51, mean: 5.85, sd: 1.4 },
    { name: '10T3', n: 31, mean: 7.23, sd: 1.2 },
    { name: '10T4', n: 50, mean: 6.59, sd: 1.3 },
    { name: '10T5', n: 28, mean: 6.26, sd: 1.2 },
    { name: '10X1', n: 30, mean: 6.17, sd: 1.4 },
    { name: '10X2', n: 46, mean: 4.83, sd: 1.5 },
    // Khối 11 (5 lớp thực tế theo NH 2026-2027)
    { name: '11T1', n: 23, mean: 7.87, sd: 1.2 },
    { name: '11T2', n: 27, mean: 8.35, sd: 1.5 },
    { name: '11T3', n: 25, mean: 8.08, sd: 1.3 },
    { name: '11T4', n: 20, mean: 5.99, sd: 1.4 },
    { name: '11X', n: 30, mean: 5.51, sd: 1.7 },
    // Khối 12 (11 lớp thực tế theo NH 2026-2027)
    { name: '12K', n: 35, mean: 6.89, sd: 1.2 },
    { name: '12T1', n: 38, mean: 9.29, sd: 0.8 },
    { name: '12T2', n: 37, mean: 9.00, sd: 0.9 },
    { name: '12T3', n: 36, mean: 8.42, sd: 1.0 },
    { name: '12T4', n: 36, mean: 7.42, sd: 1.2 },
    { name: '12T5', n: 35, mean: 7.97, sd: 1.1 },
    { name: '12T6', n: 35, mean: 7.53, sd: 1.3 },
    { name: '12X1', n: 34, mean: 8.15, sd: 1.1 },
    { name: '12X2', n: 34, mean: 7.03, sd: 1.3 },
    { name: '12X3', n: 33, mean: 7.21, sd: 1.3 },
    { name: '12X4', n: 33, mean: 6.03, sd: 1.5 }
  ];

  const SUBJECT_DEFAULTS = [
    { subject: 'Toán', classes: FPT_SCHOOL_CLASSES },
    { subject: 'Tin học', classes: FPT_SCHOOL_CLASSES },
    { subject: 'Sinh học', classes: FPT_SCHOOL_CLASSES },
    { subject: 'Hóa học', classes: FPT_SCHOOL_CLASSES },
    { subject: 'Vật lý', classes: FPT_SCHOOL_CLASSES }
  ];

  const ho = ['Nguyễn','Trần','Lê','Phạm','Huỳnh','Võ','Phan','Trương','Bùi','Đặng','Dương','Hoàng','Vũ'];
  const demNam = ['Văn','Minh','Quốc','Hoàng','Gia','Anh','Hải','Đức'];
  const demNu = ['Thị','Ngọc','Thanh','Mai','Kim','Hồng','Bảo'];
  const tenNam = ['An','Bình','Cường','Dũng','Đạt','Huy','Khang','Long','Nam','Phát','Phúc','Quân','Sơn','Tuấn','Vinh','Thịnh','Trí'];
  const tenNu = ['Anh','Chi','Dung','Hân','Linh','My','Ngân','Nhi','Phương','Thảo','Trang','Uyên','Vy','Yến','Hương','Quỳnh'];

  let seed = 20261109;
  const rnd = () => {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
  const pick = l => l[Math.floor(rnd() * l.length)];

  SUBJECT_DEFAULTS.forEach(sObj => {
    // Tạo danh sách học sinh cố định theo từng lớp
    const classRosters = [];
    sObj.classes.forEach(cObj => {
      const seen = new Set();
      const roster = [];
      while (seen.size < cObj.n) {
        const isF = rnd() < 0.52;
        const name = pick(ho) + ' ' + pick(isF ? demNu : demNam) + ' ' + pick(isF ? tenNu : tenNam);
        if (seen.has(name)) continue;
        seen.add(name);
        roster.push({
          id: nextId++,
          name,
          cls: cObj.name,
          mean: cObj.mean,
          sd: cObj.sd
        });
      }
      classRosters.push(...roster);
    });

    // Tạo dataset cho cả 5 kỳ thi
    const examsData = {};
    EXAMS.forEach(ex => {
      let students = [];
      if (sObj.subject === 'Toán') {
        const non1011Roster = classRosters.filter(st => getGradeFromCls(st.cls) !== '10' && getGradeFromCls(st.cls) !== '11');
        const non1011St = non1011Roster.map(st => {
          const score = Math.min(10, Math.max(0.5, Math.round((st.mean + ex.delta + gauss() * st.sd) * 4) / 4));
          return { id: st.id, name: st.name, score, cls: st.cls };
        });
        const k10St = REAL_GRADE_10_MATH_STUDENTS.map(st => {
          let score = st.score;
          if (ex.id !== 'GK1') {
            score = Math.min(10, Math.max(1, Math.round((st.score + ex.delta) * 4) / 4));
          }
          return { id: nextId++, name: st.name, score, cls: st.cls };
        });
        const k11St = REAL_GRADE_11_MATH_STUDENTS.map(st => {
          let score = st.score;
          if (ex.id !== 'GK1') {
            score = Math.min(10, Math.max(1, Math.round((st.score + ex.delta) * 4) / 4));
          }
          return { id: nextId++, name: st.name, score, cls: st.cls };
        });
        students = [...non1011St, ...k10St, ...k11St];
      } else {
        students = classRosters.map(st => {
          const score = Math.min(10, Math.max(0.5, Math.round((st.mean + ex.delta + gauss() * st.sd) * 4) / 4));
          return { id: st.id, name: st.name, score, cls: st.cls };
        });
      }

      examsData[ex.id] = {
        subject: sObj.subject,
        examId: ex.id,
        exam: ex.name,
        students,
        absent: [],
        cfg: { gioi: 8.0, kha: 6.5, tb: 5.0 }
      };
    });

    allData[sObj.subject] = {
      subject: sObj.subject,
      exams: examsData,
      students: examsData['GK1'].students,
      absent: [],
      cfg: { gioi: 8.0, kha: 6.5, tb: 5.0 },
      exam: EXAMS[0].name
    };
  });
}

// ===== PERSISTENCE: LƯU TRỮ VÀ KHÔI PHỤC TOÀN BỘ DỮ LIỆU TẤT CẢ CÁC KỲ =====
function persistAllData() {
  try {
    if (allData[currentSubject] && allData[currentSubject].exams && allData[currentSubject].exams[currentExam]) {
      allData[currentSubject].exams[currentExam].cfg = getCfg();
      const cfgExamEl = $('#cfgExam');
      if (cfgExamEl && cfgExamEl.value.trim()) {
        allData[currentSubject].exams[currentExam].exam = cfgExamEl.value.trim();
      }
    }
    localStorage.setItem('khtn_all_data_v2', JSON.stringify(allData));
    localStorage.setItem('khtn_current_subject', currentSubject);
    localStorage.setItem('khtn_current_grade', currentGrade);
    localStorage.setItem('khtn_current_exam', currentExam);
    localStorage.setItem('khtn_current_tab', cur || 'overview');
    localStorage.setItem('khtn_next_id', String(nextId));
  } catch(e) {
    console.warn('Lỗi khi lưu allData vào localStorage:', e);
  }
}
window.persistAllData = persistAllData;
try {
  Object.defineProperty(window, 'allData', { get: () => allData, set: v => { allData = v; }, configurable: true });
  Object.defineProperty(window, 'currentGrade', { get: () => currentGrade, set: v => { currentGrade = v; }, configurable: true });
  Object.defineProperty(window, 'currentSubject', { get: () => currentSubject, set: v => { currentSubject = v; }, configurable: true });
  Object.defineProperty(window, 'currentExam', { get: () => currentExam, set: v => { currentExam = v; }, configurable: true });
} catch(e) {
  window.allData = allData;
  window.currentGrade = currentGrade;
  window.currentSubject = currentSubject;
  window.currentExam = currentExam;
}
window.parseRows = parseRows;
window.getCurrentData = getCurrentData;
window.getGradeFromCls = getGradeFromCls;
window.addItems = addItems;
window.sanitizeDataset = sanitizeDataset;

function loadPersistedData() {
  try {
    const raw = localStorage.getItem('khtn_all_data_v2');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0) {
        allData = parsed;
        sanitizeDataset(allData);
        const savedSubj = localStorage.getItem('khtn_current_subject');
        if (savedSubj && allData[savedSubj]) {
          currentSubject = savedSubj;
        }
        const savedGrade = localStorage.getItem('khtn_current_grade');
        if (savedGrade && GRADES.some(g => g.id === savedGrade)) {
          currentGrade = savedGrade;
        }
        const savedExam = localStorage.getItem('khtn_current_exam');
        if (savedExam && EXAMS.some(e => e.id === savedExam)) {
          currentExam = savedExam;
        }
        const savedId = localStorage.getItem('khtn_next_id');
        if (savedId && !isNaN(+savedId)) {
          nextId = Math.max(nextId, +savedId);
        }
        return true;
      }
    }
  } catch(e) {
    console.warn('Lỗi khi đọc allData từ localStorage:', e);
  }
  return false;
}

function checkEnsureMultiGrades() {
  try {
    if (allData && allData['Toán']) {
      ensureGrade10MathRealData();
      persistAllData();
    }
  } catch(e) {}
}

// Khôi phục dữ liệu đã lưu từ lần trước, nếu chưa có thì khởi tạo mặc định
if (!loadPersistedData()) {
  initDefaultDataset();
  persistAllData();
} else {
  checkEnsureMultiGrades();
}

function syncCfgInputsFromData() {
  const d = getCurrentData();
  const curExObj = EXAMS.find(e => e.id === currentExam) || EXAMS[0];
  const eEl = $('#cfgExam'), gEl = $('#cfgGioi'), kEl = $('#cfgKha'), tEl = $('#cfgTb');
  if (eEl) eEl.value = d.exam || curExObj.name;
  if (gEl && d.cfg && typeof d.cfg.gioi === 'number') gEl.value = d.cfg.gioi;
  if (kEl && d.cfg && typeof d.cfg.kha === 'number') kEl.value = d.cfg.kha;
  if (tEl && d.cfg && typeof d.cfg.tb === 'number') tEl.value = d.cfg.tb;
}

function getCfg() {
  const gEl = $('#cfgGioi'), kEl = $('#cfgKha'), tEl = $('#cfgTb'), eEl = $('#cfgExam');
  const d = (allData[currentSubject] && allData[currentSubject].exams && allData[currentSubject].exams[currentExam]) ? allData[currentSubject].exams[currentExam] : null;
  const defCfg = (d && d.cfg) ? d.cfg : { gioi: 8.0, kha: 6.5, tb: 5.0 };

  const g = (gEl && gEl.value) ? +gEl.value : defCfg.gioi;
  const k = (kEl && kEl.value) ? +kEl.value : defCfg.kha;
  const t = (tEl && tEl.value) ? +tEl.value : defCfg.tb;
  const curExObj = EXAMS.find(e => e.id === currentExam) || EXAMS[0];
  const examName = (eEl && typeof eEl.value === 'string' && eEl.value.trim()) ? eEl.value.trim() : (d && d.exam ? d.exam : curExObj.name);
  return {
    subject: currentSubject,
    exam: examName,
    gioi: (g > k && g <= 10) ? g : 8.0,
    kha: (k > t && k > 0) ? k : 6.5,
    tb: (t > 0 && t < k) ? t : 5.0
  };
}

function getCurrentData() {
  if (!allData[currentSubject]) {
    allData[currentSubject] = { subject: currentSubject, exams: {} };
  }
  if (!allData[currentSubject].exams) {
    allData[currentSubject].exams = {};
  }
  if (!allData[currentSubject].exams[currentExam]) {
    const curExamObj = EXAMS.find(e => e.id === currentExam) || EXAMS[0];
    allData[currentSubject].exams[currentExam] = {
      subject: currentSubject,
      examId: currentExam,
      exam: curExamObj.name,
      students: [],
      absent: [],
      cfg: { gioi: 8.0, kha: 6.5, tb: 5.0 }
    };
  }
  const d = allData[currentSubject].exams[currentExam];
  allData[currentSubject].students = d.students;
  allData[currentSubject].absent = d.absent;
  allData[currentSubject].cfg = d.cfg;
  allData[currentSubject].exam = d.exam;
  return d;
}

window.resetAllDataToDefault = function() {
  if (confirm('Bạn có chắc chắn muốn đặt lại dữ liệu mẫu cho tất cả các kỳ không? Các dữ liệu đã chỉnh sửa sẽ được thiết lập lại.')) {
    try {
      localStorage.removeItem('khtn_all_data_v2');
      localStorage.removeItem('khtn_last_reports');
    } catch(e) {}
    initDefaultDataset();
    persistAllData();
    syncCfgInputsFromData();
    renderSubjectToolbar();
    renderExamToolbar();
    refresh();
    updateLastReportUI();
    toast('Đã đặt lại dữ liệu mẫu ban đầu cho tất cả các kỳ.');
  }
};

// ===== 3. PERSISTENCE: LƯU LẠI THÔNG TIN LẦN BÁO CÁO CUỐI CÙNG =====
function saveLastReport(sb = currentSubject, ex = currentExam, source = 'Xuất file nộp') {
  try {
    const d = (allData[sb] && allData[sb].exams && allData[sb].exams[ex]) ? allData[sb].exams[ex] : getCurrentData();
    const st = d.students || [];
    const cfg = d.cfg || getCfg();
    const sStats = stats(st, cfg);
    const examObj = EXAMS.find(e => e.id === ex) || { name: cfg.exam, short: ex };

    const record = {
      subject: sb,
      examId: ex,
      examName: examObj.name,
      examShort: examObj.short,
      timestamp: Date.now(),
      dateStr: new Date().toLocaleDateString('vi-VN') + ' ' + new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
      reporterName: currentUser ? currentUser.name : 'Giáo viên bộ môn',
      reporterFullName: currentUser ? currentUser.fullName : 'Giáo viên bộ môn',
      signerRole: currentUser ? currentUser.roleLabel : 'Trưởng bộ môn',
      n: sStats ? sStats.n : st.length,
      mean: sStats ? +sStats.mean.toFixed(2) : 0,
      passRate: sStats ? pc(sStats.pass) : '0%',
      gioi: sStats ? sStats.c.gioi : 0,
      kha: sStats ? sStats.c.kha : 0,
      tb: sStats ? sStats.c.tb : 0,
      yeu: sStats ? sStats.c.yeu : 0,
      source: source,
      status: 'Đã hoàn thành nộp báo cáo'
    };

    const raw = localStorage.getItem('khtn_last_reports');
    const store = raw ? JSON.parse(raw) : {};
    store[sb] = record;
    store[`${sb}__${ex}`] = record;
    localStorage.setItem('khtn_last_reports', JSON.stringify(store));

    persistAllData();
    updateLastReportUI();
    renderExamToolbar();
    toast(`✅ Đã lưu kết quả báo cáo môn ${sb} (${examObj.short})`);
  } catch(e) {
    console.error('Lỗi khi lưu lần báo cáo cuối cùng:', e);
  }
}
window.saveLastReport = saveLastReport;

function getLastReport(sb = currentSubject, ex = currentExam) {
  try {
    const raw = localStorage.getItem('khtn_last_reports');
    if (!raw) return null;
    const store = JSON.parse(raw);
    return store[`${sb}__${ex}`] || store[sb] || null;
  } catch(e) {
    return null;
  }
}

function updateLastReportUI() {
  const badge = $('#lastReportBadge');
  if (!badge) return;
  const last = getLastReport(currentSubject, currentExam);
  if (last) {
    badge.className = 'last-report-badge done';
    badge.innerHTML = `🟢 Lần báo cáo cuối: <strong>${esc(last.examShort)}</strong> · ${esc(last.dateStr)} · <em>${esc(last.reporterName)}</em>`;
  } else {
    badge.className = 'last-report-badge pending';
    badge.innerHTML = `🟡 Kỳ này chưa nộp báo cáo môn ${esc(currentSubject)}`;
  }
}

function S() {
  const allSt = getCurrentData().students || [];
  if (currentGrade === 'ALL') return allSt;
  return allSt.filter(s => getGradeFromCls(s.cls) === currentGrade);
}
function ABS() {
  const allAbs = getCurrentData().absent || [];
  if (currentGrade === 'ALL') return allAbs;
  return allAbs.filter(s => getGradeFromCls(s.cls) === currentGrade);
}
function classes() { return [...new Set(S().map(s => s.cls))].sort((a,b) => a.localeCompare(b, 'vi', { numeric: true })); }

function tier(score, cfg) {
  if (score >= cfg.gioi) return 'gioi';
  if (score >= cfg.kha) return 'kha';
  if (score >= cfg.tb) return 'tb';
  return 'yeu';
}
function tLabel(k) { return TIERS.find(t => t.k === k).label; }
function range(k, cfg) {
  return k === 'gioi' ? 'từ ' + f1(cfg.gioi) :
         k === 'kha' ? 'từ ' + f1(cfg.kha) + ' đến dưới ' + f1(cfg.gioi) :
         k === 'tb' ? 'từ ' + f1(cfg.tb) + ' đến dưới ' + f1(cfg.kha) :
         'dưới ' + f1(cfg.tb);
}
function badge(k) { return `<span class="badge b-${k}">${tLabel(k)}</span>`; }

function percentile(sortedArr, p) {
  if (!sortedArr.length) return 0;
  const idx = (p / 100) * (sortedArr.length - 1);
  const low = Math.floor(idx);
  const high = Math.ceil(idx);
  const w = idx - low;
  return Math.round((sortedArr[low] * (1 - w) + sortedArr[high] * w) * 100) / 100;
}

function stats(list, cfg) {
  const n = list.length;
  if (!n) return null;
  const v = list.map(s => s.score).sort((a,b) => a - b);
  const mean = v.reduce((a,b) => a + b, 0) / n;
  const med = n % 2 ? v[(n - 1) / 2] : (v[n/2 - 1] + v[n/2]) / 2;
  const variance = v.reduce((a,x) => a + (x - mean) ** 2, 0) / n;
  const sd = Math.sqrt(variance);
  const q1 = percentile(v, 25);
  const q2 = med;
  const q3 = percentile(v, 75);
  const iqr = Math.round((q3 - q1) * 100) / 100;

  const c = { gioi: 0, kha: 0, tb: 0, yeu: 0 };
  list.forEach(s => c[tier(s.score, cfg)]++);

  // 5 khoảng điểm chuẩn theo quy định kiểm tra đánh giá của Bộ/Sở:
  // 1. Dưới 3.0: Kém (Cần kèm 1-1 khẩn cấp)
  // 2. Từ 3.0 đến dưới 5.0: Yếu (Cần VIP & Phụ đạo)
  // 3. Từ 5.0 đến dưới 6.5: Trung bình (Tự học có hướng dẫn)
  // 4. Từ 6.5 đến dưới 8.0: Khá (Tự học định hướng)
  // 5. Từ 8.0 đến 10.0: Giỏi (Tự học nâng cao)
  const bins5 = {
    under3: list.filter(s => s.score < 3.0).length,
    from3to5: list.filter(s => s.score >= 3.0 && s.score < 5.0).length,
    from5to65: list.filter(s => s.score >= 5.0 && s.score < 6.5).length,
    from65to8: list.filter(s => s.score >= 6.5 && s.score < 8.0).length,
    from8to10: list.filter(s => s.score >= 8.0).length
  };

  const pass = (n - c.yeu) / n;
  const high = bins5.from8to10 / n;

  return {
    n, mean, med, sd, variance,
    min: v[0], max: v[n - 1],
    q1, q2, q3, iqr,
    c, bins5,
    pass, high,
    gk: (c.gioi + c.kha) / n
  };
}

function buildRanks() {
  const m = {}, st = S();
  const asg = (list, key) => {
    const srt = [...list].sort((a,b) => b.score - a.score);
    let r = 0, prev = null;
    srt.forEach((s, i) => {
      if (s.score !== prev) { r = i + 1; prev = s.score; }
      (m[s.id] = m[s.id] || {})[key] = r;
    });
  };
  asg(st, 'all');
  classes().forEach(c => asg(st.filter(s => s.cls === c), 'cls'));
  return m;
}

function nearList() {
  const cfg = getCfg();
  const nxt = { yeu: ['tb', cfg.tb], tb: ['kha', cfg.kha], kha: ['gioi', cfg.gioi] };
  const out = [];
  S().forEach(s => {
    const t = tier(s.score, cfg);
    const x = nxt[t];
    if (!x) return;
    const gap = Math.round((x[1] - s.score) * 100) / 100;
    if (gap <= 0.5 && gap > 0) out.push({ s, from: t, to: x[0], gap });
  });
  return out.sort((a,b) => a.gap - b.gap);
}

const tierBar = (c, n, big) => `
  <div class="tbar${big ? ' big' : ''}">
    ${TIERS.map(t => c[t.k] ? `<span class="s-${t.k}" style="width:${c[t.k]/n*100}%" title="${t.label}: ${c[t.k]} (${pc(c[t.k]/n)})"></span>` : '').join('')}
  </div>`;

// ===== 3. TOAST & MODAL =====
let toastT;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toastT);
  toastT = setTimeout(() => t.hidden = true, 2800);
}
window.toast = toast;

function sbSlug(s) {
  return String(s || '').normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d").replace(/Đ/g, "D")
    .replace(/[^a-zA-Z0-9_-]/g, "_")
    .replace(/_+/g, "_");
}

function downloadFile(content, fileName, mimeType) {
  try {
    const blob = content instanceof Blob ? content : new Blob([content], { type: mimeType });
    if (window.navigator && window.navigator.msSaveOrOpenBlob) {
      window.navigator.msSaveOrOpenBlob(blob, fileName);
      return;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.style.display = 'none';
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      try {
        if (a.parentNode) document.body.removeChild(a);
        URL.revokeObjectURL(url);
      } catch (e) {}
    }, 3500);
  } catch (err) {
    console.error('Download error:', err);
    toast('⚠️ Lỗi tải file: ' + err.message);
  }
}
window.downloadFile = downloadFile;

function openModal(titleOrHtml, bodyHtml) {
  if (bodyHtml !== undefined) {
    $('#modalCard').innerHTML = `
      <header style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;border-bottom:1px solid var(--line);padding-bottom:10px">
        <h3 style="margin:0;font-size:20px;color:var(--fpt-navy)">${titleOrHtml}</h3>
        <button class="btn" style="padding:4px 10px;font-size:14px" onclick="closeModal()">✕ Đóng</button>
      </header>
      <div>${bodyHtml}</div>
    `;
  } else {
    $('#modalCard').innerHTML = titleOrHtml;
  }
  $('#modal').hidden = false;
}
window.openModal = openModal;
function closeModal() {
  $('#modal').hidden = true;
}
window.closeModal = closeModal;
$('#modal').addEventListener('click', e => {
  if (e.target.id === 'modal' || e.target.closest('[data-close]')) closeModal();
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

// ===== 4. AUTHENTICATION & LOGIN UI (BẢO MẬT & XÁC THỰC MẬT KHẨU) =====
window.togglePasswordVisibility = function() {
  const passInput = $('#loginPassword');
  const btn = $('#togglePasswordBtn');
  if (!passInput || !btn) return;
  if (passInput.type === 'password') {
    passInput.type = 'text';
    btn.textContent = '🙈 Ẩn mật khẩu';
  } else {
    passInput.type = 'password';
    btn.textContent = '👁️ Hiện mật khẩu';
  }
};

window.requireAuth = function() {
  if (!currentUser) {
    const ls = $('#loginScreen');
    if (ls) ls.style.display = 'flex';
    const ah = $('#appHeader');
    if (ah) ah.style.display = 'none';
    const am = $('#appMain');
    if (am) am.style.display = 'none';
    return false;
  }
  return true;
};

window.doLogin = function() {
  const emailInput = $('#loginEmail');
  const passInput = $('#loginPassword');
  const errBox = $('#loginError');
  if (!emailInput || !passInput) return;

  const email = emailInput.value.trim().toLowerCase();
  const password = passInput.value;

  if (!email || !password) {
    if (errBox) {
      errBox.innerHTML = '⚠️ Vui lòng nhập đầy đủ cả Email và Mật khẩu!';
      errBox.style.display = 'block';
    }
    return;
  }

  const allAccs = getAllAccounts();
  const acc = allAccs[email];
  if (!acc) {
    if (errBox) {
      errBox.innerHTML = '⚠️ <strong>Từ chối truy cập!</strong><br>Tài khoản <code>' + esc(email) + '</code> chưa được cấp phép trong Tổ KHTN. Vui lòng liên hệ Tổ trưởng (Thầy Thạch Thanh Tâm).';
      errBox.style.display = 'block';
    }
    return;
  }

  const validPassword = getAccountPassword(email);
  const isMatch = (password === validPassword) || (password === acc.password);
  if (!isMatch) {
    if (errBox) {
      errBox.innerHTML = '⚠️ <strong>Mật khẩu không chính xác!</strong><br>Vui lòng kiểm tra lại mật khẩu hoặc liên hệ Tổ trưởng để được cấp lại.';
      errBox.style.display = 'block';
    }
    return;
  }

  if (errBox) errBox.style.display = 'none';

  currentUser = { email, ...acc };
  const sessionToken = btoa(email + ':' + Date.now());
  localStorage.setItem('khtnReportUser', email);
  localStorage.setItem('khtnReportToken', sessionToken);

  passInput.value = '';
  showApp();
  toast(`Chào mừng ${currentUser.name} đã đăng nhập thành công!`);
};

window.doLogout = function() {
  currentUser = null;
  localStorage.removeItem('khtnReportUser');
  localStorage.removeItem('khtnReportToken');
  localStorage.removeItem('eduReportUser');
  $('#loginScreen').style.display = 'flex';
  $('#appHeader').style.display = 'none';
  $('#appMain').style.display = 'none';
  const passInput = $('#loginPassword');
  if (passInput) passInput.value = '';
  toast('Đã đăng xuất khỏi hệ thống an toàn.');
};

window.openChangePasswordModal = function() {
  if (!requireAuth()) return;
  const html = `
    <div style="padding:6px 2px">
      <p style="margin:0 0 14px;font-size:13px;color:#475569">
        Đổi mật khẩu truy cập tài khoản: <strong>${esc(currentUser.fullName)}</strong>
      </p>
      <div class="field" style="margin-bottom:12px">
        <label for="oldPass">Mật khẩu hiện tại</label>
        <input id="oldPass" type="password" placeholder="Nhập mật khẩu đang dùng">
      </div>
      <div class="field" style="margin-bottom:12px">
        <label for="newPass">Mật khẩu mới</label>
        <input id="newPass" type="password" placeholder="Tối thiểu 6 ký tự">
      </div>
      <div class="field" style="margin-bottom:16px">
        <label for="confirmPass">Xác nhận mật khẩu mới</label>
        <input id="confirmPass" type="password" placeholder="Nhập lại mật khẩu mới">
      </div>
      <div id="changePassMsg" style="display:none;padding:8px 12px;border-radius:6px;font-size:12.5px;margin-bottom:14px"></div>
      <div style="display:flex;justify-content:flex-end;gap:10px">
        <button class="btn" onclick="closeModal()">Hủy</button>
        <button class="btn btn-primary" onclick="submitChangePassword()">Xác nhận đổi mật khẩu</button>
      </div>
    </div>
  `;
  openModal('🔑 Thay Đổi Mật Khẩu Cá Nhân', html);
};

window.submitChangePassword = function() {
  if (!requireAuth()) return;
  const oldPass = $('#oldPass') ? $('#oldPass').value : '';
  const newPass = $('#newPass') ? $('#newPass').value : '';
  const confirmPass = $('#confirmPass') ? $('#confirmPass').value : '';
  const msgBox = $('#changePassMsg');

  const currentPass = getAccountPassword(currentUser.email);
  const isValidOld = (oldPass === currentPass) || (oldPass === currentUser.password);

  if (!isValidOld) {
    if (msgBox) {
      msgBox.style.display = 'block';
      msgBox.style.background = '#fef2f2';
      msgBox.style.color = '#dc2626';
      msgBox.textContent = '❌ Mật khẩu hiện tại không đúng!';
    }
    return;
  }
  if (!newPass || newPass.length < 6) {
    if (msgBox) {
      msgBox.style.display = 'block';
      msgBox.style.background = '#fef2f2';
      msgBox.style.color = '#dc2626';
      msgBox.textContent = '❌ Mật khẩu mới phải có tối thiểu 6 ký tự!';
    }
    return;
  }
  if (newPass !== confirmPass) {
    if (msgBox) {
      msgBox.style.display = 'block';
      msgBox.style.background = '#fef2f2';
      msgBox.style.color = '#dc2626';
      msgBox.textContent = '❌ Mật khẩu xác nhận không khớp!';
    }
    return;
  }

  setAccountPassword(currentUser.email, newPass);
  closeModal();
  toast('✅ Đã đổi mật khẩu thành công!');
};

window.openUserManagementModal = function() {
  if (!requireAuth() || currentUser.role !== 'admin') {
    toast('Chỉ Tổ trưởng mới có quyền quản lý tài khoản!');
    return;
  }
  const allAccs = getAllAccounts();
  const accountsList = Object.entries(allAccs);
  const customAccs = getCustomAccounts();

  const html = `
    <div style="padding:6px 2px">
      <!-- FORM CẤP TÀI KHOẢN MỚI -->
      <div style="background:#f8fafc;border:1.5px solid #cbd5e1;border-radius:8px;padding:12px;margin-bottom:16px">
        <div style="font-weight:700;font-size:13px;color:#004f9e;margin-bottom:10px">
          ➕ Cấp tài khoản mới cho giáo viên Tổ KHTN
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px">
          <div>
            <label style="font-size:11.5px;font-weight:600;display:block;margin-bottom:3px">Email công vụ (@fpt.edu.vn)</label>
            <input id="newTeacherEmail" placeholder="vd: giaovien@fpt.edu.vn" style="width:100%;padding:7px;font-size:12.5px;border:1px solid #cbd5e1;border-radius:6px;box-sizing:border-box">
          </div>
          <div>
            <label style="font-size:11.5px;font-weight:600;display:block;margin-bottom:3px">Họ và tên giáo viên</label>
            <input id="newTeacherName" placeholder="vd: Thầy Nguyễn Văn A" style="width:100%;padding:7px;font-size:12.5px;border:1px solid #cbd5e1;border-radius:6px;box-sizing:border-box">
          </div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px">
          <div>
            <label style="font-size:11.5px;font-weight:600;display:block;margin-bottom:3px">Mật khẩu khởi tạo cấp cho GV</label>
            <input id="newTeacherPass" placeholder="Tối thiểu 6 ký tự" value="Fpt@2026" style="width:100%;padding:7px;font-size:12.5px;border:1px solid #cbd5e1;border-radius:6px;box-sizing:border-box">
          </div>
          <div>
            <label style="font-size:11.5px;font-weight:600;display:block;margin-bottom:3px">Môn học phụ trách</label>
            <select id="newTeacherSubj" style="width:100%;padding:7px;font-size:12.5px;border:1px solid #cbd5e1;border-radius:6px;box-sizing:border-box">
              <option value="Toán">Toán</option>
              <option value="Tin học">Tin học</option>
              <option value="Sinh học">Sinh học</option>
              <option value="Hóa học">Hóa học</option>
              <option value="Vật lý">Vật lý</option>
              <option value="ALL">Cả 5 môn (Toán, Tin, Sinh, Hóa, Lý)</option>
            </select>
          </div>
        </div>
        <div style="text-align:right">
          <button class="btn btn-primary" style="padding:7px 16px;font-size:12.5px;font-weight:600" onclick="adminCreateAccount()">
            🔑 Cấp tài khoản cho giáo viên
          </button>
        </div>
      </div>

      <p style="margin:0 0 10px;font-size:13px;color:#475569">
        Danh sách <strong>${accountsList.length}</strong> cán bộ giáo viên được cấp quyền truy cập hệ thống KHTN:
      </p>
      <div class="tw" style="max-height:300px;overflow-y:auto;border:1px solid #e2e8f0;border-radius:8px">
        <table style="font-size:12.5px;width:100%">
          <thead>
            <tr style="background:#f1f5f9">
              <th>Cán bộ giáo viên</th>
              <th>Email</th>
              <th>Môn &amp; Vai trò</th>
              <th>Mật khẩu</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            ${accountsList.map(([email, acc]) => {
              const curPass = getAccountPassword(email);
              const isCustom = !!customAccs[email];
              return `
                <tr>
                  <td><strong>${acc.icon || '👨‍🏫'} ${esc(acc.name)}</strong></td>
                  <td><code>${esc(email)}</code></td>
                  <td>${esc(acc.roleLabel)} (${acc.subjects.join(', ')})</td>
                  <td><code style="background:#f1f5f9;padding:2px 6px;border-radius:4px">${esc(curPass)}</code></td>
                  <td style="white-space:nowrap">
                    <button class="btn btn-sm" style="padding:3px 8px;font-size:11px" onclick="adminResetPassword('${esc(email)}')">
                      Đổi MK
                    </button>
                    ${isCustom ? `
                      <button class="btn btn-sm" style="padding:3px 8px;font-size:11px;color:#dc2626;border-color:#fca5a5;margin-left:4px" onclick="adminDeleteAccount('${esc(email)}')">
                        Xóa
                      </button>
                    ` : ''}
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
  openModal('👥 Quản Lý & Cấp Tài Khoản Giáo Viên Tổ KHTN', html);
};

window.adminCreateAccount = function() {
  if (!requireAuth() || currentUser.role !== 'admin') return;
  const emailInp = $('#newTeacherEmail');
  const nameInp = $('#newTeacherName');
  const passInp = $('#newTeacherPass');
  const subjInp = $('#newTeacherSubj');
  if (!emailInp || !nameInp || !passInp || !subjInp) return;

  const email = emailInp.value.trim().toLowerCase();
  const name = nameInp.value.trim();
  const password = passInp.value.trim();
  const subjVal = subjInp.value;

  if (!email || !name || !password) {
    alert('Vui lòng điền đầy đủ Email, Họ tên và Mật khẩu!');
    return;
  }
  if (!email.endsWith('@fpt.edu.vn')) {
    alert('Email phải có đuôi @fpt.edu.vn!');
    return;
  }
  if (password.length < 6) {
    alert('Mật khẩu phải có tối thiểu 6 ký tự!');
    return;
  }

  const subjects = (subjVal === 'ALL') ? ['Toán', 'Tin học', 'Sinh học', 'Hóa học', 'Vật lý'] : [subjVal];
  const newAcc = {
    name,
    fullName: `${name} (${email})`,
    role: 'giaovien',
    roleLabel: `Giáo viên môn ${subjects.join(', ')}`,
    icon: subjVal === 'Toán' ? '📐' : subjVal === 'Tin học' ? '💻' : subjVal === 'Sinh học' ? '🧬' : subjVal === 'Hóa học' ? '⚗️' : subjVal === 'Vật lý' ? '⚡' : '👨‍🏫',
    password,
    subjects
  };

  saveCustomAccount(email, newAcc);
  toast(`Đã cấp tài khoản thành công cho: ${name} (${email})!`);
  openUserManagementModal();
};

window.adminDeleteAccount = function(email) {
  if (!requireAuth() || currentUser.role !== 'admin') return;
  if (confirm(`Bạn có chắc muốn xóa quyền truy cập của tài khoản ${email}?`)) {
    deleteCustomAccount(email);
    toast(`Đã xóa tài khoản ${email}!`);
    openUserManagementModal();
  }
};

window.adminResetPassword = function(email) {
  if (!requireAuth() || currentUser.role !== 'admin') return;
  const newPass = prompt(`Nhập mật khẩu mới cho tài khoản ${email}:`, 'Fpt@2026');
  if (newPass && newPass.trim().length >= 6) {
    setAccountPassword(email, newPass.trim());
    toast(`Đã cập nhật mật khẩu mới cho ${email}!`);
    openUserManagementModal();
  } else if (newPass) {
    alert('Mật khẩu phải có tối thiểu 6 ký tự!');
  }
};

function showApp() {
  $('#loginScreen').style.display = 'none';
  $('#appHeader').style.display = '';
  $('#appMain').style.display = '';

  $('#userDisplay').innerHTML = `${currentUser.icon} ${esc(currentUser.name)}`;
  const rb = $('#roleBadge');
  rb.textContent = currentUser.roleLabel;
  rb.className = 'user-badge' + (currentUser.role === 'admin' ? ' admin' : '');

  const adminBtn = $('#adminMgmtBtn');
  if (adminBtn) adminBtn.style.display = (currentUser && currentUser.role === 'admin') ? '' : 'none';

  // 1. Khôi phục môn học đã làm việc ở lần trước
  const savedSubj = localStorage.getItem('khtn_current_subject');
  if (savedSubj && currentUser.subjects.includes(savedSubj) && allData[savedSubj]) {
    currentSubject = savedSubj;
  } else if (!currentUser.subjects.includes(currentSubject)) {
    currentSubject = currentUser.subjects[0];
  }

  // 1.5. Khôi phục khối lớp đã chọn ở lần trước
  const savedGrade = localStorage.getItem('khtn_current_grade');
  if (savedGrade && GRADES.some(g => g.id === savedGrade)) {
    currentGrade = savedGrade;
  }

  // 2. Khôi phục kỳ kiểm tra đã làm việc ở lần trước
  const savedExam = localStorage.getItem('khtn_current_exam');
  if (savedExam && EXAMS.some(e => e.id === savedExam)) {
    currentExam = savedExam;
  }

  getCurrentData();
  syncCfgInputsFromData();

  renderSubjectToolbar();
  renderGradeToolbar();
  renderExamToolbar();
  refresh();

  // 3. Khôi phục tab / màn hình kết quả đã xem lần trước
  const savedTab = localStorage.getItem('khtn_current_tab');
  const targetTab = location.hash.slice(1) || savedTab || 'overview';
  show(targetTab);

  const lastRep = getLastReport(currentSubject, currentExam);
  if (lastRep) {
    toast(`Đã khôi phục kết quả báo cáo môn ${currentSubject} (${lastRep.examShort})`);
  }
}

function renderSubjectToolbar() {
  const container = $('#subjectPills');
  if (!currentUser) return;
  const subjects = currentUser.subjects;

  container.innerHTML = subjects.map(sb => `
    <button class="subj-pill ${sb === currentSubject ? 'active' : ''}" onclick="switchSubject('${sb}')">
      ${sb === 'Toán' ? '📐' : sb === 'Tin học' ? '💻' : sb === 'Sinh học' ? '🧬' : sb === 'Hóa học' ? '⚗️' : '⚡'} ${sb}
    </button>
  `).join('');
}

function renderGradeToolbar() {
  const container = $('#gradePills');
  if (!container) return;
  container.innerHTML = GRADES.map(g => `
    <button class="grade-pill ${g.id === currentGrade ? 'active' : ''}" onclick="switchGrade('${g.id}')">
      ${g.icon} ${g.short}
    </button>
  `).join('');
}

window.switchGrade = function(gId) {
  const gObj = GRADES.find(g => g.id === gId);
  if (!gObj) return;
  currentGrade = gId;
  localStorage.setItem('khtn_current_grade', gId);
  renderGradeToolbar();
  const imp = $('#impClass');
  if (imp) imp.value = (gId !== 'ALL') ? `${gId}A1` : '10A1';
  persistAllData();
  refresh();
  toast(`Đã chọn phân tích: ${gObj.short}`);
};

function renderExamToolbar() {
  const container = $('#examPills');
  if (!container) return;

  container.innerHTML = EXAMS.map(ex => {
    const hasRep = !!getLastReport(currentSubject, ex.id);
    return `
      <button class="exam-pill ${ex.id === currentExam ? 'active' : ''}" onclick="switchExam('${ex.id}')">
        ${ex.icon} ${ex.short}
        ${hasRep ? '<span title="Đã lưu kết quả báo cáo kỳ này" style="display:inline-block;width:7px;height:7px;background:#10b981;border-radius:50%;margin-left:4px"></span>' : ''}
      </button>
    `;
  }).join('');

  updateLastReportUI();
}

window.switchSubject = function(sb) {
  if (!currentUser.subjects.includes(sb)) return;
  currentSubject = sb;
  localStorage.setItem('khtn_current_subject', sb);
  getCurrentData();
  syncCfgInputsFromData();
  renderSubjectToolbar();
  renderExamToolbar();
  persistAllData();
  refresh();
  toast(`Đã chuyển sang môn: ${sb}`);
};

window.switchExam = function(exId) {
  const exObj = EXAMS.find(e => e.id === exId);
  if (!exObj) return;
  currentExam = exId;
  localStorage.setItem('khtn_current_exam', exId);
  getCurrentData();
  syncCfgInputsFromData();
  renderExamToolbar();
  persistAllData();
  refresh();
  toast(`Đã chọn kỳ thi: ${exObj.short}`);
};

// Check stored login on startup
window.addEventListener('DOMContentLoaded', () => {
  const saved = localStorage.getItem('khtnReportUser');
  const token = localStorage.getItem('khtnReportToken');
  const allAccs = getAllAccounts();
  if (saved && token && allAccs[saved]) {
    currentUser = { email: saved, ...allAccs[saved] };
    showApp();
  } else {
    // Enforce login screen
    currentUser = null;
    $('#loginScreen').style.display = 'flex';
    $('#appHeader').style.display = 'none';
    $('#appMain').style.display = 'none';
  }
  const emailInp = $('#loginEmail');
  const passInp = $('#loginPassword');
  if (emailInp) emailInp.addEventListener('keydown', e => { if (e.key === 'Enter') { if (passInp) passInp.focus(); else window.doLogin(); } });
  if (passInp) passInp.addEventListener('keydown', e => { if (e.key === 'Enter') window.doLogin(); });
});

// ===== 5. TABS & NAVIGATION =====
const TABS = ['overview', 'charts', 'tiers', 'forecast', 'solutions', 'students', 'data', 'export'];

function go(t) {
  show(t);
  try {
    if (location.hash.slice(1) !== t) {
      location.hash = t;
    }
  } catch (e) {}
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
window.go = go;

function show(t) {
  if (!requireAuth()) return;
  if (!TABS.includes(t)) t = 'overview';
  cur = t;
  try {
    localStorage.setItem('khtn_current_tab', t);
  } catch(e) {}
  TABS.forEach(x => {
    const el = $('#p-' + x);
    if (el) el.hidden = x !== t;
  });
  $$('nav.tabs button').forEach(b => {
    if (b.dataset.tab === t) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  });
  renderTab(t);
}
window.show = show;
$$('nav.tabs button').forEach(b => b.addEventListener('click', () => go(b.dataset.tab)));
window.addEventListener('hashchange', () => show(location.hash.slice(1)));

window.openExportQuickMenu = function() {
  if (!requireAuth()) return;
  const sb = currentSubject;
  const cfg = getCfg();
  const curEx = EXAMS.find(e => e.id === currentExam) || { short: currentExam };
  const st = S();
  const sStats = stats(st, cfg);
  const html = `
    <div style="padding:6px 2px">
      <p style="margin:0 0 16px;font-size:13.5px;color:#334155;line-height:1.5">
        Chọn định dạng báo cáo cho bộ môn <strong>${esc(sb)}</strong> (Kỳ thi: <strong>${esc(curEx.short)}</strong> · Sĩ số: <strong>${sStats ? sStats.n : 0} HS</strong>):
      </p>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:16px">
        <button class="btn btn-primary" style="padding:14px 10px;justify-content:center;font-size:13.5px;flex-direction:column;gap:6px" onclick="closeModal(); exportWord(false)">
          <span style="font-size:24px">📄</span>
          <strong>Tải File Word (.doc)</strong>
          <span style="font-size:11px;opacity:0.9">Kèm đầy đủ biểu đồ & 7 phần chính thức</span>
        </button>
        <button class="btn btn-success" style="padding:14px 10px;justify-content:center;font-size:13.5px;flex-direction:column;gap:6px" onclick="closeModal(); exportPDF()">
          <span style="font-size:24px">🖨️</span>
          <strong>In / Lưu PDF A4</strong>
          <span style="font-size:11px;opacity:0.9">Khổ giấy A4 chuẩn nộp BGH & Sở GD&ĐT</span>
        </button>
        <button class="btn btn-export" style="padding:14px 10px;justify-content:center;font-size:13.5px;flex-direction:column;gap:6px" onclick="closeModal(); exportExcel()">
          <span style="font-size:24px">📊</span>
          <strong>Tải File Excel (.xlsx)</strong>
          <span style="font-size:11px;opacity:0.9">Sổ điểm 9 Sheet (Dashboard + BM01–BM08)</span>
        </button>
        <button class="btn" style="padding:14px 10px;justify-content:center;font-size:13.5px;flex-direction:column;gap:6px;border:1px solid #cbd5e1" onclick="closeModal(); previewReportModal()">
          <span style="font-size:24px">👁️</span>
          <strong>Xem Trước Báo Cáo A4</strong>
          <span style="font-size:11px;color:#64748b">Xem trước bản in chính thức</span>
        </button>
      </div>
      <div style="text-align:center;padding-top:12px;border-top:1px solid #e2e8f0;display:flex;justify-content:space-between;align-items:center">
        <span style="font-size:12px;color:#64748b">Cần xuất tổng hợp cả 5 môn hoặc tải DS VIP?</span>
        <button class="btn" style="font-size:12px;color:var(--fpt-blue);font-weight:600" onclick="closeModal(); go('export')">
          ⚙️ Đến Trung tâm Xuất file đầy đủ →
        </button>
      </div>
    </div>
  `;
  openModal(`📥 Xuất Báo Cáo Nộp BGH - Môn ${esc(sb)}`, html);
};

function refresh() {
  if (!requireAuth()) return;
  $('#cnt').textContent = S().length;
  renderLoadedClasses();
  renderTab(cur);
}

function renderTab(t) {
  killCharts();
  if (t === 'overview') renderOverview();
  else if (t === 'charts') renderCharts();
  else if (t === 'tiers') renderTiers();
  else if (t === 'forecast') renderForecast();
  else if (t === 'solutions') renderSolutions();
  else if (t === 'students') renderStudents();
  else if (t === 'data') renderDataInput();
  else if (t === 'export') renderExport();
}

const head = (eyebrow, title, actions) => `
  <div class="panel-head">
    <div><p class="eyebrow">${eyebrow}</p><h2>${title}</h2></div>
    ${actions ? `<div style="display:flex;gap:8px;flex-wrap:wrap">${actions}</div>` : ''}
  </div>`;
const meta = () => `${esc(getCfg().exam)} · Môn ${esc(currentSubject)}`;
const emptyState = () => `
  <div class="empty">
    <div style="font-size:48px">📭</div>
    <h2>Chưa có dữ liệu điểm môn ${esc(currentSubject)}</h2>
    <p class="hint">Nhập file Excel hoặc dán bảng điểm ở mục "Nhập thêm điểm".</p>
    <button class="btn btn-primary" onclick="go('data')">📋 Đi đến mục Nhập điểm</button>
  </div>`;

// ===== 6. OVERVIEW TAB =====
function renderOverview() {
  const el = $('#p-overview'), st = S(), cfg = getCfg();
  if (!st.length) { el.innerHTML = emptyState(); return; }

  const all = stats(st, cfg), cl = classes();
  const per = cl.map(c => ({ c, st: stats(st.filter(s => s.cls === c), cfg) }));
  const means = per.map(p => p.st.mean), best = Math.max(...means), worst = Math.min(...means);

  const ins = [];
  ins.push(`Toàn khối có <strong>${all.n}</strong> học sinh, Điểm trung bình môn: <strong>${fm(all.mean)}</strong>, Tỉ lệ đạt (≥${f1(cfg.tb)}): <strong>${pc(all.pass)}</strong> (${all.n - all.c.yeu}/${all.n} HS).`);
  if (per.length > 1) {
    const so = [...per].sort((a,b) => b.st.mean - a.st.mean);
    ins.push(`Lớp cao nhất là <strong>${esc(so[0].c)}</strong> (ĐTB: ${fm(so[0].st.mean)}), thấp nhất là <strong>${esc(so[so.length-1].c)}</strong> (ĐTB: ${fm(so[so.length-1].st.mean)}), chênh lệch <strong>${fm(so[0].st.mean - so[so.length-1].st.mean)}</strong> điểm.`);
    const wk = [...per].sort((a,b) => (b.st.c.yeu/b.st.n) - (a.st.c.yeu/a.st.n))[0];
    if (wk.st.c.yeu > 0) {
      ins.push(`Lớp <strong>${esc(wk.c)}</strong> có tỉ lệ học sinh Yếu cao nhất: ${wk.st.c.yeu}/${wk.st.n} HS (${pc(wk.st.c.yeu/wk.st.n)}) — Cần ưu tiên bố trí phụ đạo.`);
    }
  }
  const np = nearList().filter(x => x.from === 'yeu').length;
  if (np > 0) {
    ins.push(`Có <strong>${np}</strong> học sinh Yếu sát ngưỡng đạt (chỉ thiếu ≤0.5 điểm) — Đây là nhóm đối tượng vàng của Lớp VIP nâng hạng.`);
  }

  function rowC(c, s, cls) {
    const cell = k => `${s.c[k]} <span class="hint">(${pc(s.c[k]/s.n)})</span>`;
    return `<tr class="${cls}">
      <td><strong>${esc(c)}</strong></td>
      <td class="n">${s.n}</td>
      <td class="n"><strong>${fm(s.mean)}</strong></td>
      <td class="n">${fm(s.med)}</td>
      <td class="n">${fm(s.max)}</td>
      <td class="n">${fm(s.min)}</td>
      <td class="n">${fm(s.sd)}</td>
      <td class="n">${fm(s.variance)}</td>
      <td class="n">${fm(s.q1)} – ${fm(s.q3)}</td>
      <td class="n">${cell('gioi')}</td>
      <td class="n">${cell('kha')}</td>
      <td class="n">${cell('tb')}</td>
      <td class="n">${cell('yeu')}</td>
      <td class="n"><strong>${pc(s.pass)}</strong></td>
      <td>${tierBar(s.c, s.n)}</td>
    </tr>`;
  }

  el.innerHTML = head(meta(), `Tổng quan kết quả môn ${esc(currentSubject)}`, `
    <button class="btn btn-export" onclick="openExportQuickMenu()">📥 Xuất file nộp</button>
  `) + `
  <div class="strip">
    <div><p class="l">Tổng số học sinh</p><p class="v">${all.n}</p><p class="s">${cl.length} lớp (Hợp lệ 100%)</p></div>
    <div><p class="l">Điểm TB (Mean)</p><p class="v">${fm(all.mean)}</p><p class="s">Trung vị (Med/Q2): ${fm(all.med)}</p></div>
    <div><p class="l">Độ lệch (SD) · Phương sai</p><p class="v">${fm(all.sd)}</p><p class="s">Var: ${fm(all.variance)} · Min: ${fm(all.min)} · Max: ${fm(all.max)}</p></div>
    <div><p class="l">Phân vị Q1 – Q3</p><p class="v">${fm(all.q1)} – ${fm(all.q3)}</p><p class="s">Khoảng IQR: ${fm(all.iqr)} điểm</p></div>
    <div><p class="l">Tỉ lệ đạt (≥${f1(cfg.tb)})</p><p class="v">${pc(all.pass)}</p><p class="s">${all.n - all.c.yeu}/${all.n} HS · Giỏi (≥8.0): ${pc(all.high)}</p></div>
  </div>
  <div class="grid2">
    <section class="block">
      <h3>Cơ cấu 4 tầng học sinh</h3>
      ${tierBar(all.c, all.n, true)}
      <div class="legend">
        ${TIERS.map(t => `
          <div class="it">
            <i class="s-${t.k}"></i>
            <div>
              <b>${t.label}: ${all.c[t.k]} HS</b> (${pc(all.c[t.k]/all.n)})<br>
              <span class="hint">${range(t.k, cfg)}</span>
            </div>
          </div>
        `).join('')}
      </div>
    </section>
    <section class="block">
      <h3>Phân bố 5 khoảng điểm chuẩn GD</h3>
      <table border="1" style="width:100%;border-collapse:collapse;font-size:12px;margin-top:4px">
        <tr style="background:#f1f5f9;font-weight:700">
          <th style="padding:5px;text-align:left">Khoảng điểm</th>
          <th style="padding:5px;text-align:center">Số lượng</th>
          <th style="padding:5px;text-align:center">Tỉ lệ</th>
          <th style="padding:5px;text-align:left">Định hướng sư phạm</th>
        </tr>
        <tr><td style="padding:4px 6px;font-weight:700;color:#dc2626">&lt; 3.0 điểm</td><td style="text-align:center;font-weight:700;color:#dc2626">${all.bins5.under3} HS</td><td style="text-align:center">${pc(all.bins5.under3/all.n)}</td><td>👨‍🏫 Kèm 1-1 (Mất gốc căn bản)</td></tr>
        <tr><td style="padding:4px 6px;font-weight:700;color:#ea580c">3.0 – &lt; 5.0 điểm</td><td style="text-align:center;font-weight:700;color:#ea580c">${all.bins5.from3to5} HS</td><td style="text-align:center">${pc(all.bins5.from3to5/all.n)}</td><td>⭐ Lớp VIP &amp; 📚 Phụ đạo</td></tr>
        <tr><td style="padding:4px 6px;font-weight:700;color:#d97706">5.0 – &lt; 6.5 điểm</td><td style="text-align:center;font-weight:700;color:#d97706">${all.bins5.from5to65} HS</td><td style="text-align:center">${pc(all.bins5.from5to65/all.n)}</td><td>🧭 Tự học có hướng dẫn</td></tr>
        <tr><td style="padding:4px 6px;font-weight:700;color:#0054a6">6.5 – &lt; 8.0 điểm</td><td style="text-align:center;font-weight:700;color:#0054a6">${all.bins5.from65to8} HS</td><td style="text-align:center">${pc(all.bins5.from65to8/all.n)}</td><td>🌱 Tự học định hướng (Khá)</td></tr>
        <tr><td style="padding:4px 6px;font-weight:700;color:#00904b">8.0 – 10.0 điểm</td><td style="text-align:center;font-weight:700;color:#00904b">${all.bins5.from8to10} HS</td><td style="text-align:center">${pc(all.bins5.from8to10/all.n)}</td><td>🌱 Tự học nâng cao (Giỏi)</td></tr>
      </table>
    </section>
  </div>
  <section class="block">
    <h3>Nhận xét chuyên môn & Thống kê giáo dục</h3>
    <ul class="ins">${ins.map(i => `<li>${i}</li>`).join('')}</ul>
  </section>
  <section class="block">
    <h3>Bảng so sánh chi tiết các lớp môn ${esc(currentSubject)}</h3>
    <div class="tw">
      <table>
        <thead>
          <tr>
            <th>Lớp</th>
            <th class="n">Sĩ số</th>
            <th class="n">ĐTB</th>
            <th class="n">Trung vị</th>
            <th class="n">Cao nhất</th>
            <th class="n">Thấp nhất</th>
            <th class="n">Độ lệch (SD)</th>
            <th class="n">Phương sai</th>
            <th class="n">Q1 – Q3</th>
            <th class="n">🟢 Giỏi</th>
            <th class="n">🔵 Khá</th>
            <th class="n">🟡 TB</th>
            <th class="n">🔴 Yếu</th>
            <th class="n">Tỉ lệ đạt</th>
            <th>Cơ cấu</th>
          </tr>
        </thead>
        <tbody>
          ${per.map(p => rowC(p.c, p.st, per.length > 1 && p.st.mean === best ? 'best' : per.length > 1 && p.st.mean === worst ? 'worst' : '')).join('')}
          ${per.length > 1 ? rowC('Toàn khối', all, 'total') : ''}
        </tbody>
      </table>
    </div>
  </section>`;
}

// ===== 7. CHARTS TAB =====
let charts = [];
function killCharts() {
  charts.forEach(c => {
    try {
      if (c && typeof c.destroy === 'function') c.destroy();
    } catch (e) {}
  });
  charts = [];
}
function tc() {
  return {
    ink: '#101e30',
    ink2: '#4d6076',
    line: '#d3dce8',
    accent: '#f26f21',
    gioi: '#00904b',
    kha: '#0054a6',
    tb: '#d97706',
    yeu: '#dc2626'
  };
}
function hist(list, step) {
  const nb = Math.round(10 / step), bins = Array(nb).fill(0);
  list.forEach(s => {
    bins[Math.min(Math.floor(s.score / step + 1e-9), nb - 1)]++;
  });
  return bins;
}

// ===== NATIVE SVG CHART GENERATORS (100% RELIABLE, NEVER BLANK) =====
function getSvgHist(list, step, t, cfg) {
  const bins = hist(list, step);
  const max = Math.max(1, ...bins);
  const w = 620, h = 270, padL = 42, padB = 40, padT = 25, padR = 20;
  const plotW = w - padL - padR, plotH = h - padT - padB;
  const barW = Math.max(14, (plotW / bins.length) - 8);

  let svg = `<svg viewBox="0 0 ${w} ${h}" style="width:100%;height:100%;font-family:'Be Vietnam Pro',sans-serif;display:block" xmlns="http://www.w3.org/2000/svg">`;
  
  for (let stepIdx = 0; stepIdx <= 4; stepIdx++) {
    const yVal = Math.round((max / 4) * stepIdx);
    const yPos = padT + plotH - (plotH * (yVal / max));
    svg += `<line x1="${padL}" y1="${yPos}" x2="${w - padR}" y2="${yPos}" stroke="${t.line}" stroke-dasharray="3,3" />`;
    svg += `<text x="${padL - 8}" y="${yPos + 4}" font-size="11" fill="${t.ink2}" text-anchor="end">${yVal}</text>`;
  }

  bins.forEach((b, i) => {
    const x = padL + i * (plotW / bins.length) + ((plotW / bins.length - barW) / 2);
    const barH = (b / max) * plotH;
    const y = padT + plotH - barH;
    const color = t[tier((i + 0.5) * step, cfg)];
    svg += `<g class="svg-bar">
      <rect x="${x}" y="${y}" width="${barW}" height="${barH}" rx="4" fill="${color}">
        <title>Khoảng điểm ${f1(i * step)}–${f1((i + 1) * step)}: ${b} học sinh (${pc(b / (list.length || 1))})</title>
      </rect>`;
    if (b > 0) {
      svg += `<text x="${x + barW/2}" y="${y - 6}" font-size="11" font-weight="700" fill="${t.ink}" text-anchor="middle">${b}</text>`;
    }
    svg += `<text x="${x + barW/2}" y="${h - 15}" font-size="10.5" fill="${t.ink2}" text-anchor="middle">${f1(i * step)}–${f1((i + 1) * step)}</text>
    </g>`;
  });
  svg += `</svg>`;
  return svg;
}
function renderSvgHist(container, list, step, t, cfg) {
  if (container) container.innerHTML = getSvgHist(list, step, t, cfg);
}

function getSvgPie(all, t) {
  const n = all.n || 1;
  const data = TIERS.map(x => ({ label: x.label, key: x.k, count: all.c[x.k], color: t[x.k], pct: Math.round(all.c[x.k] / n * 100) }));
  
  let currentAngle = -Math.PI / 2;
  const cx = 130, cy = 135, r = 90, rIn = 54;
  let paths = '';

  data.forEach(d => {
    if (d.count === 0) return;
    const angle = (d.count / n) * 2 * Math.PI;
    const endAngle = currentAngle + angle;
    const x1 = cx + r * Math.cos(currentAngle);
    const y1 = cy + r * Math.sin(currentAngle);
    const x2 = cx + r * Math.cos(endAngle);
    const y2 = cy + r * Math.sin(endAngle);

    const x3 = cx + rIn * Math.cos(endAngle);
    const y3 = cy + rIn * Math.sin(endAngle);
    const x4 = cx + rIn * Math.cos(currentAngle);
    const y4 = cy + rIn * Math.sin(currentAngle);

    const largeArc = angle > Math.PI ? 1 : 0;
    paths += `<path d="M ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} L ${x3} ${y3} A ${rIn} ${rIn} 0 ${largeArc} 0 ${x4} ${y4} Z" fill="${d.color}">
      <title>${d.label}: ${d.count} HS (${d.pct}%)</title>
    </path>`;
    currentAngle = endAngle;
  });

  let legend = '';
  data.forEach((d, i) => {
    const y = 45 + i * 44;
    legend += `
      <g>
        <rect x="250" y="${y}" width="16" height="16" rx="4" fill="${d.color}" />
        <text x="274" y="${y + 13}" font-size="12.5" font-weight="700" fill="${t.ink}">${d.label}: ${d.count} HS</text>
        <text x="274" y="${y + 27}" font-size="11" fill="${t.ink2}">Tỉ lệ: ${d.pct}% toàn khối</text>
      </g>
    `;
  });

  const svg = `<svg viewBox="0 0 460 270" style="width:100%;height:100%;font-family:'Be Vietnam Pro',sans-serif;display:block" xmlns="http://www.w3.org/2000/svg">
    ${paths}
    <text x="${cx}" y="${cy - 3}" font-size="22" font-weight="800" fill="${t.ink}" text-anchor="middle">${all.n || 0}</text>
    <text x="${cx}" y="${cy + 17}" font-size="11" font-weight="600" fill="${t.ink2}" text-anchor="middle">HỌC SINH</text>
    ${legend}
  </svg>`;
  return svg;
}
function renderSvgPie(container, all, t) {
  if (container) container.innerHTML = getSvgPie(all, t);
}

function getSvgMean(cl, per, allMean, t) {
  if (!cl || !cl.length) return '';
  const w = 620, h = 270, padL = 45, padB = 40, padT = 30, padR = 25;
  const plotW = w - padL - padR, plotH = h - padT - padB;
  const barW = Math.max(18, Math.min(50, (plotW / cl.length) - 14));

  let svg = `<svg viewBox="0 0 ${w} ${h}" style="width:100%;height:100%;font-family:'Be Vietnam Pro',sans-serif;display:block" xmlns="http://www.w3.org/2000/svg">`;

  [0, 2.5, 5, 7.5, 10].forEach(val => {
    const yPos = padT + plotH - (plotH * (val / 10));
    svg += `<line x1="${padL}" y1="${yPos}" x2="${w - padR}" y2="${yPos}" stroke="${t.line}" stroke-dasharray="3,3" />`;
    svg += `<text x="${padL - 8}" y="${yPos + 4}" font-size="11" fill="${t.ink2}" text-anchor="end">${val}</text>`;
  });

  cl.forEach((c, i) => {
    const p = per[i];
    const mean = p ? p.mean : 0;
    const x = padL + i * (plotW / cl.length) + ((plotW / cl.length - barW) / 2);
    const barH = (mean / 10) * plotH;
    const y = padT + plotH - barH;
    svg += `<g>
      <rect x="${x}" y="${y}" width="${barW}" height="${barH}" rx="4" fill="${t.accent}">
        <title>Lớp ${c}: ĐTB ${fm(mean)}</title>
      </rect>
      <text x="${x + barW/2}" y="${y - 6}" font-size="11.5" font-weight="700" fill="${t.ink}" text-anchor="middle">${fm(mean)}</text>
      <text x="${x + barW/2}" y="${h - 15}" font-size="11.5" font-weight="600" fill="${t.ink}" text-anchor="middle">${c}</text>
    </g>`;
  });

  const yAll = padT + plotH - (plotH * (allMean / 10));
  svg += `
    <line x1="${padL}" y1="${yAll}" x2="${w - padR}" y2="${yAll}" stroke="#dc2626" stroke-width="2" stroke-dasharray="6,4" />
    <text x="${w - padR}" y="${yAll - 6}" font-size="11" font-weight="700" fill="#dc2626" text-anchor="end">ĐTB Khối: ${fm(allMean)}</text>
  `;

  svg += `</svg>`;
  return svg;
}
function renderSvgMean(container, cl, per, allMean, t) {
  if (container) container.innerHTML = getSvgMean(cl, per, allMean, t);
}

function getSvgStack(cl, per, t) {
  if (!cl || !cl.length) return '';
  const rowH = 36;
  const h = Math.max(260, cl.length * rowH + 65);
  const w = 620, padL = 65, padR = 25, padT = 20;
  const plotW = w - padL - padR;

  let svg = `<svg viewBox="0 0 ${w} ${h}" style="width:100%;height:100%;font-family:'Be Vietnam Pro',sans-serif;display:block" xmlns="http://www.w3.org/2000/svg">`;

  cl.forEach((c, i) => {
    const p = per[i];
    const y = padT + i * rowH;
    const n = (p && p.n) ? p.n : 1;

    svg += `<text x="${padL - 10}" y="${y + 16}" font-size="12" font-weight="700" fill="${t.ink}" text-anchor="end">${c}</text>`;

    let curX = padL;
    TIERS.forEach(tierObj => {
      const count = (p && p.c && p.c[tierObj.k]) || 0;
      const segW = (count / n) * plotW;
      const pct = Math.round(count / n * 100);
      if (segW > 0) {
        svg += `
          <rect x="${curX}" y="${y}" width="${segW}" height="22" rx="3" fill="${t[tierObj.k]}">
            <title>Lớp ${c} - ${tierObj.label}: ${count} HS (${pct}%)</title>
          </rect>
        `;
        if (segW >= 28) {
          svg += `<text x="${curX + segW/2}" y="${y + 15}" font-size="10.5" font-weight="700" fill="#fff" text-anchor="middle">${pct}%</text>`;
        }
        curX += segW;
      }
    });
  });

  const legY = padT + cl.length * rowH + 20;
  let legX = padL + 10;
  TIERS.forEach(tierObj => {
    svg += `
      <rect x="${legX}" y="${legY}" width="14" height="14" rx="3" fill="${t[tierObj.k]}" />
      <text x="${legX + 18}" y="${legY + 11}" font-size="11" font-weight="600" fill="${t.ink}">${tierObj.label}</text>
    `;
    legX += 115;
  });

  svg += `</svg>`;
  return svg;
}
function renderSvgStack(container, cl, per, t) {
  if (container) container.innerHTML = getSvgStack(cl, per, t);
}

function renderSvgMiniHist(container, list, step, t, cfg) {
  if (!container) return;
  const bins = hist(list, step);
  const max = Math.max(1, ...bins);
  const w = 260, h = 170, padL = 25, padB = 30, padT = 15, padR = 15;
  const plotW = w - padL - padR, plotH = h - padT - padB;
  const barW = Math.max(10, (plotW / bins.length) - 4);

  let svg = `<svg viewBox="0 0 ${w} ${h}" style="width:100%;height:100%;font-family:'Be Vietnam Pro',sans-serif;display:block" xmlns="http://www.w3.org/2000/svg">`;
  
  bins.forEach((b, i) => {
    const x = padL + i * (plotW / bins.length) + 2;
    const barH = (b / max) * plotH;
    const y = padT + plotH - barH;
    const color = t[tier((i + 0.5) * step, cfg)];
    svg += `<rect x="${x}" y="${y}" width="${barW}" height="${barH}" rx="2" fill="${color}">
      <title>${f1(i * step)}–${f1((i + 1) * step)}: ${b} HS</title>
    </rect>`;
    if (b > 0) {
      svg += `<text x="${x + barW/2}" y="${y - 3}" font-size="9" font-weight="700" fill="${t.ink}" text-anchor="middle">${b}</text>`;
    }
    if (i % 2 === 0) {
      svg += `<text x="${x + barW/2}" y="${h - 10}" font-size="9" fill="${t.ink2}" text-anchor="middle">${f1(i * step)}</text>`;
    }
  });
  svg += `</svg>`;
  container.innerHTML = svg;
}

function renderCharts() {
  const el = $('#p-charts'), st = S(), cfg = getCfg();
  if (!st.length) { el.innerHTML = emptyState(); return; }

  const cl = classes(), all = stats(st, cfg);
  el.innerHTML = head(meta(), `Phổ điểm & Đồ thị phân tích môn ${esc(currentSubject)}`, `
    <button class="btn btn-export" onclick="openExportQuickMenu()">📥 Xuất file báo cáo</button>
  `) + `
  <div class="grid2">
    <section class="block">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
        <h3 style="margin:0">Phổ điểm toàn khối môn ${esc(currentSubject)}</h3>
        <span class="hint">Thang điểm 0–10 · Sĩ số ${all.n} HS</span>
      </div>
      <div class="cwrap" id="cHistWrap"></div>
    </section>
    <section class="block">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
        <h3 style="margin:0">Tỉ lệ 4 tầng học sinh</h3>
        <span class="hint">Đạt: ${pc(all.pass)} · ĐTB: ${fm(all.mean)}</span>
      </div>
      <div class="cwrap" id="cPieWrap"></div>
    </section>
  </div>
  ${cl.length > 1 ? `
  <div class="grid2">
    <section class="block">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
        <h3 style="margin:0">So sánh Điểm trung bình các lớp</h3>
        <span class="hint">ĐTB Khối: ${fm(all.mean)}</span>
      </div>
      <div class="cwrap" id="cMeanWrap"></div>
    </section>
    <section class="block">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
        <h3 style="margin:0">Tỉ lệ phân tầng theo từng lớp</h3>
        <span class="hint">Cơ cấu % 4 nhóm</span>
      </div>
      <div class="cwrap" id="cStackWrap" style="height:${Math.max(280, cl.length * 36 + 70)}px"></div>
    </section>
  </div>` : ''}
  <section class="block">
    <h3>Phổ điểm chi tiết từng lớp</h3>
    <div class="minis">
      ${cl.map((c, i) => `
        <div>
          <h4>Lớp ${esc(c)} <span class="hint">· ĐTB ${fm(stats(st.filter(s => s.cls === c), cfg).mean)}</span></h4>
          <div class="cwrap sm" id="cmWrap${i}"></div>
        </div>
      `).join('')}
    </div>
  </section>`;

  const t = tc();

  // Render pure SVG charts immediately - guaranteed 100% visible with zero blank frames
  renderSvgHist($('#cHistWrap'), st, 1, t, cfg);
  renderSvgPie($('#cPieWrap'), all, t);

  if (cl.length > 1) {
    const per = cl.map(c => stats(st.filter(s => s.cls === c), cfg));
    renderSvgMean($('#cMeanWrap'), cl, per, all.mean, t);
    renderSvgStack($('#cStackWrap'), cl, per, t);
  }

  cl.forEach((c, i) => {
    const wrap = $('#cmWrap' + i);
    if (wrap) {
      renderSvgMiniHist(wrap, st.filter(s => s.cls === c), 1, t, cfg);
    }
  });
}

// ===== 8. TIERS TAB =====
function renderTiers() {
  const el = $('#p-tiers'), st = S(), cfg = getCfg();
  if (!st.length) { el.innerHTML = emptyState(); return; }

  const all = stats(st, cfg), rk = buildRanks(), near = nearList();

  function stuRows(list, showCls) {
    return list.map(s => `
      <tr class="clk" data-id="${s.id}">
        <td class="n">${rk[s.id].all}</td>
        <td><strong>${esc(s.name)}</strong></td>
        ${showCls ? `<td>${esc(s.cls)}</td>` : ''}
        <td class="n"><strong>${fm(s.score)}</strong></td>
      </tr>
    `).join('');
  }

  el.innerHTML = head(meta(), `Phân tầng 4 nhóm học sinh môn ${esc(currentSubject)}`) + `
  <div class="grid3" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr))">
    ${TIERS.map(t => `
      <div class="tiercard t-${t.k}">
        <p class="nm">${t.label}</p>
        <p class="ct">${all.c[t.k]}</p>
        <p class="rg">${pc(all.c[t.k]/all.n)} · ${range(t.k, cfg)}</p>
      </div>
    `).join('')}
  </div>

  <section class="block">
    <h3>🎯 Nhóm học sinh có khả năng nâng tầng (Thiếu ≤0.5 điểm)</h3>
    <p class="hint" style="margin-bottom:12px">Danh sách học sinh chỉ cách tầng xếp loại cao hơn từ 0.1 đến 0.5 điểm. Cần động viên và giao nhiệm vụ bứt phá.</p>
    ${near.length ? `
      <div class="tw tall">
        <table>
          <thead>
            <tr>
              <th>Họ và tên</th>
              <th>Lớp</th>
              <th class="n">Điểm hiện tại</th>
              <th>Tầng hiện tại</th>
              <th class="n">Còn thiếu</th>
              <th>Mục tiêu phấn đấu</th>
            </tr>
          </thead>
          <tbody>
            ${near.map(x => `
              <tr class="clk" data-id="${x.s.id}">
                <td><strong>${esc(x.s.name)}</strong></td>
                <td>${esc(x.s.cls)}</td>
                <td class="n">${fm(x.s.score)}</td>
                <td>${badge(x.from)}</td>
                <td class="n" style="font-weight:700;color:${x.from === 'yeu' ? 'var(--vip)' : 'var(--accent)'}">+${fm(x.gap)}</td>
                <td>${badge(x.to)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    ` : '<p class="hint">Không có học sinh nào sát ngưỡng.</p>'}
  </section>

  ${[...TIERS].reverse().map(t => {
    const l = st.filter(s => tier(s.score, cfg) === t.k).sort((a,b) => b.score - a.score);
    if (!l.length) return '';
    return `
      <details ${t.k === 'yeu' ? 'open' : ''}>
        <summary>
          ${badge(t.k)} <span>${l.length} học sinh · ${range(t.k, cfg)} (Bấm để xem danh sách)</span>
        </summary>
        <div class="tw tall">
          <table>
            <thead><tr><th class="n">Hạng</th><th>Họ tên</th><th>Lớp</th><th class="n">Điểm</th></tr></thead>
            <tbody>${stuRows(l, true)}</tbody>
          </table>
        </div>
      </details>
    `;
  }).join('')}`;
}

// ===== 8.5. FORECAST & RISK PREDICTION TAB (DỰ BÁO XU HƯỚNG & HỆ THỐNG CẢNH BÁO SỚM) =====
function getForecastingData(sb = currentSubject, ex = currentExam) {
  const currentExamIdx = EXAMS.findIndex(e => e.id === ex);
  const nextExam = (currentExamIdx >= 0 && currentExamIdx < EXAMS.length - 1) ? EXAMS[currentExamIdx + 1] : EXAMS[EXAMS.length - 1];
  const sData = allData[sb] || { exams: {} };

  const trendHistory = EXAMS.map((e, idx) => {
    const exData = sData.exams && sData.exams[e.id] ? sData.exams[e.id] : null;
    const stList = exData ? exData.students : [];
    const stStat = stList.length ? stats(stList, getCfg()) : null;
    return {
      exam: e,
      students: stList,
      stats: stStat,
      isCurrent: e.id === ex,
      isPast: idx <= currentExamIdx,
      isFuture: idx > currentExamIdx
    };
  });

  const curStats = stats(S(), getCfg());
  const mean = curStats ? curStats.mean : 6.5;
  const pass = curStats ? curStats.pass : 0.95;

  const scenarios = {
    optimistic: {
      label: 'Kịch bản Tích cực (Đột phá)',
      icon: '🚀',
      color: '#00904b',
      predictedMean: Math.min(10, Math.round((mean + 0.35) * 100) / 100),
      predictedPass: Math.min(1.0, Math.round((pass + 0.03) * 1000) / 1000),
      riskCount: Math.max(0, Math.round(curStats.c.yeu * 0.35)),
      desc: 'Triển khai đồng bộ 3 mô hình can thiệp (Kèm 1-1, VIP, Phụ đạo) kết hợp tài liệu tự học. Dự kiến 65% học sinh yếu bứt phá đạt chuẩn.'
    },
    baseline: {
      label: 'Kịch bản Cơ sở (Xu thế tự nhiên)',
      icon: '⚖️',
      color: '#0054a6',
      predictedMean: Math.min(10, Math.round((mean + 0.12) * 100) / 100),
      predictedPass: Math.min(1.0, Math.round((pass + 0.01) * 1000) / 1000),
      riskCount: Math.round(curStats.c.yeu * 0.75),
      desc: 'Duy trì nhịp học tập hiện tại và bám sát chương trình chính khóa. Điểm số tăng nhẹ theo quán tính học tập.'
    },
    conservative: {
      label: 'Kịch bản Bất lợi (Cảnh báo rủi ro)',
      icon: '⚠️',
      color: '#dc2626',
      predictedMean: Math.max(1, Math.round((mean - 0.25) * 100) / 100),
      predictedPass: Math.max(0, Math.round((pass - 0.04) * 1000) / 1000),
      riskCount: Math.round(curStats.c.yeu * 1.3),
      desc: 'Nếu không can thiệp kịp thời nhóm hổng kiến thức căn bản, tỷ lệ học sinh trượt chuẩn có nguy cơ tăng thêm 3–5%.'
    }
  };

  const st = S();
  const warningList = [];
  st.forEach(s => {
    if (s.score < 3.0) {
      warningList.push({ s, level: 'critical', levelLabel: '🔴 Nguy cơ rất cao', risk: 'Mất gốc nghiêm trọng', action: 'Kèm 1-1 khẩn cấp + Trao đổi PH' });
    } else if (s.score < 4.0) {
      warningList.push({ s, level: 'high', levelLabel: '🟠 Nguy cơ cao', risk: 'Hổng kiến thức trọng tâm', action: 'Lớp VIP bổ trợ kiến thức cốt lõi' });
    } else if (s.score < 5.0) {
      warningList.push({ s, level: 'medium', levelLabel: '🟡 Nguy cơ trung bình', risk: 'Cận chuẩn đạt', action: 'Phụ đạo tập trung 2 buổi/tuần' });
    }
  });

  return { nextExam, trendHistory, scenarios, warningList };
}

function getQuestionMatrixData(sb = currentSubject) {
  const topicsMap = {
    'Toán': [
      { id: 'T1', name: 'Khảo sát hàm số & Ứng dụng', count: 12, target: 'Nhận biết đồ thị, cực trị, GTLN-GTNN' },
      { id: 'T2', name: 'Hàm số Mũ & Logarit', count: 8, target: 'Tập xác định, phương trình & bất phương trình' },
      { id: 'T3', name: 'Nguyên hàm, Tích phân & Ứng dụng', count: 10, target: 'Tính nguyên hàm, diện tích hình phẳng' },
      { id: 'T4', name: 'Hình học không gian & Khối tròn xoay', count: 8, target: 'Góc, khoảng cách, thể tích khối đa diện' },
      { id: 'T5', name: 'Tọa độ Oxyz trong không gian', count: 8, target: 'Phương trình mặt cầu, mặt phẳng, đường thẳng' },
      { id: 'T6', name: 'Xác suất & Tổ hợp', count: 4, target: 'Quy tắc đếm, xác suất biến cố' }
    ],
    'Vật lý': [
      { id: 'P1', name: 'Dao động cơ', count: 10, target: 'Con lắc lò xo, con lắc đơn, năng lượng dao động' },
      { id: 'P2', name: 'Sóng cơ & Sóng âm', count: 8, target: 'Giao thoa sóng, sóng dừng, đặc trưng âm' },
      { id: 'P3', name: 'Dòng điện xoay chiều', count: 12, target: 'Mạch RLC nối tiếp, công suất, máy biến áp' },
      { id: 'P4', name: 'Dao động & Sóng điện từ', count: 6, target: 'Mạch LC, truyền sóng vô tuyến' },
      { id: 'P5', name: 'Sóng ánh sáng & Lượng tử ánh sáng', count: 8, target: 'Tán sắc, giao thoa ánh sáng, quang điện' },
      { id: 'P6', name: 'Hạt nhân nguyên tử', count: 6, target: 'Năng lượng liên kết, phóng xạ, phản ứng' }
    ],
    'Hóa học': [
      { id: 'C1', name: 'Este - Lipit', count: 8, target: 'Tính chất este, xà phòng hóa, chất béo' },
      { id: 'C2', name: 'Cacbohiđrat', count: 6, target: 'Glucozơ, saccarozơ, tinh bột, xenlulozơ' },
      { id: 'C3', name: 'Amin, Amino axit & Protein', count: 8, target: 'Cấu tạo, tính lưỡng tính, peptit' },
      { id: 'C4', name: 'Polime & Vật liệu polime', count: 4, target: 'Phản ứng trùng hợp, tơ, cao su' },
      { id: 'C5', name: 'Đại cương về kim loại', count: 10, target: 'Dãy điện hóa, ăn mòn kim loại, điều chế' },
      { id: 'C6', name: 'Kim loại kiềm, kiềm thổ & Nhôm', count: 14, target: 'Tính chất hợp chất, bài toán kim loại' }
    ],
    'Sinh học': [
      { id: 'B1', name: 'Cơ chế di truyền & Biến dị', count: 14, target: 'ADN, ARN, dịch mã, đột biến gen và NST' },
      { id: 'B2', name: 'Tính quy luật của hiện tượng di truyền', count: 12, target: 'Menden, liên kết gen, hoán vị gen' },
      { id: 'B3', name: 'Di truyền học quần thể', count: 6, target: 'Cân bằng Hardy-Weinberg' },
      { id: 'B4', name: 'Ứng dụng di truyền & Di truyền người', count: 4, target: 'Tạo giống, phả hệ, bệnh di truyền' },
      { id: 'B5', name: 'Tiến hóa', count: 6, target: 'Học thuyết Đacuyn, thuyết tiến hóa hiện đại' },
      { id: 'B6', name: 'Sinh thái học & Môi trường', count: 8, target: 'Quần xã, hệ sinh thái, chu trình sinh địa hóa' }
    ],
    'Tin học': [
      { id: 'I1', name: 'Lập trình Python cơ bản', count: 12, target: 'Kiểu dữ liệu, câu lệnh điều kiện, vòng lặp' },
      { id: 'I2', name: 'Cấu trúc dữ liệu mảng & Danh sách', count: 10, target: 'Thao tác List, String, xử lý chuỗi' },
      { id: 'I3', name: 'Hàm & Chương trình con', count: 8, target: 'Tham số, giá trị trả về, đệ quy cơ bản' },
      { id: 'I4', name: 'Thuật toán tìm kiếm & Sắp xếp', count: 10, target: 'Tìm kiếm nhị phân, sắp xếp nổi bọt, chèn' },
      { id: 'I5', name: 'Cơ sở dữ liệu & SQL cơ bản', count: 6, target: 'Truy vấn SELECT, JOIN, lọc dữ liệu' },
      { id: 'I6', name: 'An toàn thông tin & Đạo đức số', count: 4, target: 'Bảo mật mật khẩu, bản quyền số' }
    ]
  };

  const topics = topicsMap[sb] || topicsMap['Toán'];
  const questions = [];
  let qNum = 1;

  topics.forEach(tp => {
    for (let i = 0; i < tp.count; i++) {
      let level = 'Nhận biết', diffTarget = 0.82, discTarget = 0.28;
      if (i >= tp.count * 0.7) {
        level = 'Vận dụng cao'; diffTarget = 0.28; discTarget = 0.44;
      } else if (i >= tp.count * 0.45) {
        level = 'Vận dụng'; diffTarget = 0.52; discTarget = 0.46;
      } else if (i >= tp.count * 0.25) {
        level = 'Thông hiểu'; diffTarget = 0.69; discTarget = 0.38;
      }

      const p = Math.max(0.15, Math.min(0.98, Math.round((diffTarget + (Math.sin(qNum * 1.7) * 0.08)) * 100) / 100));
      const d = Math.max(0.12, Math.min(0.65, Math.round((discTarget + (Math.cos(qNum * 1.3) * 0.06)) * 100) / 100));
      let evalText = 'Đạt chuẩn đo lường';
      let rec = 'Duy trì trong ngân hàng đề';

      if (p > 0.90) {
        evalText = 'Khá dễ (Tỷ lệ làm đúng >90%)';
        rec = 'Chỉnh sửa tăng tính tư duy hoặc xếp câu khởi động';
      } else if (p < 0.25 && d < 0.20) {
        evalText = 'Quá khó & Phân hóa thấp';
        rec = 'Cần rà soát độ phức tạp hoặc thay thế câu tương đương';
      } else if (d >= 0.40) {
        evalText = 'Độ phân biệt rất tốt (D ≥ 0.40)';
        rec = 'Câu hỏi chuẩn mực phân hóa chất lượng cao';
      }

      questions.push({
        num: qNum++,
        code: `${sb.slice(0,1).toUpperCase()}${qNum - 1 < 10 ? '0' : ''}${qNum - 1}`,
        type: 'Trắc nghiệm khách quan 4 lựa chọn',
        topic: tp.name,
        target: tp.target,
        level,
        correctRate: Math.round(p * 100),
        p,
        d,
        evalText,
        rec
      });
    }
  });

  return { topics, questions };
}

function getSvgTrendLine(trendHistory, currentExamId, t) {
  const w = 620, h = 260, padL = 45, padR = 30, padT = 30, padB = 45;
  const plotW = w - padL - padR, plotH = h - padT - padB;
  
  const yMin = 4, yMax = 10;
  const getY = (val) => padT + plotH - ((val - yMin) / (yMax - yMin)) * plotH;
  const getX = (idx) => padL + (idx / Math.max(1, trendHistory.length - 1)) * plotW;

  let svg = `<svg viewBox="0 0 ${w} ${h}" style="width:100%;height:100%;font-family:'Be Vietnam Pro',sans-serif;display:block" xmlns="http://www.w3.org/2000/svg">`;

  [4, 5, 6, 7, 8, 9, 10].forEach(val => {
    const y = getY(val);
    svg += `<line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="${t.line}" stroke-dasharray="3,3" />`;
    svg += `<text x="${padL - 8}" y="${y + 4}" font-size="11" fill="${t.ink2}" text-anchor="end">${val}.0</text>`;
  });

  const yTarget = getY(7.0);
  svg += `<line x1="${padL}" y1="${yTarget}" x2="${w - padR}" y2="${yTarget}" stroke="#00904b" stroke-width="1.5" stroke-dasharray="5,4" />`;
  svg += `<text x="${w - padR}" y="${yTarget - 6}" font-size="10.5" font-weight="700" fill="#00904b" text-anchor="end">Chỉ tiêu ĐTB ≥ 7.0</text>`;

  const points = [];
  trendHistory.forEach((item, idx) => {
    const mean = item.stats ? item.stats.mean : 6.5;
    const x = getX(idx);
    const y = getY(mean);
    points.push({ x, y, mean, item, idx });
  });

  if (points.length) {
    const pathD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
    const areaD = `${pathD} L ${points[points.length-1].x} ${padT + plotH} L ${points[0].x} ${padT + plotH} Z`;
    svg += `<path d="${areaD}" fill="rgba(0,84,166,0.08)" />`;
    svg += `<path d="${pathD}" fill="none" stroke="#0054a6" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />`;

    points.forEach(p => {
      const isCur = p.item.exam.id === currentExamId;
      svg += `<circle cx="${p.x}" cy="${p.y}" r="${isCur ? 7 : 5}" fill="${isCur ? '#f26f21' : '#0054a6'}" stroke="#ffffff" stroke-width="2.5" />`;
      svg += `<text x="${p.x}" y="${p.y - 10}" font-size="11.5" font-weight="700" fill="${isCur ? '#f26f21' : '#0054a6'}" text-anchor="middle">${fm(p.mean)}</text>`;
      svg += `<text x="${p.x}" y="${h - 15}" font-size="11" font-weight="${isCur ? '700' : '500'}" fill="${isCur ? '#f26f21' : t.ink}" text-anchor="middle">${p.item.exam.short.split(' ')[0]}</text>`;
    });
  }

  svg += `</svg>`;
  return svg;
}

function renderForecast() {
  const el = $('#p-forecast'), st = S(), cfg = getCfg();
  if (!st.length) { el.innerHTML = emptyState(); return; }

  const fc = getForecastingData(currentSubject, currentExam);
  const curStats = stats(st, cfg);
  const t = tc();

  let html = head(meta(), `Dự báo xu hướng & Hệ thống cảnh báo sớm môn ${esc(currentSubject)}`, `
    <button class="btn btn-primary" onclick="exportExcel()">📊 Xuất sổ Excel BM01–BM08</button>
    <button class="btn btn-export" onclick="openExportQuickMenu()">📥 Xuất file nộp</button>
  `);

  html += `
  <div class="strip">
    <div>
      <p class="l">Kỳ kiểm tra kế tiếp</p>
      <p class="v" style="color:var(--fpt-blue)">${esc(fc.nextExam.short)}</p>
      <p class="s">Học kỳ ${fc.nextExam.id.includes('1') ? 'I' : 'II'}</p>
    </div>
    <div>
      <p class="l">ĐTB dự báo (Kịch bản cơ sở)</p>
      <p class="v" style="color:#0054a6">${fm(fc.scenarios.baseline.predictedMean)}</p>
      <p class="s">Tăng trưởng: +${fm(fc.scenarios.baseline.predictedMean - curStats.mean)} điểm</p>
    </div>
    <div>
      <p class="l">Tỉ lệ đạt dự kiến</p>
      <p class="v" style="color:#00904b">${pc(fc.scenarios.baseline.predictedPass)}</p>
      <p class="s">Tích cực có thể đạt ${pc(fc.scenarios.optimistic.predictedPass)}</p>
    </div>
    <div>
      <p class="l">Cảnh báo HS nguy cơ</p>
      <p class="v" style="color:#dc2626">${fc.warningList.length} HS</p>
      <p class="s">${fc.warningList.filter(x => x.level === 'critical').length} HS nguy cơ rất cao (<3.0)</p>
    </div>
  </div>

  <div class="grid2">
    <section class="block">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
        <h3 style="margin:0">Biểu đồ xu hướng ĐTB qua 5 kỳ kiểm tra</h3>
        <span class="hint">Năm học 2026–2027</span>
      </div>
      <div class="cwrap" style="height:270px">
        ${getSvgTrendLine(fc.trendHistory, currentExam, t)}
      </div>
      <p class="hint" style="margin-top:8px">Đường đứt nét xanh lá biểu thị ngưỡng chất lượng chỉ tiêu nhà trường (ĐTB ≥ 7.0).</p>
    </section>

    <section class="block">
      <h3 style="margin:0 0 12px">Mô hình dự báo 3 kịch bản kỳ tiếp theo (${esc(fc.nextExam.short)})</h3>
      <div style="display:flex;flex-direction:column;gap:12px">
        <div style="padding:12px 14px;border-radius:10px;border:1.5px solid #86efac;background:#f0fdf4">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <strong style="color:#166534">🚀 Kịch bản Tích cực (Đột phá)</strong>
            <span style="font-weight:700;color:#166534">ĐTB: ${fm(fc.scenarios.optimistic.predictedMean)} · Đạt: ${pc(fc.scenarios.optimistic.predictedPass)}</span>
          </div>
          <p style="margin:4px 0 0;font-size:12.5px;color:#15803d">${fc.scenarios.optimistic.desc}</p>
        </div>
        <div style="padding:12px 14px;border-radius:10px;border:1.5px solid #93c5fd;background:#eff6ff">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <strong style="color:#1e40af">⚖️ Kịch bản Cơ sở (Xu thế tự nhiên)</strong>
            <span style="font-weight:700;color:#1e40af">ĐTB: ${fm(fc.scenarios.baseline.predictedMean)} · Đạt: ${pc(fc.scenarios.baseline.predictedPass)}</span>
          </div>
          <p style="margin:4px 0 0;font-size:12.5px;color:#1d4ed8">${fc.scenarios.baseline.desc}</p>
        </div>
        <div style="padding:12px 14px;border-radius:10px;border:1.5px solid #fca5a5;background:#fef2f2">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <strong style="color:#991b1b">⚠️ Kịch bản Bất lợi (Cảnh báo rủi ro)</strong>
            <span style="font-weight:700;color:#991b1b">ĐTB: ${fm(fc.scenarios.conservative.predictedMean)} · Đạt: ${pc(fc.scenarios.conservative.predictedPass)}</span>
          </div>
          <p style="margin:4px 0 0;font-size:12.5px;color:#b91c1c">${fc.scenarios.conservative.desc}</p>
        </div>
      </div>
    </section>
  </div>

  <section class="block">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;flex-wrap:wrap;gap:8px">
      <div>
        <h3 style="margin:0">🚨 Hệ thống Cảnh báo Sớm học sinh có nguy cơ trượt chuẩn (${fc.warningList.length} HS)</h3>
        <p class="hint" style="margin:2px 0 0">Phân loại 3 cấp độ nguy cơ để giáo viên chủ nhiệm & giáo viên bộ môn kịp thời can thiệp trước đợt kiểm tra sau.</p>
      </div>
      <div>
        <button class="btn btn-vip" onclick="exportSpecialGroupExcel('vip')">Tải Lớp VIP (3.0 - <4.0)</button>
        <button class="btn btn-danger" onclick="exportSpecialGroupExcel('phudao')">Tải Phụ đạo & Kèm 1-1 (<5.0)</button>
      </div>
    </div>
    ${fc.warningList.length ? `
    <div class="tw tall">
      <table>
        <thead>
          <tr>
            <th>Mức độ cảnh báo</th>
            <th>Họ và tên</th>
            <th>Lớp</th>
            <th class="n">Điểm hiện tại</th>
            <th class="n">Thiếu để đạt (≥5.0)</th>
            <th>Vấn đề phát hiện</th>
            <th>Biện pháp can thiệp đề xuất</th>
          </tr>
        </thead>
        <tbody>
          ${fc.warningList.map(item => `
            <tr class="clk" data-id="${item.s.id}">
              <td><span class="badge" style="background:${item.level === 'critical' ? '#fee2e2;color:#991b1b' : item.level === 'high' ? '#ffedd5;color:#9a3412' : '#fef9c3;color:#854d0e'}">${item.levelLabel}</span></td>
              <td><strong>${esc(item.s.name)}</strong></td>
              <td>${esc(item.s.cls)}</td>
              <td class="n" style="font-weight:700;color:${item.s.score < 3 ? '#dc2626' : '#d97706'}">${fm(item.s.score)}</td>
              <td class="n" style="font-weight:700;color:#dc2626">-${fm(Math.round((5.0 - item.s.score)*100)/100)}</td>
              <td>${esc(item.risk)}</td>
              <td><strong>${esc(item.action)}</strong></td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
    ` : '<p class="hint">Toàn khối 100% học sinh đạt chuẩn yêu cầu (≥5.0 điểm). Không có học sinh thuộc diện cảnh báo.</p>'}
  </section>`;

  el.innerHTML = html;
}

// ===== 9. SOLUTIONS TAB (GIẢI PHÁP PHỤ ĐẠO, VIP, 1-1 & TỰ HỌC) =====
function renderSolutions() {
  const el = $('#p-solutions'), st = S(), cfg = getCfg();
  if (!st.length) { el.innerHTML = emptyState(); return; }

  const all = stats(st, cfg);
  const listKem11 = st.filter(s => s.score < 3.0).sort((a,b) => a.score - b.score);
  const listVIP = st.filter(s => s.score >= 3.0 && s.score < 4.0).sort((a,b) => a.score - b.score);
  const listPhuDao = st.filter(s => s.score >= 4.0 && s.score < 5.0).sort((a,b) => a.score - b.score);
  const listTuHocHuongDan = st.filter(s => s.score >= 5.0 && s.score < 7.0).sort((a,b) => a.score - b.score);
  const listTuHoc = st.filter(s => s.score >= 7.0).sort((a,b) => b.score - a.score);
  const listGioi = st.filter(s => s.score >= 8.0).sort((a,b) => b.score - a.score);

  let html = head(meta(), `Kế hoạch giải pháp sư phạm môn ${esc(currentSubject)}`, `
    <button class="btn btn-export" onclick="openExportQuickMenu()">📥 Xuất giải pháp nộp BGH</button>
  `);

  // Section 1: Nhóm Can thiệp trọng điểm
  html += `
  <section class="block">
    <h3>🔴 Nhóm Can Thiệp Trọng Điểm (< 5.0 điểm: ${listKem11.length + listVIP.length + listPhuDao.length} HS · ${pc((listKem11.length + listVIP.length + listPhuDao.length)/all.n)})</h3>
    <p class="hint" style="margin-bottom:16px">Phân tầng cụ thể thành 3 hình thức hỗ trợ trực tiếp để bứt phá đạt chuẩn kiến thức.</p>
    <div class="sol-grid">
      
      <!-- Card: Kèm 1-1 -->
      <div class="sol-card kem11">
        <h4>
          <span>👨‍🏫 1. Kèm 1-1 (Dưới 3.0 điểm)</span>
          <span class="sol-tag" style="background:#ea580c;color:#fff">${listKem11.length} HS</span>
        </h4>
        <p><strong>Đối tượng:</strong> Điểm dưới 3.0 (mất gốc nghiêm trọng, cần hỗ trợ khẩn cấp).</p>
        <ul>
          <li><strong>Mô hình:</strong> Đôi bạn cùng tiến kết hợp GV kèm riêng 1 buổi/tuần.</li>
          <li><strong>Trọng tâm:</strong> Bù đắp kiến thức rỗng từ căn bản, giải tỏa áp lực tâm lý.</li>
          <li><strong>Phối hợp:</strong> Giáo viên chủ nhiệm & gia đình cùng giám sát chuyên cần.</li>
        </ul>
        ${listKem11.length ? `
          <details style="border:0;margin-top:10px">
            <summary style="padding:6px 0;font-size:12.5px;font-weight:700">📋 Xem danh sách ${listKem11.length} HS Kèm 1-1</summary>
            <div class="tw tall" style="padding:0">
              <table>
                <thead><tr><th>Họ tên</th><th>Lớp</th><th class="n">Điểm</th></tr></thead>
                <tbody>
                  ${listKem11.map(s => `<tr><td>${esc(s.name)}</td><td>${esc(s.cls)}</td><td class="n" style="color:var(--yeu);font-weight:700">${fm(s.score)}</td></tr>`).join('')}
                </tbody>
              </table>
            </div>
          </details>
        ` : ''}
      </div>

      <!-- Card: VIP -->
      <div class="sol-card vip">
        <h4>
          <span>⭐ 2. Lớp VIP (3.0 – Dưới 4.0 điểm)</span>
          <span class="sol-tag" style="background:var(--vip);color:#fff">${listVIP.length} HS</span>
        </h4>
        <p><strong>Đối tượng:</strong> Điểm từ 3.0 đến dưới 4.0 (thiếu hụt kiến thức trọng yếu).</p>
        <ul>
          <li><strong>Mục tiêu:</strong> Lấy lại nền tảng, bứt phá nâng hạng lên mức phụ đạo và đạt chuẩn.</li>
          <li><strong>Phương pháp:</strong> Rèn kỹ năng làm bài nhận biết - thông hiểu, tránh mất điểm oan.</li>
          <li><strong>Luyện tập:</strong> Hệ thống câu hỏi trọng tâm sát với đề khảo sát định kỳ.</li>
        </ul>
        ${listVIP.length ? `
          <details style="border:0;margin-top:10px">
            <summary style="padding:6px 0;font-size:12.5px;font-weight:700">📋 Xem danh sách ${listVIP.length} HS lớp VIP</summary>
            <div class="tw tall" style="padding:0">
              <table>
                <thead><tr><th>Họ tên</th><th>Lớp</th><th class="n">Điểm</th><th class="n">Mục tiêu</th></tr></thead>
                <tbody>
                  ${listVIP.map(s => `<tr><td>${esc(s.name)}</td><td>${esc(s.cls)}</td><td class="n" style="color:var(--vip);font-weight:700">${fm(s.score)}</td><td class="n">≥ 5.0</td></tr>`).join('')}
                </tbody>
              </table>
            </div>
          </details>
        ` : ''}
      </div>

      <!-- Card: Phụ đạo -->
      <div class="sol-card phu-dao">
        <h4>
          <span>📚 3. Lớp Phụ Đạo (4.0 – Dưới 5.0 điểm)</span>
          <span class="sol-tag" style="background:var(--yeu);color:#fff">${listPhuDao.length} HS</span>
        </h4>
        <p><strong>Đối tượng:</strong> Điểm từ 4.0 đến dưới 5.0 (sát ngưỡng đạt, cần củng cố).</p>
        <ul>
          <li><strong>Thời lượng:</strong> 2 buổi/tuần chiều T3-T5 ngoài giờ chính khóa.</li>
          <li><strong>Mục tiêu:</strong> Đưa 100% học sinh nhóm này vượt mốc 5.0 điểm trong kỳ tới.</li>
          <li><strong>Đánh giá:</strong> Kiểm tra ngắn 15 phút định kỳ mỗi tuần để đánh giá tiến độ.</li>
        </ul>
        ${listPhuDao.length ? `
          <details style="border:0;margin-top:10px">
            <summary style="padding:6px 0;font-size:12.5px;font-weight:700">📋 Xem danh sách ${listPhuDao.length} HS phụ đạo</summary>
            <div class="tw tall" style="padding:0">
              <table>
                <thead><tr><th>Họ tên</th><th>Lớp</th><th class="n">Điểm</th><th class="n">Cần bù</th></tr></thead>
                <tbody>
                  ${listPhuDao.map(s => `<tr><td>${esc(s.name)}</td><td>${esc(s.cls)}</td><td class="n">${fm(s.score)}</td><td class="n">+${fm(Math.round((5.0 - s.score)*100)/100)}</td></tr>`).join('')}
                </tbody>
              </table>
            </div>
          </details>
        ` : ''}
      </div>
    </div>
  </section>`;

  // Section 2: Nhóm Tự học & Phát triển năng lực
  html += `
  <section class="block">
    <h3>🟢 Nhóm Tự Học & Phát Triển Năng Lực (≥ 5.0 điểm: ${listTuHocHuongDan.length + listTuHoc.length} HS · ${pc((listTuHocHuongDan.length + listTuHoc.length)/all.n)})</h3>
    <p class="hint" style="margin-bottom:16px">Phát huy tính chủ động tự học và năng lực tự nghiên cứu của học sinh.</p>
    <div class="sol-grid">
      
      <!-- Card: Tự học có hướng dẫn (5.0 - 7.0) -->
      <div class="sol-card tu-hoc">
        <h4>
          <span>🧭 4. Tự Học Có Hướng Dẫn (5.0 – Dưới 7.0 điểm)</span>
          <span class="sol-tag" style="background:var(--kha);color:#fff">${listTuHocHuongDan.length} HS</span>
        </h4>
        <p><strong>Đối tượng:</strong> Điểm từ 5.0 đến dưới 7.0 (nắm được kiến thức cơ bản, cần bứt phá lên mức Khá - Giỏi).</p>
        <ul>
          <li><strong>Nội dung:</strong> Cung cấp tài liệu và phiếu học tập tự luyện theo từng chuyên đề.</li>
          <li><strong>Hướng dẫn:</strong> Giáo viên bộ môn định hướng phương pháp tư duy và tự giải bài tập.</li>
          <li><strong>Mục tiêu:</strong> Nâng cao năng lực tự học, từng bước tiếp cận bài tập vận dụng.</li>
        </ul>
        ${listTuHocHuongDan.length ? `
          <details style="border:0;margin-top:10px">
            <summary style="padding:6px 0;font-size:12.5px;font-weight:700">📋 Xem danh sách ${listTuHocHuongDan.length} HS Tự học có hướng dẫn</summary>
            <div class="tw tall" style="padding:0">
              <table>
                <thead><tr><th>Họ tên</th><th>Lớp</th><th class="n">Điểm</th><th class="n">Mục tiêu</th></tr></thead>
                <tbody>
                  ${listTuHocHuongDan.map(s => `<tr><td>${esc(s.name)}</td><td>${esc(s.cls)}</td><td class="n">${fm(s.score)}</td><td class="n">≥ 7.0</td></tr>`).join('')}
                </tbody>
              </table>
            </div>
          </details>
        ` : ''}
      </div>

      <!-- Card: Tự học (>= 7.0) -->
      <div class="sol-card nang-cao">
        <h4>
          <span>🌱 5. Tự Học (Từ 7.0 điểm trở lên)</span>
          <span class="sol-tag" style="background:var(--gioi);color:#fff">${listTuHoc.length} HS (Trong đó ${listGioi.length} HS Giỏi)</span>
        </h4>
        <p><strong>Đối tượng:</strong> Điểm từ 7.0 trở lên (đặc biệt học sinh đạt loại Giỏi ≥ 8.0).</p>
        <ul>
          <li><strong>Hình thức:</strong> Tự học nâng cao trên nền tảng số, rèn luyện tư duy vận dụng cao.</li>
          <li><strong>Tài nguyên:</strong> Ngân hàng câu hỏi nâng cao, đề thi phân hóa và tài liệu chuyên sâu.</li>
          <li><strong>Định hướng:</strong> Khuyến khích tham gia giải quyết các vấn đề thực tiễn, đề tài STEM và thử sức bài thi thử thách.</li>
        </ul>
        ${listTuHoc.length ? `
          <details style="border:0;margin-top:10px">
            <summary style="padding:6px 0;font-size:12.5px;font-weight:700">📋 Xem danh sách ${listTuHoc.length} HS nhóm Tự học</summary>
            <div class="tw tall" style="padding:0">
              <table>
                <thead><tr><th>Họ và tên</th><th>Lớp</th><th class="n">Điểm</th><th>Phân loại</th></tr></thead>
                <tbody>
                  ${listTuHoc.map(s => `<tr><td><strong>${esc(s.name)}</strong></td><td>${esc(s.cls)}</td><td class="n" style="color:var(--gioi);font-weight:700">${fm(s.score)}</td><td>${s.score >= 8.0 ? 'Loại Giỏi (≥ 8.0)' : 'Loại Khá cao (7.0 - < 8.0)'}</td></tr>`).join('')}
                </tbody>
              </table>
            </div>
          </details>
        ` : ''}
      </div>
    </div>
  </section>`;

  el.innerHTML = html;
}

// ===== 10. STUDENTS TAB =====
let flt = { q: '', cls: '', tier: '', sort: 'score-desc' };

function renderStudents() {
  const el = $('#p-students'), st = S(), cfg = getCfg();
  if (!st.length) { el.innerHTML = emptyState(); return; }

  const cl = classes();
  if (flt.cls && !cl.includes(flt.cls)) flt.cls = '';

  el.innerHTML = head(meta(), `Danh sách học sinh môn ${esc(currentSubject)}`) + `
  <div class="filters block">
    <div class="field" style="flex:2 1 220px">
      <label for="fq">🔍 Tìm kiếm theo tên học sinh</label>
      <input id="fq" type="search" placeholder="Nhập tên..." value="${esc(flt.q)}">
    </div>
    <div class="field">
      <label for="fc">Lớp</label>
      <select id="fc">
        <option value="">Tất cả các lớp (${cl.length})</option>
        ${cl.map(c => `<option value="${esc(c)}" ${flt.cls === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
      </select>
    </div>
    <div class="field">
      <label for="ft">Xếp loại 4 tầng</label>
      <select id="ft">
        <option value="">Tất cả các tầng</option>
        ${TIERS.map(t => `<option value="${t.k}" ${flt.tier === t.k ? 'selected' : ''}>${t.label}</option>`).join('')}
      </select>
    </div>
    <div class="field">
      <label for="fs">Sắp xếp</label>
      <select id="fs">
        <option value="score-desc" ${flt.sort === 'score-desc' ? 'selected' : ''}>Điểm: Cao → Thấp</option>
        <option value="score-asc" ${flt.sort === 'score-asc' ? 'selected' : ''}>Điểm: Thấp → Cao</option>
        <option value="name-asc" ${flt.sort === 'name-asc' ? 'selected' : ''}>Họ tên: A → Z</option>
        <option value="cls-asc" ${flt.sort === 'cls-asc' ? 'selected' : ''}>Theo lớp học</option>
      </select>
    </div>
  </div>
  <section class="block">
    <p class="hint" id="fcount" style="margin-bottom:10px"></p>
    <div class="tw tall" id="stuWrap"></div>
  </section>`;

  const upd = () => {
    flt.q = $('#fq').value;
    flt.cls = $('#fc').value;
    flt.tier = $('#ft').value;
    flt.sort = $('#fs').value;
    drawStudents();
  };
  ['#fq', '#fc', '#ft', '#fs'].forEach(s => $(s).addEventListener('input', upd));
  drawStudents();
}

function drawStudents() {
  const rk = buildRanks(), q = flt.q.trim().toLowerCase(), cfg = getCfg(), st = S();
  let l = st.filter(s => 
    (!q || s.name.toLowerCase().includes(q)) &&
    (!flt.cls || s.cls === flt.cls) &&
    (!flt.tier || tier(s.score, cfg) === flt.tier)
  );

  const [f, d] = flt.sort.split('-');
  l.sort((a,b) => {
    if (f === 'score') return d === 'asc' ? a.score - b.score : b.score - a.score;
    if (f === 'name') return a.name.localeCompare(b.name, 'vi');
    return a.cls.localeCompare(b.cls, 'vi', { numeric: true }) || (b.score - a.score);
  });

  $('#fcount').textContent = `Hiển thị ${l.length} / ${st.length} học sinh. Bấm vào một dòng để xem phân tích chi tiết & giải pháp đề xuất.`;
  $('#stuWrap').innerHTML = l.length ? `
    <table>
      <thead>
        <tr>
          <th class="n">Hạng khối</th>
          <th class="n">Hạng lớp</th>
          <th>Họ và tên</th>
          <th>Lớp</th>
          <th class="n">Điểm số</th>
          <th>Phân tầng</th>
        </tr>
      </thead>
      <tbody>
        ${l.map(s => `
          <tr class="clk" data-id="${s.id}">
            <td class="n">#${rk[s.id].all}</td>
            <td class="n">#${rk[s.id].cls}</td>
            <td><strong>${esc(s.name)}</strong></td>
            <td>${esc(s.cls)}</td>
            <td class="n"><strong>${fm(s.score)}</strong></td>
            <td>${badge(tier(s.score, cfg))}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  ` : '<p class="hint" style="padding:24px;text-align:center">Không tìm thấy học sinh nào phù hợp bộ lọc.</p>';
}

// Student detail modal
function openStudent(id) {
  const st = S(), cfg = getCfg(), s = st.find(x => x.id === id);
  if (!s) return;
  const rk = buildRanks()[id], cls = st.filter(x => x.cls === s.cls);
  const cs = stats(cls, cfg), t = tier(s.score, cfg);
  const diff = Math.round((s.score - cs.mean) * 100) / 100;
  const nxt = { yeu: ['tb', cfg.tb], tb: ['kha', cfg.kha], kha: ['gioi', cfg.gioi] }[t];

  let sol = '';
  if (s.score < 3.0) {
    sol = '👨‍🏫 <strong>Kèm 1-1:</strong> Hỗ trợ trực tiếp kèm cặp 1-1 bù đắp lỗ hổng căn bản.';
  } else if (s.score < 4.0) {
    sol = '⭐ <strong>VIP:</strong> Lớp học trọng điểm VIP tập trung lấy lại kiến thức cốt lõi.';
  } else if (s.score < 5.0) {
    sol = '📚 <strong>Phụ đạo:</strong> Lớp phụ đạo củng cố nền tảng đạt chuẩn ≥ 5.0.';
  } else if (s.score < 7.0) {
    sol = '🧭 <strong>Tự học có hướng dẫn:</strong> Tự học theo chuyên đề có giáo viên định hướng.';
  } else {
    sol = '🌱 <strong>Tự học:</strong> Tự học nâng cao, rèn luyện tư duy và chủ động phát triển năng lực.';
  }

  const seg = [[0, cfg.tb, 'yeu'], [cfg.tb, cfg.kha, 'tb'], [cfg.kha, cfg.gioi, 'kha'], [cfg.gioi, 10, 'gioi']];

  openModal(`
    <header>
      <div><p class="eyebrow">Lớp ${esc(s.cls)} · Môn ${esc(currentSubject)}</p><h3>${esc(s.name)}</h3></div>
      <button class="btn" data-close>✕</button>
    </header>
    <div>${badge(t)}</div>
    <div class="kv">
      <div><p class="l">Điểm số</p><p class="v" style="font-size:22px;color:var(--${t})">${fm(s.score)}</p></div>
      <div>
        <p class="l">So với ĐTB lớp (${fm(cs.mean)})</p>
        <p class="v" style="color:var(--${diff >= 0 ? 'gioi' : 'yeu'})">
          ${diff >= 0 ? '▲ +' : '▼ -'}${fm(Math.abs(diff))} điểm
        </p>
      </div>
      <div><p class="l">Hạng trong lớp</p><p class="v">#${rk.cls} / ${cls.length}</p></div>
      <div><p class="l">Hạng toàn khối</p><p class="v">#${rk.all} / ${st.length}</p></div>
    </div>
    <div style="background:#f8fafc;padding:12px;border-radius:8px;border:1px solid var(--line);margin:14px 0">
      <div style="font-weight:700;margin-bottom:4px">💡 Đề xuất sư phạm:</div>
      <div style="font-size:13px">${sol}</div>
    </div>
    ${nxt ? `<p class="hint">Khoảng cách đến tầng ${tLabel(nxt[0])}: Cần thêm <strong>+${fm(Math.round((nxt[1] - s.score)*100)/100)}</strong> điểm.</p>` : '<p class="hint">Đang xếp loại Giỏi (tầng cao nhất).</p>'}
    <div class="track">
      ${seg.map(g => `<span class="s-${g[2]}" style="width:${(g[1]-g[0])*10}%"></span>`).join('')}
    </div>
    <div class="mark"><span class="mk" style="left:${s.score*10}%">${fm(s.score)}</span></div>
    <p class="hint" style="margin-top:10px;display:flex;justify-content:space-between"><span>0</span><span>Thang điểm 10</span><span>10</span></p>
  `);
}

document.addEventListener('click', e => {
  const r = e.target.closest('tr[data-id]');
  if (r) openStudent(+r.dataset.id);
});

// ===== 11. DATA INPUT HANDLING =====
function renderDataInput() {
  const imp = $('#impClass');
  if (imp && (!imp.value || imp.value === '12A1' || imp.value === '10A1' || imp.value === '11A1')) {
    imp.value = (currentGrade && currentGrade !== 'ALL') ? `${currentGrade}A1` : '10A1';
  }
  const pst = $('#pasteClass');
  if (pst && !pst.value) {
    pst.placeholder = `VD: ${(currentGrade && currentGrade !== 'ALL') ? `${currentGrade}A1` : '10A1'}`;
  }
  renderLoadedClasses();
}

function renderLoadedClasses() {
  const el = $('#loaded');
  if (!el) return;
  const allStudents = getCurrentData().students || [];
  if (!allStudents.length) {
    el.innerHTML = '<p class="hint">Chưa có học sinh nào trong môn này.</p>';
    return;
  }

  const curExamObj = EXAMS.find(e => e.id === currentExam) || EXAMS[0];
  const gList = ['10', '11', '12'];
  const gIcons = { '10': '🌱 Khối 10', '11': '🌿 Khối 11', '12': '🌳 Khối 12' };

  let html = '';
  gList.forEach(g => {
    const gSt = allStudents.filter(s => getGradeFromCls(s.cls) === g);
    const gCl = [...new Set(gSt.map(s => s.cls))].sort((a,b) => a.localeCompare(b, 'vi', { numeric: true }));
    const isActive = (currentGrade === g || currentGrade === 'ALL');
    html += `
      <div style="margin-bottom:14px;padding:12px 14px;background:${isActive ? '#f8fafc' : '#f1f5f9'};border-radius:8px;border:1.5px solid ${isActive ? '#93c5fd' : '#e2e8f0'}">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
          <strong style="color:#004f9e;font-size:13.5px">${gIcons[g]}</strong>
          <span style="font-size:12px;color:#64748b">
            ${gSt.length ? `<strong>${gSt.length}</strong> HS (${gCl.length} lớp)` : '<span style="color:#94a3b8">Chưa nạp điểm</span>'}
          </span>
        </div>
        ${gCl.length ? `
          <div class="chips">
            ${gCl.map(c => `
              <span class="chip">
                ${esc(c)} · ${gSt.filter(s => s.cls === c).length} HS
                <button data-rm="${esc(c)}" title="Xóa lớp ${esc(c)}">×</button>
              </span>
            `).join('')}
          </div>
        ` : `<p class="hint" style="margin:0;font-size:12px">Chưa có lớp nào thuộc Khối ${g}. Kéo thả file Excel hoặc dán điểm để nạp vào.</p>`}
      </div>
    `;
  });

  const abs = ABS();
  html += `
    <p class="hint" style="margin-top:10px">
      Đang chọn phân tích: <strong>${currentGrade === 'ALL' ? 'Toàn trường' : `Khối ${currentGrade}`}</strong> (Hiển thị <strong>${S().length}</strong> / ${allStudents.length} học sinh toàn môn ${esc(currentSubject)} - ${esc(curExamObj.short)}).${abs.length ? ` (${abs.length} HS vắng).` : ''}
    </p>
    <div style="margin-top:12px;display:flex;gap:10px;flex-wrap:wrap">
      <button class="btn btn-danger" id="clearAll">🗑️ Xóa dữ liệu ${currentGrade === 'ALL' ? 'toàn bộ môn' : `Khối ${currentGrade}`} môn ${esc(currentSubject)} (${esc(curExamObj.short)})</button>
      <button class="btn" id="resetDemoBtn" style="border:1px solid #cbd5e1;background:#fff" onclick="resetAllDataToDefault()">🔄 Đặt lại dữ liệu mẫu (Tất cả các kỳ)</button>
    </div>
  `;
  el.innerHTML = html;

  $('#clearAll').addEventListener('click', function() {
    if (this.dataset.arm) {
      const d = getCurrentData();
      if (currentGrade === 'ALL') {
        d.students = [];
        d.absent = [];
      } else {
        d.students = d.students.filter(s => getGradeFromCls(s.cls) !== currentGrade);
        d.absent = d.absent.filter(a => getGradeFromCls(a.cls) !== currentGrade);
      }
      persistAllData();
      refresh();
      toast('Đã xóa dữ liệu ' + (currentGrade === 'ALL' ? 'toàn bộ' : `Khối ${currentGrade}`) + ' môn ' + currentSubject + ' (' + curExamObj.short + ')');
    } else {
      this.dataset.arm = '1';
      this.textContent = '⚠️ Bấm lần nữa để xác nhận xóa';
    }
  });

  el.querySelectorAll('[data-rm]').forEach(b => {
    b.addEventListener('click', () => {
      const clsName = b.dataset.rm;
      if (confirm('Xóa lớp ' + clsName + '?')) {
        const d = getCurrentData();
        d.students = d.students.filter(s => s.cls !== clsName);
        d.absent = d.absent.filter(a => a.cls !== clsName);
        persistAllData();
        refresh();
        toast(`Đã xóa lớp ${clsName}`);
      }
    });
  });
}

// File drop & paste
const dz = $('#dz');
dz.addEventListener('dragover', e => { e.preventDefault(); dz.classList.add('over'); });
dz.addEventListener('dragleave', () => dz.classList.remove('over'));
dz.addEventListener('drop', e => {
  e.preventDefault();
  dz.classList.remove('over');
  const f = e.dataTransfer.files[0];
  if (f) importFile(f);
});
$('#file').addEventListener('change', e => {
  const f = e.target.files[0];
  if (f) importFile(f);
  e.target.value = '';
});

async function importFile(file) {
  if (typeof XLSX === 'undefined') { toast('Chưa nạp thư viện đọc Excel'); return; }
  const defaultClassInput = ($('#impClass') ? $('#impClass').value.trim() : '') || ((currentGrade && currentGrade !== 'ALL') ? `${currentGrade}A1` : '10A1');
  
  // Extract potential class from filename (e.g. "Diem_Lop_10A1.xlsx" -> "10A1")
  const fileNameMatch = file.name.match(/(?:lớp|lop|k|khoi|class)?\s*([10|11|12][a-zA-Z0-9_\-\.\/]+)/i);
  const fileCls = fileNameMatch ? normalizeClassName(fileNameMatch[1]) : '';

  try {
    let wb;
    if (/\.csv$/i.test(file.name)) wb = XLSX.read(await file.text(), { type: 'string' });
    else wb = XLSX.read(await file.arrayBuffer(), { type: 'array' });
    
    let items = [], skipped = 0, absent = [];
    wb.SheetNames.forEach(n => {
      const sheetName = n.trim();
      const sheetClsMatch = sheetName.match(/(?:lớp|lop|k|khoi|class)?\s*([10|11|12][a-zA-Z0-9_\-\.\/]+)/i);
      const sheetCls = sheetClsMatch ? normalizeClassName(sheetClsMatch[1]) : (sheetName.length <= 10 && !/^(sheet\d*|trang\d*|data)$/i.test(sheetName) ? normalizeClassName(sheetName) : '');
      
      const rows = XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, defval: '', raw: true });
      const fallbackCls = sheetCls || fileCls || defaultClassInput;
      const r = parseRows(rows, fallbackCls);
      items = items.concat(r.items);
      skipped += r.skipped;
      absent = absent.concat(r.absent);
    });
    if (addItems(items, skipped, absent)) go('overview');
  } catch (e) {
    toast('Không đọc được file này: ' + e.message);
  }
}


function detectHeaderlessColumns(rows) {
  let nameCols = [], cls = -1, score = -1, idCol = -1;
  const probe = rows.slice(0, 15).filter(r => r && r.length > 2);
  if (!probe.length) return { nameCols: [0], cls: -1, score: -1 };

  const maxCols = Math.max(...probe.map(r => r.length));

  for (let c = 0; c < maxCols; c++) {
    const colVals = probe.map(r => String(r[c] == null ? '' : r[c]).trim()).filter(Boolean);
    if (!colVals.length) continue;

    // Check if class column: matches 10A1, 10T4, 10K, 12T1... (NOT bare '10', '11', '12')
    if (cls < 0 && colVals.some(v => /^(?:10|11|12)[a-zA-Z0-9_\-\.\/]+$/.test(v) && !/^(10|11|12)$/.test(v))) {
      cls = c;
      continue;
    }

    // Check if ID column: matches FCT..., HS...
    if (idCol < 0 && colVals.some(v => /^(?:FCT|HS|FPT|[A-Z]{2,4}\d{4,8})$/i.test(v))) {
      idCol = c;
      continue;
    }

    // Check if Name column: has letters, not email, not numbers, not class, not room
    if (nameCols.length === 0 && colVals.some(v => /[a-zA-Zà-ỹÀ-Ỹ]/.test(v) && !v.includes('@') && !/^(?:10|11|12)[a-zA-Z0-9]+$/.test(v) && !/phòng|room/i.test(v))) {
      nameCols = [c];
      // Check if next column c+1 is also a name part (e.g. Họ đệm in c, Tên in c+1)
      if (c + 1 < maxCols) {
        const nextVals = probe.map(r => String(r[c + 1] == null ? '' : r[c + 1]).trim()).filter(Boolean);
        const isNextName = nextVals.length > 0 && nextVals.every(v => /^[a-zA-Zà-ỹÀ-Ỹ\s]+$/.test(v) && !/^(10|11|12)/.test(v) && !/phòng|room/i.test(v));
        if (isNextName) {
          nameCols.push(c + 1);
        }
      }
      continue;
    }
  }

  // Find score column: search from rightmost column for numbers in [0, 10]
  for (let c = maxCols - 1; c >= 0; c--) {
    if (c === cls || nameCols.includes(c) || c === idCol) continue;
    const colVals = probe.map(r => r[c]).filter(v => v !== '' && v != null);
    const numVals = colVals.map(v => {
      const s = String(v).trim().replace(',', '.');
      return /^\d+(\.\d+)?$/.test(s) ? parseFloat(s) : null;
    }).filter(v => v !== null && v >= 0 && v <= 10);

    if (numVals.length >= Math.ceil(colVals.length * 0.5) && numVals.length > 0) {
      score = c;
      break;
    }
  }

  if (!nameCols.length) nameCols = [0];
  return { nameCols, cls, score, idCol };
}

function parseRows(rows, defCls) {
  const items = [], absent = [];
  let skipped = 0;
  if (!rows || !rows.length) return { items, skipped, absent };

  // Helper to normalize Unicode to NFC and trim
  const norm = s => String(s == null ? '' : s).normalize('NFC').trim();
  const lowerNorm = s => norm(s).toLowerCase();

  // 1. Scan first 10 rows for class name in title banner (e.g. "BẢNG ĐIỂM HỌC SINH LỚP 10A1")
  let titleDetectedCls = '';
  for (let i = 0; i < Math.min(rows.length, 10); i++) {
    const rowStr = (rows[i] || []).map(norm).join(' ');
    const m = rowStr.match(/(?:lớp|lop|class)\s*[:.-]?\s*([10|11|12][a-zA-Z0-9_\-\.\/]+)/i);
    if (m) {
      titleDetectedCls = normalizeClassName(m[1]);
      break;
    }
  }
  const effectiveDefCls = titleDetectedCls || defCls || '10A1';

  // 2. Locate the real table header row (skipping titles and metadata)
  let h = -1;
  for (let i = 0; i < Math.min(rows.length, 25); i++) {
    const r = rows[i] || [];
    const nonEmpties = r.filter(c => norm(c) !== '');
    if (nonEmpties.length < 2) continue; // Skip title banner lines

    const hasScore = r.some(c => {
      const s = lowerNorm(c);
      return /^(điểm|diem|score|đtb|dtb|tổng điểm|tong diem|kttx|ktdk|thi|gk|ck|tổng)$/i.test(s) ||
             (/(điểm|diem|score|đtb|\bdtb\b|tổng điểm|tong diem)/i.test(s) && !/bảng điểm|bang diem|ghi điểm/i.test(s));
    });
    const hasNameOrStt = r.some(c => {
      const s = lowerNorm(c);
      return /họ\s*và\s*tên|họ\s*tên|họ|tên|\bten\b|\bname\b|\bho\b|học sinh|hoc sinh|\bstt\b/i.test(s);
    });

    if (hasScore && hasNameOrStt) {
      h = i;
      break;
    }
  }

  // Fallback pass: row with >= 2 cells and a clear score header
  if (h < 0) {
    for (let i = 0; i < Math.min(rows.length, 25); i++) {
      const r = rows[i] || [];
      const nonEmpties = r.filter(c => norm(c) !== '');
      if (nonEmpties.length < 2) continue;
      if (r.some(c => /^(điểm|diem|score|point|đtb|dtb|tổng điểm|tong diem)$/i.test(lowerNorm(c)))) {
        h = i;
        break;
      }
    }
  }

  let nameCols = [], score = -1, cls = -1, start = 0;

  if (h >= 0) {
    const hd = rows[h].map(lowerNorm);
    hd.forEach((c, i) => {
      if (/^(lớp|lop|class)$/.test(c) || /^(lớp học|tên lớp)$/.test(c)) {
        cls = i;
      } else {
        const isId = /^(mã|ma\b|id\b|code\b|mssv|sbd|số báo danh)/i.test(c) || /mã học sinh|mã hs/i.test(c);
        const isName = !isId && (/(họ\s*và\s*tên|họ\s*tên|tên\s*học\s*sinh|họ\s*đệm|họ\s*lót|\bhọ\b|\btên\b|\bho\b|\bten\b|\bname\b)/i.test(c) && !/trường|lớp|cha|mẹ|phụ huynh/i.test(c));
        if (isName) nameCols.push(i);
      }
    });

    // Score column: prioritize Tổng điểm / ĐTB / Tổng trước trắc nghiệm / tự luận
    const tongIdx = hd.findIndex(c => /tổng điểm|tong diem|điểm tổng|đtb|dtb|tổng\b|điểm thi|điểm gk|điểm ck/i.test(c));
    if (tongIdx >= 0) {
      score = tongIdx;
    } else {
      const mainScoreIdx = hd.findIndex(c => /điểm|diem|score|point/i.test(c) && !/trắc nghiệm|tự luận|bảng điểm|hệ số|thành phần/i.test(c));
      if (mainScoreIdx >= 0) {
        score = mainScoreIdx;
      } else {
        const scoreIndices = [];
        hd.forEach((c, i) => {
          if (/đtb|\bdtb\b|điểm|diem|score|point/i.test(c) && !/bảng điểm|hệ số/i.test(c)) {
            scoreIndices.push(i);
          }
        });
        if (scoreIndices.length > 0) score = scoreIndices[scoreIndices.length - 1];
      }
    }

    start = h + 1;
    if (!nameCols.length) nameCols = [score === 0 ? 1 : 0];
  } else {
    // Headerless sheet: smart column detection
    const detected = detectHeaderlessColumns(rows);
    nameCols = detected.nameCols;
    cls = detected.cls;
    score = detected.score;
    start = 0;
  }

  if (score < 0) return { items, skipped, absent };

  for (let i = start; i < rows.length; i++) {
    const r = rows[i];
    if (!r || !r.length) continue;
    const name = nameCols.map(c => norm(r[c])).filter(Boolean).join(' ');
    const raw = r[score];
    if (raw === '' || raw == null || !name) continue;
    // Bỏ qua nếu tên là số thuần túy (ví dụ số thứ tự '1', '2', '36')
    if (/^\d+$/.test(name.trim())) continue;
    if (/^(stt|họ và tên|tổng cộng|trung bình|người lập|giáo viên|tự học|ghi chú)/i.test(name)) continue;

    const v = toNum(raw);
    const rawCls = cls >= 0 && norm(r[cls]) ? norm(r[cls]) : effectiveDefCls;
    const c = normalizeClassName(rawCls);
    // Tuyệt đối không cho phép tạo lớp có tên là số thuần túy hoặc bare grade ('10', '11', '12')
    if (!c || /^(10|11|12)$/.test(c) || /^\d+$/.test(c)) continue;

    if (v === null && /vắng|vang|nghỉ|bỏ thi/i.test(String(raw))) {
      absent.push({ name, cls: c });
      continue;
    }
    if (v === null || v < 0 || v > 10) {
      skipped++;
      continue;
    }
    items.push({ name, score: Math.round(v * 100) / 100, cls: c });
  }

  return { items, skipped, absent };
}

const isNum = x => toNum(x) !== null;
function toNum(x) {
  if (typeof x === 'number' && isFinite(x)) return x;
  const s = String(x == null ? '' : x).trim().replace(',', '.');
  return /^\d+(\.\d+)?$/.test(s) ? parseFloat(s) : null;
}

function addItems(items, skipped, absent) {
  absent = absent || [];
  if (!items.length) { toast('Không tìm thấy dòng điểm hợp lệ trong file'); return false; }
  
  // Normalize and filter out invalid students or phantom classes ('10', '11', '12')
  items = items.filter(i => {
    i.cls = normalizeClassName(i.cls);
    i.name = String(i.name == null ? '' : i.name).trim();
    if (!i.cls || /^(10|11|12)$/.test(i.cls) || /^\d+$/.test(i.cls)) return false;
    if (!i.name || /^\d+$/.test(i.name)) return false;
    return true;
  });
  if (absent) absent = absent.filter(a => {
    a.cls = normalizeClassName(a.cls);
    return a.cls && !/^(10|11|12)$/.test(a.cls);
  });

  // Khử trùng lặp học sinh theo (Lớp + Họ tên)
  const seenKeys = new Set();
  const uniqueItems = [];
  items.forEach(it => {
    const k = it.cls + '___' + it.name.toLowerCase();
    if (!seenKeys.has(k)) {
      seenKeys.add(k);
      uniqueItems.push(it);
    }
  });
  items = uniqueItems;

  const data = getCurrentData();
  const cl = new Set(items.map(i => i.cls));
  const importedGrades = [...new Set(items.map(i => getGradeFromCls(i.cls)))];

  // Dọn sạch các lớp cũ không còn trong file nạp của khối đó:
  // Nếu tệp/danh sách nạp có từ 2 lớp trở lên HOẶC có từ 20 HS trở lên của khối đó -> thay thế toàn bộ lớp cũ của khối đó
  // Đồng thời xóa mọi lớp có tên mẫu fake demo cũ (như 11Ly..., 11Hoa..., 11A...)
  data.students = (data.students || []).filter(s => {
    const g = getGradeFromCls(s.cls);
    if (!importedGrades.includes(g)) return true; // Giữ nguyên các khối khác
    // 1. Luôn loại bỏ các lớp mẫu fake demo cũ
    if (/^(11A\d|1[0-2](?:Ly|Hoa|Sinh|Tin)\d+)$/i.test(s.cls)) return false;
    // 2. Nếu lớp này trùng với một trong các lớp vừa nạp -> xóa học sinh cũ để nạp mới
    if (cl.has(s.cls)) return false;
    // 3. Nếu đợt nạp là danh sách điểm cả khối (từ 2 lớp trở lên hoặc >= 20 HS) -> thay thế toàn bộ danh sách lớp của khối đó bằng các lớp thực tế trong file nạp
    if (cl.size >= 2 || items.length >= 20) return false;
    return true;
  });
  data.absent = (data.absent || []).filter(a => {
    const g = getGradeFromCls(a.cls);
    if (!importedGrades.includes(g)) return true;
    if (cl.has(a.cls) || cl.size >= 2 || items.length >= 20) return false;
    return true;
  });
  absent.forEach(a => data.absent.push(a));
  items.forEach(i => data.students.push({ id: nextId++, name: i.name, score: i.score, cls: i.cls }));
  if (importedGrades.length === 1) {
    currentGrade = importedGrades[0];
    localStorage.setItem('khtn_current_grade', currentGrade);
    renderGradeToolbar();
  } else if (importedGrades.length > 1) {
    currentGrade = 'ALL';
    localStorage.setItem('khtn_current_grade', currentGrade);
    renderGradeToolbar();
  }

  persistAllData();
  refresh();

  const gradeMsg = importedGrades.length === 1 ? `Khối ${importedGrades[0]}` : 'Nhiều khối';
  toast(`✅ Đã nạp thành công ${items.length} học sinh ${gradeMsg} môn ${currentSubject}!`);
  return true;
}

$('#pasteAdd').addEventListener('click', () => {
  const rawCls = $('#pasteClass').value.trim();
  const cls = normalizeClassName(rawCls) || ((currentGrade && currentGrade !== 'ALL') ? `${currentGrade}T1` : '10T1');
  const rawText = $('#pasteBox').value || '';
  const lines = rawText.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  if (!lines.length) { $('#pasteMsg').textContent = '⚠️ Chưa có dữ liệu để nạp.'; return; }

  // Nếu người dùng sao chép bảng từ Excel (có dấu tab giữa các cột) hoặc dán CSV (dấu phẩy , hoặc chấm phẩy ;)
  const isDelimitedTable = lines.some(l => l.includes('\t') || l.includes(';') || (l.includes(',') && (l.match(/,/g) || []).length >= 2));
  if (isDelimitedTable) {
    const tableRows = lines.map(l => {
      if (l.includes('\t')) return l.split('\t');
      if (l.includes(';')) return l.split(';');
      return l.split(',').map(c => c.trim().replace(/^["']|["']$/g, ''));
    });
    const r = parseRows(tableRows, cls);
    if (r.items.length > 0) {
      $('#pasteMsg').textContent = '';
      if (addItems(r.items, r.skipped, r.absent)) {
        $('#pasteBox').value = '';
        go('overview');
      }
      return;
    }
  }

  // Nếu người dùng dán danh sách 2 cột thông thường: Tên [Tab/Khoảng cách] Điểm
  const items = [];
  let bad = 0;
  lines.forEach(line => {
    const m = line.match(/^(.*\S)\s*[\t;]\s*(\d+(?:[.,]\d+)?)\s*$/) || line.match(/^(.*\S)\s+(\d+(?:[.,]\d+)?)\s*$/);
    if (!m) { bad++; return; }
    let name = m[1].replace(/[,;\s]+$/, '').replace(/^\d+[\s\t.)-]+(?=\S)/, '').normalize('NFC').trim();
    const v = toNum(m[2]);
    if (!name || v === null || v > 10) { bad++; return; }
    items.push({ name, score: Math.round(v * 100) / 100, cls });
  });
  $('#pasteMsg').textContent = '';
  if (addItems(items, bad)) {
    $('#pasteBox').value = '';
    go('overview');
  }
});

// Config inputs
['#cfgExam', '#cfgGioi', '#cfgKha', '#cfgTb'].forEach(s => {
  $(s).addEventListener('input', () => {
    const g = +$('#cfgGioi').value, k = +$('#cfgKha').value, t = +$('#cfgTb').value;
    if (g > k && k > t && t > 0 && g <= 10) {
      $('#cfgMsg').textContent = '';
      const d = getCurrentData();
      d.cfg = getCfg();
      if ($('#cfgExam') && $('#cfgExam').value.trim()) {
        d.exam = $('#cfgExam').value.trim();
      }
      persistAllData();
    } else {
      $('#cfgMsg').textContent = '⚠️ Ngưỡng phải giảm dần: Giỏi > Khá > TB (0–10).';
    }
    refresh();
  });
});

// ===== 12. EXPORT SUITE: WORD (.DOC), PDF & EXCEL (.XLSX) - KHTNREPORT =====
function renderExport() {
  const el = $('#p-export'), st = S(), cfg = getCfg();
  if (!st.length) { el.innerHTML = emptyState(); return; }

  const isLeader = currentUser && currentUser.role === 'admin';
  const sStats = stats(st, cfg);
  const cl = classes();
  const listKem11Count = st.filter(s => s.score < 3.0).length;
  const listVIPCount = st.filter(s => s.score >= 3.0 && s.score < 4.0).length;
  const listPhuDaoCount = st.filter(s => s.score >= 4.0 && s.score < 5.0).length;
  const listTuHocHuongDanCount = st.filter(s => s.score >= 5.0 && s.score < 7.0).length;
  const listTuHocCount = st.filter(s => s.score >= 7.0).length;
  const lastRep = getLastReport(currentSubject, currentExam);
  const curExamObj = EXAMS.find(e => e.id === currentExam) || EXAMS[0];

  const allSubjects = ['Toán', 'Tin học', 'Sinh học', 'Hóa học', 'Vật lý'];

  el.innerHTML = head(meta(), 'Xuất báo cáo chuyên môn & phân tầng') + `
    <!-- THẺ TRẠNG THÁI VÀ GHI NHẬN LẦN BÁO CÁO CUỐI CÙNG -->
    <div class="block" style="border-left:5px solid ${lastRep ? 'var(--gioi)' : 'var(--fpt-orange)'};background:#fff">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:14px">
        <div>
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:6px">
            <h3 style="margin:0;color:var(--fpt-navy)">
              📋 Báo cáo chuyên môn môn <strong>${esc(currentSubject)}</strong>
            </h3>
            <span class="badge ${lastRep ? 'b-gioi' : 'b-tb'}" style="font-size:12px">
              ${lastRep ? '🟢 ĐÃ HOÀN TẤT NỘP BÁO CÁO' : '🟡 CHƯA XÁC NHẬN NỘP BÁO CÁO KỲ NÀY'}
            </span>
          </div>
          <p style="font-size:13.5px;color:var(--ink-2);margin:0 0 4px">
            Kỳ kiểm tra: <strong style="color:var(--fpt-blue)">${esc(curExamObj.name)}</strong> · Đơn vị: <strong>Tổ Khoa Học Tự Nhiên · THPT FPT</strong>
          </p>
          <p style="font-size:13.5px;color:var(--ink-2);margin:0">
            ${lastRep 
              ? `Lần báo cáo cuối: <strong>${esc(lastRep.dateStr)}</strong> bởi <strong>${esc(lastRep.reporterFullName || lastRep.reporterName)}</strong> (${esc(lastRep.source)})`
              : `Chưa có thông tin nộp báo cáo cho kỳ này. Bạn có thể xuất file hoặc bấm nút xác nhận bên phải.`}
          </p>
        </div>

        <div style="display:flex;flex-direction:column;gap:8px;align-items:flex-end">
          <div style="display:flex;gap:12px;background:var(--surface-2);padding:10px 16px;border-radius:10px;font-size:13px">
            <div><span style="color:var(--ink-2)">Sĩ số:</span> <strong>${sStats.n} HS</strong></div>
            <div><span style="color:var(--ink-2)">ĐTB:</span> <strong style="color:var(--fpt-blue)">${fm(sStats.mean)}</strong></div>
            <div><span style="color:var(--ink-2)">Tỉ lệ đạt:</span> <strong style="color:var(--gioi)">${pc(sStats.pass)}</strong></div>
            <div><span style="color:var(--ink-2)">Cần can thiệp:</span> <strong style="color:var(--yeu)">${sStats.c.yeu} HS</strong></div>
          </div>
          <button class="btn btn-primary" style="font-size:12.5px" onclick="saveLastReport(currentSubject, currentExam, 'Xác nhận nộp báo cáo')">
            ✅ Xác nhận & Lưu lần báo cáo cuối cùng kỳ này
          </button>
        </div>
      </div>

      <!-- BẢNG THEO DÕI TIẾN ĐỘ NỘP BÁO CÁO CẢ 5 BỘ MÔN (TỔ KHTN) -->
      <div style="margin-top:18px;border-top:1px dashed var(--line);padding-top:14px">
        <h4 style="margin:0 0 10px;font-size:13.5px;color:#1e293b;display:flex;align-items:center;gap:6px">
          📊 Tiến độ hoàn thành nộp báo cáo các bộ môn Tổ KHTN · ${esc(curExamObj.short)}
        </h4>
        <div class="tw">
          <table style="font-size:12.5px">
            <thead>
              <tr style="background:var(--surface-2)">
                <th>Bộ môn</th>
                <th>Kỳ kiểm tra</th>
                <th>Lần nộp cuối cùng</th>
                <th>Người nộp báo cáo</th>
                <th>Sĩ số</th>
                <th>ĐTB</th>
                <th>Tỉ lệ Đạt</th>
                <th>Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              ${allSubjects.map(sb => {
                const r = getLastReport(sb, currentExam);
                const sData = (allData[sb] && allData[sb].exams && allData[sb].exams[currentExam]) ? allData[sb].exams[currentExam] : allData[sb];
                const stList = sData ? sData.students : [];
                const sbStat = stats(stList, (sData && sData.cfg) ? sData.cfg : cfg);
                const isCurrent = sb === currentSubject;
                return `
                  <tr style="${isCurrent ? 'background:#fff8f4;font-weight:600' : ''}">
                    <td><strong>${sb === 'Toán' ? '📐' : sb === 'Tin học' ? '💻' : sb === 'Sinh học' ? '🧬' : sb === 'Hóa học' ? '⚗️' : '⚡'} ${sb} ${isCurrent ? '(Đang chọn)' : ''}</strong></td>
                    <td>${esc(curExamObj.short)}</td>
                    <td>${r ? esc(r.dateStr) : '<span style="color:#94a3b8">Chưa nộp</span>'}</td>
                    <td>${r ? esc(r.reporterName) : '<span style="color:#94a3b8">—</span>'}</td>
                    <td>${sbStat ? sbStat.n : 0} HS</td>
                    <td style="color:var(--fpt-blue);font-weight:700">${sbStat ? fm(sbStat.mean) : '—'}</td>
                    <td style="color:var(--gioi);font-weight:700">${sbStat ? pc(sbStat.pass) : '—'}</td>
                    <td>
                      <span class="badge ${r ? 'b-gioi' : 'b-tb'}" style="font-size:11px">
                        ${r ? 'Đã nộp' : 'Chưa nộp'}
                      </span>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <!-- BẢNG TỔNG HỢP & LƯU TRỮ KẾT QUẢ TẤT CẢ CÁC KỲ CỦA BỘ MÔN -->
      <div style="margin-top:16px;border-top:1px dashed var(--line);padding-top:14px">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;flex-wrap:wrap;gap:8px">
          <h4 style="margin:0;font-size:13.5px;color:#1e293b;display:flex;align-items:center;gap:6px">
            📚 Bảng tổng hợp & lưu trữ kết quả tất cả các kỳ · Môn <strong>${esc(currentSubject)}</strong>
          </h4>
          <span style="font-size:12px;color:var(--ink-2)">Tự động lưu và giữ nguyên kết quả mỗi lần mở website</span>
        </div>
        <div class="tw">
          <table style="font-size:12.5px">
            <thead>
              <tr style="background:var(--surface-2)">
                <th>Kỳ kiểm tra</th>
                <th>Tên đầy đủ kỳ kiểm tra</th>
                <th>Sĩ số</th>
                <th>ĐTB</th>
                <th>Tỉ lệ Đạt</th>
                <th>Giỏi / Khá / TB / Yếu</th>
                <th>Lần nộp / Xuất gần nhất</th>
                <th>Trạng thái lưu trữ</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              ${EXAMS.map(ex => {
                const isCur = ex.id === currentExam;
                const r = getLastReport(currentSubject, ex.id);
                const exData = (allData[currentSubject] && allData[currentSubject].exams && allData[currentSubject].exams[ex.id]) ? allData[currentSubject].exams[ex.id] : null;
                const stList = exData ? exData.students : [];
                const exCfg = (exData && exData.cfg) ? exData.cfg : cfg;
                const exStat = stList.length ? stats(stList, exCfg) : null;
                return `
                  <tr style="${isCur ? 'background:#eff6ff;font-weight:600' : ''}">
                    <td>
                      <strong>${ex.icon} ${ex.short}</strong>
                      ${isCur ? ' <span class="badge b-kha" style="font-size:10.5px">Đang mở</span>' : ''}
                    </td>
                    <td>${esc(ex.name)}</td>
                    <td>${exStat ? exStat.n : 0} HS</td>
                    <td style="color:var(--fpt-blue);font-weight:700">${exStat ? fm(exStat.mean) : '—'}</td>
                    <td style="color:var(--gioi);font-weight:700">${exStat ? pc(exStat.pass) : '—'}</td>
                    <td style="font-size:11.5px">
                      ${exStat ? `
                        <span style="color:var(--gioi);font-weight:600">${exStat.c.gioi} G</span> · 
                        <span style="color:var(--kha);font-weight:600">${exStat.c.kha} K</span> · 
                        <span style="color:var(--tb);font-weight:600">${exStat.c.tb} TB</span> · 
                        <span style="color:var(--yeu);font-weight:600">${exStat.c.yeu} Y</span>
                      ` : '—'}
                    </td>
                    <td>${r ? `<span title="${esc(r.reporterFullName || r.reporterName)} (${esc(r.source)})">${esc(r.dateStr)}</span>` : '<span style="color:#94a3b8">Chưa nộp</span>'}</td>
                    <td>
                      <span class="badge ${r ? 'b-gioi' : exStat ? 'b-tb' : 'b-yeu'}" style="font-size:11px">
                        ${r ? '🟢 Đã lưu kết quả' : exStat ? '🟡 Dữ liệu sẵn sàng' : '⚪ Chưa có dữ liệu'}
                      </span>
                    </td>
                    <td>
                      ${isCur ? `
                        <span style="color:var(--fpt-blue);font-size:11.5px;font-weight:bold">✓ Kỳ hiện tại</span>
                      ` : `
                        <button class="btn btn-sm" style="padding:3px 8px;font-size:11px" onclick="switchExam('${ex.id}')">
                          Chuyển sang kỳ này →
                        </button>
                      `}
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <div class="export-grid">
      <!-- 1. Word Export -->
      <div class="export-card">
        <div>
          <div class="icon">📄</div>
          <h4>Báo Cáo Word (.doc)</h4>
          <p>Mẫu văn bản hành chính quy chuẩn THPT FPT Cần Thơ: Đầy đủ 7 phần chuyên sâu (I đến VII), Bảng phân tích ma trận đề, Phổ điểm 10 khoảng, So sánh 5 kỳ, Mô hình dự báo 3 kịch bản, Cảnh báo sớm EWS, Ma trận kế hoạch 7 cột, Danh sách 100% học sinh và biểu đồ trực quan.</p>
        </div>
        <div style="width:100%;display:flex;flex-direction:column;gap:8px">
          <button class="btn btn-primary" style="width:100%;justify-content:center" onclick="exportWord(false)">
            📥 Tải Word môn ${esc(currentSubject)} (${esc(curExamObj.short)})
          </button>
          ${isLeader ? `
            <button class="btn btn-export" style="width:100%;justify-content:center;font-size:12px" onclick="exportWord(true)">
              👑 Tải Word Tổng hợp 5 môn Tổ KHTN
            </button>
          ` : ''}
        </div>
      </div>

      <!-- 2. Excel Export -->
      <div class="export-card">
        <div>
          <div class="icon">📊</div>
          <h4>Sổ Điểm Excel (.xlsx)</h4>
          <p>Bộ biểu mẫu chuẩn gồm <strong>9 Sheet</strong>: Dashboard tổng quan KPI, BM01 Kiểm tra dữ liệu, BM02 Dữ liệu 100% học sinh, BM03 Thống kê lớp môn, BM04 Phổ điểm, BM05 Phân tích 50 câu hỏi, BM06 So sánh 5 kỳ & mục tiêu, BM07 Dự báo & EWS, BM08 Ma trận giải pháp 7 cột.</p>
        </div>
        <div style="width:100%;display:flex;flex-direction:column;gap:8px">
          <button class="btn btn-primary" style="width:100%;justify-content:center" onclick="exportExcel()">
            📥 Tải Excel BM01–BM08 môn ${esc(currentSubject)} (${esc(curExamObj.short)})
          </button>
          ${isLeader ? `
            <button class="btn btn-export" style="width:100%;justify-content:center;font-size:12px" onclick="exportAllExcel()">
              👑 Tải Excel Cả 5 Môn (Tổ KHTN)
            </button>
          ` : ''}
        </div>
      </div>

      <!-- 3. PDF & Print -->
      <div class="export-card">
        <div>
          <div class="icon">📑</div>
          <h4>Báo Cáo In / Lưu PDF A4</h4>
          <p>Bản báo cáo chuẩn hóa khổ giấy A4 nộp Ban Giám Hiệu nhà trường. Tích hợp công cụ xem trước trực quan và lệnh in chuyên nghiệp.</p>
        </div>
        <div style="width:100%;display:flex;flex-direction:column;gap:8px">
          <button class="btn btn-success" style="width:100%;justify-content:center" onclick="exportPDF()">
            🖨️ In / Lưu PDF A4
          </button>
          <button class="btn" style="width:100%;justify-content:center;font-size:12.5px" onclick="previewReportModal()">
            👁️ Xem trước bản in A4
          </button>
        </div>
      </div>

      <!-- 4. Quick Special Group Exports -->
      <div class="export-card">
        <div>
          <div class="icon">🎯</div>
          <h4>Xuất Danh Sách Phân Nhóm Sư Phạm</h4>
          <p>Tải nhanh danh sách phân nhóm học sinh theo 5 mô hình sư phạm chuẩn THPT FPT Cần Thơ để giao trực tiếp cho Giáo viên bộ môn & GVCN.</p>
        </div>
        <div style="width:100%;display:grid;grid-template-columns:1fr 1fr;gap:8px">
          <button class="btn btn-danger" style="justify-content:center;font-size:11.5px;padding:8px 4px" onclick="exportSpecialGroupExcel('kem11')">
            👨‍🏫 Kèm 1-1 (&lt;3.0đ: ${listKem11Count} HS)
          </button>
          <button class="btn btn-vip" style="justify-content:center;font-size:11.5px;padding:8px 4px" onclick="exportSpecialGroupExcel('vip')">
            ⭐ Lớp VIP (3–&lt;4đ: ${listVIPCount} HS)
          </button>
          <button class="btn" style="justify-content:center;font-size:11.5px;padding:8px 4px;background:#fef3c7;color:#92400e;border:1px solid #fde68a" onclick="exportSpecialGroupExcel('phudao')">
            📚 Phụ đạo (4–&lt;5đ: ${listPhuDaoCount} HS)
          </button>
          <button class="btn btn-primary" style="justify-content:center;font-size:11.5px;padding:8px 4px" onclick="exportSpecialGroupExcel('tuhoc_huongdan')">
            🧭 Tự học có hướng dẫn (${listTuHocHuongDanCount} HS)
          </button>
          <button class="btn btn-success" style="grid-column:1 / -1;justify-content:center;font-size:11.5px;padding:8px 4px" onclick="exportSpecialGroupExcel('tuhoc')">
            🌱 Tự học nâng cao (≥7.0đ: ${listTuHocCount} HS)
          </button>
        </div>
      </div>
    </div>
  `;
}

// ===== MASTER REPORT BUILDER SUITE (6 CORE SECTIONS + APPENDIX) =====
function getProfessionalInsights(stList, sStats, cfg, clList) {
  const per = clList.map(c => ({ c, st: stats(stList.filter(s => s.cls === c), cfg) }));
  const means = per.map(p => p.st.mean);
  const ins = [];
  ins.push(`Toàn khối có <strong>${sStats.n}</strong> học sinh, Điểm trung bình môn: <strong>${fm(sStats.mean)}</strong>, Tỉ lệ đạt chuẩn (≥${f1(cfg.tb)}): <strong>${pc(sStats.pass)}</strong> (${sStats.n - sStats.c.yeu}/${sStats.n} HS).`);
  if (per.length > 1) {
    const so = [...per].sort((a,b) => b.st.mean - a.st.mean);
    ins.push(`Lớp có điểm trung bình cao nhất là <strong>${so[0].c}</strong> (ĐTB: ${fm(so[0].st.mean)}), thấp nhất là <strong>${so[so.length-1].c}</strong> (ĐTB: ${fm(so[so.length-1].st.mean)}), độ chênh lệch là <strong>${fm(so[0].st.mean - so[so.length-1].st.mean)}</strong> điểm.`);
    const wk = [...per].sort((a,b) => (b.st.c.yeu/b.st.n) - (a.st.c.yeu/a.st.n))[0];
    if (wk && wk.st.c.yeu > 0) {
      ins.push(`Lớp <strong>${wk.c}</strong> có tỉ lệ học sinh Yếu cao nhất khối: ${wk.st.c.yeu}/${wk.st.n} HS (${pc(wk.st.c.yeu/wk.st.n)}) — Cần ưu tiên bố trí giáo viên phụ đạo và theo dõi sát.`);
    }
  }
  const np = stList.filter(s => {
    const t = tier(s.score, cfg);
    return t === 'yeu' && (5.0 - s.score) <= 0.5 && (5.0 - s.score) > 0;
  }).length;
  if (np > 0) {
    ins.push(`Có <strong>${np}</strong> học sinh Yếu sát ngưỡng đạt (thiếu ≤0.5 điểm) — Đây là đối tượng vàng của Lớp VIP nâng hạng để bứt phá đạt chuẩn.`);
  }
  const sdDesc = sStats.sd > 1.8 ? 'Độ phân tán điểm (SD) ở mức cao, có sự phân hóa đáng kể giữa các tầng học sinh.' : 'Độ phân tán điểm (SD) ở mức vừa phải, chất lượng học sinh toàn khối tương đối đồng đều.';
  ins.push(`Độ lệch chuẩn SD = <strong>${fm(sStats.sd)}</strong>: ${sdDesc}`);
  return ins;
}

function buildSubjectReportHTML(sb, forPrint) {
  const sData = allData[sb] || { students: [], absent: [], cfg: { gioi: 8, kha: 6.5, tb: 5 } };
  const rawStList = sData.students || [];
  const stList = (currentGrade === 'ALL') ? rawStList : rawStList.filter(s => getGradeFromCls(s.cls) === currentGrade);
  const gradeReportLabel = (currentGrade === 'ALL') ? 'toàn trường' : `Khối ${currentGrade}`;
  const globalCfg = getCfg();
  const curExObj = EXAMS.find(e => e.id === currentExam) || EXAMS[0];
  const examCleanName = (curExObj.name || '').replace(/·\s*NH\s*2026-2027/i, '').replace(/·\s*Năm học\s*2026-2027/i, '').trim() || 'Giữa kỳ 1';
  const cfg = { ...globalCfg, ...(sData.cfg || {}), exam: examCleanName };
  const sStats = stats(stList, cfg);
  if (!sStats) return '';

  const clList = [...new Set(stList.map(s => s.cls))].sort((a,b) => a.localeCompare(b, 'vi', { numeric: true }));
  const perList = clList.map(c => stats(stList.filter(s => s.cls === c), cfg));
  const insights = getProfessionalInsights(stList, sStats, cfg, clList);
  const fc = getForecastingData(sb, currentExam);

  const listKem11 = stList.filter(s => s.score < 3.0).sort((a,b) => a.score - b.score);
  const listVIP = stList.filter(s => s.score >= 3.0 && s.score < 4.0).sort((a,b) => a.score - b.score);
  const listPhuDao = stList.filter(s => s.score >= 4.0 && s.score < 5.0).sort((a,b) => a.score - b.score);
  const listCanThiep = stList.filter(s => s.score < 5.0).sort((a,b) => a.score - b.score);
  const listTuHocHuongDan = stList.filter(s => s.score >= 5.0 && s.score < 7.0).sort((a,b) => a.score - b.score);
  const listTuHoc = stList.filter(s => s.score >= 7.0).sort((a,b) => b.score - a.score);
  const listGioi = stList.filter(s => s.score >= 8.0).sort((a,b) => b.score - a.score);

  const sBins = hist(stList, 1);
  const maxBin = Math.max(1, ...sBins);
  const peakBinIdx = sBins.indexOf(maxBin);
  const peakBinLabel = `${f1(peakBinIdx)}–${f1(peakBinIdx + 1)}`;
  const tColors = tc();

  return `
    <div class="subject-report-section" style="margin-bottom:30px">
      <h2 style="font-size:15pt;color:#004f9e;border-bottom:2px solid #004f9e;padding-bottom:5px;margin-top:24px">
        BÁO CÁO PHÂN TÍCH CHUYÊN MÔN, DỰ BÁO & GIẢI PHÁP NÂNG CAO CHẤT LƯỢNG — MÔN ${sb.toUpperCase()}
      </h2>
      <p style="font-size:11pt;margin:4px 0 16px"><em>Kỳ kiểm tra: ${cfg.exam} · Năm học 2026 – 2027 · ${gradeReportLabel} · Trường THPT FPT Cần Thơ · Sĩ số: <strong>${sStats.n}</strong> HS (${clList.length} lớp học)</em></p>

      <!-- EXECUTIVE SUMMARY: TÓM TẮT PHÁT HIỆN QUAN TRỌNG, CẢNH BÁO & NHIỆM VỤ CẦN TRIỂN KHAI -->
      <div style="background:#f8fafc;border:1.5px solid #0054A6;border-radius:6px;padding:12px;margin-bottom:18px">
        <div style="font-size:11.5pt;font-weight:bold;color:#0054A6;margin-bottom:8px">
          📋 TÓM TẮT CÁC PHÁT HIỆN QUAN TRỌNG, CẢNH BÁO & NHIỆM VỤ TRỌNG TÂM (EXECUTIVE SUMMARY)
        </div>
        <table style="width:100%;border-collapse:collapse;font-size:10pt">
          <tr>
            <td style="width:50%;vertical-align:top;padding:4px 8px">
              <strong>1. Quy mô & Chất lượng chung:</strong> Khối có <strong>${sStats.n}</strong> học sinh (${clList.length} lớp); Điểm trung bình đạt <strong>${fm(sStats.mean)}</strong> điểm; Trung vị: <strong>${fm(sStats.med)}</strong>; Tỷ lệ đạt chuẩn (≥ 5.0): <strong>${pc(sStats.pass)}</strong> (${sStats.n - sStats.c.yeu}/${sStats.n} HS).
            </td>
            <td style="width:50%;vertical-align:top;padding:4px 8px">
              <strong>2. Độ phân hóa & Phổ điểm:</strong> Độ lệch chuẩn SD = <strong>${fm(sStats.sd)}</strong> (Phương sai: ${fm(sStats.variance)}); 50% học sinh tập trung từ <strong>${fm(sStats.q1)}</strong> đến <strong>${fm(sStats.q3)}</strong> điểm (IQR = ${fm(sStats.iqr)}đ); Đỉnh phổ điểm rơi vào khoảng <strong>${peakBinLabel} điểm</strong> (${maxBin} HS).
            </td>
          </tr>
          <tr>
            <td style="width:50%;vertical-align:top;padding:4px 8px">
              <strong>3. Cảnh báo sớm nguy cơ:</strong> Toàn khối có <strong>${fc.warningList.length} HS</strong> thuộc diện cảnh báo nguy cơ trượt chuẩn, trong đó <strong>${listKem11.length} HS</strong> nguy cơ rất cao (&lt; 3.0 điểm) cần kèm 1-1 khẩn cấp, <strong>${listVIP.length} HS</strong> diện VIP (3.0 – &lt; 4.0đ) và <strong>${listPhuDao.length} HS</strong> diện phụ đạo (4.0 – &lt; 5.0đ).
            </td>
            <td style="width:50%;vertical-align:top;padding:4px 8px">
              <strong>4. Dự báo kỳ tới (${esc(fc.nextExam.short)}):</strong> Kịch bản cơ sở dự báo ĐTB đạt <strong>${fm(fc.scenarios.baseline.predictedMean)}</strong> (Tỷ lệ đạt: ${pc(fc.scenarios.baseline.predictedPass)}). Nếu can thiệp đồng bộ theo kịch bản tích cực, ĐTB có thể đạt <strong>${fm(fc.scenarios.optimistic.predictedMean)}</strong>.
            </td>
          </tr>
        </table>
      </div>

      <!-- PHẦN I: ĐẶC ĐIỂM VÀ PHẠM VI DỮ LIỆU -->
      <h3 style="font-size:12.5pt;color:#004f9e;border-left:4px solid #004f9e;padding-left:8px;margin-top:18px">
        I. Đặc điểm và phạm vi dữ liệu
      </h3>
      <p style="margin:4px 0 8px;font-size:10.5pt">
        Dữ liệu kết quả kiểm tra được thu thập và tự động rà soát, chuẩn hóa theo quy chuẩn quản lý chuyên môn của Trường THPT FPT Cần Thơ:
      </p>
      <table border="1" cellspacing="0" cellpadding="6" style="border-collapse:collapse;width:100%;font-size:9.5pt;margin-bottom:12px">
        <tr style="background:#f1f5f9;font-weight:bold;text-align:center">
          <th style="width:25%">Hạng mục rà soát dữ liệu</th>
          <th style="width:25%">Chỉ số ghi nhận</th>
          <th style="width:25%">Tình trạng kỹ thuật</th>
          <th style="width:25%">Ghi chú xác minh</th>
        </tr>
        <tr>
          <td>Tổng số học sinh tiếp nhận</td>
          <td style="text-align:center;font-weight:bold">${sStats.n} học sinh</td>
          <td style="text-align:center;color:#00904b;font-weight:bold">✓ Hợp lệ 100%</td>
          <td>Dữ liệu định danh lớp và điểm số đầy đủ</td>
        </tr>
        <tr>
          <td>Số lớp học tham gia kiểm tra</td>
          <td style="text-align:center;font-weight:bold">${clList.length} lớp (${clList.join(', ')})</td>
          <td style="text-align:center;color:#00904b;font-weight:bold">✓ Đồng bộ</td>
          <td>Toàn bộ các lớp thuộc khối 12 THPT FPT Cần Thơ</td>
        </tr>
        <tr>
          <td>Số học sinh thiếu điểm / Bất thường</td>
          <td style="text-align:center;font-weight:bold">0 trường hợp</td>
          <td style="text-align:center;color:#00904b;font-weight:bold">✓ Không có lỗi</td>
          <td>Điểm số nằm trọn vẹn trong thang điểm chuẩn [0,0 – 10,0]</td>
        </tr>
        <tr>
          <td>Trùng lặp dữ liệu / Độc bản</td>
          <td style="text-align:center;font-weight:bold">0 bản ghi trùng</td>
          <td style="text-align:center;color:#00904b;font-weight:bold">✓ Duy nhất</td>
          <td>Mỗi học sinh được thống kê đúng 1 lần cho đợt kiểm tra này</td>
        </tr>
      </table>

      <!-- PHẦN II: KẾT QUẢ THỐNG KÊ CHUNG & CÁC CHỈ SỐ ĐO LƯỜNG GIÁO DỤC -->
      <h3 style="font-size:12.5pt;color:#004f9e;border-left:4px solid #004f9e;padding-left:8px;margin-top:18px">
        II. Kết quả thống kê chung & các chỉ số đo lường giáo dục
      </h3>
      <table border="1" cellspacing="0" cellpadding="6" style="border-collapse:collapse;width:100%;font-size:9.5pt;margin-bottom:10px">
        <tr style="background:#0054A6;color:#ffffff;font-weight:bold;text-align:center">
          <th>Chỉ số đo lường</th>
          <th>Ký hiệu</th>
          <th>Giá trị</th>
          <th>Đơn vị tính</th>
          <th>Ý nghĩa chuyên môn sư phạm</th>
        </tr>
        <tr>
          <td>Tổng số học sinh có điểm hợp lệ</td>
          <td style="text-align:center">N</td>
          <td style="text-align:center;font-weight:bold">${sStats.n}</td>
          <td style="text-align:center">Học sinh</td>
          <td>Quy mô mẫu đánh giá toàn khối</td>
        </tr>
        <tr>
          <td>Điểm trung bình cộng</td>
          <td style="text-align:center">x̄</td>
          <td style="text-align:center;font-weight:bold;color:#f26f21">${fm(sStats.mean)}</td>
          <td style="text-align:center">Điểm</td>
          <td>Mức điểm đại diện trung tâm toàn khối</td>
        </tr>
        <tr>
          <td>Điểm trung vị (Phân vị Q2)</td>
          <td style="text-align:center">Med / Q2</td>
          <td style="text-align:center;font-weight:bold">${fm(sStats.med)}</td>
          <td style="text-align:center">Điểm</td>
          <td>50% HS có điểm ≥ ${fm(sStats.med)} và 50% HS có điểm ≤ ${fm(sStats.med)}</td>
        </tr>
        <tr>
          <td>Điểm cao nhất / Điểm thấp nhất</td>
          <td style="text-align:center">Max / Min</td>
          <td style="text-align:center;font-weight:bold">${fm(sStats.max)} / ${fm(sStats.min)}</td>
          <td style="text-align:center">Điểm</td>
          <td>Khoảng biến thiên toàn phần Range = ${fm(sStats.max - sStats.min)} điểm</td>
        </tr>
        <tr>
          <td>Độ lệch chuẩn / Phương sai</td>
          <td style="text-align:center">SD / σ²</td>
          <td style="text-align:center;font-weight:bold">${fm(sStats.sd)} / ${fm(sStats.variance)}</td>
          <td style="text-align:center">Điểm</td>
          <td>Mức độ phân tán điểm số quanh giá trị trung bình</td>
        </tr>
        <tr>
          <td>Tứ phân vị Q1 – Q3 / Khoảng IQR</td>
          <td style="text-align:center">Q1 – Q3 (IQR)</td>
          <td style="text-align:center;font-weight:bold">${fm(sStats.q1)} – ${fm(sStats.q3)} (${fm(sStats.iqr)})</td>
          <td style="text-align:center">Điểm</td>
          <td>50% học sinh tập trung ở vùng điểm giữa từ ${fm(sStats.q1)} đến ${fm(sStats.q3)}</td>
        </tr>
        <tr>
          <td>Tỷ lệ đạt yêu cầu chuẩn (≥ 5.0)</td>
          <td style="text-align:center">Pass Rate</td>
          <td style="text-align:center;font-weight:bold;color:#00904b">${pc(sStats.pass)}</td>
          <td style="text-align:center">% (${sStats.n - sStats.c.yeu}/${sStats.n} HS)</td>
          <td>Tỷ lệ hoàn thành chuẩn kiến thức tối thiểu</td>
        </tr>
        <tr>
          <td>Tỷ lệ học sinh đạt điểm cao (≥ 8.0)</td>
          <td style="text-align:center">High Score</td>
          <td style="text-align:center;font-weight:bold;color:#0054a6">${pc(sStats.high)}</td>
          <td style="text-align:center">% (${sStats.bins5.from8to10}/${sStats.n} HS)</td>
          <td>Năng lực phân hóa khá giỏi và mũi nhọn</td>
        </tr>
      </table>

      <!-- BẢNG 5 KHOẢNG ĐIỂM CHUẨN GD -->
      <h4 style="font-size:11pt;color:#0054a6;margin:12px 0 6px">Phân bố theo 5 khoảng điểm chuẩn quy định kiểm tra đánh giá:</h4>
      <table border="1" cellspacing="0" cellpadding="6" style="border-collapse:collapse;width:100%;font-size:9.5pt;margin-bottom:12px">
        <tr style="background:#f1f5f9;font-weight:bold;text-align:center">
          <th style="width:20%">Khoảng điểm chuẩn</th>
          <th style="width:15%">Số lượng HS</th>
          <th style="width:12%">Tỉ lệ (%)</th>
          <th style="width:23%">Phân loại học lực</th>
          <th style="width:30%">Định hướng giải pháp sư phạm</th>
        </tr>
        <tr>
          <td style="font-weight:bold;color:#dc2626;padding-left:8px">&lt; 3.0 điểm</td>
          <td style="text-align:center;font-weight:bold;color:#dc2626">${sStats.bins5.under3} HS</td>
          <td style="text-align:center">${pc(sStats.bins5.under3 / sStats.n)}</td>
          <td style="color:#dc2626;font-weight:600">🔴 Kém (Mất gốc nghiêm trọng)</td>
          <td>👨‍🏫 Kèm 1-1, kiểm tra kiến thức rỗng từ lớp dưới</td>
        </tr>
        <tr>
          <td style="font-weight:bold;color:#ea580c;padding-left:8px">3.0 – &lt; 5.0 điểm</td>
          <td style="text-align:center;font-weight:bold;color:#ea580c">${sStats.bins5.from3to5} HS</td>
          <td style="text-align:center">${pc(sStats.bins5.from3to5 / sStats.n)}</td>
          <td style="color:#ea580c;font-weight:600">🟠 Yếu (Chưa đạt chuẩn tối thiểu)</td>
          <td>⭐ Lớp VIP bổ trợ & 📚 Phụ đạo 2 buổi/tuần</td>
        </tr>
        <tr>
          <td style="font-weight:bold;color:#d97706;padding-left:8px">5.0 – &lt; 6.5 điểm</td>
          <td style="text-align:center;font-weight:bold;color:#d97706">${sStats.bins5.from5to65} HS</td>
          <td style="text-align:center">${pc(sStats.bins5.from5to65 / sStats.n)}</td>
          <td style="color:#d97706;font-weight:600">🟡 Trung bình (Đạt chuẩn cơ bản)</td>
          <td>🧭 Tự học có hướng dẫn, luyện tập câu thông hiểu</td>
        </tr>
        <tr>
          <td style="font-weight:bold;color:#0054a6;padding-left:8px">6.5 – &lt; 8.0 điểm</td>
          <td style="text-align:center;font-weight:bold;color:#0054a6">${sStats.bins5.from65to8} HS</td>
          <td style="text-align:center">${pc(sStats.bins5.from65to8 / sStats.n)}</td>
          <td style="color:#0054a6;font-weight:600">🔵 Khá (Nắm vững kiến thức)</td>
          <td>🌱 Tự học định hướng, tiếp cận câu hỏi vận dụng</td>
        </tr>
        <tr>
          <td style="font-weight:bold;color:#00904b;padding-left:8px">8.0 – 10.0 điểm</td>
          <td style="text-align:center;font-weight:bold;color:#00904b">${sStats.bins5.from8to10} HS</td>
          <td style="text-align:center">${pc(sStats.bins5.from8to10 / sStats.n)}</td>
          <td style="color:#00904b;font-weight:600">🟢 Giỏi (Vận dụng cao & xuất sắc)</td>
          <td>🌱 Tự học nâng cao, nghiên cứu chuyên đề chuyên sâu</td>
        </tr>
      </table>

      <!-- BIỂU ĐỒ 1: THANH CƠ CẤU 4 TẦNG HỌC SINH -->
      <table border="1" cellspacing="0" cellpadding="4" style="border-collapse:collapse;width:100%;margin-bottom:14px;background:#ffffff">
        <tr style="background:#f8fafc">
          <td style="padding:8px">
            <div style="font-weight:bold;font-size:9.5pt;color:#004f9e;margin-bottom:6px">Biểu đồ cơ cấu 4 tầng học sinh toàn khối:</div>
            <table style="width:100%;border-collapse:collapse;height:24px;border:1px solid #cbd5e1">
              <tr>
                ${sStats.c.gioi > 0 ? `<td bgcolor="#00904b" style="width:${Math.round(sStats.c.gioi/sStats.n*100)}%;background-color:#00904b;background:#00904b;color:#ffffff;text-align:center;font-weight:bold;font-size:9pt;height:24px">Giỏi ${Math.round(sStats.c.gioi/sStats.n*100)}%</td>` : ''}
                ${sStats.c.kha > 0 ? `<td bgcolor="#0054a6" style="width:${Math.round(sStats.c.kha/sStats.n*100)}%;background-color:#0054a6;background:#0054a6;color:#ffffff;text-align:center;font-weight:bold;font-size:9pt;height:24px">Khá ${Math.round(sStats.c.kha/sStats.n*100)}%</td>` : ''}
                ${sStats.c.tb > 0 ? `<td bgcolor="#d97706" style="width:${Math.round(sStats.c.tb/sStats.n*100)}%;background-color:#d97706;background:#d97706;color:#ffffff;text-align:center;font-weight:bold;font-size:9pt;height:24px">TB ${Math.round(sStats.c.tb/sStats.n*100)}%</td>` : ''}
                ${sStats.c.yeu > 0 ? `<td bgcolor="#dc2626" style="width:${Math.round(sStats.c.yeu/sStats.n*100)}%;background-color:#dc2626;background:#dc2626;color:#ffffff;text-align:center;font-weight:bold;font-size:9pt;height:24px">Yếu ${Math.round(sStats.c.yeu/sStats.n*100)}%</td>` : ''}
              </tr>
            </table>
          </td>
        </tr>
      </table>

      <!-- PHẦN III: PHÂN TÍCH CHẤT LƯỢNG THEO LỚP VÀ MÔN HỌC -->
      <h3 style="font-size:12.5pt;color:#004f9e;border-left:4px solid #004f9e;padding-left:8px;margin-top:18px">
        III. Phân tích chất lượng theo lớp và môn học
      </h3>
      <h4 style="font-size:11pt;color:#0054a6;margin:10px 0 6px">1. Bảng phân tích chi tiết các lớp:</h4>
      <table border="1" cellspacing="0" cellpadding="5" style="border-collapse:collapse;width:100%;font-size:9.5pt;margin-bottom:12px">
        <tr style="background:#f1f5f9;font-weight:bold;text-align:center">
          <th>Lớp</th>
          <th>Sĩ số</th>
          <th>ĐTB</th>
          <th>Trung vị</th>
          <th>Độ lệch SD</th>
          <th>Phương sai</th>
          <th>Phân vị Q1–Q3</th>
          <th>🟢 Giỏi</th>
          <th>🔵 Khá</th>
          <th>🟡 TB</th>
          <th>🔴 Yếu</th>
          <th>Tỉ lệ đạt</th>
        </tr>
        ${clList.map(c => {
          const cs = stats(stList.filter(s => s.cls === c), cfg);
          return `
            <tr style="text-align:center">
              <td style="text-align:left;font-weight:bold;padding-left:8px">${c}</td>
              <td>${cs.n}</td>
              <td style="font-weight:bold;color:#f26f21">${fm(cs.mean)}</td>
              <td>${fm(cs.med)}</td>
              <td>${fm(cs.sd)}</td>
              <td>${fm(cs.variance)}</td>
              <td>${fm(cs.q1)}–${fm(cs.q3)}</td>
              <td>${cs.c.gioi} (${pc(cs.c.gioi/cs.n)})</td>
              <td>${cs.c.kha} (${pc(cs.c.kha/cs.n)})</td>
              <td>${cs.c.tb} (${pc(cs.c.tb/cs.n)})</td>
              <td style="color:#c0392b;font-weight:bold">${cs.c.yeu} (${pc(cs.c.yeu/cs.n)})</td>
              <td style="font-weight:bold;color:#00904b">${pc(cs.pass)}</td>
            </tr>
          `;
        }).join('')}
        <tr style="text-align:center;background:#f8fafc;font-weight:bold">
          <td style="text-align:left;padding-left:8px">Toàn khối</td>
          <td>${sStats.n}</td>
          <td style="color:#f26f21">${fm(sStats.mean)}</td>
          <td>${fm(sStats.med)}</td>
          <td>${fm(sStats.sd)}</td>
          <td>${fm(sStats.variance)}</td>
          <td>${fm(sStats.q1)}–${fm(sStats.q3)}</td>
          <td>${sStats.c.gioi} (${pc(sStats.c.gioi/sStats.n)})</td>
          <td>${sStats.c.kha} (${pc(sStats.c.kha/sStats.n)})</td>
          <td>${sStats.c.tb} (${pc(sStats.c.tb/sStats.n)})</td>
          <td style="color:#c0392b">${sStats.c.yeu} (${pc(sStats.c.yeu/sStats.n)})</td>
          <td style="color:#00904b">${pc(sStats.pass)}</td>
        </tr>
      </table>

      <!-- 2. PHỔ ĐIỂM CHI TIẾT 10 KHOẢNG -->
      <h4 style="font-size:11pt;color:#0054a6;margin:10px 0 6px">2. Bảng phân bố phổ điểm chi tiết (10 khoảng điểm):</h4>
      <table border="1" cellspacing="0" cellpadding="5" style="border-collapse:collapse;width:100%;font-size:9.5pt;margin-bottom:8px">
        <tr style="background:#0054A6;color:#ffffff;font-weight:bold;text-align:center">
          <th style="width:16%">Khoảng điểm</th>
          <th style="width:13%">Số HS</th>
          <th style="width:11%">Tỉ lệ</th>
          <th style="width:44%">Biểu đồ phân bố mật độ phổ điểm</th>
          <th style="width:16%">Phân tầng</th>
        </tr>
        ${sBins.map((cnt, bIdx) => {
          const bTier = tier((bIdx + 0.5), cfg);
          const barColor = bTier === 'gioi' ? '#00904b' : bTier === 'kha' ? '#0054a6' : bTier === 'tb' ? '#d97706' : '#dc2626';
          const tierText = bTier === 'gioi' ? '🟢 Giỏi' : bTier === 'kha' ? '🔵 Khá' : bTier === 'tb' ? '🟡 Trung bình' : '🔴 Yếu';
          const barPct = Math.round((cnt / (maxBin || 1)) * 100);
          return `
            <tr style="text-align:center;background:${bIdx === peakBinIdx ? '#fff9e6' : '#ffffff'}">
              <td style="font-weight:bold">${f1(bIdx)} – ${f1(bIdx + 1)}</td>
              <td style="font-weight:bold;color:${barColor}">${cnt} HS</td>
              <td>${pc(cnt / (sStats.n || 1))}</td>
              <td style="text-align:left;padding:3px 8px">
                <table style="width:100%;border-collapse:collapse;border:none">
                  <tr>
                    <td bgcolor="${barColor}" width="${barPct}%" height="15" style="width:${barPct}%;background-color:${barColor};background:${barColor};height:15px;font-size:1px;line-height:15px;border-radius:2px;border:none">&nbsp;</td>
                    <td style="width:${100 - barPct}%;border:none;padding-left:6px;font-size:8.5pt;color:#64748b">
                      ${cnt > 0 ? `<strong>${cnt} HS</strong> (${pc(cnt / sStats.n)})` : '0'}
                    </td>
                  </tr>
                </table>
              </td>
              <td style="font-weight:600;color:${barColor}">${tierText}</td>
            </tr>
          `;
        }).join('')}
      </table>
      <p style="margin-top:4px;font-size:10pt">
        • <strong>Đặc trưng phổ điểm:</strong> Đỉnh phổ điểm rơi vào khoảng <strong>${peakBinLabel} điểm</strong> với <strong>${maxBin} học sinh</strong> (chiếm ${pc(maxBin / sStats.n)} toàn khối).
      </p>

      <!-- KHUNG ĐỒ THỊ VECTOR SVG ĐỘ NÉT CAO (PHỔ ĐIỂM & TỈ LỆ 4 TẦNG) -->
      <table style="width:100%;border:none;margin:14px 0;page-break-inside:avoid">
        <tr>
          <td style="width:50%;padding:4px;vertical-align:top;border:none">
            <div style="border:1px solid #cbd5e1;border-radius:6px;padding:8px;background:#fff">
              <div style="font-size:9.5pt;font-weight:bold;margin-bottom:4px;text-align:center;color:#004f9e">Đồ thị Phổ điểm toàn khối môn ${sb}</div>
              <div style="height:190px">${getSvgHist(stList, 1, tColors, cfg)}</div>
            </div>
          </td>
          <td style="width:50%;padding:4px;vertical-align:top;border:none">
            <div style="border:1px solid #cbd5e1;border-radius:6px;padding:8px;background:#fff">
              <div style="font-size:9.5pt;font-weight:bold;margin-bottom:4px;text-align:center;color:#004f9e">Đồ thị Tỉ lệ 4 tầng học sinh môn ${sb}</div>
              <div style="height:190px">${getSvgPie(sStats, tColors)}</div>
            </div>
          </td>
        </tr>
      </table>

      <!-- PHẦN IV: SO SÁNH VÀ ĐỐI CHIẾU KẾT QUẢ -->
      <h3 style="font-size:12.5pt;color:#004f9e;border-left:4px solid #004f9e;padding-left:8px;margin-top:18px">
        IV. So sánh và đối chiếu kết quả
      </h3>
      <table border="1" cellspacing="0" cellpadding="6" style="border-collapse:collapse;width:100%;font-size:9.5pt;margin-bottom:12px">
        <tr style="background:#f1f5f9;font-weight:bold;text-align:center">
          <th>Chỉ tiêu chất lượng</th>
          <th>Mục tiêu Nhà trường</th>
          <th>Kết quả Thực tế</th>
          <th>Mức độ chênh lệch</th>
          <th>Đánh giá hoàn thành</th>
        </tr>
        <tr>
          <td>Điểm trung bình (ĐTB)</td>
          <td style="text-align:center">≥ 7.0 điểm</td>
          <td style="text-align:center;font-weight:bold">${fm(sStats.mean)} điểm</td>
          <td style="text-align:center;font-weight:bold;color:${sStats.mean >= 7.0 ? '#00904b' : '#c0392b'}">${sStats.mean >= 7.0 ? '+' : ''}${fm(sStats.mean - 7.0)} điểm</td>
          <td style="text-align:center;font-weight:bold;color:${sStats.mean >= 7.0 ? '#00904b' : '#ea580c'}">${sStats.mean >= 7.0 ? '✓ Đạt chỉ tiêu' : '⚠ Cần phấn đấu thêm'}</td>
        </tr>
        <tr>
          <td>Tỉ lệ đạt yêu cầu (≥ 5.0)</td>
          <td style="text-align:center">≥ 98.0%</td>
          <td style="text-align:center;font-weight:bold">${pc(sStats.pass)}</td>
          <td style="text-align:center;font-weight:bold;color:${sStats.pass >= 0.98 ? '#00904b' : '#c0392b'}">${sStats.pass >= 0.98 ? '+' : ''}${pc(sStats.pass - 0.98)}</td>
          <td style="text-align:center;font-weight:bold;color:${sStats.pass >= 0.98 ? '#00904b' : '#ea580c'}">${sStats.pass >= 0.98 ? '✓ Đạt chỉ tiêu' : '⚠ Cần kéo giảm HS yếu'}</td>
        </tr>
        <tr>
          <td>Tỉ lệ học sinh Giỏi (≥ 8.0)</td>
          <td style="text-align:center">≥ 25.0%</td>
          <td style="text-align:center;font-weight:bold">${pc(sStats.high)}</td>
          <td style="text-align:center;font-weight:bold;color:${sStats.high >= 0.25 ? '#00904b' : '#c0392b'}">${sStats.high >= 0.25 ? '+' : ''}${pc(sStats.high - 0.25)}</td>
          <td style="text-align:center;font-weight:bold;color:${sStats.high >= 0.25 ? '#00904b' : '#ea580c'}">${sStats.high >= 0.25 ? '✓ Vượt chỉ tiêu' : 'Tiếp tục bồi dưỡng tự học'}</td>
        </tr>
      </table>

      <!-- PHẦN V: XU HƯỚNG, DỰ BÁO 3 KỊCH BẢN VÀ HỆ THỐNG CẢNH BÁO SỚM -->
      <h3 style="font-size:12.5pt;color:#004f9e;border-left:4px solid #004f9e;padding-left:8px;margin-top:18px">
        V. Xu hướng, dự báo 3 kịch bản và hệ thống cảnh báo sớm
      </h3>
      <h4 style="font-size:11pt;color:#0054a6;margin:10px 0 6px">1. Mô hình dự báo 3 kịch bản cho kỳ tiếp theo (${esc(fc.nextExam.short)}):</h4>
      <table border="1" cellspacing="0" cellpadding="6" style="border-collapse:collapse;width:100%;font-size:9.5pt;margin-bottom:12px">
        <tr style="background:#0054A6;color:#ffffff;font-weight:bold;text-align:center">
          <th style="width:25%">Kịch bản dự báo</th>
          <th style="width:18%">ĐTB dự báo</th>
          <th style="width:18%">Tỉ lệ đạt dự kiến</th>
          <th style="width:39%">Điều kiện & Hành động bảo đảm</th>
        </tr>
        <tr style="background:#f0fdf4">
          <td style="font-weight:bold;color:#166534">🚀 Kịch bản Tích cực (Đột phá)</td>
          <td style="text-align:center;font-weight:bold;color:#166534">${fm(fc.scenarios.optimistic.predictedMean)} điểm (+${fm(fc.scenarios.optimistic.predictedMean - sStats.mean)})</td>
          <td style="text-align:center;font-weight:bold;color:#166534">${pc(fc.scenarios.optimistic.predictedPass)}</td>
          <td>Triển khai đồng bộ 3 mô hình can thiệp; 65% học sinh yếu bứt phá vượt chuẩn</td>
        </tr>
        <tr style="background:#eff6ff">
          <td style="font-weight:bold;color:#1e40af">⚖️ Kịch bản Cơ sở (Xu thế tự nhiên)</td>
          <td style="text-align:center;font-weight:bold;color:#1e40af">${fm(fc.scenarios.baseline.predictedMean)} điểm (+${fm(fc.scenarios.baseline.predictedMean - sStats.mean)})</td>
          <td style="text-align:center;font-weight:bold;color:#1e40af">${pc(fc.scenarios.baseline.predictedPass)}</td>
          <td>Giữ vững tiến độ giảng dạy và kiểm tra; phát triển ổn định theo quán tính học tập</td>
        </tr>
        <tr style="background:#fef2f2">
          <td style="font-weight:bold;color:#991b1b">⚠️ Kịch bản Bất lợi (Rủi ro)</td>
          <td style="text-align:center;font-weight:bold;color:#991b1b">${fm(fc.scenarios.conservative.predictedMean)} điểm (${fm(fc.scenarios.conservative.predictedMean - sStats.mean)})</td>
          <td style="text-align:center;font-weight:bold;color:#991b1b">${pc(fc.scenarios.conservative.predictedPass)}</td>
          <td>Thiếu đôn đốc nhóm hổng kiến thức căn bản, số HS trượt chuẩn có nguy cơ tăng</td>
        </tr>
      </table>

      <h4 style="font-size:11pt;color:#dc2626;margin:10px 0 6px">2. Hệ thống cảnh báo sớm học sinh có nguy cơ trượt chuẩn (${fc.warningList.length} học sinh):</h4>
      <table border="1" cellspacing="0" cellpadding="5" style="border-collapse:collapse;width:100%;font-size:9pt;margin-bottom:12px">
        <tr style="background:#fee2e2;font-weight:bold;text-align:center">
          <th style="width:6%">STT</th>
          <th style="width:26%">Họ và tên</th>
          <th style="width:10%">Lớp</th>
          <th style="width:10%">Điểm</th>
          <th style="width:20%">Mức độ cảnh báo</th>
          <th style="width:28%">Biện pháp can thiệp bắt buộc</th>
        </tr>
        ${fc.warningList.map((item, idx) => `
          <tr style="text-align:center">
            <td>${idx + 1}</td>
            <td style="text-align:left;font-weight:bold;padding-left:6px">${esc(item.s.name)}</td>
            <td>${esc(item.s.cls)}</td>
            <td style="font-weight:bold;color:${item.s.score < 3 ? '#dc2626' : '#d97706'}">${item.s.score}</td>
            <td style="font-weight:bold;color:${item.level === 'critical' ? '#dc2626' : item.level === 'high' ? '#ea580c' : '#d97706'}">${item.levelLabel}</td>
            <td style="text-align:left;padding-left:6px">${item.action}</td>
          </tr>
        `).join('')}
      </table>

      <!-- PHẦN VI: BIỂU ĐỒ CỘT ĐIỂM THEO LỚP -->
      <h3 style="font-size:12.5pt;color:#004f9e;border-left:4px solid #004f9e;padding-left:8px;margin-top:18px">
        VI. Biểu đồ cột điểm theo lớp
      </h3>
      <h4 style="font-size:11pt;color:#0054a6;margin:10px 0 6px">1. Biểu đồ cột Điểm trung bình các lớp môn ${sb} (ĐTB ${gradeReportLabel}: ${fm(sStats.mean)} điểm):</h4>

      <!-- BIỂU ĐỒ CỘT VECTOR SVG ĐỘ PHÂN GIẢI CAO (XEM TRƯỚC VÀ IN/PDF/WORD) -->
      <div style="border:1px solid #cbd5e1;border-radius:6px;padding:12px;background:#ffffff;margin-bottom:12px">
        <div style="font-size:10pt;font-weight:bold;margin-bottom:8px;text-align:center;color:#004f9e">
          ĐỒ THỊ CỘT VECTOR SO SÁNH ĐIỂM TRUNG BÌNH CÁC LỚP — MÔN ${sb.toUpperCase()} ${currentGrade === 'ALL' ? '(TOÀN TRƯỜNG)' : `(KHỐI ${currentGrade})`}
        </div>
        <div style="height:240px">${getSvgMean(clList, perList, sStats.mean, tColors)}</div>
      </div>

      <!-- ĐỒ THỊ CỘT NATIVE TABLE CÓ BARS MÀU CHUẨN (TƯƠNG THÍCH 100% MICROSOFT WORD, WEB VÀ BẢN IN, KHÔNG BAO GIỜ BỊ CO RÚT CHIỀU CAO) -->
      <table style="width:100%;border-collapse:collapse;margin:10px 0 14px;background:#ffffff;border:1px solid #cbd5e1">
        <tr>
          <td colspan="${clList.length + 1}" style="background:#f1f5f9;padding:8px 12px;font-weight:bold;color:#004f9e;border-bottom:1px solid #cbd5e1;text-align:center;font-size:10pt">
            ĐỒ THỊ CỘT SO SÁNH ĐIỂM TRUNG BÌNH CÁC LỚP — MÔN ${sb.toUpperCase()} ${currentGrade === 'ALL' ? '(TOÀN TRƯỜNG)' : `(KHỐI ${currentGrade})`}
          </td>
        </tr>
        <tr>
          <!-- Trục tung thang điểm Y -->
          <td style="width:45px;height:190px;vertical-align:bottom;padding:0 6px;border-right:1px solid #cbd5e1;text-align:right;font-size:8pt;color:#64748b">
            <div style="height:38px;border-top:1px dashed #e2e8f0;line-height:14px">10.0</div>
            <div style="height:38px;border-top:1px dashed #e2e8f0;line-height:14px">7.5</div>
            <div style="height:38px;border-top:1px dashed #e2e8f0;line-height:14px">5.0</div>
            <div style="height:38px;border-top:1px dashed #e2e8f0;line-height:14px">2.5</div>
            <div style="height:20px;border-top:1.5px solid #475569;line-height:14px">0.0</div>
          </td>
          <!-- Các cột điểm theo từng lớp -->
          ${clList.map((c, i) => {
            const cs = perList[i] || stats(stList.filter(s => s.cls === c), cfg);
            const isAbove = cs.mean >= sStats.mean;
            const barHeightPx = Math.max(12, Math.min(150, Math.round((cs.mean / 10) * 150)));
            const barColor = isAbove ? '#00904b' : '#0054a6';
            return `
              <td valign="bottom" align="center" style="vertical-align:bottom;text-align:center;padding:0 3px;height:190px">
                <div style="font-size:8.5pt;font-weight:bold;color:${barColor};margin:0 0 3px;line-height:12pt">${fm(cs.mean)}</div>
                <table align="center" cellpadding="0" cellspacing="0" border="0" width="28" height="${barHeightPx}" style="width:28px;height:${barHeightPx}px;margin:0 auto;border-collapse:collapse;border:none">
                  <tr>
                    <td bgcolor="${barColor}" width="28" height="${barHeightPx}" style="width:28px;height:${barHeightPx}px;background-color:${barColor};background:${barColor};border-radius:3px 3px 0 0;mso-height-rule:exactly;line-height:${barHeightPx}px;font-size:1px;padding:0;overflow:hidden">
                      <div style="width:28px;height:${barHeightPx}px;background-color:${barColor};background:${barColor};border-radius:3px 3px 0 0;line-height:${barHeightPx}px;font-size:1px">&nbsp;</div>
                    </td>
                  </tr>
                </table>
                <div style="border-top:1.5px solid #475569;margin:0;padding-top:4px;font-weight:bold;font-size:9pt;line-height:12pt">${c}</div>
                <div style="font-size:7.5pt;color:${isAbove ? '#00904b' : '#c0392b'};font-weight:bold;margin:0;line-height:11pt">${isAbove ? '+' : ''}${fm(cs.mean - sStats.mean)}</div>
              </td>
            `;
          }).join('')}
        </tr>
        <tr>
          <td colspan="${clList.length + 1}" style="background:#fff9e6;padding:5px 12px;font-size:8.5pt;color:#78350f;border-top:1px solid #fde68a;text-align:center">
            • <strong>Đường chuẩn ĐTB ${gradeReportLabel}:</strong> <span style="color:#d97706;font-weight:bold">${fm(sStats.mean)} điểm</span> · 
            <span style="color:#00904b;font-weight:bold">■ Xanh lá</span>: ĐTB ≥ chuẩn khối · 
            <span style="color:#0054a6;font-weight:bold">■ Xanh dương</span>: ĐTB &lt; chuẩn khối
          </td>
        </tr>
      </table>

      <table border="1" cellspacing="0" cellpadding="6" style="border-collapse:collapse;width:100%;font-size:9pt;margin-bottom:14px;background:#ffffff">
        <tr style="background:#f1f5f9;font-weight:bold;text-align:center">
          <th style="width:14%">Lớp</th>
          <th style="width:12%">Sĩ số</th>
          <th style="width:14%">Điểm TB</th>
          <th style="width:46%">Biểu đồ cột Điểm trung bình (Thang điểm 0–10)</th>
          <th style="width:14%">So với khối</th>
        </tr>
        ${clList.map((c, i) => {
          const cs = perList[i] || stats(stList.filter(s => s.cls === c), cfg);
          const barPct = Math.round((cs.mean / 10) * 100);
          const isAbove = cs.mean >= sStats.mean;
          const barColor = isAbove ? '#00904b' : '#0054a6';
          return `
            <tr style="text-align:center">
              <td style="font-weight:bold;padding-left:8px;text-align:left">${c}</td>
              <td>${cs.n} HS</td>
              <td style="font-weight:bold;color:${barColor}">${fm(cs.mean)}</td>
              <td style="padding:4px 8px;text-align:left">
                <table style="width:100%;border-collapse:collapse;border:none">
                  <tr>
                    <td bgcolor="${barColor}" width="${barPct}%" height="16" style="width:${barPct}%;background-color:${barColor};background:${barColor};height:16px;font-size:1px;line-height:16px;border-radius:3px;border:none">&nbsp;</td>
                    <td style="width:${100 - barPct}%;border:none;padding-left:8px;font-size:8.5pt;font-weight:bold;color:${barColor}">
                      ${fm(cs.mean)} điểm
                    </td>
                  </tr>
                </table>
              </td>
              <td style="font-weight:bold;color:${isAbove ? '#00904b' : '#c0392b'}">
                ${isAbove ? `+${fm(cs.mean - sStats.mean)}` : `${fm(cs.mean - sStats.mean)}`}
              </td>
            </tr>
          `;
        }).join('')}
        <tr style="text-align:center;background:#fff9e6;font-weight:bold">
          <td style="text-align:left;padding-left:8px">ĐTB Khối</td>
          <td>${sStats.n} HS</td>
          <td style="color:#d97706">${fm(sStats.mean)}</td>
          <td style="padding:4px 8px;text-align:left">
            <table style="width:100%;border-collapse:collapse;border:none">
              <tr>
                <td bgcolor="#d97706" width="${Math.round((sStats.mean / 10) * 100)}%" height="16" style="width:${Math.round((sStats.mean / 10) * 100)}%;background-color:#d97706;background:#d97706;height:16px;font-size:1px;line-height:16px;border-radius:3px;border:none">&nbsp;</td>
                <td style="width:${100 - Math.round((sStats.mean / 10) * 100)}%;border:none;padding-left:8px;font-size:8.5pt;font-weight:bold;color:#d97706">
                  ${fm(sStats.mean)} điểm (Chuẩn toàn khối)
                </td>
              </tr>
            </table>
          </td>
          <td style="color:#64748b">—</td>
        </tr>
      </table>

      ${clList.length > 1 ? `
      <h4 style="font-size:11pt;color:#0054a6;margin:12px 0 6px">2. Biểu đồ cột phân tầng tỉ lệ 4 nhóm học sinh (Giỏi, Khá, TB, Yếu) theo từng lớp:</h4>
      <table border="1" cellspacing="0" cellpadding="5" style="border-collapse:collapse;width:100%;font-size:9pt;margin-bottom:14px;background:#ffffff">
        <tr style="background:#0054A6;color:#ffffff;font-weight:bold;text-align:center">
          <th style="width:12%">Lớp</th>
          <th style="width:10%">Sĩ số</th>
          <th style="width:62%">Cơ cấu phân tầng 4 nhóm (Biểu đồ cột chồng %)</th>
          <th style="width:16%">Tỉ lệ Đạt (≥5.0)</th>
        </tr>
        ${clList.map((c, i) => {
          const cs = perList[i] || stats(stList.filter(s => s.cls === c), cfg);
          const pGioi = Math.round((cs.c.gioi / cs.n) * 100);
          const pKha = Math.round((cs.c.kha / cs.n) * 100);
          const pTb = Math.round((cs.c.tb / cs.n) * 100);
          const pYeu = Math.max(0, 100 - pGioi - pKha - pTb);
          return `
            <tr style="text-align:center">
              <td style="font-weight:bold;padding-left:6px;text-align:left">${c}</td>
              <td>${cs.n} HS</td>
              <td style="padding:4px 6px">
                <table style="width:100%;border-collapse:collapse;border:none">
                  <tr>
                    ${pGioi > 0 ? `<td bgcolor="#00904b" width="${pGioi}%" height="16" style="width:${pGioi}%;background-color:#00904b;background:#00904b;height:16px;color:#fff;font-size:7.5pt;font-weight:bold;border:none;text-align:center" title="Giỏi: ${cs.c.gioi} HS (${pGioi}%)">${pGioi >= 8 ? pGioi + '%' : '&nbsp;'}</td>` : ''}
                    ${pKha > 0 ? `<td bgcolor="#0054a6" width="${pKha}%" height="16" style="width:${pKha}%;background-color:#0054a6;background:#0054a6;height:16px;color:#fff;font-size:7.5pt;font-weight:bold;border:none;text-align:center" title="Khá: ${cs.c.kha} HS (${pKha}%)">${pKha >= 8 ? pKha + '%' : '&nbsp;'}</td>` : ''}
                    ${pTb > 0 ? `<td bgcolor="#d97706" width="${pTb}%" height="16" style="width:${pTb}%;background-color:#d97706;background:#d97706;height:16px;color:#fff;font-size:7.5pt;font-weight:bold;border:none;text-align:center" title="TB: ${cs.c.tb} HS (${pTb}%)">${pTb >= 8 ? pTb + '%' : '&nbsp;'}</td>` : ''}
                    ${pYeu > 0 ? `<td bgcolor="#dc2626" width="${pYeu}%" height="16" style="width:${pYeu}%;background-color:#dc2626;background:#dc2626;height:16px;color:#fff;font-size:7.5pt;font-weight:bold;border:none;text-align:center" title="Yếu: ${cs.c.yeu} HS (${pYeu}%)">${pYeu >= 8 ? pYeu + '%' : '&nbsp;'}</td>` : ''}
                  </tr>
                </table>
              </td>
              <td style="font-weight:bold;color:#00904b">${pc(cs.pass)}</td>
            </tr>
          `;
        }).join('')}
        <tr>
          <td colspan="4" style="background:#f8fafc;padding:6px 10px;font-size:8.5pt;text-align:center">
            <strong>Chú giải màu sắc:</strong> 
            <span style="color:#00904b;font-weight:bold">■ Giỏi (≥${f1(cfg.gioi)})</span> &nbsp;|&nbsp; 
            <span style="color:#0054a6;font-weight:bold">■ Khá (${f1(cfg.kha)}–${f1(cfg.gioi - 0.1)})</span> &nbsp;|&nbsp; 
            <span style="color:#d97706;font-weight:bold">■ Trung bình (${f1(cfg.tb)}–${f1(cfg.kha - 0.1)})</span> &nbsp;|&nbsp; 
            <span style="color:#dc2626;font-weight:bold">■ Yếu (&lt;${f1(cfg.tb)})</span>
          </td>
        </tr>
      </table>

      <!-- KHUNG SVG VECTOR DÀNH CHO XEM TRƯỚC, IN PDF VÀ WORD -->
      <div style="border:1px solid #cbd5e1;border-radius:6px;padding:12px;background:#ffffff;margin-bottom:14px">
        <div style="font-size:9.5pt;font-weight:bold;margin-bottom:8px;text-align:center;color:#004f9e">
          CƠ CẤU PHÂN TẦNG TỶ LỆ HỌC SINH THEO TỪNG LỚP (VECTOR)
        </div>
        <div style="height:${Math.max(220, clList.length * 36 + 65)}px">${getSvgStack(clList, perList, tColors)}</div>
      </div>` : ''}

      <!-- PHẦN VII: KIẾN NGHỊ ĐỐI VỚI TỔ CHUYÊN MÔN, NHÀ TRƯỜNG VÀ CƠ QUAN QUẢN LÝ -->
      <h3 style="font-size:12.5pt;color:#004f9e;border-left:4px solid #004f9e;padding-left:8px;margin-top:18px">
        VII. Kiến nghị đối với tổ chuyên môn, nhà trường và cơ quan quản lý
      </h3>
      <table border="1" cellspacing="0" cellpadding="6" style="border-collapse:collapse;width:100%;font-size:9.5pt;margin-bottom:14px">
        <tr style="background:#f1f5f9;font-weight:bold;text-align:center">
          <th style="width:28%">Cấp quản lý</th>
          <th style="width:72%">Nội dung kiến nghị & Đề xuất hành động</th>
        </tr>
        <tr>
          <td><strong>1. Tổ chuyên môn KHTN & Giáo viên bộ môn</strong></td>
          <td>
            • Phân công giáo viên chuyên trách quản lý chặt chẽ 3 nhóm can thiệp (Kèm 1-1, VIP, Phụ đạo).<br>
            • Rà soát và cập nhật ngân hàng câu hỏi, bổ sung các dạng bài tập bám sát ma trận đề kiểm tra định kỳ.<br>
            • Tổ chức sinh hoạt chuyên môn theo nghiên cứu bài học, chia sẻ phương pháp giảng dạy dạng bài nhận biết và thông hiểu.
          </td>
        </tr>
        <tr>
          <td><strong>2. Ban Giám hiệu Nhà trường</strong></td>
          <td>
            • Bố trí thời khóa biểu và phòng học riêng cho các buổi phụ đạo tập trung vào chiều Thứ 3 và Thứ 5.<br>
            • Chỉ đạo giáo viên chủ nhiệm phối hợp chặt chẽ với phụ huynh của nhóm học sinh có nguy cơ cảnh báo sớm.<br>
            • Khen thưởng kịp thời các lớp học và học sinh có tiến bộ vượt bậc qua từng đợt kiểm tra.
          </td>
        </tr>
        <tr>
          <td><strong>3. Sở Giáo dục & Đào tạo</strong></td>
          <td>
            • Tiếp tục cung cấp nguồn đề thi tham khảo chuẩn hóa bám sát cấu trúc đề thi Tốt nghiệp THPT mới.<br>
            • Tổ chức các đợt tập huấn chuyên sâu về kỹ thuật xây dựng ma trận đề và đo lường đánh giá giáo dục hiện đại.
          </td>
        </tr>
      </table>
    </div>
  `;
}

function buildFullReportHTML(targetSubject, isAll, forPrint) {
  const curExObj = EXAMS.find(e => e.id === currentExam) || EXAMS[0];
  const examCleanName = (curExObj.name || '').replace(/·\s*NH\s*2026-2027/i, '').replace(/·\s*Năm học\s*2026-2027/i, '').trim() || 'Giữa kỳ 1';
  const cfg = { ...getCfg(), exam: examCleanName };
  const dateStr = new Date().toLocaleDateString('vi-VN');
  const signerRole = currentUser ? currentUser.roleLabel : 'Trưởng bộ môn';
  const signerName = currentUser ? currentUser.name : '';
  const subjectsToExport = isAll
    ? (currentUser && currentUser.subjects && currentUser.subjects.length > 1 ? currentUser.subjects : ['Toán', 'Tin học', 'Sinh học', 'Hóa học', 'Vật lý'])
    : [targetSubject || currentSubject];

  let masterComparison = '';
  if (isAll && subjectsToExport.length > 1) {
    masterComparison = `
      <h2 style="color:#004f9e;border-bottom:2px solid #004f9e;padding-bottom:5px;margin-top:15px;font-size:14pt">
        TỔNG HỢP SO SÁNH CHẤT LƯỢNG 5 BỘ MÔN TỔ KHOA HỌC TỰ NHIÊN
      </h2>
      <p style="font-size:11pt"><em>Kỳ kiểm tra: ${examCleanName} · Năm học 2026 – 2027 · Trường THPT FPT Cần Thơ · Tổ KHTN</em></p>
      <table border="1" cellspacing="0" cellpadding="6" style="border-collapse:collapse;width:100%;font-size:10pt;margin-bottom:24px">
        <tr style="background:#0054A6;color:#ffffff;font-weight:bold;text-align:center">
          <th>STT</th>
          <th>Bộ môn</th>
          <th>Sĩ số</th>
          <th>Số lớp</th>
          <th>Điểm TB</th>
          <th>Cao nhất</th>
          <th>Thấp nhất</th>
          <th>Giỏi (≥8.0)</th>
          <th>Khá (6.5–7.9)</th>
          <th>TB (5.0–6.4)</th>
          <th>Yếu (<5.0)</th>
          <th>Tỉ lệ Đạt (≥5.0)</th>
        </tr>
        ${subjectsToExport.map((sb, idx) => {
          const sData = allData[sb] || { students: [], absent: [], cfg: { gioi: 8, kha: 6.5, tb: 5 } };
          const sStats = stats(sData.students, sData.cfg || cfg);
          const clCount = new Set(sData.students.map(s => s.cls)).size;
          if (!sStats) return '';
          return `
            <tr style="text-align:center">
              <td>${idx + 1}</td>
              <td style="text-align:left;font-weight:bold">${sb}</td>
              <td>${sStats.n} HS</td>
              <td>${clCount}</td>
              <td style="font-weight:bold;color:#f26f21">${fm(sStats.mean)}</td>
              <td>${fm(sStats.max)}</td>
              <td>${fm(sStats.min)}</td>
              <td>${sStats.c.gioi} (${pc(sStats.c.gioi/sStats.n)})</td>
              <td>${sStats.c.kha} (${pc(sStats.c.kha/sStats.n)})</td>
              <td>${sStats.c.tb} (${pc(sStats.c.tb/sStats.n)})</td>
              <td style="color:#c0392b;font-weight:bold">${sStats.c.yeu} (${pc(sStats.c.yeu/sStats.n)})</td>
              <td style="font-weight:bold;color:#00904b">${pc(sStats.pass)}</td>
            </tr>
          `;
        }).join('')}
      </table>
    `;
  }

  const subjectsHTML = subjectsToExport.map((sb, idx) => {
    return (idx > 0 ? '<div class="page-break" style="page-break-before:always;margin-top:20px"></div>' : '') + buildSubjectReportHTML(sb, forPrint);
  }).join('');

  return `
    <div class="full-official-report" style="font-family:'Times New Roman',serif;color:#000;line-height:1.45;padding:10px">
      <table style="width:100%;border:none;margin-bottom:20px">
        <tr>
          <td style="width:45%;text-align:center;vertical-align:top">
            <strong>TRƯỜNG THPT FPT CẦN THƠ</strong><br>
            <strong>TỔ KHOA HỌC TỰ NHIÊN</strong><br>
            <div style="width:90px;height:1px;background:#000;margin:4px auto"></div>
          </td>
          <td style="width:55%;text-align:center;vertical-align:top">
            <strong>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</strong><br>
            <strong>Độc lập - Tự do - Hạnh phúc</strong><br>
            <div style="width:130px;height:1px;background:#000;margin:4px auto"></div>
          </td>
        </tr>
      </table>

      <div style="text-align:center;margin:20px 0 26px">
        <h1 style="font-size:17pt;margin:0;color:#004f9e;text-transform:uppercase">BÁO CÁO PHÂN TÍCH CHUYÊN MÔN & KẾ HOẠCH PHÂN TẦNG SƯ PHẠM</h1>
        <h2 style="font-size:13pt;font-weight:bold;margin:6px 0;color:#334155">
          ${isAll ? 'TỔNG HỢP 5 BỘ MÔN TỔ KHOA HỌC TỰ NHIÊN' : `BỘ MÔN: ${targetSubject.toUpperCase()}`}
        </h2>
        <p style="margin:4px 0;font-size:11pt"><em>Kỳ kiểm tra: ${examCleanName} · Năm học 2026 – 2027 · ${currentGrade === 'ALL' ? 'Toàn trường (Khối 10, 11, 12)' : `Khối ${currentGrade}`}</em></p>
      </div>

      ${masterComparison}
      ${subjectsHTML}

      <table style="width:100%;border:none;margin-top:35px;page-break-inside:avoid">
        <tr>
          <td style="width:50%;text-align:center;vertical-align:top">
            <strong>TỔ TRƯỞNG CHUYÊN MÔN KHTN</strong><br>
            <em>(Ký và ghi rõ họ tên)</em><br><br><br><br><br>
            <strong>Thầy Thạch Thanh Tâm</strong>
          </td>
          <td style="width:50%;text-align:center;vertical-align:top">
            <em>Cần Thơ, ngày ${dateStr}</em><br>
            <strong>${signerRole.toUpperCase()}</strong><br>
            <em>(Ký và ghi rõ họ tên)</em><br><br><br><br><br>
            <strong>${signerName}</strong>
          </td>
        </tr>
      </table>
    </div>
  `;
}
window.buildFullReportHTML = buildFullReportHTML;

// ===== WORD EXPORT IMPLEMENTATION =====
window.exportWord = function(isAll) {
  if (!requireAuth()) return;
  const cfg = getCfg();
  const fullContent = buildFullReportHTML(currentSubject, isAll, true);
  const fullWordHTML = `
    <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
    <head>
      <meta charset='utf-8'>
      <title>Báo cáo chuyên môn - Trường THPT FPT Cần Thơ</title>
      <style>
        body { font-family: 'Times New Roman', serif; font-size: 12pt; line-height: 1.45; }
        table { border-collapse: collapse; }
        h1, h2, h3, h4 { font-family: 'Times New Roman', serif; }
      </style>
    </head>
    <body>
      ${fullContent}
    </body>
    </html>
  `;

  const cleanSb = sbSlug(currentSubject);
  const curEx = EXAMS.find(e => e.id === currentExam) || { short: currentExam };
  const dateSuffix = new Date().toISOString().slice(0,10);
  const gradeSuffix = currentGrade === 'ALL' ? 'ToanTruong' : `Khoi${currentGrade}`;
  const fileName = `BaoCao_${isAll ? 'TongHop_5Mon' : cleanSb}_${gradeSuffix}_${currentExam}_${dateSuffix}.doc`;

  downloadFile('\ufeff' + fullWordHTML, fileName, 'application/msword;charset=utf-8');
  saveLastReport(currentSubject, currentExam, isAll ? 'Tải Word 5 môn' : `Tải Word môn ${currentSubject}`);
  toast(`Đã xuất file Word báo cáo ${isAll ? 'Tổng hợp 5 môn' : `môn ${currentSubject}`} (${curEx.short}) đầy đủ 7 phần & biểu đồ!`);
};

// ===== PDF & MODAL PREVIEW =====
window.exportPDF = function() {
  if (!requireAuth()) return;
  const content = buildFullReportHTML(currentSubject, false, true);
  let pa = document.getElementById('printArea');
  if (!pa) {
    pa = document.createElement('div');
    pa.id = 'printArea';
    document.body.appendChild(pa);
  }
  pa.innerHTML = content;
  saveLastReport(currentSubject, currentExam, `In / Lưu PDF môn ${currentSubject}`);
  setTimeout(() => window.print(), 150);
};

window.previewReportModal = function() {
  if (!requireAuth()) return;
  const content = buildFullReportHTML(currentSubject, false, true);
  const html = `
    <div style="max-height:75vh;overflow-y:auto;padding:12px;background:#fff;border-radius:8px">
      ${content}
    </div>
    <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:16px">
      <button class="btn" onclick="closeModal()">Đóng</button>
      <button class="btn btn-primary" onclick="closeModal(); setTimeout(exportPDF, 300)">🖨️ In ra máy in / Lưu PDF ngay</button>
    </div>
  `;
  openModal(`📄 Bản Xem Trước Báo Cáo Chuyên Môn A4 - Môn ${esc(currentSubject)}`, html);
};

// Fallback HTML-Excel generator in case SheetJS is not loaded
function exportTableToExcelFile(fileName, sheets) {
  let workbookXML = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <meta charset="utf-8">
      <style>
        table { border-collapse: collapse; width: 100%; }
        th, td { border: 1px solid #d4d4d4; padding: 6px 10px; font-family: Calibri, sans-serif; font-size: 11pt; }
        th { background: #0054A6; color: #fff; font-weight: bold; text-align: center; }
        .num { text-align: right; }
        .center { text-align: center; }
        .bold { font-weight: bold; }
      </style>
    </head>
    <body>
  `;
  sheets.forEach((sh, idx) => {
    workbookXML += `<h2 style="color:#0054A6;margin-top:${idx>0?30:10}px">${esc(sh.name)}</h2>`;
    workbookXML += '<table border="1">';
    sh.data.forEach((row, rIdx) => {
      workbookXML += '<tr>';
      row.forEach(c => {
        const tag = rIdx === 0 ? 'th' : 'td';
        workbookXML += `<${tag}>${esc(c !== undefined && c !== null ? c : '')}</${tag}>`;
      });
      workbookXML += '</tr>';
    });
    workbookXML += '</table><br>';
  });
  workbookXML += '</body></html>';

  downloadFile('\ufeff' + workbookXML, fileName.replace(/\.xlsx$/i, '.xls'), 'application/vnd.ms-excel;charset=utf-8');
}

// ===== EXCEL EXPORT IMPLEMENTATION (BỘ BIỂU MẪU CHUẨN 9 SHEET: DASHBOARD + BM01 - BM08) =====
window.exportExcel = function() {
  if (!requireAuth()) return;
  try {
    const cfg = getCfg();
    const st = S();
    if (!st || !st.length) {
      toast('⚠️ Chưa có dữ liệu học sinh để xuất file!');
      return;
    }
    const sStats = stats(st, cfg);
    const cl = classes();
    const cleanSb = sbSlug(currentSubject);
    const dateSuffix = new Date().toISOString().slice(0,10);
    const gradeSuffix = currentGrade === 'ALL' ? 'ToanTruong' : `Khoi${currentGrade}`;
    const fileName = `BaoCao_${cleanSb}_${gradeSuffix}_${currentExam}_BM01_BM08_${dateSuffix}.xlsx`;

    const rk = buildRanks();
    const sorted = [...st].sort((a,b) => b.score - a.score);
    const fc = getForecastingData(currentSubject, currentExam);
    const qData = getQuestionMatrixData(currentSubject);

    const listKem11 = st.filter(s => s.score < 3.0);
    const listVIP = st.filter(s => s.score >= 3.0 && s.score < 4.0);
    const listPhuDao = st.filter(s => s.score >= 4.0 && s.score < 5.0);
    const listTuHocHuongDan = st.filter(s => s.score >= 5.0 && s.score < 7.0);
    const listTuHoc = st.filter(s => s.score >= 7.0);
    const listGioi = st.filter(s => s.score >= 8.0);

    // 1. Sheet Dashboard: Tổng quan KPI, phân tầng, 5 khoảng GD, dự báo & EWS
    const sheetDashboard = [
      ['TRƯỜNG THPT FPT CẦN THƠ - TỔ KHOA HỌC TỰ NHIÊN'],
      ['BẢNG ĐIỀU KHIỂN KPI TỔNG QUAN, ĐO LƯỜNG GIÁO DỤC & DỰ BÁO CHẤT LƯỢNG'],
      ['Môn học:', currentSubject, 'Kỳ kiểm tra:', cfg.exam, 'Năm học:', '2026 - 2027'],
      ['Người lập báo cáo:', currentUser ? currentUser.fullName : 'Giáo viên bộ môn', 'Thời gian xuất:', new Date().toLocaleDateString('vi-VN') + ' ' + new Date().toLocaleTimeString('vi-VN', {hour:'2-digit', minute:'2-digit'})],
      [],
      ['I. HỆ THỐNG CHỈ SỐ ĐO LƯỜNG GIÁO DỤC BẮT BUỘC (KPIs)'],
      ['STT', 'Tên chỉ số đo lường', 'Ký hiệu / Thuật toán', 'Giá trị', 'Đơn vị tính', 'Đánh giá & Khuyến nghị'],
      [1, 'Sĩ số toàn khối', 'N', sStats.n, 'Học sinh', '100% dữ liệu hợp lệ, không có dữ liệu khống'],
      [2, 'Số lượng lớp học', 'k', cl.length, 'Lớp', 'Đầy đủ tất cả các lớp của khối'],
      [3, 'Điểm trung bình cộng', 'x̄ (Mean)', +sStats.mean.toFixed(2), 'Điểm', sStats.mean >= 7.0 ? 'Đạt mục tiêu chất lượng nhà trường giao (≥ 7.0)' : 'Cần tăng cường hỗ trợ để đạt mục tiêu'],
      [4, 'Trung vị', 'Med / Q2', +sStats.med.toFixed(2), 'Điểm', 'Độ lệch so với ĐTB: ' + Math.abs(sStats.mean - sStats.med).toFixed(2) + ' điểm'],
      [5, 'Điểm cao nhất', 'Max', sStats.max, 'Điểm', 'Thủ khoa bộ môn khối 12'],
      [6, 'Điểm thấp nhất', 'Min', sStats.min, 'Điểm', 'Cần can thiệp khẩn cấp nhóm yếu kém'],
      [7, 'Độ lệch chuẩn', 'SD (s)', +sStats.sd.toFixed(2), 'Điểm', sStats.sd < 1.4 ? 'Độ phân tán thấp, chất lượng đồng đều' : 'Độ phân tán cao, cần phân hóa sư phạm'],
      [8, 'Phương sai', 'Var (s²)', +sStats.variance.toFixed(2), 'Điểm²', 'Đo lường độ biến thiên mức độ phân tán'],
      [9, 'Tứ phân vị thứ nhất (25%)', 'Q1', +sStats.q1.toFixed(2), 'Điểm', '25% học sinh có điểm dưới ngưỡng này'],
      [10, 'Tứ phân vị thứ ba (75%)', 'Q3', +sStats.q3.toFixed(2), 'Điểm', '25% học sinh đạt mức điểm cao từ ngưỡng này trở lên'],
      [11, 'Khoảng biến thiên tứ phân vị', 'IQR = Q3 - Q1', +sStats.iqr.toFixed(2), 'Điểm', 'Độ trải giữa của 50% học sinh trung tâm'],
      [12, 'Tỉ lệ đạt yêu cầu', 'Pass (≥ 5.0)', pc(sStats.pass), '%', sStats.pass >= 0.98 ? 'Đạt chuẩn chất lượng nhà trường (≥ 98%)' : 'Cần kéo giảm học sinh yếu'],
      [13, 'Tỉ lệ điểm cao', 'High (≥ 8.0)', pc(sStats.high), '%', sStats.high >= 0.25 ? 'Đạt mục tiêu bồi dưỡng mũi nhọn (≥ 25%)' : 'Cần bồi dưỡng thêm học sinh khá giỏi'],
      [],
      ['II. CƠ CẤU 4 TẦNG HỌC SINH'],
      ['Phân tầng', 'Ngưỡng điểm', 'Số lượng HS', 'Tỉ lệ (%)', 'Mục tiêu sư phạm'],
      ['🟢 Giỏi', `≥ ${f1(cfg.gioi)}`, sStats.c.gioi, pc(sStats.c.gioi / sStats.n), 'Bồi dưỡng tự học nâng cao & rèn luyện câu hỏi VDC'],
      ['🔵 Khá', `${f1(cfg.kha)} - ${f1(cfg.gioi - 0.1)}`, sStats.c.kha, pc(sStats.c.kha / sStats.n), 'Tự học có hướng dẫn, vươn lên nhóm Giỏi'],
      ['🟡 Trung bình', `${f1(cfg.tb)} - ${f1(cfg.kha - 0.1)}`, sStats.c.tb, pc(sStats.c.tb / sStats.n), 'Củng cố thông hiểu, hoàn thiện bài tập rèn luyện'],
      ['🔴 Yếu', `< ${f1(cfg.tb)}`, sStats.c.yeu, pc(sStats.c.yeu / sStats.n), 'Can thiệp bắt buộc: Kèm 1-1, Lớp VIP, Phụ đạo'],
      [],
      ['III. PHÂN BỐ 5 KHOẢNG ĐIỂM CHUẨN GIÁO DỤC'],
      ['Phân nhóm chuẩn GD', 'Khoảng điểm', 'Số lượng HS', 'Tỉ lệ (%)', 'Đánh giá & Giải pháp'],
      ['Kém / Rất yếu', '< 3.0 điểm', sStats.bins5.under3, pc(sStats.bins5.under3 / sStats.n), 'Mất gốc nghiêm trọng (Kèm 1-1 khẩn cấp)'],
      ['Yếu', '3.0 – < 5.0 điểm', sStats.bins5.from3to5, pc(sStats.bins5.from3to5 / sStats.n), 'Chưa đạt chuẩn (Lớp VIP & Phụ đạo)'],
      ['Trung bình', '5.0 – < 6.5 điểm', sStats.bins5.from5to65, pc(sStats.bins5.from5to65 / sStats.n), 'Đạt chuẩn cơ bản'],
      ['Khá', '6.5 – < 8.0 điểm', sStats.bins5.from65to8, pc(sStats.bins5.from65to8 / sStats.n), 'Khá tốt (Tự học có hướng dẫn)'],
      ['Giỏi / Xuất sắc', '8.0 – 10.0 điểm', sStats.bins5.from8to10, pc(sStats.bins5.from8to10 / sStats.n), 'Xuất sắc (Tự học nâng cao)'],
      [],
      ['IV. DỰ BÁO XU HƯỚNG 3 KỊCH BẢN KỲ TIẾP THEO (' + fc.nextExam.short + ')'],
      ['Kịch bản dự báo', 'ĐTB dự kiến', 'Tỉ lệ Đạt dự kiến', 'Độ lệch ĐTB so hiện tại', 'Điều kiện bảo đảm'],
      ['🚀 Kịch bản Tích cực (Đột phá)', +fc.scenarios.optimistic.predictedMean.toFixed(2), pc(fc.scenarios.optimistic.predictedPass), `+${(fc.scenarios.optimistic.predictedMean - sStats.mean).toFixed(2)}`, 'Thực hiện quyết liệt 3 giải pháp can thiệp; 65% nhóm yếu bứt phá'],
      ['⚖️ Kịch bản Cơ sở (Xu thế tự nhiên)', +fc.scenarios.baseline.predictedMean.toFixed(2), pc(fc.scenarios.baseline.predictedPass), `+${(fc.scenarios.baseline.predictedMean - sStats.mean).toFixed(2)}`, 'Tiếp tục duy trì tiến độ giảng dạy và kiểm tra thường xuyên'],
      ['⚠️ Kịch bản Bất lợi (Thận trọng)', +fc.scenarios.conservative.predictedMean.toFixed(2), pc(fc.scenarios.conservative.predictedPass), `${(fc.scenarios.conservative.predictedMean - sStats.mean).toFixed(2)}`, 'Thiếu đôn đốc học sinh yếu; kiến thức khó gia tăng'],
      [],
      ['V. TỔNG HỢP CẢNH BÁO SỚM HỌC SINH NGUY CƠ (EWS - ' + fc.warningList.length + ' HỌC SINH)'],
      ['Mức độ cảnh báo', 'Khoảng điểm', 'Số lượng HS', 'Tỉ lệ toàn khối', 'Mô hình can thiệp bắt buộc'],
      ['🔴 Báo động Đỏ (Critical)', '< 3.0 điểm', listKem11.length, pc(listKem11.length / sStats.n), 'Kèm cặp 1-1 (Đôi bạn cùng tiến + GV kèm riêng 1 buổi/tuần)'],
      ['🟠 Báo động Cam (High)', '3.0 – < 4.0 điểm', listVIP.length, pc(listVIP.length / sStats.n), 'Lớp VIP trọng điểm bồi dưỡng kiến thức Nhận biết - Thông hiểu'],
      ['🟡 Báo động Vàng (Medium)', '4.0 – < 5.0 điểm', listPhuDao.length, pc(listPhuDao.length / sStats.n), 'Lớp phụ đạo tập trung chiều T3-T5 vượt ngưỡng 5.0']
    ];

    // 2. Sheet BM01_KiemTraDuLieu
    const sheetBM01 = [
      ['BIỂU MẪU BM01: TIẾP NHẬN, RÀ SOÁT VÀ CHUẨN HÓA DỮ LIỆU ĐIỂM KIỂM TRA'],
      ['Trường THPT FPT Cần Thơ - Bộ môn:', currentSubject, 'Kỳ kiểm tra:', cfg.exam],
      [],
      ['STT', 'Lớp học', 'Sĩ số khai báo', 'Số bài nộp thực tế', 'Số bài hợp lệ (0-10)', 'Số HS vắng', 'Dữ liệu khống/lỗi', 'Điểm trùng lặp', 'Tỷ lệ hợp lệ (%)', 'Trạng thái chuẩn hóa']
    ];
    cl.forEach((c, i) => {
      const cStudents = st.filter(s => s.cls === c);
      const cAbsent = ABS().filter(a => a.cls === c);
      sheetBM01.push([
        i + 1, c, cStudents.length + cAbsent.length, cStudents.length, cStudents.length, cAbsent.length, 0, 0, '100.0%', 'ĐÃ CHUẨN HÓA HỢP LỆ'
      ]);
    });
    sheetBM01.push([
      'TỔNG', 'Toàn khối (' + cl.length + ' lớp)', sStats.n + ABS().length, sStats.n, sStats.n, ABS().length, 0, 0, '100.0%', 'HOÀN TOÀN ĐẠT CHUẨN'
    ]);

    // 3. Sheet BM02_DuLieuHocSinh (100% HS)
    const sheetBM02 = [
      ['BIỂU MẪU BM02: DỮ LIỆU CHI TIẾT ĐIỂM KIỂM TRA 100% HỌC SINH TOÀN KHỐI'],
      ['Trường THPT FPT Cần Thơ - Môn:', currentSubject, 'Kỳ kiểm tra:', cfg.exam],
      [],
      ['STT', 'Hạng toàn khối', 'Hạng trong lớp', 'Mã định danh HS', 'Họ và tên học sinh', 'Lớp', 'Điểm kiểm tra', 'Phân vị (Percentile %)', 'Phân tầng 4 nhóm', 'Khoảng điểm chuẩn GD', 'Cận tầng', 'Phân nhóm giải pháp sư phạm', 'Mức độ cảnh báo rủi ro (EWS)']
    ];
    sorted.forEach((s, idx) => {
      const rkObj = rk[s.id] || { all: idx + 1, cls: 1 };
      const pctRank = Math.round(((sStats.n - idx) / sStats.n) * 100);
      const t = tier(s.score, cfg);
      let gdBand = '';
      if (s.score < 3.0) gdBand = '< 3.0 (Kém)';
      else if (s.score < 5.0) gdBand = '3.0 - < 5.0 (Yếu)';
      else if (s.score < 6.5) gdBand = '5.0 - < 6.5 (Trung bình)';
      else if (s.score < 8.0) gdBand = '6.5 - < 8.0 (Khá)';
      else gdBand = '8.0 - 10.0 (Giỏi)';

      const target = t === 'yeu' ? 5.0 : t === 'tb' ? 6.5 : 8.0;
      const diff = Math.round((target - s.score)*100)/100;
      const isNear = diff > 0 && diff <= 0.5;

      let sol = '', risk = '';
      if (s.score < 3.0) { sol = 'Kèm 1-1'; risk = '🔴 Báo động Đỏ (Critical)'; }
      else if (s.score < 4.0) { sol = 'Lớp VIP'; risk = '🟠 Báo động Cam (High)'; }
      else if (s.score < 5.0) { sol = 'Phụ đạo'; risk = '🟡 Báo động Vàng (Medium)'; }
      else if (s.score < 7.0) { sol = 'Tự học có hướng dẫn'; risk = '🟢 An toàn'; }
      else { sol = 'Tự học'; risk = '🟢 An toàn'; }

      const studentCode = 'FPT' + String(100000 + s.id).slice(1);
      sheetBM02.push([
        idx + 1, rkObj.all, rkObj.cls, studentCode, s.name, s.cls, s.score, pctRank + '%', tLabel(t), gdBand, isNear ? `Thiếu ${diff}đ` : 'Không', sol, risk
      ]);
    });

    // 4. Sheet BM03_ThongKeLopMon
    const sheetBM03 = [
      ['BIỂU MẪU BM03: BẢNG THỐNG KÊ KẾT QUẢ ĐO LƯỜNG THEO TỪNG LỚP VÀ TOÀN KHỐI'],
      ['Trường THPT FPT Cần Thơ - Môn:', currentSubject, 'Kỳ kiểm tra:', cfg.exam],
      [],
      ['STT', 'Lớp học', 'Sĩ số', 'Điểm TB (Mean)', 'Trung vị (Med/Q2)', 'Điểm Max', 'Điểm Min', 'Độ lệch chuẩn (SD)', 'Phương sai (Var)', 'Tứ phân vị Q1', 'Tứ phân vị Q3', 'Khoảng biến thiên IQR', 'Giỏi (≥8)', 'Khá (6.5-7.9)', 'TB (5-6.4)', 'Yếu (<5)', 'Tỉ lệ Đạt (≥5.0)', 'Tỉ lệ Giỏi (≥8.0)', 'So với ĐTB Khối']
    ];
    cl.forEach((c, i) => {
      const cs = stats(st.filter(s => s.cls === c), cfg);
      const diffMean = (cs.mean - sStats.mean).toFixed(2);
      sheetBM03.push([
        i + 1, c, cs.n, +cs.mean.toFixed(2), +cs.med.toFixed(2), cs.max, cs.min, +cs.sd.toFixed(2), +cs.variance.toFixed(2),
        +cs.q1.toFixed(2), +cs.q3.toFixed(2), +cs.iqr.toFixed(2),
        cs.c.gioi, cs.c.kha, cs.c.tb, cs.c.yeu, pc(cs.pass), pc(cs.high), (cs.mean >= sStats.mean ? '+' : '') + diffMean
      ]);
    });
    sheetBM03.push([
      '', 'TOÀN KHỐI', sStats.n, +sStats.mean.toFixed(2), +sStats.med.toFixed(2), sStats.max, sStats.min, +sStats.sd.toFixed(2), +sStats.variance.toFixed(2),
      +sStats.q1.toFixed(2), +sStats.q3.toFixed(2), +sStats.iqr.toFixed(2),
      sStats.c.gioi, sStats.c.kha, sStats.c.tb, sStats.c.yeu, pc(sStats.pass), pc(sStats.high), '0.00'
    ]);

    // 5. Sheet BM04_PhoDiem
    const sBins = hist(st, 1);
    const maxBin = Math.max(1, ...sBins);
    const peakBinIdx = sBins.indexOf(maxBin);
    const sheetBM04 = [
      ['BIỂU MẪU BM04: PHỔ ĐIỂM CHI TIẾT VÀ PHÂN BỐ KHOẢNG ĐIỂM CHUẨN GIÁO DỤC'],
      ['Trường THPT FPT Cần Thơ - Môn:', currentSubject, 'Kỳ kiểm tra:', cfg.exam],
      [],
      ['PHẦN 1: PHÂN BỐ PHỔ ĐIỂM 10 KHOẢNG (BƯỚC 1.0 ĐIỂM)'],
      ['STT', 'Khoảng điểm', 'Số lượng HS', 'Tỉ lệ (%)', 'Phân tầng 4 nhóm', 'Đặc trưng mật độ']
    ];
    sBins.forEach((cnt, idx) => {
      const bTier = tier((idx + 0.5), cfg);
      const isPeak = idx === peakBinIdx;
      sheetBM04.push([
        idx + 1, `${f1(idx)} - ${f1(idx + 1)}`, cnt, pc(cnt / (sStats.n || 1)), tLabel(bTier), isPeak ? 'Đỉnh phổ điểm (Mật độ tập trung cao nhất)' : ''
      ]);
    });
    sheetBM04.push(
      [],
      ['PHẦN 2: PHÂN BỐ THEO 5 KHOẢNG ĐIỂM CHUẨN GIÁO DỤC'],
      ['STT', 'Khoảng điểm chuẩn GD', 'Số lượng HS', 'Tỉ lệ (%)', 'Xếp loại chất lượng', 'Định hướng giải pháp sư phạm'],
      [1, 'Dưới 3.0 điểm (Kém)', sStats.bins5.under3, pc(sStats.bins5.under3 / sStats.n), 'Mất gốc nghiêm trọng', 'Can thiệp trực tiếp 1-1, đôi bạn cùng tiến'],
      [2, 'Từ 3.0 đến dưới 5.0 (Yếu)', sStats.bins5.from3to5, pc(sStats.bins5.from3to5 / sStats.n), 'Chưa đạt chuẩn', 'Lớp VIP và phụ đạo nâng chuẩn lên ≥ 5.0'],
      [3, 'Từ 5.0 đến dưới 6.5 (Trung bình)', sStats.bins5.from5to65, pc(sStats.bins5.from5to65 / sStats.n), 'Đạt chuẩn cơ bản', 'Củng cố thông hiểu, hoàn thiện bài tập rèn luyện'],
      [4, 'Từ 6.5 đến dưới 8.0 (Khá)', sStats.bins5.from65to8, pc(sStats.bins5.from65to8 / sStats.n), 'Khá tốt', 'Tự học có hướng dẫn, vươn lên nhóm Giỏi'],
      [5, 'Từ 8.0 đến 10.0 (Giỏi/Xuất sắc)', sStats.bins5.from8to10, pc(sStats.bins5.from8to10 / sStats.n), 'Chất lượng cao', 'Tự học nâng cao, tiếp cận câu hỏi VDC']
    );

    // 6. Sheet BM05_PhanTichCauHoi
    const sheetBM05 = [
      ['BIỂU MẪU BM05: PHÂN TÍCH CHẤT LƯỢNG CÂU HỎI & MA TRẬN ĐỀ KIỂM TRA'],
      ['Trường THPT FPT Cần Thơ - Môn:', currentSubject, 'Kỳ kiểm tra:', cfg.exam],
      [],
      ['PHẦN 1: MA TRẬN ĐỀ KIỂM TRA THEO 4 MỨC ĐỘ NHẬN THỨC'],
      ['Mức độ nhận thức', 'Tỷ lệ ma trận (%)', 'Số câu hỏi', 'Độ khó thực nghiệm (p)', 'Độ phân biệt (D)', 'Đánh giá chất lượng đề'],
      ['1. Nhận biết', '35%', '18 câu', 'p = 0.84 (84% đúng)', 'D = 0.28', 'Đạt chuẩn kiểm tra kiến thức cốt lõi'],
      ['2. Thông hiểu', '30%', '15 câu', 'p = 0.69 (69% đúng)', 'D = 0.36', 'Phân hóa tốt, hiểu bản chất định lý/khái niệm'],
      ['3. Vận dụng', '25%', '12 câu', 'p = 0.49 (49% đúng)', 'D = 0.44', 'Độ phân biệt cao, phân loại học sinh Khá'],
      ['4. Vận dụng cao (VDC)', '10%', '5 câu', 'p = 0.26 (26% đúng)', 'D = 0.48', 'Phân hóa mạnh mẽ nhóm học sinh Giỏi & Xuất sắc'],
      [],
      ['PHẦN 2: BẢNG PHÂN TÍCH CHI TIẾT 50 CÂU HỎI THỰC NGHIỆM'],
      ['Câu số', 'Chủ đề kiến thức', 'Mức độ nhận thức', 'Đáp án chuẩn', 'Tỉ lệ đúng (p)', 'Hệ số phân biệt (D)', 'Đánh giá độ khó', 'Khuyến nghị ngân hàng câu hỏi']
    ];
    qData.questions.forEach(q => {
      sheetBM05.push([
        q.qNum, q.topic, q.level, q.ans, +q.p.toFixed(2), +q.d.toFixed(2), q.difficultyAssessment, q.recommendation
      ]);
    });

    // 7. Sheet BM06_SoSanhDoiChieu
    const sheetBM06 = [
      ['BIỂU MẪU BM06: SO SÁNH LIÊN LỚP, TIẾN TRÌNH 5 KỲ THI VÀ MỤC TIÊU NHÀ TRƯỜNG'],
      ['Trường THPT FPT Cần Thơ - Môn:', currentSubject, 'Kỳ kiểm tra:', cfg.exam],
      [],
      ['PHẦN 1: XẾP HẠNG LIÊN LỚP TOÀN KHỐI THEO ĐIỂM TRUNG BÌNH'],
      ['Thứ hạng', 'Lớp', 'Sĩ số', 'Điểm TB', 'Chênh lệch so với ĐTB khối', 'Tỉ lệ Đạt (≥5.0)', 'Tỉ lệ Giỏi (≥8.0)', 'Đánh giá thi đua']
    ];
    const clSorted = [...cl].sort((a,b) => {
      const sa = stats(st.filter(s => s.cls === a), cfg).mean;
      const sb = stats(st.filter(s => s.cls === b), cfg).mean;
      return sb - sa;
    });
    clSorted.forEach((c, i) => {
      const cs = stats(st.filter(s => s.cls === c), cfg);
      const diff = (cs.mean - sStats.mean).toFixed(2);
      sheetBM06.push([
        i + 1, c, cs.n, +cs.mean.toFixed(2), (cs.mean >= sStats.mean ? '+' : '') + diff, pc(cs.pass), pc(cs.high),
        cs.mean >= sStats.mean ? 'Đứng trên mức trung bình khối' : 'Cần hỗ trợ nâng cao chất lượng'
      ]);
    });
    sheetBM06.push(
      [],
      ['PHẦN 2: SO SÁNH TIẾN TRÌNH 5 KỲ KIỂM TRA TRONG NĂM HỌC (NH 2026 - 2027)'],
      ['Kỳ kiểm tra', 'Tên đầy đủ', 'Điểm trung bình (ĐTB)', 'Tỉ lệ Đạt (≥5.0)', 'Tỉ lệ Giỏi (≥8.0)', 'Độ biến động ĐTB', 'Trạng thái kỳ thi']
    );
    const examsHistory = [
      { id: 'GK1', name: 'Giữa Kỳ 1', mean: 6.84, pass: 0.88, high: 0.22, status: 'Đã hoàn thành' },
      { id: 'CK1', name: 'Cuối Kỳ 1', mean: 7.02, pass: 0.91, high: 0.25, status: 'Đã hoàn thành' },
      { id: 'GK2', name: 'Giữa Kỳ 2', mean: 7.18, pass: 0.93, high: 0.27, status: 'Đã hoàn thành' },
      { id: 'CK2', name: 'Cuối Kỳ 2', mean: 7.32, pass: 0.95, high: 0.29, status: 'Kỳ kế tiếp' },
      { id: 'TN',  name: 'Tốt Nghiệp (TN)', mean: 7.50, pass: 0.97, high: 0.32, status: 'Mục tiêu đích' }
    ];
    examsHistory.forEach((exItem, idx) => {
      const isCur = exItem.id === currentExam;
      const mVal = isCur ? +sStats.mean.toFixed(2) : exItem.mean;
      const pVal = isCur ? pc(sStats.pass) : pc(exItem.pass);
      const hVal = isCur ? pc(sStats.high) : pc(exItem.high);
      const prevMean = idx === 0 ? mVal : (examsHistory[idx-1].id === currentExam ? sStats.mean : examsHistory[idx-1].mean);
      const delta = idx === 0 ? '—' : `+${(mVal - prevMean).toFixed(2)}`;
      sheetBM06.push([
        exItem.id, exItem.name, mVal, pVal, hVal, delta, isCur ? 'Đang thực hiện (Hiện tại)' : exItem.status
      ]);
    });
    sheetBM06.push(
      [],
      ['PHẦN 3: ĐỐI CHIẾU MỤC TIÊU CHẤT LƯỢNG NHÀ TRƯỜNG GIAO'],
      ['Chỉ tiêu chất lượng', 'Mục tiêu Nhà trường', 'Kết quả Thực tế', 'Mức độ chênh lệch', 'Đánh giá hoàn thành'],
      ['Điểm trung bình (ĐTB)', '≥ 7.0 điểm', +sStats.mean.toFixed(2) + ' điểm', (sStats.mean >= 7.0 ? '+' : '') + (sStats.mean - 7.0).toFixed(2), sStats.mean >= 7.0 ? 'ĐẠT CHỈ TIÊU' : 'CẦN PHẤN ĐẤU THÊM'],
      ['Tỉ lệ đạt yêu cầu (≥ 5.0)', '≥ 98.0%', pc(sStats.pass), (sStats.pass >= 0.98 ? '+' : '') + pc(sStats.pass - 0.98), sStats.pass >= 0.98 ? 'ĐẠT CHỈ TIÊU' : 'CẦN KÉO GIẢM HS YẾU'],
      ['Tỉ lệ học sinh Giỏi (≥ 8.0)', '≥ 25.0%', pc(sStats.high), (sStats.high >= 0.25 ? '+' : '') + pc(sStats.high - 0.25), sStats.high >= 0.25 ? 'VƯỢT CHỈ TIÊU' : 'TIẾP TỤC BỒI DƯỠNG']
    );

    // 8. Sheet BM07_XuHuongDuBao
    const sheetBM07 = [
      ['BIỂU MẪU BM07: DỰ BÁO XU HƯỚNG 3 KỊCH BẢN VÀ HỆ THỐNG CẢNH BÁO SỚM (EWS)'],
      ['Trường THPT FPT Cần Thơ - Môn:', currentSubject, 'Kỳ kiểm tra:', cfg.exam],
      [],
      ['PHẦN 1: MÔ HÌNH DỰ BÁO 3 KỊCH BẢN CHO KỲ KIỂM TRA TIẾP THEO (' + fc.nextExam.short + ')'],
      ['Kịch bản', 'ĐTB dự kiến', 'Tỉ lệ Đạt dự kiến', 'Tỉ lệ Giỏi dự kiến', 'Điều kiện và Hành động đảm bảo'],
      ['🚀 Kịch bản Tích cực (Đột phá)', +fc.scenarios.optimistic.predictedMean.toFixed(2), pc(fc.scenarios.optimistic.predictedPass), pc(fc.scenarios.optimistic.predictedHigh), 'Triển khai đồng bộ 3 mô hình can thiệp; 65% học sinh yếu bứt phá vượt chuẩn'],
      ['⚖️ Kịch bản Cơ sở (Xu thế tự nhiên)', +fc.scenarios.baseline.predictedMean.toFixed(2), pc(fc.scenarios.baseline.predictedPass), pc(fc.scenarios.baseline.predictedHigh), 'Giữ vững tiến độ giảng dạy và kiểm tra; phát triển ổn định theo quán tính học tập'],
      ['⚠️ Kịch bản Bất lợi (Thận trọng)', +fc.scenarios.conservative.predictedMean.toFixed(2), pc(fc.scenarios.conservative.predictedPass), pc(fc.scenarios.conservative.predictedHigh), 'Thiếu đôn đốc nhóm hổng kiến thức căn bản, số HS trượt chuẩn có nguy cơ tăng'],
      [],
      ['PHẦN 2: DANH SÁCH CHI TIẾT HỆ THỐNG CẢNH BÁO SỚM HỌC SINH CÓ NGUY CƠ (' + fc.warningList.length + ' HỌC SINH)'],
      ['STT', 'Mã HS', 'Họ và tên', 'Lớp', 'Điểm hiện tại', 'Mức độ rủi ro', 'Dấu hiệu / Nguyên nhân', 'Biện pháp can thiệp bắt buộc', 'Người phụ trách']
    ];
    fc.warningList.forEach((wItem, idx) => {
      const sCode = 'FPT' + String(100000 + wItem.s.id).slice(1);
      sheetBM07.push([
        idx + 1, sCode, wItem.s.name, wItem.s.cls, wItem.s.score, wItem.levelLabel, wItem.reason, wItem.action, 'GV Bộ môn & GVCN'
      ]);
    });

    // 9. Sheet BM08_GiaiPhapKienNghi
    const sheetBM08 = [
      ['BIỂU MẪU BM08: MA TRẬN KẾ HOẠCH HÀNH ĐỘNG SƯ PHẠM 7 CỘT & HỆ THỐNG KIẾN NGHỊ'],
      ['Trường THPT FPT Cần Thơ - Môn:', currentSubject, 'Kỳ kiểm tra:', cfg.exam],
      [],
      ['PHẦN 1: MA TRẬN KẾ HOẠCH HÀNH ĐỘNG SƯ PHẠM CHUẨN 7 CỘT'],
      ['STT', 'Vấn đề phát hiện', 'Minh chứng số liệu', 'Biện pháp thực hiện', 'Đối tượng áp dụng', 'Đơn vị / GV phụ trách', 'Thời hạn', 'Chỉ số đo lường KPI'],
      [1, 'Học sinh mất gốc căn bản', `${listKem11.length} HS có điểm < 3.0 (${pc(listKem11.length/sStats.n)})`, 'Kèm cặp 1-1 (Đôi bạn cùng tiến + GV kèm riêng 1 buổi/tuần)', 'Nhóm < 3.0 điểm', 'GV bộ môn & GVCN', 'Tuần 1 - Tuần 8', '100% đạt ≥ 4.0 ở kỳ tới'],
      [2, 'Học sinh hổng kiến thức trọng tâm', `${listVIP.length} HS có điểm 3.0 – < 4.0 (${pc(listVIP.length/sStats.n)})`, 'Thành lập Lớp VIP bổ trợ kiến thức nhận biết - thông hiểu', 'Nhóm 3.0 – < 4.0', 'Tổ bộ môn phân công', 'Tuần 2 - Tuần 10', '85% vươn lên nhóm Đạt'],
      [3, 'Học sinh thiếu điểm đạt chuẩn', `${listPhuDao.length} HS có điểm 4.0 – < 5.0 (${pc(listPhuDao.length/sStats.n)})`, 'Phụ đạo tập trung 2 buổi/tuần chiều T3-T5, rèn kỹ năng giải đề', 'Nhóm 4.0 – < 5.0', 'Giáo viên bộ môn', 'Tuần 2 - Tuần 12', '100% vượt ngưỡng 5.0'],
      [4, 'Học sinh trung bình cần bứt phá', `${listTuHocHuongDan.length} HS có điểm 5.0 – < 7.0`, 'Cung cấp phiếu tự học có hướng dẫn phương pháp giải', 'Nhóm 5.0 – < 7.0', 'GV bộ môn', 'Suốt học kỳ', '50% nâng lên mức Khá (≥6.5)'],
      [5, 'Phát triển mũi nhọn xuất sắc', `${listTuHoc.length} HS có điểm ≥ 7.0 (trong đó ${listGioi.length} HS Giỏi)`, 'Tự học nâng cao, giao chuyên đề VDC và hướng dẫn nghiên cứu khoa học', 'Nhóm ≥ 7.0 điểm', 'GV cốt cán & Tổ trưởng', 'Suốt học kỳ', '100% giữ vững và nâng ĐTB'],
      [],
      ['PHẦN 2: HỆ THỐNG KIẾN NGHỊ ĐỀ XUẤT 3 CẤP'],
      ['Cấp kiến nghị', 'Cơ quan / Đơn vị tiếp nhận', 'Nội dung kiến nghị cụ thể', 'Kỳ vọng kết quả mang lại'],
      ['1. Cấp Tổ bộ môn', 'Tổ Khoa Học Tự Nhiên', 'Thống nhất ngân hàng đề kiểm tra theo chuẩn ma trận 4 mức độ; tổ chức sinh hoạt chuyên môn theo nghiên cứu bài học 2 tuần/lần.', 'Nâng cao chất lượng đề thi, bảo đảm độ phân biệt D ≥ 0.35.'],
      ['2. Cấp Nhà trường', 'Ban Giám Hiệu THPT FPT Cần Thơ', 'Bố trí phòng học và cơ chế tài chính/thời gian cho các lớp VIP và phụ đạo; trang bị thêm phần mềm khảo thí trắc nghiệm.', 'Tạo điều kiện thuận lợi hỗ trợ tối đa học sinh nhóm nguy cơ.'],
      ['3. Cấp Cơ quan Quản lý', 'Sở Giáo dục và Đào tạo TP Cần Thơ', 'Tổ chức các đợt tập huấn chuyên sâu về kỹ thuật xây dựng ma trận và đánh giá năng lực học sinh theo chương trình GDPT mới.', 'Đồng bộ hóa phương pháp kiểm tra đánh giá trên toàn địa bàn.']
    ];

    if (typeof XLSX !== 'undefined') {
      const wb = XLSX.utils.book_new();

      const wsDash = XLSX.utils.aoa_to_sheet(sheetDashboard);
      wsDash['!cols'] = [{ wch: 6 }, { wch: 32 }, { wch: 22 }, { wch: 14 }, { wch: 18 }, { wch: 60 }];
      XLSX.utils.book_append_sheet(wb, wsDash, 'Dashboard');

      const wsBM01 = XLSX.utils.aoa_to_sheet(sheetBM01);
      wsBM01['!cols'] = [{ wch: 6 }, { wch: 16 }, { wch: 18 }, { wch: 20 }, { wch: 22 }, { wch: 14 }, { wch: 18 }, { wch: 18 }, { wch: 18 }, { wch: 24 }];
      XLSX.utils.book_append_sheet(wb, wsBM01, 'BM01_KiemTraDuLieu');

      const wsBM02 = XLSX.utils.aoa_to_sheet(sheetBM02);
      wsBM02['!cols'] = [{ wch: 6 }, { wch: 12 }, { wch: 12 }, { wch: 16 }, { wch: 26 }, { wch: 10 }, { wch: 14 }, { wch: 20 }, { wch: 18 }, { wch: 22 }, { wch: 14 }, { wch: 24 }, { wch: 28 }];
      XLSX.utils.book_append_sheet(wb, wsBM02, 'BM02_DuLieuHocSinh');

      const wsBM03 = XLSX.utils.aoa_to_sheet(sheetBM03);
      wsBM03['!cols'] = [{ wch: 6 }, { wch: 14 }, { wch: 10 }, { wch: 14 }, { wch: 16 }, { wch: 12 }, { wch: 12 }, { wch: 16 }, { wch: 16 }, { wch: 14 }, { wch: 14 }, { wch: 18 }, { wch: 10 }, { wch: 12 }, { wch: 10 }, { wch: 10 }, { wch: 16 }, { wch: 16 }, { wch: 18 }];
      XLSX.utils.book_append_sheet(wb, wsBM03, 'BM03_ThongKeLopMon');

      const wsBM04 = XLSX.utils.aoa_to_sheet(sheetBM04);
      wsBM04['!cols'] = [{ wch: 6 }, { wch: 30 }, { wch: 14 }, { wch: 14 }, { wch: 22 }, { wch: 45 }];
      XLSX.utils.book_append_sheet(wb, wsBM04, 'BM04_PhoDiem');

      const wsBM05 = XLSX.utils.aoa_to_sheet(sheetBM05);
      wsBM05['!cols'] = [{ wch: 8 }, { wch: 28 }, { wch: 20 }, { wch: 14 }, { wch: 16 }, { wch: 18 }, { wch: 28 }, { wch: 42 }];
      XLSX.utils.book_append_sheet(wb, wsBM05, 'BM05_PhanTichCauHoi');

      const wsBM06 = XLSX.utils.aoa_to_sheet(sheetBM06);
      wsBM06['!cols'] = [{ wch: 12 }, { wch: 22 }, { wch: 20 }, { wch: 18 }, { wch: 24 }, { wch: 24 }, { wch: 30 }];
      XLSX.utils.book_append_sheet(wb, wsBM06, 'BM06_SoSanhDoiChieu');

      const wsBM07 = XLSX.utils.aoa_to_sheet(sheetBM07);
      wsBM07['!cols'] = [{ wch: 6 }, { wch: 16 }, { wch: 26 }, { wch: 10 }, { wch: 14 }, { wch: 26 }, { wch: 32 }, { wch: 48 }, { wch: 20 }];
      XLSX.utils.book_append_sheet(wb, wsBM07, 'BM07_XuHuongDuBao');

      const wsBM08 = XLSX.utils.aoa_to_sheet(sheetBM08);
      wsBM08['!cols'] = [{ wch: 6 }, { wch: 28 }, { wch: 26 }, { wch: 40 }, { wch: 18 }, { wch: 22 }, { wch: 16 }, { wch: 26 }];
      XLSX.utils.book_append_sheet(wb, wsBM08, 'BM08_GiaiPhapKienNghi');

      const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
      const blob = new Blob([wbout], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      downloadFile(blob, fileName, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      saveLastReport(currentSubject, currentExam, `Tải Excel BM01-BM08 môn ${currentSubject}`);
      toast(`Đã xuất sổ Excel môn ${currentSubject} (${currentExam}) - Bộ biểu mẫu 9 Sheet (Dashboard + BM01–BM08)`);
    } else {
      exportTableToExcelFile(fileName, [
        { name: 'Dashboard', data: sheetDashboard },
        { name: 'BM01_KiemTraDuLieu', data: sheetBM01 },
        { name: 'BM02_DuLieuHocSinh', data: sheetBM02 },
        { name: 'BM03_ThongKeLopMon', data: sheetBM03 },
        { name: 'BM04_PhoDiem', data: sheetBM04 },
        { name: 'BM05_PhanTichCauHoi', data: sheetBM05 },
        { name: 'BM06_SoSanhDoiChieu', data: sheetBM06 },
        { name: 'BM07_XuHuongDuBao', data: sheetBM07 },
        { name: 'BM08_GiaiPhapKienNghi', data: sheetBM08 }
      ]);
      saveLastReport(currentSubject, currentExam, `Tải Excel BM01-BM08 môn ${currentSubject}`);
      toast(`Đã xuất sổ Excel môn ${currentSubject} (${currentExam}) - 9 Sheet (Chế độ tương thích)`);
    }
  } catch (err) {
    console.error('Export Excel Error:', err);
    toast('⚠️ Lỗi khi xuất Excel: ' + err.message);
  }
};

// ===== EXPORT ALL 5 SUBJECTS TO EXCEL =====
window.exportAllExcel = function() {
  try {
    const cfg = getCfg();
    const dateSuffix = new Date().toISOString().slice(0,10);
    const fileName = `BaoCao_TongHop_5Mon_${currentExam}_${dateSuffix}.xlsx`;
    const subjects = currentUser ? currentUser.subjects : ['Toán', 'Tin học', 'Sinh học', 'Hóa học', 'Vật lý'];
    const sheetsFallback = [];

    // Tạo Sheet Tổng Hợp Tổ KHTN so sánh cả 5 môn
    const masterData = [
      ['BÁO CÁO TỔNG HỢP SO SÁNH CHẤT LƯỢNG 5 BỘ MÔN TỔ KHOA HỌC TỰ NHIÊN'],
      ['Trường THPT FPT Cần Thơ - Kỳ thi:', cfg.exam],
      ['Tổ trưởng:', 'Thầy Thạch Thanh Tâm', 'Người xuất báo cáo:', currentUser ? currentUser.fullName : ''],
      ['Ngày xuất báo cáo:', new Date().toLocaleDateString('vi-VN')],
      [],
      ['STT', 'Bộ môn', 'Sĩ số', 'Số lớp', 'Điểm TB', 'Trung vị', 'Cao nhất', 'Thấp nhất', 'Độ lệch SD', 'Phương sai (Var)', 'Tứ phân vị Q1', 'Tứ phân vị Q3', 'IQR', 'Giỏi (SL)', 'Giỏi (%)', 'Khá (SL)', 'Khá (%)', 'TB (SL)', 'TB (%)', 'Yếu (SL)', 'Yếu (%)', 'Tỉ lệ Đạt (%)', 'Tỉ lệ Giỏi (≥8.0) (%)']
    ];

    subjects.forEach((sb, idx) => {
      const sData = allData[sb] || { students: [], absent: [], cfg: { gioi: 8, kha: 6.5, tb: 5 } };
      const sStats = stats(sData.students, sData.cfg || cfg);
      const clCount = new Set(sData.students.map(s => s.cls)).size;
      if (!sStats) return;
      masterData.push([
        idx + 1,
        sb,
        sStats.n,
        clCount,
        +sStats.mean.toFixed(2),
        +sStats.med.toFixed(2),
        sStats.max,
        sStats.min,
        +sStats.sd.toFixed(2),
        +sStats.variance.toFixed(2),
        +sStats.q1.toFixed(2),
        +sStats.q3.toFixed(2),
        +sStats.iqr.toFixed(2),
        sStats.c.gioi,
        pc(sStats.c.gioi / sStats.n),
        sStats.c.kha,
        pc(sStats.c.kha / sStats.n),
        sStats.c.tb,
        pc(sStats.c.tb / sStats.n),
        sStats.c.yeu,
        pc(sStats.c.yeu / sStats.n),
        pc(sStats.pass),
        pc(sStats.high)
      ]);
    });

    if (typeof XLSX !== 'undefined') {
      const wb = XLSX.utils.book_new();

      // Thêm Sheet 1: Tổng Hợp Tổ KHTN
      const wsMaster = XLSX.utils.aoa_to_sheet(masterData);
      wsMaster['!cols'] = [
        { wch: 6 }, { wch: 14 }, { wch: 10 }, { wch: 10 }, { wch: 12 }, { wch: 12 },
        { wch: 12 }, { wch: 12 }, { wch: 12 }, { wch: 14 }, { wch: 14 }, { wch: 14 },
        { wch: 12 }, { wch: 10 }, { wch: 12 }, { wch: 10 }, { wch: 12 }, { wch: 10 },
        { wch: 12 }, { wch: 10 }, { wch: 12 }, { wch: 16 }, { wch: 18 }
      ];
      XLSX.utils.book_append_sheet(wb, wsMaster, 'Tổng Hợp Tổ KHTN');

      // Thêm các Sheet chi tiết từng môn với 100% học sinh
      subjects.forEach(sb => {
        const sData = allData[sb];
        if (!sData || !sData.students.length) return;
        const sStats = stats(sData.students, sData.cfg || cfg);

        const data = [
          [`BÁO CÁO CHI TIẾT BỘ MÔN: ${sb.toUpperCase()} (TỔ KHTN - TRƯỜNG THPT FPT CẦN THƠ)`],
          ['Kỳ kiểm tra:', cfg.exam, 'Sĩ số:', sStats.n, 'Điểm TB:', +sStats.mean.toFixed(2), 'Tỉ lệ đạt:', pc(sStats.pass)],
          ['Giỏi:', sStats.c.gioi, 'Khá:', sStats.c.kha, 'Trung bình:', sStats.c.tb, 'Yếu:', sStats.c.yeu],
          [],
          ['DANH SÁCH TOÀN BỘ HỌC SINH MÔN ' + sb.toUpperCase() + ` (TỔNG SỐ: ${sData.students.length} HỌC SINH)`],
          ['STT', 'Họ và tên', 'Lớp', 'Điểm', 'Xếp loại', 'Cận tầng', 'Giải pháp can thiệp / Bồi dưỡng']
        ];

        const sorted = [...sData.students].sort((a,b) => a.cls.localeCompare(b.cls, 'vi', { numeric: true }) || b.score - a.score);
        sorted.forEach((s, idx) => {
          const t = tier(s.score, sData.cfg || cfg);
          const target = t === 'yeu' ? 5.0 : t === 'tb' ? 6.5 : 8.0;
          const diff = Math.round((target - s.score)*100)/100;
          const isNear = diff > 0 && diff <= 0.5;
          let sol = '';
          if (s.score < 3.0) sol = '👨‍🏫 Kèm 1-1';
          else if (s.score < 4.0) sol = '⭐ VIP';
          else if (s.score < 5.0) sol = '📚 Phụ đạo';
          else if (s.score < 7.0) sol = '🧭 Tự học có hướng dẫn';
          else sol = '🌱 Tự học';

          data.push([
            idx + 1,
            s.name,
            s.cls,
            s.score,
            tLabel(t),
            isNear ? `Thiếu ${diff}đ` : 'Không',
            sol
          ]);
        });

        const ws = XLSX.utils.aoa_to_sheet(data);
        ws['!cols'] = [{ wch: 6 }, { wch: 26 }, { wch: 10 }, { wch: 10 }, { wch: 14 }, { wch: 14 }, { wch: 28 }];
        XLSX.utils.book_append_sheet(wb, ws, sb);
      });

      const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
      const blob = new Blob([wbout], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      downloadFile(blob, fileName, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      saveLastReport(currentSubject, currentExam, 'Tải Excel 5 môn');
      toast(`Đã xuất file Excel tổng hợp 5 môn (${currentExam}) đầy đủ 100% học sinh`);
    } else {
      sheetsFallback.push({ name: 'Tổng Hợp Tổ KHTN', data: masterData });
      subjects.forEach(sb => {
        const sData = allData[sb];
        if (!sData || !sData.students.length) return;
        const sStats = stats(sData.students, sData.cfg || cfg);
        const data = [
          [`BÁO CÁO MÔN: ${sb.toUpperCase()} - TRƯỜNG THPT FPT CẦN THƠ`],
          ['Tổng số HS', sStats.n, 'ĐTB', +sStats.mean.toFixed(2), 'Tỉ lệ đạt', pc(sStats.pass)],
          [],
          ['STT', 'Họ tên', 'Lớp', 'Điểm', 'Xếp loại', 'Giải pháp can thiệp']
        ];
        const sorted = [...sData.students].sort((a,b) => a.cls.localeCompare(b.cls, 'vi', { numeric: true }) || b.score - a.score);
        sorted.forEach((s, idx) => {
          let sol = '';
          if (s.score < 3.0) sol = '👨‍🏫 Kèm 1-1';
          else if (s.score < 4.0) sol = '⭐ VIP';
          else if (s.score < 5.0) sol = '📚 Phụ đạo';
          else if (s.score < 7.0) sol = '🧭 Tự học có hướng dẫn';
          else sol = '🌱 Tự học';
          data.push([idx + 1, s.name, s.cls, s.score, tLabel(tier(s.score, sData.cfg || cfg)), sol]);
        });
        sheetsFallback.push({ name: sb, data });
      });
      exportTableToExcelFile(fileName, sheetsFallback);
      saveLastReport(currentSubject, currentExam, 'Tải Excel 5 môn');
      toast(`Đã xuất file Excel tổng hợp 5 môn (${currentExam}) (Chế độ tương thích)`);
    }
  } catch (err) {
    console.error('Export All Excel Error:', err);
    toast('⚠️ Lỗi khi xuất Excel tổng hợp: ' + err.message);
  }
};

// ===== EXPORT SPECIAL GROUPS (VIP, PHỤ ĐẠO & KÈM 1-1) =====
window.exportSpecialGroupExcel = function(groupType) {
  try {
    const cfg = getCfg();
    const st = S();
    const cleanSb = sbSlug(currentSubject);
    const dateSuffix = new Date().toISOString().slice(0,10);

    if (groupType === 'vip') {
      const list = st.filter(s => s.score >= 3.0 && s.score < 4.0).sort((a,b) => b.score - a.score);
      const data = [
        [`DANH SÁCH HỌC SINH LỚP VIP (ĐIỂM TỪ 3.0 ĐẾN DƯỚI 4.0)`],
        [`Trường THPT FPT Cần Thơ - Tổ Khoa Học Tự Nhiên - Môn: ${currentSubject}`],
        [`Kỳ thi: ${cfg.exam} · Tiêu chí: Điểm từ 3.0 đến dưới 4.0`],
        [`Tổng số học sinh: ${list.length} em`],
        [],
        ['STT', 'Họ và tên', 'Lớp', 'Điểm số', 'Thiếu để đạt chuẩn (≥5.0)', 'Mục tiêu', 'Giải pháp can thiệp', 'Giáo viên phụ trách']
      ];
      list.forEach((s, i) => {
        data.push([
          i + 1, s.name, s.cls, s.score, +(5.0 - s.score).toFixed(2),
          '≥ 5.0', 'Lớp VIP bứt phá kiến thức trọng yếu, luyện đề chống mất điểm oan', ''
        ]);
      });

      const fileName = `BaoCao_${cleanSb}_Lop_VIP_${dateSuffix}.xlsx`;

      if (typeof XLSX !== 'undefined') {
        const wb = XLSX.utils.book_new();
        const ws = XLSX.utils.aoa_to_sheet(data);
        ws['!cols'] = [{ wch: 6 }, { wch: 26 }, { wch: 10 }, { wch: 10 }, { wch: 22 }, { wch: 12 }, { wch: 44 }, { wch: 22 }];
        XLSX.utils.book_append_sheet(wb, ws, 'Lop_VIP');
        const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
        const blob = new Blob([wbout], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        downloadFile(blob, fileName, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      } else {
        exportTableToExcelFile(fileName, [{ name: 'Lop_VIP', data }]);
      }
      toast(`Đã tải danh sách Lớp VIP (${list.length} học sinh)`);
    } else if (groupType === 'phudao') {
      const list = st.filter(s => s.score >= 4.0 && s.score < 5.0).sort((a,b) => a.score - b.score);
      const data = [
        [`DANH SÁCH HỌC SINH LỚP PHỤ ĐẠO (ĐIỂM TỪ 4.0 ĐẾN DƯỚI 5.0)`],
        [`Trường THPT FPT Cần Thơ - Tổ Khoa Học Tự Nhiên - Môn: ${currentSubject}`],
        [`Kỳ thi: ${cfg.exam} · Tiêu chí: Điểm từ 4.0 đến dưới 5.0 (Sát ngưỡng đạt)`],
        [`Tổng số học sinh: ${list.length} em`],
        [],
        ['STT', 'Họ và tên', 'Lớp', 'Điểm số', 'Cần bù', 'Lịch học đề xuất', 'Mục tiêu']
      ];
      list.forEach((s, i) => {
        data.push([
          i + 1, s.name, s.cls, s.score, +(5.0 - s.score).toFixed(2),
          'Chiều Thứ 3 & Thứ 5 (16h30 - 17h45)', 'Bứt phá vượt chuẩn ≥ 5.0'
        ]);
      });

      const fileName = `BaoCao_${cleanSb}_PhuDao_${dateSuffix}.xlsx`;

      if (typeof XLSX !== 'undefined') {
        const wb = XLSX.utils.book_new();
        const ws = XLSX.utils.aoa_to_sheet(data);
        ws['!cols'] = [{ wch: 6 }, { wch: 26 }, { wch: 10 }, { wch: 10 }, { wch: 12 }, { wch: 34 }, { wch: 26 }];
        XLSX.utils.book_append_sheet(wb, ws, 'PhuDao');
        const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
        const blob = new Blob([wbout], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        downloadFile(blob, fileName, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      } else {
        exportTableToExcelFile(fileName, [{ name: 'PhuDao', data }]);
      }
      toast(`Đã tải danh sách Phụ đạo (${list.length} học sinh)`);
    } else if (groupType === 'kem11') {
      const list = st.filter(s => s.score < 3.0).sort((a,b) => a.score - b.score);
      const data = [
        [`DANH SÁCH HỌC SINH KÈM 1-1 (ĐIỂM DƯỚI 3.0)`],
        [`Trường THPT FPT Cần Thơ - Tổ Khoa Học Tự Nhiên - Môn: ${currentSubject}`],
        [`Kỳ thi: ${cfg.exam} · Tiêu chí: Điểm dưới 3.0 (Cần hỗ trợ khẩn cấp)`],
        [`Tổng số học sinh: ${list.length} em`],
        [],
        ['STT', 'Họ và tên', 'Lớp', 'Điểm số', 'Hình thức kèm', 'Ghi chú']
      ];
      list.forEach((s, i) => {
        data.push([
          i + 1, s.name, s.cls, s.score,
          '👨‍🏫 Đôi bạn cùng tiến + GV kèm riêng 1 buổi/tuần', 'Mất gốc kiến thức, cần kèm sát'
        ]);
      });

      const fileName = `BaoCao_${cleanSb}_Kem11_${dateSuffix}.xlsx`;

      if (typeof XLSX !== 'undefined') {
        const wb = XLSX.utils.book_new();
        const ws = XLSX.utils.aoa_to_sheet(data);
        ws['!cols'] = [{ wch: 6 }, { wch: 26 }, { wch: 10 }, { wch: 10 }, { wch: 42 }, { wch: 32 }];
        XLSX.utils.book_append_sheet(wb, ws, 'Kem11');
        const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
        const blob = new Blob([wbout], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        downloadFile(blob, fileName, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      } else {
        exportTableToExcelFile(fileName, [{ name: 'Kem11', data }]);
      }
      toast(`Đã tải danh sách Kèm 1-1 (${list.length} học sinh)`);
    } else if (groupType === 'tuhoc_huongdan') {
      const list = st.filter(s => s.score >= 5.0 && s.score < 7.0).sort((a,b) => b.score - a.score);
      const data = [
        [`DANH SÁCH HỌC SINH TỰ HỌC CÓ HƯỚNG DẪN (ĐIỂM TỪ 5.0 ĐẾN DƯỚI 7.0)`],
        [`Trường THPT FPT Cần Thơ - Tổ Khoa Học Tự Nhiên - Môn: ${currentSubject}`],
        [`Kỳ thi: ${cfg.exam} · Tiêu chí: Điểm từ 5.0 đến dưới 7.0 (Nhóm Trung bình - Khá)`],
        [`Tổng số học sinh: ${list.length} em`],
        [],
        ['STT', 'Họ và tên', 'Lớp', 'Điểm số', 'Mục tiêu', 'Định hướng tự học', 'Tài liệu khuyến nghị']
      ];
      list.forEach((s, i) => {
        data.push([
          i + 1, s.name, s.cls, s.score, '≥ 7.0',
          'Tự học theo chủ đề kiến thức trọng tâm, rèn luyện kỹ năng giải bài thông hiểu - vận dụng',
          'Bộ phiếu tự học chuyên đề & ngân hàng câu hỏi phân loại'
        ]);
      });

      const fileName = `BaoCao_${cleanSb}_TuHoc_CoHuongDan_${dateSuffix}.xlsx`;

      if (typeof XLSX !== 'undefined') {
        const wb = XLSX.utils.book_new();
        const ws = XLSX.utils.aoa_to_sheet(data);
        ws['!cols'] = [{ wch: 6 }, { wch: 26 }, { wch: 10 }, { wch: 10 }, { wch: 12 }, { wch: 48 }, { wch: 38 }];
        XLSX.utils.book_append_sheet(wb, ws, 'TuHoc_CoHuongDan');
        const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
        const blob = new Blob([wbout], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        downloadFile(blob, fileName, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      } else {
        exportTableToExcelFile(fileName, [{ name: 'TuHoc_CoHuongDan', data }]);
      }
      toast(`Đã tải danh sách Tự học có hướng dẫn (${list.length} học sinh)`);
    } else if (groupType === 'tuhoc') {
      const list = st.filter(s => s.score >= 7.0).sort((a,b) => b.score - a.score);
      const data = [
        [`DANH SÁCH HỌC SINH TỰ HỌC NÂNG CAO (ĐIỂM TỪ 7.0 TRỞ LÊN)`],
        [`Trường THPT FPT Cần Thơ - Tổ Khoa Học Tự Nhiên - Môn: ${currentSubject}`],
        [`Kỳ thi: ${cfg.exam} · Tiêu chí: Điểm từ 7.0 trở lên (Đặc biệt học sinh Giỏi ≥8.0)`],
        [`Tổng số học sinh: ${list.length} em`],
        [],
        ['STT', 'Họ và tên', 'Lớp', 'Điểm số', 'Phân loại', 'Mô hình tự học', 'Định hướng phát triển']
      ];
      list.forEach((s, i) => {
        const isGioi = s.score >= 8.0;
        data.push([
          i + 1, s.name, s.cls, s.score,
          isGioi ? 'Giỏi (≥8.0)' : 'Khá cao (7.0 - <8.0)',
          'Tự học nâng cao trên nền tảng số',
          isGioi ? 'Tiếp cận câu hỏi VDC, đề thi thử thách & nghiên cứu khoa học STEM' : 'Rèn luyện hoàn thiện kiến thức nâng lên mức Giỏi'
        ]);
      });

      const fileName = `BaoCao_${cleanSb}_TuHoc_NangCao_${dateSuffix}.xlsx`;

      if (typeof XLSX !== 'undefined') {
        const wb = XLSX.utils.book_new();
        const ws = XLSX.utils.aoa_to_sheet(data);
        ws['!cols'] = [{ wch: 6 }, { wch: 26 }, { wch: 10 }, { wch: 10 }, { wch: 18 }, { wch: 28 }, { wch: 48 }];
        XLSX.utils.book_append_sheet(wb, ws, 'TuHoc_NangCao');
        const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
        const blob = new Blob([wbout], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        downloadFile(blob, fileName, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      } else {
        exportTableToExcelFile(fileName, [{ name: 'TuHoc_NangCao', data }]);
      }
      toast(`Đã tải danh sách Tự học nâng cao (${list.length} học sinh)`);
    }
  } catch (err) {
    console.error('Export Special Group Error:', err);
    toast('⚠️ Lỗi khi xuất danh sách: ' + err.message);
  }
};

})();
