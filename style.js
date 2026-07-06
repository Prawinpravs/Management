const API_BASE_URL="http://localhost:3000/api";
let meetings=[];
const requiredMeetingFields = [
    { id: "clientName", message: "Please enter client name." },
    { id: "phoneNumber", message: "Please enter phone number." },
    { id: "laptopSerial", message: "Please enter laptop serial number." },
    { id: "contactPerson", message: "Please enter contact person name." },
    { id: "location", message: "Please enter meeting location." },
    { id: "visitorPass", message: "Please enter visitor pass." },
    { id: "contactEmail", message: "Please enter contact person email." },
    { id: "meetingType", message: "Please select meeting type." },
    { id: "priority", message: "Please select meeting priority." },
    { id: "meetingDate", message: "Please select meeting date." },
    { id: "inTime", message: "Please enter in time." },
    { id: "outTime", message: "Please enter out time." }
];

function login() {
    const user = document.getElementById("username").value.trim();
    const pass = document.getElementById("password").value.trim();
    const validUser = "";
    const validPassword = "";

    clearLoginErrors();

    if (user === validUser && pass === validPassword) {
        document.getElementById("loginPage").style.display = "none";
        document.getElementById("mainApp").style.display = "block";
        loadMeetings();
        return;
    }

    if (user !== validUser) {
        showLoginError("username", "User ID mismatch.");
    }

    if (pass !== validPassword) {
        showLoginError("password", "Password mismatch.");
    }
}

function showLoginError(fieldId, message) {
    const input = document.getElementById(fieldId);
    const error = document.getElementById(`${fieldId}Error`);

    input.classList.add("error");
    error.innerText = message;
}

function clearLoginError(fieldId) {
    const input = document.getElementById(fieldId);
    const error = document.getElementById(`${fieldId}Error`);

    input.classList.remove("error");
    error.innerText = "";
}

function clearLoginErrors() {
    clearLoginError("username");
    clearLoginError("password");
}

function setupLoginValidation() {
    document.getElementById("username").addEventListener("focus", () => clearLoginError("username"));
    document.getElementById("password").addEventListener("focus", () => clearLoginError("password"));
}

function logout() {
    const shouldLogout = confirm("Are you sure you want to logout?");

    if (!shouldLogout) {
        return;
    }

    document.getElementById("mainApp").style.display = "none";
    document.getElementById("loginPage").style.display = "flex";
    document.getElementById("username").value = "";
    document.getElementById("password").value = "";
    clearLoginErrors();
    showSection("dashboard");
}

function showSection(id) {
    document.querySelectorAll(".section").forEach(section => {
        section.classList.remove("active");
    });

    document.getElementById(id).classList.add("active");

    if (id === "reports") {
        loadReportAnalytics();
    }
}

async function scheduleMeeting() {
    if (!validateMeetingForm()) return;
    const meetingData = {
        clientName: document.getElementById("clientName").value.trim(),
        phoneNumber: document.getElementById("phoneNumber").value.trim(),
        contactEmail: document.getElementById("contactEmail").value.trim(),
        laptopSerial: document.getElementById("laptopSerial").value.trim(),
        contactPerson: document.getElementById("contactPerson").value.trim(),
        location: document.getElementById("location").value.trim(),
        visitorPass: document.getElementById("visitorPass").value.trim(),
        meetingType: document.getElementById("meetingType").value,
        priority: document.getElementById("priority").value,
        meetingDate: document.getElementById("meetingDate").value,
        inTime: document.getElementById("inTime").value.trim(),
        outTime: document.getElementById("outTime").value.trim()
    };
    try{
      const res=await fetch(`${API_BASE_URL}/meetings`,{
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify(meetingData)
      });
      if(!res.ok){throw new Error(await res.text());}
      alert("Meeting submitted successfully. Approval email sent.");
      clearMeetingForm();
      await loadMeetings();
    }catch(e){
      alert("Failed to submit meeting: "+e.message);
    }
}

function validateMeetingForm() {
    let isValid = true;

    requiredMeetingFields.forEach(field => {
        const input = document.getElementById(field.id);

        if (!input.value.trim()) {
            showFieldError(field.id, field.message);
            isValid = false;
        } else {
            clearFieldError(field.id);
        }
    });

    return isValid;
}

