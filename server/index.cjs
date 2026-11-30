
const path = require("path");

// Load environment variables before importing the database or routes.
require("dotenv").config({
  path: path.resolve(__dirname, "../.env.local"),
});

const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const session = require("express-session");
const pgSession = require("connect-pg-simple")(session);

const pool = require("./db/pool.cjs");

// Route modules
const authRouter = require("./routes/auth.cjs");
const adminAuthRouter = require("./routes/adminAuth.cjs");
const adminUsersRouter = require("./routes/adminUsers.cjs");
const adminAgentsRouter = require("./routes/adminAgents.cjs");
const adminPropertiesRouter = require("./routes/adminProperties.cjs");
const adminOwnersRouter = require("./routes/adminOwners.cjs");
const adminVerificationRouter = require("./routes/adminVerification.cjs");
const adminInspectionsRouter = require("./routes/adminInspections.cjs");
const adminReportsRouter = require("./routes/adminReports.cjs");
const http = require("http");
const supportChatRouter = require("./routes/supportChat.cjs");
const configureSupportSocket = require("./socket/supportSocket.cjs");
const misconductReportsRouter = require("./routes/misconductReports.cjs");
const adminBlogRouter = require("./routes/adminBlog.cjs");
const adminHeroSlidesRouter = require("./routes/adminHeroSlides.cjs");
const adminFaqsRouter = require("./routes/adminFaqs.cjs");
const adminManagementTeamRoutes = require("./routes/adminManagementTeam.cjs");
const adminAgentReviewsRoutes = require("./routes/adminAgentReviews.cjs");
const adminCustomerReviewsRoutes = require("./routes/adminCustomerReviews.cjs");
const propertyReviewsRouter = require("./routes/propertyReviews.cjs");
const adminPropertyReviewsRouter = require("./routes/adminPropertyReviews.cjs");
const adminOwnerReviewsRoutes = require("./routes/adminOwnerReviews.cjs");
const adminSettingsRoutes = require("./routes/adminSettings.cjs");
const adminCompanyProfileRoutes = require("./routes/adminCompanyProfile.cjs");
const adminRolesRoutes = require("./routes/adminRoles.cjs");
const adminProfileRouter = require("./routes/adminProfile.cjs");
const adminNotificationsRoutes = require(
    "./routes/adminNotifications.cjs"
);
const adminDashboardRouter = require("./routes/adminDashboard.cjs");
const adminSearchRouter = require("./routes/adminSearch.cjs");
const propertiesRouter = require("./routes/properties.cjs");
const publicAgentsRouter = require("./routes/agents.cjs");
const agentApplicationsRouter = require("./routes/agentApplications.cjs");
const agentsRouter = require("./routes/agents.cjs");
const aboutRoutes = require("./routes/about.cjs");
const careersRoutes = require("./routes/careers.cjs");
const publicBlogRoutes = require("./routes/blog-public.cjs");
const contactRoutes = require("./routes/contact.cjs");
const userMessagesRouter = require("./routes/userMessages.cjs");
const notificationsRouter = require("./routes/notifications.cjs");
const profileRouter = require("./routes/profile.cjs");
const { getWatermarkedUrl } = require("./utils/propertyWatermark.cjs");
const adminAgentApplicationsRouter = require(
  "./routes/adminAgentApplications.cjs"
);
const marketingMediaRoutes = require("./routes/marketingMedia.cjs");
const representationsRouter = require("./routes/representation.cjs");
const representationNegotiationsRouter = require(
  "./routes/representationNegotiations.cjs"
);
const expireRepresentationAgreements = require(
  "./jobs/expireRepresentationAgreements.cjs"
);
const agentRepostsRouter = require("./routes/agentReposts.cjs");
const adminAgentRepostsRouter = require("./routes/adminAgentReposts.cjs");
const adminCompaniesRouter = require("./routes/adminCompanies.cjs");
const companiesRouter = require("./routes/companies.cjs");
const companyTransactionsRouter = require("./routes/companyTransactions.cjs");
const adminCompanyTransactionsRouter = require("./routes/adminCompanyTransactions.cjs");
const heroSlidesRouter = require("./routes/heroSlides.cjs");







const app = express();
const PORT = process.env.PORT || 5000;

const frontendUrl = (
  process.env.FRONTEND_URL || "http://localhost:3000"
).replace(/\/+$/, "");






// =====================================================
// MIDDLEWARE
// =====================================================

app.set("trust proxy", 1);

app.disable("x-powered-by");

app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
    crossOriginOpenerPolicy: false,
    crossOriginResourcePolicy: false,
    frameguard: {
      action: "sameorigin",
    },
    hsts: false,
  })
);
app.use(
  cors({
    origin: [
      frontendUrl,
      "http://localhost:3000",
      "http://127.0.0.1:3000",
    ],
    credentials: true,
  })
);

app.use(express.json({ limit: "20mb" }));

// =====================================================
app.get("/googlec13447a68772cc37.html", (req, res) => {
  res.set("Cache-Control", "no-store");
  res.type("html").sendFile(
    path.join(__dirname, "public-verification", "googlec13447a68772cc37.html")
  );
});
// USER SESSION
// =====================================================

const userSessionMiddleware = session({
  name: "talplace.user.sid",
  store: new pgSession({
    pool,
    tableName: "user_sessions",
    createTableIfMissing: true,
  }),
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    path: "/",
    maxAge: 24 * 60 * 60 * 1000,
  },
});

// =====================================================
// ADMIN SESSION
// =====================================================

const adminSessionMiddleware = session({
  name: "talplace.admin.sid",
  store: new pgSession({
    pool,
    tableName: "user_sessions",
    createTableIfMissing: true,
  }),
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    path: "/",
    maxAge: 24 * 60 * 60 * 1000,
  },
});


