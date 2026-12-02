import type { Express } from "express";
import http from "node:http";

type ResponseShape = {
  status: number;
  body: any;
};

type Client = {
  get: (path: string, token?: string) => Promise<ResponseShape>;
  post: (
    path: string,
    body?: unknown,
    token?: string,
  ) => Promise<ResponseShape>;
  put: (
    path: string,
    body?: unknown,
    token?: string,
  ) => Promise<ResponseShape>;
};

export default function request(app: Express): Client {
  const server = http.createServer(app);

  async function call(
    method: string,
    path: string,
    body?: unknown,
    token?: string,
  ): Promise<ResponseShape> {
    await new Promise<void>((resolve) => server.listen(0, resolve));
    const address = server.address();
    if (!address || typeof address === "string") {
      throw new Error("Could not bind test server");
    }

    const payload = body === undefined ? undefined : JSON.stringify(body);
    const result = await new Promise<ResponseShape>((resolve, reject) => {
      const req = http.request(
        {
          hostname: "127.0.0.1",
          port: address.port,
          path,
          method,
          headers: {
            "content-type": "application/json",
            ...(payload ? { "content-length": Buffer.byteLength(payload) } : {}),
            ...(token ? { authorization: `Bearer ${token}` } : {}),
          },
        },
        (res) => {
          const chunks: Buffer[] = [];
          res.on("data", (chunk) => chunks.push(chunk));
          res.on("end", () => {
            const raw = Buffer.concat(chunks).toString("utf8");
            let parsed: unknown = {};
            if (raw) {
              try {
                parsed = JSON.parse(raw);
              } catch {
                parsed = { raw };
              }
            }
            resolve({ status: res.statusCode ?? 0, body: parsed });
          });
        },
      );
      req.on("error", reject);
      if (payload) req.write(payload);
      req.end();
    });

    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
    return result;
  }

  return {
    get: (path, token) => call("GET", path, undefined, token),
    post: (path, body, token) => call("POST", path, body ?? {}, token),
    put: (path, body, token) => call("PUT", path, body ?? {}, token),
  };
}
