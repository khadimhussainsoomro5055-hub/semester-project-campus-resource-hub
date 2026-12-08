const db = require("../config/database");
const { sendMail } = require("../config/mailer");

exports.list = async (req, res, next) => {
  try {
    const search = `%${String(req.query.search || "").trim()}%`;
    const [rows] = await db.execute(
      `SELECT b.id, b.title, b.author, b.department, b.semester, b.condition_label, b.description, b.availability,
              u.full_name AS owner
       FROM book_listings b JOIN users u ON u.id = b.user_id
       WHERE b.status = 'active' AND b.availability = 'available'
         AND (b.title LIKE ? OR b.author LIKE ?) ORDER BY b.created_at DESC`,
      [search, search]
    );
    res.json({ success: true, books: rows });
  } catch (error) { next(error); }
};

exports.create = async (req, res, next) => {
  try {
    const { title, author = "", condition = "good", description = "", department = "", semester = "" } = req.body;
    if (!title.trim()) return res.status(400).json({ success: false, message: "Book title is required." });
    const [result] = await db.execute(
      "INSERT INTO book_listings (user_id, title, author, condition_label, description, department, semester) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [req.session.user.id, title.trim(), author.trim(), condition, description.trim(), department || null, semester || null]
    );
    res.status(201).json({ success: true, bookId: result.insertId, message: "Book listing created." });
  } catch (error) { next(error); }
};

exports.requestBook = async (req, res, next) => {
  try {
    const bookId = Number(req.params.id);
    const borrowerId = req.session.user.id;
    const [books] = await db.execute("SELECT id, user_id, title, availability FROM book_listings WHERE id = ? AND status = 'active'", [bookId]);
    const book = books[0];
    if (!book || book.availability !== "available") return res.status(404).json({ success: false, message: "This book is not available." });
    if (book.user_id === borrowerId) return res.status(400).json({ success: false, message: "You cannot request your own book." });
    const [existing] = await db.execute(
      "SELECT id FROM book_requests WHERE book_id = ? AND borrower_id = ? AND status IN ('pending','accepted')",
      [bookId, borrowerId]
    );
    if (existing.length) return res.status(409).json({ success: false, message: "You already have an active request for this book." });
    const [result] = await db.execute(
      "INSERT INTO book_requests (book_id, owner_id, borrower_id, message) VALUES (?, ?, ?, ?)",
      [bookId, book.user_id, borrowerId, String(req.body.message || "").trim()]
    );
    await db.execute(
      "INSERT INTO notifications (user_id, title, message, type) VALUES (?, 'New book request', ?, 'book_request')",
      [book.user_id, `A student requested to borrow “${book.title}”.`]
    );
    const [ownerRows]=await db.execute("SELECT email,full_name FROM users WHERE id=?",[book.user_id]);
    if(ownerRows[0])sendMail({to:ownerRows[0].email,subject:"New physical book request",text:`Hello ${ownerRows[0].full_name}, a student has requested to borrow your book “${book.title}”. Sign in to review the request.`})
      .catch(error=>console.error("Book request email failed:",error.message));
    res.status(201).json({ success: true, requestId: result.insertId, message: "Borrowing request sent." });
  } catch (error) { next(error); }
};

exports.myRequests = async (req, res, next) => {
  try {
    const [rows] = await db.execute(
      `SELECT br.id, br.status, br.message, br.created_at, br.owner_id, br.borrower_id, b.title, owner.full_name AS owner, borrower.full_name AS borrower
       FROM book_requests br JOIN book_listings b ON b.id = br.book_id
       JOIN users owner ON owner.id = br.owner_id JOIN users borrower ON borrower.id = br.borrower_id
       WHERE br.borrower_id = ? OR br.owner_id = ? ORDER BY br.created_at DESC`,
      [req.session.user.id, req.session.user.id]
    );
    res.json({ success: true, requests: rows });
  } catch (error) { next(error); }
};

exports.respond = async (req, res, next) => {
  try {
    const status = req.body.status;
    if (!["accepted", "rejected"].includes(status)) return res.status(400).json({ success: false, message: "Invalid response." });
    const [result] = await db.execute(
      "UPDATE book_requests SET status = ?, responded_at = NOW() WHERE id = ? AND owner_id = ? AND status = 'pending'",
      [status, req.params.id, req.session.user.id]
    );
    if (!result.affectedRows) return res.status(404).json({ success: false, message: "Pending request not found." });
    const [rows] = await db.execute("SELECT br.borrower_id, br.book_id, b.title, u.email, u.full_name FROM book_requests br JOIN book_listings b ON b.id=br.book_id JOIN users u ON u.id=br.borrower_id WHERE br.id = ?", [req.params.id]);
    await db.execute(
      "INSERT INTO notifications (user_id, title, message, type) VALUES (?, 'Book request update', ?, 'book_request')",
      [rows[0].borrower_id, `Your borrowing request was ${status}.`]
    );
    if (status === "accepted") await db.execute("UPDATE book_listings SET availability = 'unavailable' WHERE id = ?", [rows[0].book_id]);
    sendMail({to:rows[0].email,subject:"Campus Resource Hub: Book request update",text:`Hello ${rows[0].full_name}, your request for “${rows[0].title}” was ${status}.`})
      .catch(error=>console.error("Book request status email failed:",error.message));
    res.json({ success: true, message: `Request ${status}.` });
  } catch (error) { next(error); }
};
exports.cancel = async (req,res,next)=>{
  try{
    const [r]=await db.execute("UPDATE book_requests SET status='cancelled' WHERE id=? AND borrower_id=? AND status='pending'",[req.params.id,req.session.user.id]);
    if(!r.affectedRows)return res.status(404).json({success:false,message:"Pending request not found."});
    res.json({success:true,message:"Borrowing request cancelled."});
  }catch(e){next(e);}
};

exports.markReturned = async (req,res,next)=>{
  let connection;
  try{
    connection=await db.getConnection();
    await connection.beginTransaction();
    const [rows]=await connection.execute("SELECT id,book_id FROM book_requests WHERE id=? AND owner_id=? AND status='accepted' FOR UPDATE",[req.params.id,req.session.user.id]);
    if(!rows.length){await connection.rollback();return res.status(404).json({success:false,message:"Accepted request not found."});}
    await connection.execute("UPDATE book_requests SET status='returned',responded_at=NOW() WHERE id=?",[req.params.id]);
    await connection.execute("UPDATE book_listings SET availability='available' WHERE id=?",[rows[0].book_id]);
    await connection.commit();
    res.json({success:true,message:"Book marked as returned and is available again."});
  }catch(e){if(connection)await connection.rollback();next(e);}finally{if(connection)connection.release();}
};
