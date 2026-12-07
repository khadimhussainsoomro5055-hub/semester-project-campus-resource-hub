const db = require("../config/database");
const { sendMail } = require("../config/mailer");

exports.dashboard = async (req, res, next) => {
  try {
    const userId = req.session.user.id;
    const [[resourceStats]] = await db.execute(
      "SELECT COUNT(*) AS total, SUM(status='pending') AS pending, SUM(status='approved') AS approved FROM resources WHERE user_id = ?",
      [userId]
    );
    const [[requestStats]] = await db.execute(
      "SELECT COUNT(*) AS total, SUM(status='pending') AS pending FROM book_requests WHERE borrower_id = ? OR owner_id = ?",
      [userId, userId]
    );
    const [recentResources] = await db.execute(
      "SELECT id, title, status, original_file_name, created_at, download_count FROM resources WHERE user_id = ? ORDER BY created_at DESC LIMIT 5",
      [userId]
    );
    const [recentRequests] = await db.execute(
      "SELECT br.id, br.status, br.created_at, b.title, owner.full_name AS owner, borrower.full_name AS borrower FROM book_requests br JOIN book_listings b ON b.id=br.book_id JOIN users owner ON owner.id=br.owner_id JOIN users borrower ON borrower.id=br.borrower_id WHERE br.borrower_id=? OR br.owner_id=? ORDER BY br.created_at DESC LIMIT 5",
      [userId, userId]
    );
    res.json({success:true, user:req.session.user, resources:resourceStats, requests:requestStats, recentResources, recentRequests});
  } catch(e){next(e);}
};

exports.profile = async (req,res,next) => {
  try {
    const [rows]=await db.execute("SELECT id, full_name, email, department, program, semester, phone, created_at FROM users WHERE id=?",[req.session.user.id]);
    res.json({success:true,profile:rows[0]});
  } catch(e){next(e);}
};

exports.updateProfile = async (req,res,next) => {
  try {
    const {full_name,department,program,semester,phone}=req.body;
    if(!full_name || full_name.trim().length<2) return res.status(400).json({success:false,message:"Enter a valid full name."});
    await db.execute("UPDATE users SET full_name=?, department=?, program=COALESCE(NULLIF(?,''),program), semester=?, phone=? WHERE id=?",
      [full_name.trim(),department||null,program||null,semester||null,phone||null,req.session.user.id]);
    req.session.user.fullName=full_name.trim();
    res.json({success:true,message:"Profile updated successfully."});
  } catch(e){next(e);}
};

exports.notifications = async (req,res,next) => {
  try {
    const [rows]=await db.execute("SELECT id,title,message,type,is_read,created_at FROM notifications WHERE user_id=? ORDER BY created_at DESC LIMIT 100",[req.session.user.id]);
    res.json({success:true,notifications:rows});
  } catch(e){next(e);}
};

exports.markNotificationRead = async (req,res,next) => {
  try {
    const [r]=await db.execute("UPDATE notifications SET is_read=1 WHERE id=? AND user_id=?",[req.params.id,req.session.user.id]);
    res.json({success:true,updated:r.affectedRows>0});
  } catch(e){next(e);}
};

exports.report = async (req,res,next) => {
  try {
    const {resource_id,book_id,content_type="resource",reason,details=""}=req.body;
    if(!reason) return res.status(400).json({success:false,message:"Select a report reason."});
    let result;
    if(content_type==="book"){
      const [rows]=await db.execute("SELECT id FROM book_listings WHERE id=? AND status='active'",[book_id]);
      if(!rows.length) return res.status(404).json({success:false,message:"Book listing not found."});
      [result]=await db.execute("INSERT INTO reports(book_id,reporter_id,reason,details) VALUES(?,?,?,?)",
        [book_id,req.session.user.id,String(reason).slice(0,100),String(details).slice(0,2000)]);
    }else{
      const [rows]=await db.execute("SELECT id FROM resources WHERE id=? AND status='approved'",[resource_id]);
      if(!rows.length) return res.status(404).json({success:false,message:"Resource not found."});
      [result]=await db.execute("INSERT INTO reports(resource_id,reporter_id,reason,details) VALUES(?,?,?,?)",
        [resource_id,req.session.user.id,String(reason).slice(0,100),String(details).slice(0,2000)]);
    }
    const r=result;
    res.status(201).json({success:true,reportId:r.insertId,message:"Report submitted to the administrator."});
  } catch(e){next(e);}
};

