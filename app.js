// ===============================
// 비밀번호 설정
// ===============================
// 관리자 비밀번호를 변경하려면 아래의 ADMIN_PASSWORD 값을 수정하세요
const ADMIN_PASSWORD = '1234';

// ===============================
// 전역 변수
// ===============================
let members = [];
let lessons = [];
let currentMonthTab = null;
let lessonExcludedMembers = {}; // { lessonId: [memberId1, memberId2, ...] }
let isAdmin = false; // 현재 사용자가 관리자인지 여부

// ===============================
// 초기화
// ===============================
document.addEventListener('DOMContentLoaded', () => {
    loadFromLocalStorage();
    checkLoginStatus();
    setupEventListeners();
});

// ===============================
// LocalStorage 관리
// ===============================
function loadFromLocalStorage() {
    const storedMembers = localStorage.getItem('badminton_members');
    const storedLessons = localStorage.getItem('badminton_lessons');
    const storedExcludedMembers = localStorage.getItem('badminton_excluded_members');
    
    if (storedMembers) {
        members = JSON.parse(storedMembers);
    }
    
    if (storedLessons) {
        lessons = JSON.parse(storedLessons);
    }
    
    if (storedExcludedMembers) {
        lessonExcludedMembers = JSON.parse(storedExcludedMembers);
    }
}

function saveToLocalStorage() {
    localStorage.setItem('badminton_members', JSON.stringify(members));
    localStorage.setItem('badminton_lessons', JSON.stringify(lessons));
    localStorage.setItem('badminton_excluded_members', JSON.stringify(lessonExcludedMembers));
}

// ===============================
// 로그인 관리
// ===============================
function checkLoginStatus() {
    const loginTime = sessionStorage.getItem('loginTime');
    const currentTime = Date.now();
    
    // 30분 동안 로그인 유지
    if (loginTime && (currentTime - parseInt(loginTime)) < 30 * 60 * 1000) {
        isAdmin = sessionStorage.getItem('isAdmin') === 'true';
        showDashboard();
    } else {
        showLoginModal();
    }
}

function showLoginModal() {
    document.getElementById('loginModal').classList.remove('hidden');
    document.getElementById('dashboard').classList.add('hidden');
}

function showDashboard() {
    document.getElementById('loginModal').classList.add('hidden');
    document.getElementById('dashboard').classList.remove('hidden');
    
    // 관리자/일반 사용자에 따라 UI 조정
    adjustUIForUserRole();
    
    renderMembers();
    renderMonthTabs();
}

function handleLogin() {
    const password = document.getElementById('passwordInput').value;
    const errorElement = document.getElementById('loginError');
    
    // 관리자 비밀번호 확인
    if (password === ADMIN_PASSWORD) {
        isAdmin = true;
        sessionStorage.setItem('loginTime', Date.now().toString());
        sessionStorage.setItem('isAdmin', 'true');
        errorElement.textContent = '';
        document.getElementById('passwordInput').value = '';
        showDashboard();
        return;
    }
    
    // 회원 전화번호 뒤 4자리 확인
    const member = members.find(m => m.phone.slice(-4) === password);
    if (member) {
        isAdmin = false;
        sessionStorage.setItem('loginTime', Date.now().toString());
        sessionStorage.setItem('isAdmin', 'false');
        sessionStorage.setItem('currentMemberId', member.id.toString());
        errorElement.textContent = '';
        document.getElementById('passwordInput').value = '';
        showDashboard();
        return;
    }
    
    errorElement.textContent = '비밀번호가 올바르지 않습니다.';
}

function handleLogout() {
    sessionStorage.removeItem('loginTime');
    sessionStorage.removeItem('isAdmin');
    sessionStorage.removeItem('currentMemberId');
    isAdmin = false;
    showLoginModal();
}

