(async function(){
 try{
  const {profile}=await apiRequest("/api/system/profile");
  const set=(id,value)=>{const el=document.getElementById(id);if(el)el.value=value??"";};
  set("full-name",profile.full_name);set("email",profile.email);set("department",profile.department);set("semester",profile.semester);set("phone",profile.phone);
 }catch(e){alert(e.message);}
 const save=document.querySelector(".save-changes-button");
 save?.addEventListener("click",async()=>{
  try{const r=await apiRequest("/api/system/profile",{method:"PATCH",body:JSON.stringify({full_name:document.getElementById("full-name").value,department:document.getElementById("department").value,program:"",semester:document.getElementById("semester").value,phone:document.getElementById("phone").value})});alert(r.message);}
  catch(e){alert(e.message);}
 });
 document.querySelectorAll(".password-toggle").forEach(button=>button.addEventListener("click",()=>{const input=button.parentElement.querySelector("input");input.type=input.type==="password"?"text":"password";}));
 const update=document.querySelector(".update-password-button");
 update?.addEventListener("click",async()=>{
  const current=document.getElementById("current-password").value,newPassword=document.getElementById("new-password").value,confirm=document.getElementById("confirm-password").value;
  if(newPassword.length<8||newPassword!==confirm)return alert("New passwords must match and contain at least 8 characters.");
  try{const r=await apiRequest("/api/auth/change-password",{method:"POST",body:JSON.stringify({currentPassword:current,newPassword})});alert(r.message);}
  catch(e){alert(e.message);}
 });
})();