exports.myReports = async(req,res,next)=>{
  try{
    const [rows]=await db.execute("SELECT rp.id,rp.reason,rp.details,rp.status,rp.created_at,COALESCE(r.title,b.title) AS title FROM reports rp LEFT JOIN resources r ON r.id=rp.resource_id LEFT JOIN book_listings b ON b.id=rp.book_id WHERE rp.reporter_id=? ORDER BY rp.created_at DESC",[req.session.user.id]);
    res.json({success:true,reports:rows});
  }catch(e){next(e);}
};

exports.support = async(req,res,next)=>{
  try{
    const {subject,message}=req.body;
    if(!subject || !message || String(message).trim().length<5) return res.status(400).json({success:false,message:"Enter a subject and a message of at least five characters."});
    const [r]=await db.execute("INSERT INTO support_messages(user_id,subject,message) VALUES(?,?,?)",[req.session.user.id,String(subject).slice(0,120),String(message).trim().slice(0,2000)]);
    res.status(201).json({success:true,message:"Your support message has been submitted.",ticketId:r.insertId});
  }catch(e){next(e);}
};

exports.adminOverview = async(req,res,next)=>{
  try{
    const [[users]]=await db.execute("SELECT COUNT(*) AS total FROM users WHERE role='student'");
    const [[resources]]=await db.execute("SELECT COUNT(*) AS total, SUM(status='pending') AS pending, SUM(status='approved') AS approved FROM resources");
    const [[reports]]=await db.execute("SELECT COUNT(*) AS total, SUM(status='open') AS open FROM reports");
    const [[books]]=await db.execute("SELECT COUNT(*) AS total FROM book_listings WHERE status='active'");
    res.json({success:true,stats:{students:users.total,resources:resources.total,pendingResources:resources.pending||0,approvedResources:resources.approved||0,reports:reports.total,openReports:reports.open||0,books:books.total}});
  }catch(e){next(e);}
};

exports.adminUsers = async(req,res,next)=>{
  try{
    const [rows]=await db.execute("SELECT id,full_name AS name,email,department,program,semester,role,status,created_at FROM users ORDER BY created_at DESC");
    res.json({success:true,users:rows});
  }catch(e){next(e);}
};

exports.adminReports = async(req,res,next)=>{
  try{
    const [rows]=await db.execute("SELECT rp.id,rp.reason,rp.details,rp.status,rp.created_at,COALESCE(r.title,b.title) AS title,rp.reporter_id,u.full_name AS reporter,u.email FROM reports rp LEFT JOIN resources r ON r.id=rp.resource_id LEFT JOIN book_listings b ON b.id=rp.book_id JOIN users u ON u.id=rp.reporter_id ORDER BY rp.created_at DESC");
    res.json({success:true,reports:rows});
  }catch(e){next(e);}
};

exports.adminSupport = async(req,res,next)=>{
  try{
    const [rows]=await db.execute("SELECT sm.id,sm.subject,sm.message,sm.status,sm.created_at,u.full_name AS sender,u.email FROM support_messages sm JOIN users u ON u.id=sm.user_id ORDER BY sm.created_at DESC");
    res.json({success:true,messages:rows});
  }catch(e){next(e);}
};

