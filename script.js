/* ==========================================
   TEL LEARNING HUB
========================================== */

const API =
  "https://script.google.com/macros/s/AKfycbzMmm_9WB2bgo33GiO1xaTF4iOT4VyRh8VD8Nh1PfIob8FVSDcUM4b-pbhK3y2DGCwPkg/exec";


let loginMode = "parent";
let currentUser = null;
let subjects = [];
let students = [];


/* ==========================================
   START
========================================== */

window.addEventListener("load", () => {

  setTimeout(() => {

    document.getElementById("loading").style.opacity = "0";

    setTimeout(() => {
      document.getElementById("loading").style.display = "none";
    }, 500);

  }, 700);

});


/* ==========================================
   API
========================================== */

async function api(action, data = {}) {

  try {

    const response = await fetch(API, {

      method: "POST",

      headers: {
        "Content-Type": "text/plain;charset=utf-8"
      },

      body: JSON.stringify({
        action,
        ...data
      })

    });

    return await response.json();

  } catch (error) {

    console.error(error);

    showToast("ไม่สามารถเชื่อมต่อระบบได้");

    return {
      success: false,
      message: "ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์"
    };
  }
}


/* ==========================================
   PAGE
========================================== */

function hideAllPages() {

  [
    "landing",
    "loginPage",
    "parentPage",
    "teacherPage"
  ].forEach(id => {

    document.getElementById(id)
      .classList.add("hidden");

  });

}


function showLogin(type) {

  loginMode = type;

  hideAllPages();

  document.getElementById("loginPage")
    .classList.remove("hidden");

  const icon =
    document.getElementById("loginIcon");

  const title =
    document.getElementById("loginTitle");

  const subtitle =
    document.getElementById("loginSubtitle");

  if (type === "parent") {

    icon.textContent = "👨‍👩‍👧";

    title.textContent = "ผู้ปกครอง";

    subtitle.textContent =
      "เข้าสู่ระบบเพื่อตรวจสอบคะแนน";

  } else {

    icon.textContent = "👨‍🏫";

    title.textContent = "ครู";

    subtitle.textContent =
      "เข้าสู่ระบบจัดการคะแนน";

  }

  document.getElementById("username").value = "";
  document.getElementById("pin").value = "";

  document.getElementById("loginError").textContent = "";

}


function backHome() {

  hideAllPages();

  document.getElementById("landing")
    .classList.remove("hidden");

}


function logout() {

  currentUser = null;

  localStorage.removeItem("TEL_SESSION");

  document.getElementById("logoutBtn")
    .classList.add("hidden");

  backHome();

  showToast("ออกจากระบบแล้ว 👋");

}


/* ==========================================
   LOGIN
========================================== */

async function handleLogin(event) {

  event.preventDefault();

  const username =
    document.getElementById("username").value.trim();

  const pin =
    document.getElementById("pin").value.trim();

  if (!username || !pin) return;

  const error =
    document.getElementById("loginError");

  error.textContent = "กำลังตรวจสอบ...";

  let result;

  if (loginMode === "parent") {

    result = await api(
      "parentLogin",
      {
        username,
        pin
      }
    );

  } else {

    result = await api(
      "teacherLogin",
      {
        username,
        pin
      }
    );

  }

  if (!result.success) {

    error.textContent =
      "❌ " + (result.message || "เข้าสู่ระบบไม่สำเร็จ");

    return;
  }

  currentUser = result;

  localStorage.setItem(
    "TEL_SESSION",
    JSON.stringify(result)
  );

  document.getElementById("loginError")
    .textContent = "";

  document.getElementById("logoutBtn")
    .classList.remove("hidden");

  if (loginMode === "parent") {

    await openParentDashboard(result);

  } else {

    await openTeacherDashboard(result);

  }

}


/* ==========================================
   PARENT
========================================== */

async function openParentDashboard(data) {

  hideAllPages();

  document.getElementById("parentPage")
    .classList.remove("hidden");

  const parent =
    data.parent;

  const student =
    data.student;

  document.getElementById("parentName")
    .textContent = parent.name;

  document.getElementById("studentName")
    .textContent = student.name;

  document.getElementById("studentRoom")
    .textContent =
      `เลขที่ ${student.number} • ${student.room}`;

  renderParentScores(
    data.scores || []
  );

}


