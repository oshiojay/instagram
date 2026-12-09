export const sendSMS = async (
  phone: string,
  message: string
) => {
  const response = await fetch(
    "https://api.brevo.com/v3/transactionalSMS/send",
    {
      method: "POST",
      headers: {
        "api-key": process.env.BREVO_API_KEY!,
        "Content-Type": "application/json",
        "Accept": "application/json",
      },
      body: JSON.stringify({
        sender: process.env.BREVO_SENDER_NAME,
        recipient: phone,
        content: message,
        type: "transactional",
      }),
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      `SMS delivery request failed: ${JSON.stringify(data)}`
    );
  }

  return data;
};