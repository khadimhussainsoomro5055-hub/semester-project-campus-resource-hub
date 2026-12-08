const db = require("../config/database");

exports.list = async (req, res, next) => {
  try {
    const search = `%${String(req.query.search || "").trim()}%`;
    const [rows] = await db.execute(
      `SELECT b.id, b.title, b.author, b.condition_label, b.description, b.availability, b.created_at,
              b.department, b.semester, b.pickup_location, u.full_name AS owner
       FROM book_listings b JOIN users u ON u.id = b.user_id
       WHERE b.status = 'active' AND b.availability = 'available'
         AND (b.title LIKE ? OR b.author LIKE ?) ORDER BY b.created_at DESC`,
      [search, search]
    );
    res.json({ success: true, books: rows });
  } catch (error) { next(error); }
};

exports.getOne = async (req, res, next) => {
  try {
    const [rows] = await db.execute(
      `SELECT b.id, b.title, b.author, b.condition_label, b.description, b.availability, b.created_at,
              b.department, b.semester, b.pickup_location, u.id AS owner_id, u.full_name AS owner
       FROM book_listings b JOIN users u ON u.id = b.user_id
       WHERE b.id = ? AND b.status = 'active'`,
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ success: false, message: "Book listing not found." });
    res.json({ success: true, book: rows[0] });
  } catch (error) { next(error); }
};

exports.create = async (req, res, next) => {
  try {
    const title = String(req.body.title || "").trim();
    const author = String(req.body.author || "").trim();
    const condition = String(req.body.condition || "good");
    const description = String(req.body.description || "").trim();
    const department = String(req.body.department || "").trim();
    const semester = String(req.body.semester || "").trim();
    const pickupLocation = String(req.body.pickupLocation || "").trim();
    if (!title || title.length > 180) return res.status(400).json({ success: false, message: "Enter a book title under 180 characters." });
    if (!["new", "like_new", "good", "fair"].includes(condition)) {
      return res.status(400).json({ success: false, message: "Select a valid book condition." });
    }
    const [result] = await db.execute(
      `INSERT INTO book_listings (user_id, title, author, condition_label, description, department, semester, pickup_location)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [req.session.user.id, title, author, condition, description, department || null, semester || null, pickupLocation || null]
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
    res.status(201).json({ success: true, requestId: result.insertId, message: "Borrowing request sent." });
  } catch (error) { next(error); }
};

exports.myRequests = async (req, res, next) => {
  try {
    const [rows] = await db.execute(
      `SELECT br.id, br.status, br.message, br.created_at, b.title, owner.full_name AS owner, borrower.full_name AS borrower,
              br.book_id, br.owner_id, br.borrower_id
       FROM book_requests br JOIN book_listings b ON b.id = br.book_id
       JOIN users owner ON owner.id = br.owner_id JOIN users borrower ON borrower.id = br.borrower_id
       WHERE br.borrower_id = ? OR br.owner_id = ? ORDER BY br.created_at DESC`,
      [req.session.user.id, req.session.user.id]
    );
    res.json({
      success: true,
      requests: rows.map(row => ({ ...row, is_owner: String(row.owner_id) === String(req.session.user.id) }))
    });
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
    const [rows] = await db.execute("SELECT borrower_id, book_id FROM book_requests WHERE id = ?", [req.params.id]);
    await db.execute(
      "INSERT INTO notifications (user_id, title, message, type) VALUES (?, 'Book request update', ?, 'book_request')",
      [rows[0].borrower_id, `Your borrowing request was ${status}.`]
    );
    if (status === "accepted") await db.execute("UPDATE book_listings SET availability = 'unavailable' WHERE id = ?", [rows[0].book_id]);
    res.json({ success: true, message: `Request ${status}.` });
  } catch (error) { next(error); }
};

exports.cancelRequest = async (req, res, next) => {
  try {
    const [result] = await db.execute(
      "UPDATE book_requests SET status = 'cancelled' WHERE id = ? AND borrower_id = ? AND status = 'pending'",
      [req.params.id, req.session.user.id]
    );
    if (!result.affectedRows) return res.status(404).json({ success: false, message: "Pending request not found." });
    res.json({ success: true, message: "Request cancelled." });
  } catch (error) { next(error); }
};

exports.returnBook = async (req, res, next) => {
  try {
    const [result] = await db.execute(
      "UPDATE book_requests SET status = 'returned', responded_at = NOW() WHERE id = ? AND owner_id = ? AND status = 'accepted'",
      [req.params.id, req.session.user.id]
    );
    if (!result.affectedRows) return res.status(404).json({ success: false, message: "Accepted request not found." });
    const [rows] = await db.execute("SELECT book_id FROM book_requests WHERE id = ?", [req.params.id]);
    await db.execute("UPDATE book_listings SET availability = 'available' WHERE id = ?", [rows[0].book_id]);
    res.json({ success: true, message: "Book marked as returned." });
  } catch (error) { next(error); }
};