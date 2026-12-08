async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    credentials: "same-origin",
    ...options,
    headers: { ...(options.body instanceof FormData ? {} : {"Content-Type":"application/json"}), ...(options.headers || {}) }
  });
  const data = response.status === 204 ? {} : await response.json().catch(()=>({}));
  if (!response.ok) {
    if (response.status === 401) window.location.assign("/login.html");
    throw new Error(data.message || "The request could not be completed.");
  }
  return data;
}

function showMessage(message) { window.alert(message); }
function getData() { return []; }
function saveData() { throw new Error("Browser storage is disabled for application records."); }

async function loadCurrentUser() {
  try {
    const {user}=await apiRequest("/api/auth/me");
    document.querySelectorAll(".profile-info h4").forEach(el=>el.textContent=user.fullName);
    document.querySelectorAll(".profile-avatar").forEach(el=>el.textContent=(user.fullName||"U").charAt(0).toUpperCase());
    document.querySelectorAll(".profile-info p").forEach(el=>el.textContent=user.role==="admin"?"Administrator":(user.email||"Student"));
    return user;
  } catch(e) { return null; }
}

async function refreshNotificationCount(){
 try{
  const {notifications}=await apiRequest("/api/system/notifications");
  const count=notifications.filter(n=>!n.is_read).length;
  document.querySelectorAll(".notification-count").forEach(el=>{el.textContent=count;el.hidden=count===0;});
 }catch(e){}
}

document.addEventListener("DOMContentLoaded", async () => {
  if (document.querySelector(".profile-info")) await loadCurrentUser();
  await refreshNotificationCount();
  document.querySelectorAll(".notification-button").forEach(button=>{
    button.addEventListener("click", async ()=>{
      try {
        const {notifications}=await apiRequest("/api/system/notifications");
        const unread=notifications.filter(n=>!n.is_read);
        alert(unread.length ? unread.map(n=>n.title+": "+n.message).join("\n\n") : "You have no unread notifications.");
        for(const item of unread) await apiRequest("/api/system/notifications/"+item.id+"/read",{method:"PATCH"});
        await refreshNotificationCount();
      } catch(e){alert(e.message);}
    });
  });
  const topbar=document.querySelector(".topbar-right");
  if(topbar&&!topbar.querySelector("[data-action='logout']")){
    const logoutButton=document.createElement("button");
    logoutButton.type="button";logoutButton.className="logout-button";logoutButton.dataset.action="logout";logoutButton.textContent="Logout";
    topbar.append(logoutButton);
  }
  const logout=document.querySelector("#logout, .logout-button, [data-action='logout']");
  if(logout) logout.addEventListener("click",async()=>{
    try{await apiRequest("/api/auth/logout",{method:"POST"});}catch(e){}
    window.location.assign("/landing-page.html");
  });
});