exports.adminUpdateStatus = async(req,res,next)=>{
  try{
    const {status}=req.body;
    const allowed={reports:["reviewed","dismissed"],support_messages:["resolved","closed"]};
    const table=req.params.type;
    if(!allowed[table] || !allowed[table].includes(status)) return res.status(400).json({success:false,message:"Invalid status."});
    const [r]=await db.execute(`UPDATE ${table} SET status=? WHERE id=?`,[status,req.params.id]);
    if(!r.affectedRows) return res.status(404).json({success:false,message:"Record not found."});
    res.json({success:true,message:"Record updated."});
  }catch(e){next(e);}
};

exports.adminUsersStatus = async(req,res,next)=>{
  try{
    const {status}=req.body;
    if(!["active","suspended"].includes(status)) return res.status(400).json({success:false,message:"Invalid account status."});
    if(Number(req.params.id)===req.session.user.id) return res.status(400).json({success:false,message:"You cannot suspend your own account."});
    const [r]=await db.execute("UPDATE users SET status=? WHERE id=? AND role='student'",[status,req.params.id]);
    if(!r.affectedRows) return res.status(404).json({success:false,message:"Student account not found."});
    res.json({success:true,message:"Student account updated."});
  }catch(e){next(e);}
};

exports.adminDeleteResource = async(req,res,next)=>{
  try{
    const [r]=await db.execute("UPDATE resources SET status='rejected', rejection_reason='Removed by administrator' WHERE id=?",[req.params.id]);
    if(!r.affectedRows) return res.status(404).json({success:false,message:"Resource not found."});
    res.json({success:true,message:"Resource removed from the library."});
  }catch(e){next(e);}
};

exports.adminBooks = async(req,res,next)=>{
  try{
    const [rows]=await db.execute("SELECT b.id,b.title,b.author,b.availability,b.status,u.full_name AS owner FROM book_listings b JOIN users u ON u.id=b.user_id ORDER BY b.created_at DESC");
    res.json({success:true,books:rows});
  }catch(e){next(e);}
};

exports.adminBookRequests = async(req,res,next)=>{
  try{
    const [rows]=await db.execute("SELECT br.id,br.status,b.title AS bookTitle,owner.full_name AS owner,borrower.full_name AS requester,borrower.email AS requesterEmail,br.created_at FROM book_requests br JOIN book_listings b ON b.id=br.book_id JOIN users owner ON owner.id=br.owner_id JOIN users borrower ON borrower.id=br.borrower_id ORDER BY br.created_at DESC");
    res.json({success:true,requests:rows});
  }catch(e){next(e);}
};

exports.adminDeleteBook = async(req,res,next)=>{
  try{
    const [r]=await db.execute("UPDATE book_listings SET status='removed' WHERE id=?",[req.params.id]);
    if(!r.affectedRows) return res.status(404).json({success:false,message:"Book listing not found."});
    res.json({success:true,message:"Book listing removed."});
  }catch(e){next(e);}
};
exports.adminAllResources = async (_req,res,next)=>{
  try{
    const [rows]=await db.execute(`SELECT r.id,r.title,r.description,r.status,r.original_file_name,r.created_at,r.download_count,u.full_name AS uploader,c.name AS category FROM resources r JOIN users u ON u.id=r.user_id JOIN categories c ON c.id=r.category_id ORDER BY r.created_at DESC`);
    res.json({success:true,resources:rows});
  }catch(e){next(e);}
};

exports.getPreferences=async(req,res,next)=>{
 try{
  const [rows]=await db.execute("SELECT notifications,privacy FROM user_preferences WHERE user_id=?",[req.session.user.id]);
  const defaults={notifications:{email:true,resourceUpdates:true,bookRequests:true,supportReplies:true},privacy:{showEmail:false,showUploads:true,allowBookRequests:true}};
  if(!rows[0])return res.json({success:true,preferences:defaults});
  const parse=value=>typeof value==="string"?JSON.parse(value):value;
  res.json({success:true,preferences:{notifications:parse(rows[0].notifications),privacy:parse(rows[0].privacy)}});
 }catch(e){next(e);}
};
exports.savePreferences=async(req,res,next)=>{
 try{
  const notifications=JSON.stringify(req.body.notifications||{});
  const privacy=JSON.stringify(req.body.privacy||{});
  await db.execute("INSERT INTO user_preferences(user_id,notifications,privacy) VALUES(?,?,?) ON DUPLICATE KEY UPDATE notifications=VALUES(notifications),privacy=VALUES(privacy)",[req.session.user.id,notifications,privacy]);
  res.json({success:true,message:"Preferences saved."});
 }catch(e){next(e);}
};

