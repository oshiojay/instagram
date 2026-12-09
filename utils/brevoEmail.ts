export const sendEmail = async (
  email: string,
  subject: string,
  message: string
) => {
  const response = await fetch(
    "https://api.brevo.com/v3/smtp/email",
    {
      method: "POST",
      headers: {
        "api-key": process.env.BREVO_API_KEY!,
        "Content-Type": "application/json",
        "Accept": "application/json",
      },
      body: JSON.stringify({
        sender: {
          name: process.env.BREVO_SENDER_NAME,
          email: process.env.BREVO_SENDER_EMAIL,
        },
        to: [
          {
            email,
          },
        ],
        subject,
        htmlContent: message,
      }),
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      `Email delivery failed: ${JSON.stringify(data)}`
    );
  }

  return data;
};