app.use("/api/admin", adminSessionMiddleware);

// Keep administrator requests isolated from the frontend user session.
app.use((req, res, next) => {
  const isAdminApiRequest =
    req.path === "/api/admin" || req.path.startsWith("/api/admin/");

  if (isAdminApiRequest) {
    return next();
  }

  return userSessionMiddleware(req, res, next);
});





// =====================================================
// GENERAL ROUTES
// =====================================================

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "TalPlace Express API is running",
  });
});

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "Backend is healthy",
    timestamp: new Date().toISOString(),
  });
});

app.get("/api/db-check", async (req, res) => {
  console.log("[DB Pool] Request started:", {
    totalCount: pool.totalCount,
    idleCount: pool.idleCount,
    waitingCount: pool.waitingCount,
  });

  try {
    const result = await pool.query(
      `SELECT NOW() AS database_time,
              current_database() AS database_name`
    );

    return res.json({
      success: true,
      message: "Database connection successful",
      database: result.rows[0].database_name,
      timestamp: result.rows[0].database_time,
    });
  } catch (error) {
    console.error("Database check failed:", {
      message: error.message,
      code: error.code,
      detail: error.detail,
      severity: error.severity,
      stack: error.stack,
    });

    return res.status(500).json({
      success: false,
      message: "Unable to connect to the database",
    });
  }
});


console.log(
  "TALPLACE WATERMARK TEST:",
  getWatermarkedUrl("YOUR_PROPERTY_IMAGE_PUBLIC_ID", "image")
);

// =====================================================
// AUTHENTICATION ROUTES
// =====================================================

app.use("/api/auth", authRouter);

// =====================================================
// ADMIN ROUTES
// =====================================================

// Admin login, forgot password, and reset password
app.use("/api/admin", adminAuthRouter);

// Admin user management
app.use("/api/admin/users", adminUsersRouter);

// Admin agent management
app.use("/api/admin/agents", adminAgentsRouter);

// Admin property management
app.use("/api/admin/properties", adminPropertiesRouter);

app.use("/api/admin/owners", adminOwnersRouter);
app.use("/api/admin/verification", adminVerificationRouter);
app.use(
  "/api/admin/inspections",
  adminInspectionsRouter
);
app.use("/api/admin/reports", adminReportsRouter);
app.use("/api", supportChatRouter);

app.use(
  "/api/admin/misconduct-reports",
  misconductReportsRouter
);
app.use("/api/admin/settings", adminSettingsRoutes);
app.use(
  "/api/misconduct-reports",
  misconductReportsRouter
);
app.use("/api/admin/owner-reviews", adminOwnerReviewsRoutes);
app.use("/api/admin/blog", adminBlogRouter);
app.use("/api/admin/hero-slides", adminHeroSlidesRouter);
app.use("/api/admin/faqs", adminFaqsRouter);
app.use("/api/admin/agent-reviews", adminAgentReviewsRoutes);
app.use(
    "/api/admin/customer-reviews",
    adminCustomerReviewsRoutes
);
app.use(
    "/api/admin/property-reviews",
    adminPropertyReviewsRouter
);
app.use(
  "/api/admin/management-team",
  adminManagementTeamRoutes
);
app.use("/api/admin/company-profile", adminCompanyProfileRoutes);
app.use("/api/admin/roles", adminRolesRoutes);
app.use(
    "/api/admin/notifications",
    adminNotificationsRoutes
);
app.use("/api/admin/profile", adminProfileRouter);
app.use("/api/admin/dashboard", adminDashboardRouter);
app.use("/api/admin/search", adminSearchRouter);
app.use("/api/properties", propertiesRouter);
app.use("/api/property-reviews", propertyReviewsRouter);
app.use("/api/agents", publicAgentsRouter);
app.use("/api/agent-applications", agentApplicationsRouter);
app.use("/api/agents", agentsRouter);
app.use("/api/about", aboutRoutes);
app.use("/api/careers", careersRoutes);
app.use("/api/blog", publicBlogRoutes);
app.use("/api/contact", contactRoutes);
app.use("/api", userMessagesRouter);
app.use("/api/notifications", notificationsRouter);
app.use("/api/auth/profile", profileRouter);
app.use(
  "/api/admin/agent-applications",
  adminAgentApplicationsRouter
);
app.use("/api/marketing-media", marketingMediaRoutes);
app.use("/api/representations", representationsRouter);
app.use(
  "/api/representations",
  representationNegotiationsRouter
);
app.use("/api/agent-reposts", agentRepostsRouter);
app.use("/api/companies", companiesRouter);
app.use("/api/admin/agent-reposts", adminAgentRepostsRouter);
app.use("/api/admin/companies", adminCompaniesRouter);
app.use("/api/company-transactions", companyTransactionsRouter);
app.use("/api/admin/company-transactions", adminCompanyTransactionsRouter);
app.use("/api/hero-slides", heroSlidesRouter);













// =====================================================
// ERROR HANDLING
// =====================================================

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API endpoint not found.",
  });
});

// =====================================================
// HTTP SERVER + SOCKET.IO
// =====================================================

const server = http.createServer(app);

const io = configureSupportSocket(server, userSessionMiddleware);

app.set("io", io);

server.listen(PORT, () => {
  console.log(`TalPlace API running at http://localhost:${PORT}`);
  console.log("Support chat Socket.IO is enabled.");

  // Allow the server and database connection to initialize.
  setTimeout(() => {
    expireRepresentationAgreements();
  }, 5000);

  // Check for expired agreements every hour.
  const representationExpiryInterval = setInterval(() => {
    expireRepresentationAgreements();
  }, 60 * 60 * 1000);

  // Prevent the timer from keeping Node alive during shutdown.
  representationExpiryInterval.unref();
});

