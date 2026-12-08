const form=document.querySelector(".upload-left form"),fileInput=document.getElementById("resourceFile"),category=document.getElementById("category");
async function loadCategories(){try{const {categories}=await apiRequest("/api/resources/categories");category.replaceChildren(new Option("Select category",""),...categories.map(c=>new Option(c.name,c.id)));}catch(e){console.error(e);}}
if(category)loadCategories();
form?.addEventListener("submit",async event=>{
 event.preventDefault();
 const file=fileInput.files[0],title=document.getElementById("title").value.trim(),categoryId=category.value;
 if(!title||!categoryId||!file)return alert("Enter a title, select a category and choose a file.");
 if(file.size>15*1024*1024)return alert("File size must not exceed 15 MB.");
 const ext=file.name.split(".").pop().toLowerCase();if(!["pdf","doc","docx","ppt","pptx"].includes(ext))return alert("Only PDF, DOC, DOCX, PPT and PPTX files are supported.");
 const data=new FormData();data.append("title",title);data.append("category_id",categoryId);
 data.append("department",document.getElementById("department").value);data.append("course",document.getElementById("course").value);
 data.append("semester",document.getElementById("semester").value);data.append("description",document.getElementById("description").value.trim());data.append("resourceFile",file);
 const button=form.querySelector('button[type="submit"]'),original=button.innerHTML;button.disabled=true;button.textContent="Uploading...";
 try{const response=await fetch("/api/resources",{method:"POST",credentials:"same-origin",body:data});const result=await response.json();if(!response.ok)throw new Error(result.message||"Upload failed.");alert(result.message);form.reset();}
 catch(e){alert(e.message);}finally{button.disabled=false;button.innerHTML=original;}
});