function showFieldError(fieldId, message) {
    const input = document.getElementById(fieldId);
    const error = document.getElementById(`${fieldId}Error`);

    input.classList.add("error");
    error.innerText = message;
}

function clearFieldError(fieldId) {
    const input = document.getElementById(fieldId);
    const error = document.getElementById(`${fieldId}Error`);

    input.classList.remove("error");
    error.innerText = "";
}

function clearMeetingForm() {
    requiredMeetingFields.forEach(field => {
        const input = document.getElementById(field.id);

        input.value = "";
        clearFieldError(field.id);
    });
}

function formatMeetingDate(dateString) {
    if (!dateString) return "-";
    const parts = dateString.split("-");
    if (parts.length !== 3) return dateString;
    const [year, month, day] = parts;
    return `${day}/${month}/${year}`;
}

function setupMeetingValidation() {
    requiredMeetingFields.forEach(field => {
        const input = document.getElementById(field.id);

        input.addEventListener("focus", () => clearFieldError(field.id));
    });
}

function openDatePicker(input) {
    if (typeof input.showPicker === "function") {
        input.showPicker();
    }
}

function openTimePicker(input) {
    if (typeof input.showPicker === "function") {
        try {
            input.showPicker();
        } catch (e) {
            // some browsers may throw; ignore and rely on focus
        }
    }
}

function startEditingOutTime(index) {
    const meeting = meetings[index];
    const cell = document.getElementById(`outTimeCell-${index}`);
    if (!cell) return;

    cell.innerHTML = `<input type="time" id="outTimeInput-${index}" value="${meeting.outTime || ""}" step="60" onblur="saveOutTime(${index})" onkeydown="handleOutTimeKey(event, ${index})">`;
    const input = document.getElementById(`outTimeInput-${index}`);
    if (input) {
        input.focus();
        if (typeof input.showPicker === "function") {
            try { input.showPicker(); } catch (e) {}
        }
    }
}

function handleOutTimeKey(event, index) {
    if (event.key === "Enter") {
        event.preventDefault();
        saveOutTime(index);
    }
}

function saveOutTime(index) {
    const input = document.getElementById(`outTimeInput-${index}`);
    if (!input) return;

    meetings[index].outTime = input.value.trim();
    localStorage.setItem("meetings", JSON.stringify(meetings));
    loadMeetings();
}

async function loadMeetings() {
    const tbody=document.querySelector("#meetingTable tbody");
    tbody.innerHTML="";
    try{
      const res=await fetch(`${API_BASE_URL}/meetings`);
      meetings=await res.json();
    }catch(e){console.error(e); meetings=[];}
    meetings.forEach((meeting,index)=>{
      tbody.innerHTML += `<tr>
<td>${meeting.clientName||"-"}</td>
<td>${meeting.meetingType||"-"}</td>
<td>${meeting.priority||"-"}</td>
<td>${formatMeetingDate(meeting.meetingDate)}</td>
<td>${meeting.inTime||"-"}</td>
<td id="outTimeCell-${meeting.id}">
    <span id="outTimeValue-${meeting.id}">
        ${meeting.outTime || "-"}
    </span>

    <button
        class="edit-btn"
        onclick="startEditingOutTime('${meeting.id}')">

        <i class="fa fa-edit"></i>

    </button>
</td>
<td><strong>${meeting.status||"Pending"}</strong></td>
</tr>`;
    });
    updateStats();
}
function startEditingOutTime(meetingId) {

    const span = document.getElementById(`outTimeValue-${meetingId}`);

    const currentTime = span.innerText;

    span.innerHTML = `
        <input
            type="time"
            id="editOutTime-${meetingId}"
            value="${currentTime}"
        />
        <button onclick="saveOutTime('${meetingId}')">
            Save
        </button>
    `;
    
    const input = document.getElementById(`editOutTime-${meetingId}`);
    if (input) {
        input.focus();
        openTimePicker(input);
    }
}
async function saveOutTime(meetingId) {

    const newTime =
        document.getElementById(`editOutTime-${meetingId}`).value;

    const response = await fetch(
        `http://localhost:3000/api/meetings/${meetingId}/outtime`,
        {

            method: "PUT",

            headers: {
                "Content-Type":"application/json"
            },

            body: JSON.stringify({

                outTime:newTime

            })

        });

    if(response.ok){

        loadMeetings();

    }
}

