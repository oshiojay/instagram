export const sendSMS = async (
  phone: string,
  message: string
) => {
  const apiKey = process.env.BREVO_API_KEY;
  const sender = process.env.BREVO_SENDER_NAME;
  if (!apiKey || !sender) {
    throw new Error("SMS delivery is not configured");
  }

  const response = await fetch(
    "https://api.brevo.com/v3/transactionalSMS/send",
    {
      method: "POST",
      headers: {
        "api-key": apiKey,
        "Content-Type": "application/json",
        "Accept": "application/json",
      },
      body: JSON.stringify({
        sender,
        // Brevo expects the country code and number without a leading "+".
        recipient: phone.replace(/^\+/, ""),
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

  // Brevo's 201 response means accepted for processing, not confirmed delivered.
  console.info("Brevo accepted transactional SMS", {
    messageId: data?.messageId,
    recipient: phone.replace(/^\+/, ""),
  });

  return data;
};
