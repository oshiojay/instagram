
const escapeHtml = (value: string): string => {
  return value.replace(/[&<>"']/g, (char) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[char];
  });
};

export const sendOTPEmail = (
  name: string,
  otp: string
): string => {
  const safeName = escapeHtml(name);
  const safeOTP = escapeHtml(otp);

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Confirm your email</title>

  <style>
    @media screen and (max-width: 600px) {
      .container {
        width: 100% !important;
      }

      .content {
        padding: 30px 20px !important;
      }

      .otp-code {
        font-size: 30px !important;
        letter-spacing: 7px !important;
      }
    }
  </style>
</head>

<body style="
  margin: 0;
  padding: 0;
  background-color: #fafafa;
  font-family: Arial, Helvetica, sans-serif;
">

  <table width="100%" cellpadding="0" cellspacing="0"
    style="background-color: #fafafa; padding: 40px 10px;">

    <tr>
      <td align="center">

        <table class="container" width="450"
          cellpadding="0" cellspacing="0"
          style="
            max-width: 450px;
            width: 100%;
            background: #ffffff;
            border: 1px solid #dbdbdb;
            border-radius: 8px;
          ">

          <!-- Header -->
          <tr>
            <td align="center"
              style="padding: 30px 20px 20px;">

              <h1 style="
                margin: 0;
                font-size: 30px;
                font-weight: 700;
                letter-spacing: -1px;
                color: #262626;
              ">
                YourApp
              </h1>

            </td>
          </tr>

          <!-- Content -->
          <tr>
            <td class="content"
              style="padding: 25px 40px 35px; text-align: center;">

              <div style="
                width: 65px;
                height: 4px;
                margin: 0 auto 25px;
                border-radius: 5px;
                background: linear-gradient(
                  90deg,
                  #feda75,
                  #fa7e1e,
                  #d62976,
                  #962fbf,
                  #4f5bd5
                );
              "></div>

              <h2 style="
                color: #262626;
                font-size: 22px;
                margin: 0 0 15px;
              ">
                Confirm your email address
              </h2>

              <p style="
                color: #737373;
                font-size: 14px;
                line-height: 1.7;
                margin-bottom: 20px;
              ">
                Hi <strong>${safeName}</strong>,
                <br><br>
                Thanks for signing up!
                Enter the confirmation code below
                to verify your email address and
                complete your registration.
              </p>

              <!-- OTP -->
              <div style="
                background-color: #fafafa;
                border: 1px solid #dbdbdb;
                border-radius: 6px;
                padding: 22px 10px;
                margin: 25px 0;
              ">

                <span class="otp-code" style="
                  font-size: 36px;
                  font-weight: 700;
                  letter-spacing: 10px;
                  color: #262626;
                  font-family: monospace;
                ">
                  ${safeOTP}
                </span>

              </div>

              <p style="
                color: #8e8e8e;
                font-size: 12px;
                line-height: 1.6;
              ">
                This confirmation code expires in
                <strong>5 minutes</strong>.
              </p>

              <p style="
                color: #8e8e8e;
                font-size: 12px;
                line-height: 1.6;
                margin-top: 20px;
              ">
                If you didn't request this code,
                you can safely ignore this email.
                Never share your verification code
                with anyone.
              </p>

            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td align="center" style="
              padding: 22px;
              border-top: 1px solid #efefef;
              background-color: #fafafa;
            ">

              <p style="
                font-size: 11px;
                color: #8e8e8e;
                margin: 0;
              ">
                This is an automated message.
                Please do not reply.
              </p>

              <p style="
                font-size: 11px;
                color: #c7c7c7;
                margin: 12px 0 0;
              ">
                &copy; ${new Date().getFullYear()} YourApp.
                All rights reserved.
              </p>

            </td>
          </tr>

        </table>

      </td>
    </tr>

  </table>

</body>
</html>
`;
};
