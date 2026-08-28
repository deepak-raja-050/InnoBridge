const express = require("express");
const cors = require("cors");
const { MongoClient } = require("mongodb");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const app = express();

app.use(cors());
app.use(express.json());

const PORT = 5000;

const mongoURL = "mongodb://127.0.0.1:27017";
const client = new MongoClient(mongoURL);

let db;
// JWT authentication middleware
function authenticateToken(req, res, next) {
    const authHeader = req.headers["authorization"];

    const token = authHeader && authHeader.split(" ")[1];

    if (!token) {
        return res.status(401).json({
            message: "Access token required"
        });
    }

    jwt.verify(token, process.env.JWT_SECRET, (error, user) => {
        if (error) {
            return res.status(403).json({
                message: "Invalid or expired token"
            });
        }

        req.user = user;
        next();
    });
}
function authorizeRole(role) {
    return (req, res, next) => {
        if (req.user.role !== role) {
            return res.status(403).json({
                message: "Access denied"
            });
        }

        next();
    };
}
require("dotenv").config();
async function startServer() {
    try {
        await client.connect();

        db = client.db("innobridge");

        console.log("MongoDB connected successfully");

        app.get("/", (req, res) => {
            res.send("InnoBridge Backend is running!");
        });

        // Create a new idea
        app.post("/api/ideas", authenticateToken, authorizeRole("student"), async (req, res) => {
    try {
        const idea = {
            student_id: req.user.student_id,
            title: req.body.title,
            description: req.body.description,
            category: req.body.category,
            requiredSkills: req.body.requiredSkills,
            technologyStack: req.body.technologyStack,
            problemStatement: req.body.problemStatement,
            expectedOutcome: req.body.expectedOutcome,
            status: "Open",
            createdAt: new Date()
        };

        const result = await db.collection("ideas").insertOne(idea);

        res.status(201).json({
            message: "Idea created successfully",
            ideaId: result.insertedId
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Failed to create idea"
        });
    }
});
        // Create a new student
        // Register a new student
app.post("/api/students", async (req, res) => {
    try {
        const {
            first_name,
            last_name,
            email,
            password,
            phone,
            department,
            year,
            skills,
            bio,
            profile_photo
        } = req.body;

        // Check whether email already exists
        const existingStudent = await db.collection("students")
            .findOne({ email: email });

        if (existingStudent) {
            return res.status(400).json({
                message: "Email already registered"
            });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        const studentCount =
            await db.collection("students").countDocuments();

        const student = {
            student_id: studentCount + 1,
            first_name,
            last_name,
            email,
            password: hashedPassword,
            phone,
            department,
            year,
            skills,
            bio,
            profile_photo,
            created_at: new Date()
        };

        await db.collection("students").insertOne(student);

        res.status(201).json({
            message: "Student registered successfully",
            student_id: student.student_id
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to register student"
        });
    }
});

        // Student login
app.post("/api/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        // Find student by email
        const student = await db.collection("students").findOne({
            email: email
        });

        if (!student) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        // Compare entered password with hashed password
        const passwordMatch = await bcrypt.compare(
            password,
            student.password
        );

        if (!passwordMatch) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        // Create JWT token
        const token = jwt.sign(
            {
                student_id: student.student_id,
                email: student.email,
                role: "student"
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "1h"
            }
        );

        res.status(200).json({
            message: "Login successful",
            token: token,
            student_id: student.student_id
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Login failed"
        });
    }
});

// Mentor Login
app.post("/api/mentor-login", async (req, res) => {
    try {
        const { email, password } = req.body;

        const mentor = await db.collection("mentors").findOne({ email });

        if (!mentor) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const passwordMatch = await bcrypt.compare(password, mentor.password);

        if (!passwordMatch) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const token = jwt.sign(
            {
                mentor_id: mentor.mentor_id,
                email: mentor.email,
                role: "mentor"
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "1h"
            }
        );

        res.status(200).json({
            message: "Login successful",
            token: token,
            mentor_id: mentor.mentor_id
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Login failed"
        });
    }
});
        // Create a new mentor
app.post("/api/mentors", async (req, res) => {
    try {
        const {
            first_name,
            last_name,
            email,
            password,
            phone,
            expertise,
            organization,
            designation,
            experience,
            bio,
            profile_photo
        } = req.body;

        const mentorCount = await db.collection("mentors").countDocuments();

        const hashedPassword = await bcrypt.hash(password, 10);

        const mentor = {
            mentor_id: mentorCount + 1,
            first_name,
            last_name,
            email,
            password: hashedPassword,
            phone,
            expertise,
            organization,
            designation,
            experience,
            bio,
            profile_photo,
            created_at: new Date()
        };

        await db.collection("mentors").insertOne(mentor);

        res.status(201).json({
            message: "Mentor created successfully",
            mentor_id: mentor.mentor_id
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to create mentor"
        });
    }
});

        // Create a collaboration request
app.post("/api/collaboration-requests", authenticateToken, authorizeRole("student"), async (req, res) => {
    try {
        const {
            idea_id,
            student_id,
            request_message
        } = req.body;

        const requestCount =
            await db.collection("collaboration_requests").countDocuments();

        const collaborationRequest = {
            request_id: requestCount + 1,
            idea_id,
            student_id,
            request_message,
            request_status: "Pending",
            request_date: new Date()
        };

        await db.collection("collaboration_requests")
            .insertOne(collaborationRequest);

        res.status(201).json({
            message: "Collaboration request created successfully",
            request_id: collaborationRequest.request_id
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to create collaboration request"
        });
    }
});

        // Create a new team
app.post("/api/teams", authenticateToken, authorizeRole("student"), async (req, res) => {
    try {
        const {
            idea_id,
            team_name,
            team_description
        } = req.body;

        const teamCount =
            await db.collection("teams").countDocuments();

        const team = {
            team_id: teamCount + 1,
            idea_id,
            team_name,
            team_description,
            created_at: new Date()
        };

        await db.collection("teams").insertOne(team);

        res.status(201).json({
            message: "Team created successfully",
            team_id: team.team_id
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to create team"
        });
    }
});

        // Add a student to a team
app.post("/api/team-members", authenticateToken, authorizeRole("student"), async (req, res) => {
    try {
        const {
            team_id,
            student_id,
            role
        } = req.body;

        const memberCount =
            await db.collection("team_members").countDocuments();

        const teamMember = {
            team_member_id: memberCount + 1,
            team_id,
            student_id,
            role,
            joined_at: new Date()
        };

        await db.collection("team_members").insertOne(teamMember);

        res.status(201).json({
            message: "Team member added successfully",
            team_member_id: teamMember.team_member_id
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to add team member"
        });
    }
});

        // Create a progress record
app.post("/api/progress", authenticateToken, async (req, res) => {
    try {
        const {
            team_id,
            milestone,
            completion_percentage,
            status
        } = req.body;

        const progressCount =
            await db.collection("progress").countDocuments();

        const progress = {
            progress_id: progressCount + 1,
            team_id,
            milestone,
            completion_percentage,
            status,
            updated_at: new Date()
        };

        await db.collection("progress").insertOne(progress);

        res.status(201).json({
            message: "Progress created successfully",
            progress_id: progress.progress_id
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to create progress"
        });
    }
});

        // Create feedback
app.post("/api/feedback", authenticateToken, authorizeRole("mentor"), async (req, res) => {
    try {
        const {
            mentor_id,
            team_id,
            comments,
            suggestions,
            rating
        } = req.body;

        const feedbackCount =
            await db.collection("feedback").countDocuments();

        const feedback = {
            feedback_id: feedbackCount + 1,
            mentor_id,
            team_id,
            comments,
            suggestions,
            rating,
            feedback_date: new Date()
        };

        await db.collection("feedback").insertOne(feedback);

        res.status(201).json({
            message: "Feedback created successfully",
            feedback_id: feedback.feedback_id
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to create feedback"
        });
    }
});

        // Create a notification
app.post("/api/notifications", authenticateToken, async (req, res) => {
    try {
        const {
            student_id,
            mentor_id,
            title,
            message,
            notification_type
        } = req.body;

        const notificationCount =
            await db.collection("notifications").countDocuments();

        const notification = {
            notification_id: notificationCount + 1,
            student_id,
            mentor_id,
            title,
            message,
            notification_type,
            is_read: false,
            created_at: new Date()
        };

        await db.collection("notifications").insertOne(notification);

        res.status(201).json({
            message: "Notification created successfully",
            notification_id: notification.notification_id
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to create notification"
        });
    }
});

        // Create privacy settings for an idea
app.post("/api/privacy-settings", authenticateToken, authorizeRole("student"), async (req, res) => {
    try {
        const {
            idea_id,
            visibility,
            collaboration_allowed,
            allow_feedback
        } = req.body;

        const privacyCount =
            await db.collection("privacy_settings").countDocuments();

        const privacySettings = {
            privacy_id: privacyCount + 1,
            idea_id,
            visibility,
            collaboration_allowed,
            allow_feedback,
            last_updated: new Date()
        };

        await db.collection("privacy_settings")
            .insertOne(privacySettings);

        res.status(201).json({
            message: "Privacy settings created successfully",
            privacy_id: privacySettings.privacy_id
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to create privacy settings"
        });
    }
});

        // Get all students
app.get("/api/students", authenticateToken, async (req, res) => {
    try {
        const students = await db.collection("students").find(
            {},
            {
                projection: {
                    password: 0
                }
            }
        ).toArray();

        res.status(200).json(students);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to fetch students"
        });
    }
});