function adjustUIForUserRole() {
    // 관리자/일반 사용자에 따라 UI 조정
    const addMemberBtn = document.getElementById('addMemberBtn');
    const addLessonBtn = document.getElementById('addLessonBtn');
    const addMemberToLessonBtn = document.getElementById('addMemberToLessonBtn');
    const removeMemberFromLessonBtn = document.getElementById('removeMemberFromLessonBtn');
    
    if (isAdmin) {
        addMemberBtn.style.display = 'inline-block';
        addLessonBtn.style.display = 'inline-block';
        addMemberToLessonBtn.style.display = 'inline-block';
        removeMemberFromLessonBtn.style.display = 'inline-block';
    } else {
        addMemberBtn.style.display = 'none';
        addLessonBtn.style.display = 'none';
        addMemberToLessonBtn.style.display = 'none';
        removeMemberFromLessonBtn.style.display = 'none';
    }
}

// ===============================
// 이벤트 리스너 설정
// ===============================
function setupEventListeners() {
    // 로그인
    document.getElementById('loginBtn').addEventListener('click', handleLogin);
    document.getElementById('passwordInput').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleLogin();
    });
    
    // 로그아웃
    document.getElementById('logoutBtn').addEventListener('click', handleLogout);
    
    // 탭 네비게이션
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const tab = btn.dataset.tab;
            switchTab(tab);
        });
    });
    
    // 회원 관리
    document.getElementById('addMemberBtn').addEventListener('click', () => {
        if (!isAdmin) {
            alert('관리자만 회원을 추가할 수 있습니다.');
            return;
        }
        resetMemberForm();
        document.getElementById('memberForm').classList.remove('hidden');
    });
    
    document.getElementById('cancelMemberBtn').addEventListener('click', () => {
        document.getElementById('memberForm').classList.add('hidden');
        resetMemberForm();
    });
    
    document.getElementById('newMemberForm').addEventListener('submit', handleAddMember);
    
    // 레슨 관리
    document.getElementById('addLessonBtn').addEventListener('click', () => {
        if (!isAdmin) {
            alert('관리자만 레슨 달력을 추가할 수 있습니다.');
            return;
        }
        document.getElementById('lessonForm').classList.remove('hidden');
    });
    
    document.getElementById('cancelLessonBtn').addEventListener('click', () => {
        document.getElementById('lessonForm').classList.add('hidden');
        document.getElementById('newLessonForm').reset();
    });
    
    document.getElementById('newLessonForm').addEventListener('submit', handleAddLesson);
    
    // 레슨 회원 추가/제거
    document.getElementById('addMemberToLessonBtn').addEventListener('click', handleAddMemberToLesson);
    document.getElementById('removeMemberFromLessonBtn').addEventListener('click', handleRemoveMemberFromLesson);
}

// ===============================
// 탭 전환
// ===============================
function switchTab(tabName) {
    // 네비게이션 버튼 활성화
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.tab === tabName) {
            btn.classList.add('active');
        }
    });
    
    // 탭 콘텐츠 전환
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
    });
    
    document.getElementById(`${tabName}Tab`).classList.add('active');
    
    if (tabName === 'lessons') {
        renderMonthTabs();
    }
}

// ===============================
// 회원 관리
// ===============================
function handleAddMember(e) {
    e.preventDefault();
    
    if (!isAdmin) {
        alert('관리자만 회원을 등록/수정할 수 있습니다.');
        return;
    }
    
    const editId = document.getElementById('editMemberId').value;
    const name = document.getElementById('memberName').value.trim();
    const phone = document.getElementById('memberPhone').value.trim();
    const sessions = parseInt(document.getElementById('memberSessions').value);
    
    if (!name || !phone || !sessions) {
        alert('모든 필드를 입력해주세요.');
        return;
    }
    
    if (editId) {
        // 수정 모드
        const member = members.find(m => m.id === parseInt(editId));
        if (member) {
            member.name = name;
            member.phone = phone;
            member.sessions = sessions;
        }
    } else {
        // 추가 모드
        const newMember = {
            id: Date.now(),
            no: members.length + 1,
            name,
            phone,
            sessions,
            registeredDate: new Date().toISOString().split('T')[0]
        };
        members.push(newMember);
    }
    
    saveToLocalStorage();
    
    document.getElementById('memberForm').classList.add('hidden');
    resetMemberForm();
    
    renderMembers();
    
    // 레슨 탭이 열려있으면 테이블도 다시 렌더링
    if (currentMonthTab) {
        renderLessonTable(currentMonthTab);
    }
}

