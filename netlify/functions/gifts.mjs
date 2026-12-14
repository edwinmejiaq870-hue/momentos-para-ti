
import { getStore } from "@netlify/blobs";
import { randomBytes } from "node:crypto";

export default async (request) => {
  const store = getStore("momentos-para-ti-regalos");

  const respond = (data, status = 200) =>
    Response.json(data, { status });

  if (request.method === "POST") {
    try {
      const gift = await request.json();

      if (!gift.to || !gift.message || !Number.isFinite(gift.unlock) || !gift.tz) {
        return respond({ error: "Faltan datos obligatorios." }, 400);
      }

      if (JSON.stringify(gift).length > 650000) {
        return respond({ error: "El regalo es demasiado grande." }, 413);
      }

      let id;
      do {
        id = randomBytes(4).toString("hex").toUpperCase();
      } while (await store.get(id));

      await store.setJSON(id, gift);

      return respond({ id }, 201);
    } catch (error) {
      console.error(error);
      return respond({ error: "No se pudo guardar el regalo." }, 500);
    }
  }

  if (request.method === "GET") {
    try {
      const url = new URL(request.url);
      const id = (url.searchParams.get("id") || "").toUpperCase();

      if (!/^[A-F0-9]{8}$/.test(id)) {
        return respond({ error: "Código no válido." }, 400);
      }

      const gift = await store.get(id, { type: "json" });

      return gift
        ? respond({ gift })
        : respond({ error: "Regalo no encontrado." }, 404);
    } catch (error) {
      console.error(error);
      return respond({ error: "No se pudo cargar el regalo." }, 500);
    }
  }

  return respond({ error: "Método no permitido." }, 405);
};