function updateStatus(){ alert("Status can only be updated from the approval email."); }


function updateStats() {
    document.getElementById("totalMeetings").innerText = meetings.length;
    document.getElementById("approvedMeetings").innerText =
        meetings.filter(meeting => meeting.status === "Approved").length;
    document.getElementById("pendingMeetings").innerText =
        meetings.filter(meeting => meeting.status === "Pending").length;
    document.getElementById("rejectedMeetings").innerText =
        meetings.filter(meeting => meeting.status === "Rejected").length;
}

async function loadReportAnalytics() {
    const tbody = document.querySelector("#reportTable tbody");

    document.getElementById("reportTotal").innerText = meetings.length;
    document.getElementById("reportApproved").innerText =
        meetings.filter(meeting => meeting.status === "Approved").length;
    document.getElementById("reportPending").innerText =
        meetings.filter(meeting => meeting.status === "Pending").length;
    document.getElementById("reportRejected").innerText =
        meetings.filter(meeting => meeting.status === "Rejected").length;

    tbody.innerHTML = "";

    meetings.forEach(meeting => {
        tbody.innerHTML += `
            <tr>
                <td>${meeting.clientName || "-"}</td>
                <td>${meeting.phoneNumber || "-"}</td>
                <td>${meeting.contactPerson || "-"}</td>
                <td>${meeting.contactEmail || "-"}</td>
                <td>${meeting.meetingType || "-"}</td>
                <td>${meeting.priority || "-"}</td>
                <td>${formatMeetingDate(meeting.meetingDate)}</td>
                <td>${meeting.inTime || "-"}</td>
                <td>${meeting.outTime || "-"}</td>
                <td>${meeting.status || "Pending"}</td>
            </tr>`;
    });
}

function sendApprovalMail(data) {
    // Email sending moved to backend.
}


function downloadExcel() {
    const headers = [
        "Client Name",
        "Phone Number",
        "Laptop Serial",
        "Contact Person",
        "Contact Email",
        "Location",
        "Visitor Pass",
        "Meeting Type",
        "Priority",
        "Date",
        "In Time",
        "Out Time",
        "Status"
    ];

    const rows = meetings.map(meeting => [
        meeting.clientName,
        meeting.phoneNumber,
        meeting.laptopSerial,
        meeting.contactPerson,
        meeting.contactEmail,
        meeting.location,
        meeting.visitorPass,
        meeting.meetingType,
        meeting.priority,
        formatMeetingDate(meeting.meetingDate),
        meeting.inTime,
        meeting.outTime,
        meeting.status || "Pending"
    ]);

    const csv = [headers, ...rows]
        .map(row => row.map(formatCsvValue).join(","))
        .join("\n");

    const blob = new Blob([csv], {
        type: "text/csv;charset=utf-8;"
    });
    const link = document.createElement("a");

    link.href = URL.createObjectURL(blob);
    link.download = "Meeting_Report.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

function formatCsvValue(value) {
    return `"${String(value || "").replaceAll('"', '""')}"`;
}

function openProfile(member) {
    const profiles = {
        rabi: {
            name: "Rabi Narayana Tripathy",
            role: "Director - Global Workspace Strategy - Admin and Travel",
            email: "rabi.tripathy@inmobi.com",
            image: "assets/people-icon-sign-symbol-design-free-png.webp"
        },
        khushboo: {
            name: "Khushboo Ramchandra Parit",
            role: "Senior Associate - Workspace - Facilities",
            email: "khushboo.parit@inmobi.com",
            image: "assets/people-icon-sign-symbol-design-free-png.webp"
        },
        manu: {
            name: "Manu Bharadwaj",
            role: "Lead - Workspace - Admin and Travel",
            email: "manu.bharadwaj@inmobi.com",
            image: "assets/people-icon-sign-symbol-design-free-png.webp"
        }
    };

    const profile = profiles[member];

    document.getElementById("profileImage").src = profile.image;
    document.getElementById("profileName").innerText = profile.name;
    document.getElementById("profileRole").innerText = profile.role;
    document.getElementById("profileEmail").innerText = profile.email;

    showSection("profilePage");
}

setupLoginValidation();
setupMeetingValidation();
loadMeetings();
