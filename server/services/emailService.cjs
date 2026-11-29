
const { Resend } = require("resend");

const resend = new Resend(process.env.RESEND_API_KEY);

const EMAIL_FROM =
  process.env.EMAIL_FROM || "TalPlace <onboarding@resend.dev>";

async function sendPasswordResetEmail(email, resetUrl) {
  const { data, error } = await resend.emails.send({
    from:
      process.env.EMAIL_FROM ||
      "TalPlace <onboarding@resend.dev>",
    to: [email],
    subject: "Reset your TalPlace password",
    html: `
      <!DOCTYPE html>
      <html lang="en">
        <head>
          <meta charset="UTF-8" />
          <meta
            name="viewport"
            content="width=device-width, initial-scale=1.0"
          />
          <title>Reset your TalPlace password</title>
        </head>

        <body style="
          margin: 0;
          padding: 0;
          background-color: #f1f5f8;
          font-family: Arial, Helvetica, sans-serif;
          color: #102033;
        ">
          <div style="
            display: none;
            max-height: 0;
            overflow: hidden;
            opacity: 0;
          ">
            Reset your TalPlace password securely.
          </div>

          <table
            role="presentation"
            width="100%"
            cellspacing="0"
            cellpadding="0"
            border="0"
            style="background-color: #f1f5f8;"
          >
            <tr>
              <td align="center" style="padding: 36px 14px;">

                <table
                  role="presentation"
                  width="100%"
                  cellspacing="0"
                  cellpadding="0"
                  border="0"
                  style="
                    max-width: 560px;
                    background-color: #ffffff;
                    border-radius: 14px;
                    overflow: hidden;
                  "
                >
                  <!-- Branded header -->
                  <tr>
                    <td align="center" style="
                      background-color: #034361;
                      padding: 30px 24px 26px;
                    ">
           <table
  role="presentation"
  align="center"
  cellspacing="0"
  cellpadding="0"
  border="0"
>
  <tr>
    <td style="vertical-align: middle; padding-right: 10px;">
      <img
        src="https://yourdomain.com/logo1.png"
        alt="TalPlace logo"
        width="42"
        height="42"
        style="
          display: block;
          width: 42px;
          height: 42px;
          border: 0;
        "
      />
    </td>

    <td style="vertical-align: middle;">
      <span style="
        color: #ffffff;
        font-size: 28px;
        font-weight: 800;
        letter-spacing: -1px;
      ">
        TalPlace
      </span>
    </td>
  </tr>
</table>

                      <p style="
                        margin: 10px 0 0;
                        color: #d7e5ec;
                        font-size: 10px;
                        letter-spacing: 2px;
                      ">
                        FIND YOUR PLACE. FEEL AT HOME.
                      </p>
                    </td>
                  </tr>

                  <!-- Main content -->
                  <tr>
                    <td style="padding: 36px 30px 20px;">

                      <div style="
                        width: 58px;
                        height: 58px;
                        line-height: 58px;
                        text-align: center;
                        border-radius: 50%;
                        background-color: #eaf3f5;
                        color: #034361;
                        font-size: 27px;
                      ">
                        &#128274;
                      </div>

                      <h1 style="
                        margin: 24px 0 14px;
                        color: #102033;
                        font-size: 26px;
                        line-height: 1.3;
                      ">
                        Reset your password
                      </h1>

                      <p style="
                        margin: 0 0 16px;
                        color: #526174;
                        font-size: 15px;
                        line-height: 1.8;
                      ">
                        Hello there,
                      </p>

                      <p style="
                        margin: 0 0 16px;
                        color: #526174;
                        font-size: 15px;
                        line-height: 1.8;
                      ">
                        We received a request to reset your TalPlace
                        account password. You can create a new password
                        by clicking the button below.
                      </p>

                      <p style="
                        margin: 28px 0;
                        text-align: center;
                      ">
                        <a
                          href="${resetUrl}"
                          style="
                            display: inline-block;
                            padding: 15px 28px;
                            background-color: #034361;
                            border-radius: 8px;
                            color: #ffffff;
                            font-size: 15px;
                            font-weight: bold;
                            text-decoration: none;
                          "
                        >
                          Reset My Password &rarr;
                        </a>
                      </p>

                      <!-- Expiry reminder -->
                      <table
                        role="presentation"
                        width="100%"
                        cellspacing="0"
                        cellpadding="0"
                        border="0"
                        style="
                          background-color: #fff8e6;
                          border: 1px solid #f2e3b6;
                          border-radius: 9px;
                        "
                      >
                        <tr>
                          <td style="padding: 16px;">
                            <p style="
                              margin: 0 0 6px;
                              color: #795b16;
                              font-size: 14px;
                              font-weight: bold;
                            ">
                              &#9200; Security reminder
                            </p>

                            <p style="
                              margin: 0;
                              color: #795b16;
                              font-size: 13px;
                              line-height: 1.7;
                            ">
                              This link expires in 15 minutes and can
                              only be used once.
                            </p>
                          </td>
                        </tr>
                      </table>

                      <p style="
                        margin: 24px 0 12px;
                        color: #526174;
                        font-size: 14px;
                        line-height: 1.8;
                      ">
                        If you didn't request a password reset, you
                        can safely ignore this email. Your password
                        won't change unless you use the link.
                      </p>

                      <p style="
                        margin: 16px 0 0;
                        color: #8490a0;
                        font-size: 12px;
                        line-height: 1.8;
                      ">
                        If the button doesn't work, copy this link
                        into your browser:
                        <br />
                        <a
                          href="${resetUrl}"
                          style="
                            color: #034361;
                            word-break: break-all;
                          "
                        >${resetUrl}</a>
                      </p>

                    </td>
                  </tr>

                  <!-- Footer -->
                  <tr>
                    <td style="padding: 0 30px;">
                      <div style="
                        height: 1px;
                        background-color: #e4e9ee;
                      "></div>
                    </td>
                  </tr>

                  <tr>
                    <td align="center" style="padding: 24px 30px 30px;">
                      <p style="
                        margin: 0 0 8px;
                        color: #034361;
                        font-size: 15px;
                        font-weight: bold;
                      ">
                        The TalPlace Team
                      </p>

                      <p style="
                        margin: 0 0 14px;
                        color: #8490a0;
                        font-size: 12px;
                        line-height: 1.7;
                      ">
                        Helping you find a place to call home.
                      </p>

                      <p style="
                        margin: 0;
                        color: #8490a0;
                        font-size: 11px;
                        line-height: 1.7;
                      ">
                        This is an automated security email.
                        Please do not share your reset link with anyone.
                      </p>
                    </td>
                  </tr>

                </table>

              </td>
            </tr>
          </table>
        </body>
      </html>
    `,
  });

  if (error) {
    console.error(
      "Password reset email failed:",
      error.message
    );
    throw new Error("Unable to send password reset email.");
  }

  return data;
}




