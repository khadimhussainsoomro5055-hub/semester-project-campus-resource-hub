const multer=require("multer");
const path=require("path");
const fs=require("fs");
const root=path.join(__dirname,"..","uploads","profile");
fs.mkdirSync(root,{recursive:true});
const storage=multer.diskStorage({
 destination:(_req,_file,cb)=>cb(null,root),
 filename:(_req,file,cb)=>cb(null,Date.now()+"-"+require("crypto").randomUUID()+path.extname(file.originalname).toLowerCase())
});
const uploadProfile=multer({
 storage,
 limits:{fileSize:2*1024*1024,files:1},
 fileFilter:(_req,file,cb)=>{
  const ext=path.extname(file.originalname).toLowerCase();
  const valid=[".jpg",".jpeg",".png",".gif"].includes(ext)&&["image/jpeg","image/png","image/gif"].includes(file.mimetype);
  cb(valid?null:new Error("Only JPG, PNG and GIF images are allowed."),valid);
 }
});
module.exports={uploadProfile};
