const express = require("express");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const Roster = require("../models/Roster");
const DeviceToken = require("../models/DeviceToken");
const ChatReadState = require("../models/ChatReadState");
const ChatGroup = require("../models/ChatGroup");
const { requireAuth, requireRole } = require("../middleware/auth");
const { INTERNSHIP_DAYS, isDateString, addDays, today, formatLong } = require("../utils/dates");
const { sendMail, isMailConfigured, recipientsFor } = require("../utils/mailer");
const { generateCoc, certificateFileName } = require("../utils/coc");

const router = express.Router();
router.use(requireAuth);

const ADMIN_ROLES = ["hr", "lead", "superadmin"];
const MAX_LOR_BYTES = 8 * 1024 * 1024;

// Interns get an end date of start + 90 days unless one was given.
function withDefaultEndDate(data) {
  if (data.employmentType === "intern" && !data.internshipEndDate && isDateString(data.joinedDate)) {
    data.internshipEndDate = addDays(data.joinedDate, INTERNSHIP_DAYS);
  }
  return data;
}

// Lifecycle fields only change through the terminate / extend / end endpoints.
function stripLifecycleFields(body) {
  for (const key of ["internshipStatus", "internshipEndedAt", "terminatedAt", "offboarding"]) delete body[key];
  return body;
}

async function loadActiveIntern(req, res) {
  const user = await User.findById(req.params.id);
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return null;
  }
  if (user.employmentType !== "intern") {
    res.status(400).json({ error: `${user.name} isn't an intern` });
    return null;
  }
  if ((user.internshipStatus || "active") !== "active") {
    res.status(400).json({ error: `${user.name}'s internship has already ${user.internshipStatus === "terminated" ? "been terminated" : "ended"}` });
    return null;
  }
  return user;
}

// Anyone logged in can see the directory (names/roles), used for assignees, chat, etc.
router.get("/", async (req, res, next) => {
  try {
    const users = await User.find().sort({ name: 1 });
    res.json(users.map((u) => u.toSafeJSON()));
  } catch (err) {
    next(err);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ error: "User not found" });
    res.json(user.toSafeJSON());
  } catch (err) {
    next(err);
  }
});

// Only HR/leadership can create, edit, delete, or block users
router.post("/", requireRole("hr", "lead", "superadmin"), async (req, res, next) => {
  try {
    const { name, username, email, employeeId, contactEmail, whatsappNumber, dob, password, role, deptKey, title, employmentType, joinedDate, internshipEndDate, avatarColor } = req.body;
    if (!name || !username || !email || !password || !deptKey) {
      return res.status(400).json({ error: "name, username, email, password, deptKey are required" });
    }
    const exists = await User.findOne({ username: username.toLowerCase().trim() });
    if (exists) return res.status(409).json({ error: "Username already taken" });

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create(withDefaultEndDate({
      name, email, passwordHash, deptKey, title: title || "",
      joinedDate: isDateString(joinedDate) ? joinedDate : today(),
      employeeId: employeeId && employeeId.trim() ? employeeId.trim() : undefined,
      contactEmail: contactEmail || "",
      whatsappNumber: whatsappNumber || "",
      dob: dob || null,
      username: username.toLowerCase().trim(),
      role: role || "staff",
      employmentType: employmentType || "fulltime",
      internshipEndDate: internshipEndDate || null,
      avatarColor: avatarColor || "#4338CA",
    }));
    res.status(201).json(user.toSafeJSON());
  } catch (err) {
    if (err.code === 11000 && err.keyPattern?.employeeId) {
      return res.status(409).json({ error: "That Employee ID is already assigned to someone else" });
    }
    next(err);
  }
});