function resetMemberForm() {
    document.getElementById('editMemberId').value = '';
    document.getElementById('memberFormTitle').textContent = '새 회원 등록';
    document.getElementById('memberSubmitBtn').textContent = '등록';
    document.getElementById('newMemberForm').reset();
}

function editMember(id) {
    const member = members.find(m => m.id === id);
    if (!member) return;
    
    document.getElementById('editMemberId').value = member.id;
    document.getElementById('memberName').value = member.name;
    document.getElementById('memberPhone').value = member.phone;
    document.getElementById('memberSessions').value = member.sessions;
    document.getElementById('memberFormTitle').textContent = '회원 정보 수정';
    document.getElementById('memberSubmitBtn').textContent = '수정';
    document.getElementById('memberForm').classList.remove('hidden');
}

function deleteMember(id) {
    if (!isAdmin) {
        alert('관리자만 회원을 삭제할 수 있습니다.');
        return;
    }
    
    if (confirm('정말로 이 회원을 삭제하시겠습니까?')) {
        members = members.filter(m => m.id !== id);
        // 회원 번호 재정렬
        members.forEach((m, index) => {
            m.no = index + 1;
        });
        saveToLocalStorage();
        renderMembers();
    }
}

function renderMembers() {
    const tbody = document.getElementById('membersTableBody');
    tbody.innerHTML = '';
    
    members.forEach(member => {
        const tr = document.createElement('tr');
        if (isAdmin) {
            tr.style.cursor = 'pointer';
        }
        
        let actionCell = '';
        if (isAdmin) {
            actionCell = `
                <td>
                    <button class="btn btn-danger btn-sm" onclick="event.stopPropagation(); deleteMember(${member.id})">삭제</button>
                </td>
            `;
        } else {
            actionCell = '<td></td>';
        }
        
        tr.innerHTML = `
            <td>${member.no}</td>
            <td>${member.name}</td>
            <td>${member.phone}</td>
            <td>${member.sessions}</td>
            <td>${member.registeredDate}</td>
            ${actionCell}
        `;
        
        if (isAdmin) {
            tr.addEventListener('dblclick', () => editMember(member.id));
        }
        
        tbody.appendChild(tr);
    });
}

// ===============================
// 레슨 관리
// ===============================
function handleAddLesson(e) {
    e.preventDefault();
    
    if (!isAdmin) {
        alert('관리자만 레슨 달력을 생성할 수 있습니다.');
        return;
    }
    
    const monthName = document.getElementById('lessonMonth').value.trim();
    const startDate = document.getElementById('lessonStartDate').value;
    const daysInput = document.getElementById('lessonDays').value;
    const timeMemo = document.getElementById('lessonTime').value.trim();
    
    if (!monthName || !startDate || !daysInput) {
        alert('모든 필드를 입력해주세요.');
        return;
    }
    
    const days = daysInput.split(',').map(d => parseInt(d.trim()));
    
    // 날짜 생성
    const dates = generateLessonDates(startDate, days);
    
    const newLesson = {
        id: Date.now(),
        monthName,
        startDate,
        days,
        timeMemo,
        dates,
        attendance: {} // { memberId: { dateString: boolean } }
    };
    
    lessons.push(newLesson);
    saveToLocalStorage();
    
    document.getElementById('lessonForm').classList.add('hidden');
    document.getElementById('newLessonForm').reset();
    
    renderMonthTabs();
    
    // 새로 생성된 탭 자동 선택
    selectMonthTab(newLesson.id);
}