// Get all ideas
app.get("/api/ideas", async (req, res) => {
    try {
        const ideas = await db.collection("ideas")
            .find({})
            .toArray();

        res.status(200).json(ideas);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to fetch ideas"
        });
    }
});

        // Get all mentors
app.get("/api/mentors", authenticateToken, async (req, res) => {
    try {
        const mentors = await db.collection("mentors").find(
            {},
            {
                projection: {
                    password: 0
                }
            }
        ).toArray();

        res.status(200).json(mentors);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to fetch mentors"
        });
    }
});

// Get all collaboration requests
app.get("/api/collaboration-requests", authenticateToken, async (req, res) => {
    try {
        let requests;

        if (req.user.role === "student") {

            const studentIdeas = await db.collection("ideas")
                .find({
                    student_id: req.user.student_id
                })
                .project({
                    _id: 1
                })
                .toArray();

            const ideaIds = studentIdeas.map(idea => idea._id.toString());

            requests = await db.collection("collaboration_requests")
                .find({
                    idea_id: { $in: ideaIds }
                })
                .toArray();

        } else {
            requests = await db.collection("collaboration_requests")
                .find({})
                .toArray();
        }

        res.status(200).json(requests);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to fetch collaboration requests"
        });
    }
});

        // Get all teams
app.get("/api/teams", authenticateToken, async (req, res) => {
    try {
        const teams = await db.collection("teams").find({}).toArray();

        res.status(200).json(teams);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to fetch teams"
        });
    }
});

        // Get all team members
