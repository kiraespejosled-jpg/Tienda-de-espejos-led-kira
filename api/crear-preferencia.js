export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Método no permitido" });
  }

  const accessToken = process.env.MP_ACCESS_TOKEN;
  if (!accessToken) {
    return res.status(500).json({ error: "Falta configurar MP_ACCESS_TOKEN en el servidor" });
  }

  try {
    const { title, amount } = req.body || {};
    const unitPrice = Number(amount);

    if (!title || !unitPrice || unitPrice <= 0) {
      return res.status(400).json({ error: "Título o monto inválido" });
    }

    const origin = req.headers.origin || `https://${req.headers.host}`;

    const preferenceBody = {
      items: [
        {
          title: String(title).slice(0, 120),
          quantity: 1,
          currency_id: "ARS",
          unit_price: unitPrice
        }
      ],
      back_urls: {
        success: origin,
        failure: origin,
        pending: origin
      },
      auto_return: "approved"
    };

    const mpResponse = await fetch("https://api.mercadopago.com/checkout/preferences", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`
      },
      body: JSON.stringify(preferenceBody)
    });

    const mpData = await mpResponse.json();

    if (!mpResponse.ok) {
      return res.status(mpResponse.status).json({
        error: "Error al crear preferencia en Mercado Pago",
        details: mpData
      });
    }

    return res.status(200).json({
      id: mpData.id,
      init_point: mpData.init_point,
      sandbox_init_point: mpData.sandbox_init_point
    });
  } catch (err) {
    return res.status(500).json({ error: "Error interno del servidor" });
  }
}
