
import { getStore } from "@netlify/blobs";
import { randomBytes } from "node:crypto";

const headers = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store"
};

const json = (statusCode, body) => ({
  statusCode,
  headers,
  body: JSON.stringify(body)
});

export const handler = async (event) => {
  const store = getStore("momentos-para-ti-regalos");

  if (event.httpMethod === "POST") {
    try {
      const gift = JSON.parse(event.body || "{}");

      if (!gift.to || !gift.message || !Number.isFinite(gift.unlock) || !gift.tz) {
        return json(400, { error: "Faltan datos obligatorios." });
      }

      if (JSON.stringify(gift).length > 650000) {
        return json(413, { error: "La fotografía o el mensaje son demasiado grandes." });
      }

      let id;
      do {
        id = randomBytes(4).toString("hex").toUpperCase();
      } while (await store.get(id));

      await store.setJSON(id, gift);
      return json(201, { id });

    } catch (error) {
      console.error(error);
      return json(500, { error: "No pudimos guardar el regalo." });
    }
  }

  if (event.httpMethod === "GET") {
    const id = (event.queryStringParameters?.id || "").toUpperCase();

    if (!/^[A-F0-9]{8}$/.test(id)) {
      return json(400, { error: "Código no válido." });
    }

    try {
      const gift = await store.get(id, { type: "json" });
      return gift
        ? json(200, { gift })
        : json(404, { error: "No encontramos ese regalo." });
    } catch (error) {
      console.error(error);
      return json(500, { error: "No pudimos cargar el regalo." });
    }
  }

  return json(405, { error: "Método no permitido." });
};