app.get("/api/team-members", authenticateToken, async (req, res) => {
    try {
        const teamMembers = await db.collection("team_members")
            .find({})
            .toArray();

        res.status(200).json(teamMembers);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to fetch team members"
        });
    }
});

        // Get all progress records
app.get("/api/progress", authenticateToken, async (req, res) => {
    try {
        const progress = await db.collection("progress")
            .find({})
            .toArray();

        res.status(200).json(progress);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to fetch progress"
        });
    }
});

        // Get all feedback
app.get("/api/feedback", authenticateToken, async (req, res) => {
    try {
        const feedback = await db.collection("feedback")
            .find({})
            .toArray();

        res.status(200).json(feedback);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to fetch feedback"
        });
    }
});

        // Get all notifications
app.get("/api/notifications", authenticateToken, async (req, res) => {
    try {
        const notifications = await db.collection("notifications")
            .find({})
            .toArray();

        res.status(200).json(notifications);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to fetch notifications"
        });
    }
});

        // Get all privacy settings
app.get("/api/privacy-settings", authenticateToken, async (req, res) => {
    try {
        const privacySettings = await db.collection("privacy_settings")
            .find({})
            .toArray();

        res.status(200).json(privacySettings);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to fetch privacy settings"
        });
    }
});
        app.listen(PORT, () => {
            console.log(`Server running on http://localhost:${PORT}`);
        });

    } catch (error) {
        console.error("MongoDB connection failed:", error);
    }
}

startServer();