router.put("/:id", requireRole("hr", "lead", "superadmin"), async (req, res, next) => {
  try {
    const existing = await User.findById(req.params.id);
    if (!existing) return res.status(404).json({ error: "User not found" });
    const updates = stripLifecycleFields({ ...req.body });
    delete updates.passwordHash;
    if ("joinedDate" in updates && !isDateString(updates.joinedDate)) delete updates.joinedDate;
    // Fill the default end date from the merged (existing + submitted) values;
    // a submitted blank end date means "recalculate from the start date".
    const merged = withDefaultEndDate({
      employmentType: updates.employmentType || existing.employmentType,
      joinedDate: updates.joinedDate || existing.joinedDate,
      internshipEndDate: "internshipEndDate" in updates ? updates.internshipEndDate : existing.internshipEndDate,
    });
    if ("internshipEndDate" in updates || merged.internshipEndDate !== existing.internshipEndDate) {
      updates.internshipEndDate = merged.internshipEndDate || null;
    }
    if (updates.password) {
      updates.passwordHash = await bcrypt.hash(updates.password, 10);
      delete updates.password;
    }
    if (updates.username) updates.username = updates.username.toLowerCase().trim();
    if ("employeeId" in updates) {
      if (updates.employeeId && updates.employeeId.trim()) {
        updates.employeeId = updates.employeeId.trim();
      } else {
        // Blank submission means "leave as-is", not "clear it" - deleting the
        // key here means this update simply won't touch the existing value.
        delete updates.employeeId;
      }
    }
    const user = await User.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
    if (!user) return res.status(404).json({ error: "User not found" });
    res.json(user.toSafeJSON());
  } catch (err) {
    if (err.code === 11000 && err.keyPattern?.employeeId) {
      return res.status(409).json({ error: "That Employee ID is already assigned to someone else" });
    }
    next(err);
  }
});

// Dedicated block/unblock endpoint - the admin-blocking feature
router.patch("/:id/block", requireRole("hr", "lead", "superadmin"), async (req, res, next) => {
  try {
    const { isBlocked } = req.body;
    if (req.params.id === req.user._id.toString() && isBlocked) {
      return res.status(400).json({ error: "You can't block your own account" });
    }
    const user = await User.findByIdAndUpdate(req.params.id, { isBlocked: !!isBlocked }, { new: true });
    if (!user) return res.status(404).json({ error: "User not found" });
    res.json(user.toSafeJSON());
  } catch (err) {
    next(err);
  }
});

router.delete("/:id", requireRole("hr", "lead", "superadmin"), async (req, res, next) => {
  try {
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ error: "You can't delete your own account" });
    }
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ error: "User not found" });

    // Clean up data that references this user by id. Without this, any page
    // that populates a userId ref and renders it (Roster, Chat groups, etc.)
    // gets a null back where it expected a user object and crashes on
    // render - this is what caused the Roster "black page" bug. Leave
    // requests and performance logs are kept as historical/audit records.
    await Promise.all([
      Roster.deleteMany({ userId: user._id }),
      DeviceToken.deleteMany({ userId: user._id }),
      ChatReadState.deleteMany({ userId: user._id }),
      ChatGroup.updateMany({ members: user._id }, { $pull: { members: user._id } }),
    ]);

    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

// ── Intern lifecycle ─────────────────────────────────────────────────────────

// Terminate: the intern loses ERP access at once and is emailed a notice.
router.post("/:id/terminate", requireRole(...ADMIN_ROLES), async (req, res, next) => {
  try {
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ error: "You can't terminate your own account" });
    }
    const user = await loadActiveIntern(req, res);
    if (!user) return;

    user.internshipStatus = "terminated";
    user.terminatedAt = new Date();
    user.isBlocked = true;
    await user.save();

    const mail = await sendMail({
      to: recipientsFor(user),
      subject: "Your NirveonX internship has been terminated",
      text:
        `Hi ${user.name},\n\n` +
        `This is to inform you that your internship with NirveonX has been terminated, effective ${formatLong(today())}. ` +
        `Your access to the NirveonX ERP portal has been revoked.\n\n` +
        `If you have questions, please reply to this email.\n\nRegards,\nNirveonX HR`,
    });
    res.json({ user: user.toSafeJSON(), mail });
  } catch (err) {
    next(err);
  }
});