async function sendRegistrationSuccessEmail(email, fullName) {
  const safeName = String(fullName || "there").replace(
    /[&<>"']/g,
    (char) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[char]
  );

  const frontendUrl = (
    process.env.FRONTEND_URL || "http://localhost:3000"
  ).replace(/\/+$/, "");

  const { data, error } = await resend.emails.send({
    from:
      process.env.EMAIL_FROM ||
      "TalPlace <onboarding@resend.dev>",
    to: [email],
    subject: "Welcome to TalPlace — Registration Successful!",
    html: `
      <!DOCTYPE html>
      <html lang="en">
        <head>
          <meta charset="UTF-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
          <title>Welcome to TalPlace</title>
        </head>
        <body style="
          margin: 0;
          padding: 0;
          background-color: #f1f5f8;
          font-family: Arial, Helvetica, sans-serif;
          color: #102033;
        ">
          <table role="presentation" width="100%" cellpadding="0"
            cellspacing="0" border="0"
            style="background-color: #f1f5f8;">
            <tr>
              <td align="center" style="padding: 36px 14px;">
                <table role="presentation" width="100%" cellpadding="0"
                  cellspacing="0" border="0"
                  style="max-width: 560px; background-color: #ffffff;
                    border-radius: 14px; overflow: hidden;">

                  <tr>
                    <td align="center" style="
                      background-color: #034361;
                      padding: 30px 24px;
                    ">
                      <div style="
                        color: #ffffff;
                        font-size: 28px;
                        font-weight: 800;
                        letter-spacing: -1px;
                      ">
                        <span style="color: #e2bd58;">◆</span>
                        TalPlace
                      </div>
                      <p style="
                        margin: 10px 0 0;
                        color: #d7e5ec;
                        font-size: 10px;
                        letter-spacing: 2px;
                      ">
                        FIND YOUR PLACE. FEEL AT HOME.
                      </p>
                    </td>
                  </tr>

                  <tr>
                    <td style="padding: 36px 30px 30px;">
                      <div style="
                        display: inline-block;
                        padding: 9px 14px;
                        background-color: #e8f7ed;
                        color: #18743b;
                        border-radius: 20px;
                        font-size: 13px;
                        font-weight: bold;
                      ">
                        &#10003; REGISTRATION SUCCESSFUL
                      </div>

                      <h1 style="
                        margin: 24px 0 14px;
                        color: #102033;
                        font-size: 26px;
                        line-height: 1.3;
                      ">
                        Welcome to TalPlace, ${safeName}!
                      </h1>

                      <p style="
                        margin: 0 0 16px;
                        color: #526174;
                        font-size: 15px;
                        line-height: 1.8;
                      ">
                        Congratulations! Your TalPlace account has
                        been created successfully. We're excited to
                        have you join our community.
                      </p>

                      <p style="
                        margin: 0 0 16px;
                        color: #526174;
                        font-size: 15px;
                        line-height: 1.8;
                      ">
                        You can now explore properties, save your
                        favourites, and discover real estate
                        opportunities that match your needs.
                      </p>

                      <p style="margin: 28px 0; text-align: center;">
                        <a href="${frontendUrl}"
                          style="
                            display: inline-block;
                            padding: 15px 28px;
                            background-color: #034361;
                            border-radius: 8px;
                            color: #ffffff;
                            font-size: 15px;
                            font-weight: bold;
                            text-decoration: none;
                          ">
                          Explore TalPlace &rarr;
                        </a>
                      </p>

                      <p style="
                        margin: 20px 0 0;
                        color: #526174;
                        font-size: 14px;
                        line-height: 1.8;
                      ">
                        If you didn't create this account, please
                        contact our support team.
                      </p>
                    </td>
                  </tr>

                  <tr>
                    <td align="center" style="
                      padding: 24px 30px 30px;
                      border-top: 1px solid #e4e9ee;
                    ">
                      <p style="
                        margin: 0 0 8px;
                        color: #034361;
                        font-size: 15px;
                        font-weight: bold;
                      ">
                        The TalPlace Team
                      </p>
                      <p style="
                        margin: 0;
                        color: #8490a0;
                        font-size: 12px;
                        line-height: 1.7;
                      ">
                        Helping you find a place to call home.
                      </p>
                    </td>
                  </tr>

                </table>
              </td>
            </tr>
          </table>
        </body>
      </html>
    `,
  });

  if (error) {
    throw new Error(error.message || "Welcome email could not be sent.");
  }

  return data;
}


async function sendLoginSecurityEmail({
  email,
  fullName,
  subject,
  heading,
  message,
  deviceName,
  attemptedAt,
}) {
  const escapeHtml = (value) =>
    String(value ?? "").replace(/[&<>"']/g, (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    })[char]);

  const { error } = await resend.emails.send({
    from:
      process.env.EMAIL_FROM ||
      "TalPlace <onboarding@resend.dev>",
    to: [email],
    subject,
    html: `
      <div style="font-family:Arial,sans-serif;background:#f1f5f8;padding:24px;">
        <div style="max-width:540px;margin:auto;background:#fff;border-radius:12px;overflow:hidden;">
          <div style="background:#034361;padding:24px;text-align:center;color:white;">
            <strong style="font-size:26px;">TalPlace</strong>
          </div>
          <div style="padding:28px;color:#102033;">
            <h2>${escapeHtml(heading)}</h2>
            <p>Hello ${escapeHtml(fullName || "there")},</p>
            <p>${escapeHtml(message)}</p>
            <p><strong>Device:</strong> ${escapeHtml(deviceName)}</p>
            <p><strong>Time:</strong> ${escapeHtml(attemptedAt)}</p>
            <p style="color:#526174;font-size:13px;">
              If this was not you, change your password and contact
              TalPlace support if you need help securing your account.
            </p>
          </div>
        </div>
      </div>
    `,
  });

  if (error) {
    throw new Error(error.message || "Security email failed.");
  }
}


async function sendContactConfirmationEmail({
  email,
  fullName,
  subject,
  message,
  referenceId,
}) {
  const escapeHtml = (value) =>
    String(value ?? "").replace(/[&<>"']/g, (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    })[char]);

  const safeName = escapeHtml(fullName || "there");
  const safeSubject = escapeHtml(subject);
  const safeMessage = escapeHtml(message);
  const safeReference = escapeHtml(referenceId);

  const { data, error } = await resend.emails.send({
    from:
      process.env.EMAIL_FROM ||
      "TalPlace <onboarding@resend.dev>",

    to: [email],

    subject: "We've received your enquiry - TalPlace",

    html: `
      <!DOCTYPE html>
      <html lang="en">
        <head>
          <meta charset="UTF-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
          <title>Enquiry Received - TalPlace</title>
        </head>

        <body style="
          margin: 0;
          padding: 0;
          background-color: #f1f5f8;
          font-family: Arial, Helvetica, sans-serif;
          color: #102033;
        ">

          <table
            role="presentation"
            width="100%"
            cellpadding="0"
            cellspacing="0"
            border="0"
            style="background-color: #f1f5f8;"
          >
            <tr>
              <td align="center" style="padding: 36px 14px;">

                <table
                  role="presentation"
                  width="100%"
                  cellpadding="0"
                  cellspacing="0"
                  border="0"
                  style="
                    max-width: 560px;
                    background-color: #ffffff;
                    border-radius: 14px;
                    overflow: hidden;
                  "
                >

                  <!-- Header -->
                  <tr>
                    <td align="center" style="
                      background-color: #034361;
                      padding: 30px 24px;
                    ">
                      <h1 style="
                        margin: 0;
                        color: #ffffff;
                        font-size: 28px;
                        font-weight: 800;
                      ">
                        Tal<span style="color: #D4AF37;">Place</span>
                      </h1>

                      <p style="
                        margin: 10px 0 0;
                        color: #d7e5ec;
                        font-size: 10px;
                        letter-spacing: 2px;
                      ">
                        FIND YOUR PLACE. FEEL AT HOME.
                      </p>
                    </td>
                  </tr>

                  <!-- Main content -->
                  <tr>
                    <td style="padding: 36px 30px 30px;">

                      <div style="
                        display: inline-block;
                        padding: 9px 14px;
                        background-color: #e8f7ed;
                        color: #18743b;
                        border-radius: 20px;
                        font-size: 13px;
                        font-weight: bold;
                      ">
                        &#10003; ENQUIRY RECEIVED
                      </div>

                      <h1 style="
                        margin: 24px 0 14px;
                        color: #102033;
                        font-size: 26px;
                        line-height: 1.3;
                      ">
                        Thank you for reaching out!
                      </h1>

                      <p style="
                        margin: 0 0 16px;
                        color: #526174;
                        font-size: 15px;
                        line-height: 1.8;
                      ">
                        Hello ${safeName},
                      </p>

                      <p style="
                        margin: 0 0 16px;
                        color: #526174;
                        font-size: 15px;
                        line-height: 1.8;
                      ">
                        Thank you for contacting TalPlace. We've successfully
                        received your enquiry, and our team will review your
                        message and get back to you as soon as possible.
                      </p>

                      <!-- Enquiry details -->
                      <table
                        role="presentation"
                        width="100%"
                        cellpadding="0"
                        cellspacing="0"
                        border="0"
                        style="
                          background-color: #f7f9fb;
                          border: 1px solid #e4e9ee;
                          border-radius: 9px;
                        "
                      >
                        <tr>
                          <td style="padding: 18px;">

                            <p style="
                              margin: 0 0 12px;
                              color: #034361;
                              font-size: 15px;
                              font-weight: bold;
                            ">
                              Your enquiry details
                            </p>

                            <p style="
                              margin: 0 0 8px;
                              color: #526174;
                              font-size: 13px;
                            ">
                              <strong>Reference:</strong> ${safeReference}
                            </p>

                            <p style="
                              margin: 0 0 8px;
                              color: #526174;
                              font-size: 13px;
                            ">
                              <strong>Subject:</strong> ${safeSubject}
                            </p>

                            <p style="
                              margin: 0 0 6px;
                              color: #526174;
                              font-size: 13px;
                            ">
                              <strong>Your message:</strong>
                            </p>

                            <p style="
                              margin: 0;
                              color: #526174;
                              font-size: 13px;
                              line-height: 1.8;
                              white-space: pre-wrap;
                              overflow-wrap: anywhere;
                            ">${safeMessage}</p>

                          </td>
                        </tr>
                      </table>

                      <p style="
                        margin: 24px 0 16px;
                        color: #526174;
                        font-size: 14px;
                        line-height: 1.8;
                      ">
                        Please keep your reference number for future
                        communication about this enquiry.
                      </p>

                      <p style="
                        margin: 0;
                        color: #526174;
                        font-size: 14px;
                        line-height: 1.8;
                      ">
                        We appreciate your interest in TalPlace and look
                        forward to assisting you.
                      </p>

                      <p style="
                        margin: 24px 0 0;
                        color: #102033;
                        font-size: 14px;
                        line-height: 1.8;
                      ">
                        Warm regards,<br />
                        <strong>The TalPlace Team</strong>
                      </p>

                    </td>
                  </tr>

                  <!-- Footer -->
                  <tr>
                    <td align="center" style="
                      padding: 24px 30px 30px;
                      border-top: 1px solid #e4e9ee;
                    ">
                      <p style="
                        margin: 0 0 8px;
                        color: #034361;
                        font-size: 15px;
                        font-weight: bold;
                      ">
                        The TalPlace Team
                      </p>

                      <p style="
                        margin: 0;
                        color: #8490a0;
                        font-size: 12px;
                        line-height: 1.7;
                      ">
                        Helping you find a place to call home.
                      </p>

                      <p style="
                        margin: 12px 0 0;
                        color: #8490a0;
                        font-size: 11px;
                      ">
                        This is an automated confirmation email.
                        Please do not reply directly to this message.
                      </p>
                    </td>
                  </tr>

                </table>

              </td>
            </tr>
          </table>

        </body>
      </html>
    `,
  });

  if (error) {
    console.error("Contact confirmation email failed:", error.message);
    throw new Error(error.message || "Unable to send contact confirmation email.");
  }

  return data;
}




module.exports = {
  sendPasswordResetEmail,
  sendRegistrationSuccessEmail,
  sendLoginSecurityEmail,
  sendContactConfirmationEmail,
};