function generateLessonDates(startDate, days) {
    const dates = [];
    const start = new Date(startDate);
    const end = new Date(start);
    end.setMonth(end.getMonth() + 1);
    
    const current = new Date(start);
    while (current < end) {
        if (days.includes(current.getDay())) {
            dates.push(current.toISOString().split('T')[0]);
        }
        current.setDate(current.getDate() + 1);
    }
    
    return dates;
}

function deleteLesson(id) {
    if (!isAdmin) {
        alert('관리자만 레슨 달력을 삭제할 수 있습니다.');
        return;
    }
    
    if (confirm('정말로 이 레슨 달력을 삭제하시겠습니까?')) {
        lessons = lessons.filter(l => l.id !== id);
        saveToLocalStorage();
        renderMonthTabs();
        
        if (currentMonthTab === id) {
            currentMonthTab = null;
            document.getElementById('lessonTableContainer').classList.add('hidden');
            document.getElementById('noLessonMessage').classList.remove('hidden');
        }
    }
}

// ===============================
// 월별 탭 관리
// ===============================
function renderMonthTabs() {
    const tabsContainer = document.getElementById('monthTabs');
    tabsContainer.innerHTML = '';
    
    if (lessons.length === 0) {
        document.getElementById('lessonTableContainer').classList.add('hidden');
        document.getElementById('noLessonMessage').classList.remove('hidden');
        return;
    }
    
    lessons.forEach(lesson => {
        const tab = document.createElement('button');
        tab.className = 'month-tab';
        if (currentMonthTab === lesson.id) {
            tab.classList.add('active');
        }
        tab.innerHTML = `
            ${lesson.monthName}
            <button class="delete-month-btn" onclick="event.stopPropagation(); deleteLesson(${lesson.id})">×</button>
        `;
        tab.addEventListener('click', () => selectMonthTab(lesson.id));
        tabsContainer.appendChild(tab);
    });
}

function selectMonthTab(lessonId) {
    currentMonthTab = lessonId;
    
    // 탭 활성화 상태 업데이트
    document.querySelectorAll('.month-tab').forEach(tab => {
        tab.classList.remove('active');
    });
    event.target.classList.add('active');
    
    renderLessonTable(lessonId);
}

// ===============================
// 레슨 테이블 렌더링
// ===============================
function renderLessonTable(lessonId) {
    const lesson = lessons.find(l => l.id === lessonId);
    if (!lesson) return;
    
    document.getElementById('lessonTableContainer').classList.remove('hidden');
    document.getElementById('noLessonMessage').classList.add('hidden');
    
    const thead = document.getElementById('lessonTableHead');
    const tbody = document.getElementById('lessonTableBody');
    
    // 헤더 생성
    let headerHTML = `
        <tr>
            <th>NO</th>
            <th>이름</th>
            <th>신청 횟수</th>
    `;
    
    lesson.dates.forEach(date => {
        const dateObj = new Date(date);
        const month = dateObj.getMonth() + 1;
        const day = dateObj.getDate();
        headerHTML += `
            <th class="date-header">
                <div class="date">${month}/${day}</div>
                <div class="memo">${lesson.timeMemo}</div>
            </th>
        `;
    });
    
    headerHTML += `
            <th>참석 횟수</th>
            <th>남은 횟수</th>
        </tr>
    `;
    
    thead.innerHTML = headerHTML;
    
    // 바디 생성
    tbody.innerHTML = '';
    
    const excludedMemberIds = lessonExcludedMembers[lessonId] || [];
    const includedMembers = members.filter(m => !excludedMemberIds.includes(m.id));
    
    includedMembers.forEach(member => {
        const attendance = lesson.attendance[member.id] || {};
        let attendedCount = 0;
        
        const tr = document.createElement('tr');
        
        let rowHTML = `
            <td>${member.no}</td>
            <td>${member.name}</td>
            <td>${member.sessions}</td>
        `;
        
        lesson.dates.forEach(date => {
            const isAttended = attendance[date] || false;
            if (isAttended) attendedCount++;
            
            const clickHandler = isAdmin ? `onclick="toggleAttendance(${lesson.id}, ${member.id}, '${date}')"` : '';
            const cursorStyle = isAdmin ? '' : 'style="cursor: default;"';
            
            rowHTML += `
                <td class="attendance-cell ${isAttended ? 'attended' : ''}" ${clickHandler} ${cursorStyle}>
                    ${isAttended ? 'O' : ''}
                </td>
            `;
        });
        
        const remainingCount = member.sessions - attendedCount;
        
        rowHTML += `
            <td>${attendedCount}</td>
            <td>${remainingCount}</td>
        `;
        
        tr.innerHTML = rowHTML;
        tbody.appendChild(tr);
    });
}

