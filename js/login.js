const loginForm=document.querySelector("#loginForm"),emailInput=document.querySelector("#email"),passwordInput=document.querySelector("#password");
const togglePassword=document.querySelector("#togglePassword"),rememberCheckbox=document.querySelector("#remember"),loginMessage=document.querySelector("#loginMessage");
const forgotPassword=document.querySelector("#forgotPassword"),resetSection=document.querySelector("#resetSection"),resetForm=document.querySelector("#resetForm"),resetMessage=document.querySelector("#resetMessage"),backToLogin=document.querySelector("#backToLogin");
function setMessage(el,text,success=false){if(!el)return;el.textContent=text;el.hidden=!text;el.classList.toggle("success",success);}
if(togglePassword)togglePassword.addEventListener("click",()=>{const show=passwordInput.type==="password";passwordInput.type=show?"text":"password";togglePassword.setAttribute("aria-label",show?"Hide password":"Show password");});
const remembered=localStorage.getItem("rememberedEmail");if(remembered&&emailInput&&rememberCheckbox){emailInput.value=remembered;rememberCheckbox.checked=true;}
loginForm?.addEventListener("submit",async e=>{
 e.preventDefault();setMessage(loginMessage,"");
 const email=emailInput.value.trim().toLowerCase(),password=passwordInput.value;
 if(!email||!password)return setMessage(loginMessage,"Enter your university email and password.");
 const button=document.querySelector("#signInButton");if(button){button.disabled=true;button.textContent="Signing In...";}
 try{
  const response=await fetch("/api/auth/login",{method:"POST",headers:{"Content-Type":"application/json"},credentials:"same-origin",body:JSON.stringify({email,password})});
  const data=await response.json();if(!response.ok)throw new Error(data.message||"Unable to sign in.");
  if(rememberCheckbox?.checked)localStorage.setItem("rememberedEmail",email);else localStorage.removeItem("rememberedEmail");
  location.assign(data.redirect||"/index.html");
 }catch(err){setMessage(loginMessage,err.message);if(button){button.disabled=false;button.textContent="Sign In";}}
});
forgotPassword?.addEventListener("click",()=>{loginForm.hidden=true;resetSection.hidden=false;document.querySelector("#resetEmail").value=emailInput.value.trim();});
backToLogin?.addEventListener("click",()=>{resetSection.hidden=true;loginForm.hidden=false;resetForm.reset();setMessage(resetMessage,"");});
resetForm?.addEventListener("submit",async e=>{
 e.preventDefault();const email=document.querySelector("#resetEmail").value.trim().toLowerCase();
 try{const response=await fetch("/api/auth/forgot-password",{method:"POST",headers:{"Content-Type":"application/json"},credentials:"same-origin",body:JSON.stringify({email})});const data=await response.json();if(!response.ok)throw new Error(data.message||"Unable to send reset email.");setMessage(resetMessage,data.message,true);}
 catch(err){setMessage(resetMessage,err.message);}
});