function renderParentScores(list) {

  const container =
    document.getElementById("parentSubjects");

  container.innerHTML = "";

  let active = 0;
  let total = 0;
  let count = 0;
  let highest = 0;

  list.forEach(subject => {

    if (subject.status === "ON") {

      active++;

      if (
        subject.score !== null &&
        subject.score !== undefined
      ) {

        const score =
          Number(subject.score);

        total += score;
        count++;

        highest =
          Math.max(highest, score);

      }

    }

    const card =
      document.createElement("div");

    card.className =
      "subject-card";

    if (subject.status === "OFF") {

      card.innerHTML = `

        <div class="subject-top">

          <div class="subject-icon">
            📚
          </div>

          <span class="status off">
            กำลังเตรียม
          </span>

        </div>

        <h3>
          ${escapeHTML(subject.name)}
        </h3>

        <p class="score-muted">
          🔵 ระบบยังไม่พร้อมใช้งาน
          <br>
          ครูกำลังดำเนินการกรอกคะแนน
          วิชานี้อยู่
        </p>

      `;

    } else {

      const score =
        subject.score;

      card.innerHTML = `

        <div class="subject-top">

          <div class="subject-icon">
            📘
          </div>

          <span class="status on">
            ● พร้อมใช้งาน
          </span>

        </div>

        <h3>
          ${escapeHTML(subject.name)}
        </h3>

        ${
          score === null
          ? `
            <p class="score-muted">
              ยังไม่มีคะแนน
            </p>
          `
          : `
            <div class="score-number">
              ${score}
              <small>/100</small>
            </div>

            <div class="progress">
              <i style="width:${Math.min(score,100)}%"></i>
            </div>
          `
        }

      `;

    }

    container.appendChild(card);

  });


  document.getElementById("activeSubjects")
    .textContent = active;

  document.getElementById("averageScore")
    .textContent =
      count
        ? (total / count).toFixed(1)
        : "-";

  document.getElementById("highestScore")
    .textContent =
      count
        ? highest
        : "-";

}


/* ==========================================
   TEACHER
========================================== */

async function openTeacherDashboard(data) {

  hideAllPages();

  document.getElementById("teacherPage")
    .classList.remove("hidden");

  document.getElementById("teacherName")
    .textContent =
      data.teacher.name;

  subjects =
    (await api("subjects")).subjects || [];

  students =
    (await api("students")).students || [];

  const teacherSubject =
    subjects.find(
      s => s.id === data.teacher.subjectId
    );

  document.getElementById("teacherSubject")
    .textContent =
      teacherSubject
        ? teacherSubject.name
        : "ทั้งหมด";

  renderTeacherSubjects();

  renderTeacherSelect();

  await loadScoreTable();

}


/* ==========================================
   TEACHER SUBJECT STATUS
========================================== */

function renderTeacherSubjects() {

  const container =
    document.getElementById("teacherSubjects");

  container.innerHTML = "";

  subjects.forEach(subject => {

    const on =
      subject.status === "ON";

    const row =
      document.createElement("div");

    row.className =
      "teacher-subject-row";

    row.innerHTML = `

      <div class="subject-info">

        <span class="subject-dot ${on ? "on" : "off"}"></span>

        <strong>
          ${escapeHTML(subject.name)}
        </strong>

      </div>

      <div
        class="switch ${on ? "active" : ""}"
        onclick="toggleSubject('${subject.id}', ${!on})">

        <i></i>

      </div>

    `;

    container.appendChild(row);

  });

}


/* ==========================================
   TOGGLE SUBJECT
========================================== */

async function toggleSubject(id, status) {

  const result =
    await api(
      "toggleSubject",
      {
        subjectId: id,
        status
      }
    );

  if (!result.success) {

    showToast(
      result.message || "ไม่สามารถเปลี่ยนสถานะได้"
    );

    return;
  }

  const subject =
    subjects.find(s => s.id === id);

  if (subject) {

    subject.status =
      status ? "ON" : "OFF";

  }

  renderTeacherSubjects();

  renderTeacherSelect();

  await loadScoreTable();

  showToast(
    status
      ? "เปิดวิชาแล้ว 🟢"
      : "ปิดวิชาแล้ว 🔵"
  );

}


/* ==========================================
   TEACHER SELECT
========================================== */

function renderTeacherSelect() {

  const select =
    document.getElementById(
      "teacherSubjectSelect"
    );

  select.innerHTML = "";

  subjects.forEach(subject => {

    const option =
      document.createElement("option");

    option.value =
      subject.id;

    option.textContent =
      subject.name +
      (subject.status === "OFF"
        ? " — ปิดอยู่"
        : "");

    select.appendChild(option);

  });

}


/* ==========================================
   SCORE TABLE
========================================== */