// ===============================
// 출석 토글
// ===============================
function toggleAttendance(lessonId, memberId, date) {
    if (!isAdmin) {
        alert('관리자만 출석을 수정할 수 있습니다.');
        return;
    }
    
    const lesson = lessons.find(l => l.id === lessonId);
    if (!lesson) return;
    
    if (!lesson.attendance[memberId]) {
        lesson.attendance[memberId] = {};
    }
    
    lesson.attendance[memberId][date] = !lesson.attendance[memberId][date];
    
    saveToLocalStorage();
    renderLessonTable(lessonId);
}

// ===============================
// 레슨 회원 추가/제거
// ===============================
function handleAddMemberToLesson() {
    if (!isAdmin) {
        alert('관리자만 회원을 추가할 수 있습니다.');
        return;
    }
    
    if (!currentMonthTab) {
        alert('레슨 달력을 먼저 선택해주세요.');
        return;
    }
    
    const excludedMemberIds = lessonExcludedMembers[currentMonthTab] || [];
    const availableMembers = members.filter(m => excludedMemberIds.includes(m.id));
    
    if (availableMembers.length === 0) {
        alert('추가할 회원이 없습니다.');
        return;
    }
    
    const memberNames = availableMembers.map(m => `${m.no}. ${m.name}`).join('\n');
    const selectedNo = prompt(`추가할 회원 번호를 입력하세요:\n${memberNames}`);
    
    if (selectedNo === null || selectedNo === '') return;
    
    const member = availableMembers.find(m => m.no === parseInt(selectedNo));
    if (!member) {
        alert('올바른 회원 번호를 입력하세요.');
        return;
    }
    
    if (!lessonExcludedMembers[currentMonthTab]) {
        lessonExcludedMembers[currentMonthTab] = [];
    }
    
    lessonExcludedMembers[currentMonthTab] = lessonExcludedMembers[currentMonthTab].filter(id => id !== member.id);
    saveToLocalStorage();
    renderLessonTable(currentMonthTab);
}

function handleRemoveMemberFromLesson() {
    if (!isAdmin) {
        alert('관리자만 회원을 제거할 수 있습니다.');
        return;
    }
    
    if (!currentMonthTab) {
        alert('레슨 달력을 먼저 선택해주세요.');
        return;
    }
    
    const excludedMemberIds = lessonExcludedMembers[currentMonthTab] || [];
    const includedMembers = members.filter(m => !excludedMemberIds.includes(m.id));
    
    if (includedMembers.length === 0) {
        alert('제거할 회원이 없습니다.');
        return;
    }
    
    const memberNames = includedMembers.map(m => `${m.no}. ${m.name}`).join('\n');
    const selectedNo = prompt(`제거할 회원 번호를 입력하세요:\n${memberNames}`);
    
    if (selectedNo === null || selectedNo === '') return;
    
    const member = includedMembers.find(m => m.no === parseInt(selectedNo));
    if (!member) {
        alert('올바른 회원 번호를 입력하세요.');
        return;
    }
    
    if (!lessonExcludedMembers[currentMonthTab]) {
        lessonExcludedMembers[currentMonthTab] = [];
    }
    
    if (!lessonExcludedMembers[currentMonthTab].includes(member.id)) {
        lessonExcludedMembers[currentMonthTab].push(member.id);
    }
    saveToLocalStorage();
    renderLessonTable(currentMonthTab);
}