exports.adminCategories=async(_req,res,next)=>{
 try{const [rows]=await db.execute("SELECT id,name,description,is_active,created_at FROM categories ORDER BY name");res.json({success:true,categories:rows});}catch(e){next(e);}
};
exports.createCategory=async(req,res,next)=>{
 try{const name=String(req.body.name||"").trim();if(name.length<2||name.length>100)return res.status(400).json({success:false,message:"Category name must contain 2 to 100 characters."});
 const [r]=await db.execute("INSERT INTO categories(name,description) VALUES(?,?)",[name,String(req.body.description||"").trim()||null]);res.status(201).json({success:true,id:r.insertId,message:"Category created."});
 }catch(e){if(e.code==="ER_DUP_ENTRY")return res.status(409).json({success:false,message:"This category already exists."});next(e);}
};
exports.updateCategory=async(req,res,next)=>{
 try{const name=String(req.body.name||"").trim();if(name.length<2||name.length>100)return res.status(400).json({success:false,message:"Enter a valid category name."});
 const [r]=await db.execute("UPDATE categories SET name=?,description=?,is_active=? WHERE id=?",[name,String(req.body.description||"").trim()||null,Boolean(req.body.is_active),req.params.id]);if(!r.affectedRows)return res.status(404).json({success:false,message:"Category not found."});res.json({success:true,message:"Category updated."});
 }catch(e){if(e.code==="ER_DUP_ENTRY")return res.status(409).json({success:false,message:"This category name is already used."});next(e);}
};
exports.disableCategory=async(req,res,next)=>{
 try{const [r]=await db.execute("UPDATE categories SET is_active=0 WHERE id=?",[req.params.id]);if(!r.affectedRows)return res.status(404).json({success:false,message:"Category not found."});res.json({success:true,message:"Category deactivated."});}catch(e){next(e);}
};

const fs = require("fs");
const path = require("path");
exports.uploadProfilePhoto=async(req,res,next)=>{
 try{
  if(!req.file)return res.status(400).json({success:false,message:"Choose an image file."});
  const [rows]=await db.execute("SELECT profile_photo FROM users WHERE id=?",[req.session.user.id]);
  const old=rows[0]?.profile_photo;
  const relative=path.join("uploads","profile",req.file.filename).replace(/\\\\/g,"/");
  await db.execute("UPDATE users SET profile_photo=? WHERE id=?",[relative,req.session.user.id]);
  if(old){
   const oldPath=path.resolve(__dirname,"..",old);
   if(oldPath.startsWith(path.resolve(__dirname,"..","uploads","profile")+path.sep))fs.unlink(oldPath,()=>{});
  }
  res.json({success:true,message:"Profile photo updated.",url:"/api/system/profile-photo"});
 }catch(e){if(req.file)fs.unlink(req.file.path,()=>{});next(e);}
};
exports.getProfilePhoto=async(req,res,next)=>{
 try{
  const [rows]=await db.execute("SELECT profile_photo FROM users WHERE id=?",[req.session.user.id]);
  if(!rows[0]?.profile_photo)return res.status(404).end();
  const file=path.resolve(__dirname,"..",rows[0].profile_photo);
  if(!file.startsWith(path.resolve(__dirname,"..","uploads","profile")+path.sep))return res.status(400).end();
  res.sendFile(file);
 }catch(e){next(e);}
};
