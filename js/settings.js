(async function(){
 const groups=[[".notification-card .setting-option input","notifications"],[".privacy-card .setting-option input","privacy"]];
 try{
  const {profile}=await apiRequest("/api/system/profile");
  const set=(id,value)=>{const el=document.getElementById(id);if(el)el.value=value??"";};
  set("full-name",profile.full_name);set("email",profile.email);set("department",profile.department);set("semester",profile.semester);set("phone",profile.phone);
  const {preferences}=await apiRequest("/api/system/preferences");
  groups.forEach(([selector,key])=>document.querySelectorAll(selector).forEach((input,index)=>{const values=preferences[key]||{};input.checked=Object.values(values)[index]??input.checked;}));
 }catch(e){console.error(e);}
 document.querySelector(".save-changes-button")?.addEventListener("click",async()=>{
  try{const r=await apiRequest("/api/system/profile",{method:"PATCH",body:JSON.stringify({full_name:document.getElementById("full-name").value,department:document.getElementById("department").value,program:null,semester:document.getElementById("semester").value,phone:document.getElementById("phone").value})});alert(r.message);}
  catch(e){alert(e.message);}
 });
 async function savePreferences(){
  const value={};
  groups.forEach(([selector,key])=>{value[key]={};document.querySelectorAll(selector).forEach((input,index)=>{value[key]["option"+(index+1)]=input.checked;});});
  try{const r=await apiRequest("/api/system/preferences",{method:"PUT",body:JSON.stringify(value)});console.log(r.message);}
  catch(e){alert(e.message);}
 }
 groups.forEach(([selector])=>document.querySelectorAll(selector).forEach(input=>input.addEventListener("change",savePreferences)));
 document.querySelectorAll(".password-toggle").forEach(button=>button.addEventListener("click",()=>{const input=button.parentElement.querySelector("input");input.type=input.type==="password"?"text":"password";}));
 document.querySelector(".update-password-button")?.addEventListener("click",async()=>{
  const current=document.getElementById("current-password").value,newPassword=document.getElementById("new-password").value,confirmPassword=document.getElementById("confirm-password").value;
  if(newPassword.length<8||newPassword!==confirmPassword)return alert("New passwords must match and contain at least 8 characters.");
  try{const r=await apiRequest("/api/auth/change-password",{method:"POST",body:JSON.stringify({currentPassword:current,newPassword})});alert(r.message);document.getElementById("current-password").value="";document.getElementById("new-password").value="";document.getElementById("confirm-password").value="";}
  catch(e){alert(e.message);}
 });
})();