// Extend: push the end date out by N days.
router.post("/:id/extend", requireRole(...ADMIN_ROLES), async (req, res, next) => {
  try {
    const days = Number(req.body.days);
    if (!Number.isInteger(days) || days < 1 || days > 365) {
      return res.status(400).json({ error: "Enter a whole number of days between 1 and 365" });
    }
    const user = await loadActiveIntern(req, res);
    if (!user) return;

    const currentEnd = isDateString(user.internshipEndDate)
      ? user.internshipEndDate
      : addDays(isDateString(user.joinedDate) ? user.joinedDate : today(), INTERNSHIP_DAYS);
    user.internshipEndDate = addDays(currentEnd, days);
    await user.save();
    res.json({ user: user.toSafeJSON() });
  } catch (err) {
    next(err);
  }
});

// End (complete) the internship, optionally emailing a COC (generated from the
// LaTeX template) and/or an LOR (PDF uploaded by HR) to the intern. Nothing is
// changed unless the email goes out, so a failure can simply be retried.
router.post("/:id/end", requireRole(...ADMIN_ROLES), async (req, res, next) => {
  try {
    const issueCoc = !!req.body.issueCoc;
    const issueLor = !!req.body.issueLor;
    const user = await loadActiveIntern(req, res);
    if (!user) return;

    let lorBuffer = null;
    if (issueLor) {
      const b64 = String(req.body.lorPdf || "").replace(/^data:[^,]*,/, "");
      lorBuffer = b64 ? Buffer.from(b64, "base64") : null;
      if (!lorBuffer || lorBuffer.subarray(0, 4).toString() !== "%PDF") {
        return res.status(400).json({ error: "Upload the LOR as a PDF file" });
      }
      if (lorBuffer.length > MAX_LOR_BYTES) {
        return res.status(400).json({ error: "The LOR PDF must be under 8 MB" });
      }
    }

    let mail = null;
    if (issueCoc || issueLor) {
      if (!isMailConfigured()) {
        return res.status(503).json({ error: "Email isn't set up on the server yet, so the certificates can't be sent" });
      }
      const attachments = [];
      if (issueCoc) {
        let cocBuffer;
        try {
          cocBuffer = await generateCoc(user);
        } catch (err) {
          console.error("[coc]", err.message);
          return res.status(502).json({ error: `Couldn't generate the COC: ${err.message}` });
        }
        attachments.push({ filename: certificateFileName(user.name, "COC"), content: cocBuffer, contentType: "application/pdf" });
      }
      if (issueLor) {
        attachments.push({ filename: certificateFileName(user.name, "LOR"), content: lorBuffer, contentType: "application/pdf" });
      }
      const docs = [issueCoc && "Certificate of Completion", issueLor && "Letter of Recommendation"].filter(Boolean).join(" and ");
      const to = recipientsFor(user);
      mail = await sendMail({
        to,
        subject: "Your NirveonX internship - completion documents",
        text:
          `Hi ${user.name},\n\n` +
          `Congratulations on completing your internship with NirveonX ` +
          `(${formatLong(user.joinedDate)} to ${formatLong(user.internshipEndDate)}). ` +
          `Please find your ${docs} attached.\n\n` +
          `Thank you for your work with us, and all the best for what comes next.\n\nRegards,\nNirveonX HR`,
        attachments,
      });
      if (!mail.ok) return res.status(502).json({ error: mail.error });
      user.offboarding = { cocIssued: issueCoc, lorIssued: issueLor, mailedTo: to, mailedAt: new Date() };
    }

    user.internshipStatus = "ended";
    user.internshipEndedAt = new Date();
    user.isBlocked = true;
    await user.save();
    res.json({ user: user.toSafeJSON(), mail });
  } catch (err) {
    next(err);
  }
});

// Update own or (if HR/lead) any intern profile extension fields
router.put("/:id/intern-profile", async (req, res, next) => {
  try {
    const isSelf = req.params.id === req.user._id.toString();
    const isPrivileged = ["hr", "lead", "superadmin"].includes(req.user.role);
    if (!isSelf && !isPrivileged) return res.status(403).json({ error: "Not allowed" });
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { internProfile: req.body },
      { new: true, runValidators: true }
    );
    if (!user) return res.status(404).json({ error: "User not found" });
    res.json(user.toSafeJSON());
  } catch (err) {
    next(err);
  }
});

module.exports = router;