const API = "http://localhost:5000";

// LOGIN
function login() {
  const username = document.getElementById("username").value;
  const password = document.getElementById("password").value;

  fetch("http://localhost:5000/login", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    credentials: "include",   // 🔥 THIS WAS MISSING
    body: JSON.stringify({ username, password })
  })
  .then(res => {
    if (!res.ok) {
      throw new Error("Login failed");
    }
    return res.json();
  })
  .then(data => {
    alert("Login successful as " + data.role);

    if (data.role === "STUDENT") {
      loadStudentProfile();
    }
  })
  .catch(err => {
    alert("Invalid credentials");
    console.error(err);
  });
}

function loadStudentProfile() {
  fetch("http://localhost:5000/student/profile", {
    method: "GET",
    credentials: "include"   // 🔥 REQUIRED
  })
  .then(res => res.json())
  .then(data => {
    document.getElementById("output").innerHTML = `
      <h3>Student Profile</h3>
      <p>Name: ${data.name}</p>
      <p>Email: ${data.email}</p>
      <p>Course: ${data.course}</p>
    `;
  })
  .catch(err => console.error(err));
}


// LOAD STUDENT PROFILE
function loadStudentProfile() {
  fetch(`${API}/student/profile`, {
    method: "GET",
    credentials: "include" // 🔥 REQUIRED
  })
  .then(res => {
    if (!res.ok) throw new Error("Not authorized");
    return res.json();
  })
  .then(profile => {
    document.getElementById("profile").innerHTML = `
      <h3>Student Profile</h3>
      <p>Name: ${profile.name}</p>
      <p>Email: ${profile.email}</p>
      <p>Course: ${profile.course}</p>
    `;
  })
  .catch(err => {
    document.getElementById("profile").innerText = err.message;
  });
}
