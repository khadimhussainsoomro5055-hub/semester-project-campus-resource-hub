const form=document.querySelector("#registerForm");
form?.addEventListener("submit",async event=>{
 event.preventDefault();
 const fullname=document.querySelector("#fullname").value.trim(),email=document.querySelector("#email").value.trim().toLowerCase(),confirmEmail=document.querySelector("#confirm-email").value.trim().toLowerCase();
 const password=document.querySelector("#password").value,confirmPassword=document.querySelector("#confirm-password").value;
 const department=document.querySelector("#department").value,program=document.querySelector("#program").value,semester=document.querySelector("#semester").value,phone=document.querySelector("#phone").value.trim();
 if(!fullname||!email||!confirmEmail||!password||!confirmPassword||!department||!program||!semester)return alert("Please complete all required fields.");
 if(email!==confirmEmail)return alert("Email addresses do not match.");
 if(password!==confirmPassword)return alert("Passwords do not match.");
 if(password.length<8)return alert("Password must contain at least 8 characters.");
 if(!document.querySelector("#terms").checked)return alert("Please accept the terms and conditions.");
 const button=form.querySelector('button[type="submit"]'),original=button.textContent;button.disabled=true;button.textContent="Creating Account...";
 try{
  const response=await fetch("/api/auth/register",{method:"POST",headers:{"Content-Type":"application/json"},credentials:"same-origin",body:JSON.stringify({fullname,email,password,department,program,semester,phone})});
  const data=await response.json();if(!response.ok)throw new Error(data.errors?.[0]?.msg||data.message||"Registration failed.");
  alert("Registration successful. You are now signed in.");location.assign(data.redirect||"/index.html");
 }catch(err){alert(err.message);button.disabled=false;button.textContent=original;}
});