async function loadScoreTable() {

  const select =
    document.getElementById(
      "teacherSubjectSelect"
    );

  const subjectId =
    select.value;

  if (!subjectId) return;

  const subject =
    subjects.find(
      s => s.id === subjectId
    );

  const table =
    document.getElementById("scoreTable");

  table.innerHTML = "";

  if (!subject) return;

  if (subject.status === "OFF") {

    table.innerHTML = `

      <tr>

        <td colspan="5"
          style="text-align:center;padding:50px">

          🔵 วิชานี้ปิดอยู่
          <br>
          <small>
            เปิดวิชาก่อนจึงจะสามารถกรอกคะแนนได้
          </small>

        </td>

      </tr>

    `;

    return;
  }

  const scoreResult =
    await Promise.all(
      students.map(async student => {

        const result =
          await api(
            "studentScores",
            {
              studentId: student.id
            }
          );

        const score =
          (result.scores || [])
            .find(
              s => s.id === subjectId
            );

        return {
          student,
          score:
            score
              ? score.score
              : ""
        };

      })
    );

  scoreResult.forEach((item, index) => {

    const tr =
      document.createElement("tr");

    tr.innerHTML = `

      <td>
        <strong>
          ${item.student.number}
        </strong>
      </td>

      <td>
        ${escapeHTML(item.student.name)}
      </td>

      <td>
        ${escapeHTML(item.student.room)}
      </td>

      <td>

        <input
          class="score-input"
          type="number"
          min="0"
          max="100"
          value="${item.score}"
          data-student="${item.student.id}"
          data-index="${index}"
          onkeydown="scoreKey(event, ${index})"
          onchange="saveStudentScore(this)"
        >

      </td>

      <td class="score-status">
        ${item.score !== ""
          ? '<span class="save-ok">✓ บันทึกแล้ว</span>'
          : '<span>ยังไม่มีคะแนน</span>'}
      </td>

    `;

    table.appendChild(tr);

  });

}


/* ==========================================
   ENTER NEXT SCORE
========================================== */

function scoreKey(event, index) {

  if (event.key !== "Enter") return;

  event.preventDefault();

  const inputs =
    [...document.querySelectorAll(
      ".score-input"
    )];

  if (inputs[index]) {

    saveStudentScore(
      inputs[index]
    );

  }

  if (inputs[index + 1]) {

    inputs[index + 1].focus();

    inputs[index + 1].select();

  }

}


/* ==========================================
   SAVE SCORE
========================================== */

async function saveStudentScore(input) {

  const studentId =
    input.dataset.student;

  const subjectId =
    document.getElementById(
      "teacherSubjectSelect"
    ).value;

  const score =
    input.value;

  if (
    score === "" ||
    score < 0 ||
    score > 100
  ) {

    showToast(
      "คะแนนต้องอยู่ระหว่าง 0-100"
    );

    return;
  }

  const result =
    await api(
      "saveScore",
      {
        studentId,
        subjectId,
        score
      }
    );

  const status =
    input
      .closest("tr")
      .querySelector(".score-status");

  if (result.success) {

    status.innerHTML =
      '<span class="save-ok">✓ บันทึกแล้ว</span>';

    showToast("บันทึกคะแนนแล้ว ✓");

  } else {

    status.innerHTML =
      `<span style="color:red">
        ${escapeHTML(result.message || "บันทึกไม่สำเร็จ")}
      </span>`;

  }

}


/* ==========================================
   THEME
========================================== */

function toggleTheme() {

  document.body.classList.toggle("dark");

  const dark =
    document.body.classList.contains("dark");

  document.getElementById("themeBtn")
    .textContent =
      dark ? "☀️" : "🌙";

  localStorage.setItem(
    "TEL_THEME",
    dark ? "dark" : "light"
  );

}


/* ==========================================
   TOAST
========================================== */

let toastTimer;

function showToast(message) {

  const toast =
    document.getElementById("toast");

  toast.textContent =
    message;

  toast.classList.add("show");

  clearTimeout(toastTimer);

  toastTimer =
    setTimeout(() => {

      toast.classList.remove("show");

    }, 2500);

}


/* ==========================================
   SECURITY / DISPLAY
========================================== */

function escapeHTML(value) {

  return String(value ?? "")
    .replaceAll("&","&amp;")
    .replaceAll("<","&lt;")
    .replaceAll(">","&gt;")
    .replaceAll('"',"&quot;")
    .replaceAll("'","&#039;");

}


/* ==========================================
   RESTORE THEME
========================================== */

if (
  localStorage.getItem("TEL_THEME") === "dark"
) {

  document.body.classList.add("dark");

  window.addEventListener("load", () => {

    document.getElementById("themeBtn")
      .textContent = "☀️";

  });

}
