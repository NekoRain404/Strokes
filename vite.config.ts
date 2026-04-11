import { defineConfig, type Plugin } from "vite";
import uni from "@dcloudio/vite-plugin-uni";
import https from "node:https";
import { URL } from "node:url";

const readJsonBody = (req: any): Promise<any> => {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk: Buffer) => {
      raw += chunk.toString("utf-8");
    });
    req.on("end", () => {
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch (error) {
        reject(new Error("请求体 JSON 解析失败"));
      }
    });
    req.on("error", reject);
  });
};

const requestBaidu = (target: string, method: "GET" | "POST", body?: string, headers?: Record<string, string>): Promise<string> => {
  return new Promise((resolve, reject) => {
    const url = new URL(target);
    const req = https.request(
      {
        protocol: url.protocol,
        hostname: url.hostname,
        path: `${url.pathname}${url.search}`,
        method,
        headers,
      },
      (res) => {
        let raw = "";
        res.on("data", (chunk) => {
          raw += chunk.toString("utf-8");
        });
        res.on("end", () => {
          resolve(raw);
        });
      }
    );

    req.on("error", reject);
    if (body) {
      req.write(body);
    }
    req.end();
  });
};

const pipeBaidu = (target: string, res: any): Promise<void> => {
  return new Promise((resolve, reject) => {
    const url = new URL(target);
    const req = https.request(
      {
        protocol: url.protocol,
        hostname: url.hostname,
        path: `${url.pathname}${url.search}`,
        method: "GET",
      },
      (upstream) => {
        res.statusCode = upstream.statusCode || 200;
        const contentType = upstream.headers["content-type"];
        if (contentType) {
          res.setHeader("Content-Type", contentType);
        }
        upstream.pipe(res);
        upstream.on("end", () => resolve());
      }
    );
    req.on("error", reject);
    req.end();
  });
};

const baiduOcrDevProxy = (): Plugin => ({
  name: "baidu-ocr-dev-proxy",
  configureServer(server) {
    server.middlewares.use("/__baidu_ocr_token", async (req, res) => {
      try {
        const query = new URL(req.url || "", "http://localhost").searchParams;
        const clientId = query.get("client_id") || "";
        const clientSecret = query.get("client_secret") || "";
        const grantType = query.get("grant_type") || "client_credentials";
        const target = `https://aip.baidubce.com/oauth/2.0/token?grant_type=${encodeURIComponent(grantType)}&client_id=${encodeURIComponent(clientId)}&client_secret=${encodeURIComponent(clientSecret)}`;
        const raw = await requestBaidu(target, "GET");
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.end(raw);
      } catch (error: any) {
        res.statusCode = 500;
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.end(JSON.stringify({ error_msg: error?.message || "token proxy failed" }));
      }
    });

    server.middlewares.use("/__baidu_ocr_api", async (req, res) => {
      try {
        const query = new URL(req.url || "", "http://localhost").searchParams;
        const path = query.get("path") || "/rest/2.0/ocr/v1/general_basic";
        const accessToken = query.get("access_token") || "";
        const bodyPayload = await readJsonBody(req);
        const formBody = Object.entries(bodyPayload || {})
          .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value ?? ""))}`)
          .join("&");
        const target = `https://aip.baidubce.com${path}?access_token=${encodeURIComponent(accessToken)}`;
        const raw = await requestBaidu(target, "POST", formBody, {
          "Content-Type": "application/x-www-form-urlencoded",
          "Content-Length": Buffer.byteLength(formBody).toString(),
        });
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.end(raw);
      } catch (error: any) {
        res.statusCode = 500;
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.end(JSON.stringify({ error_msg: error?.message || "ocr proxy failed" }));
      }
    });

    server.middlewares.use("/__baidu_tts_api", async (req, res) => {
      try {
        const query = new URL(req.url || "", "http://localhost").searchParams;
        const target = `https://tsn.baidu.com/text2audio?${query.toString()}`;
        await pipeBaidu(target, res);
      } catch (error: any) {
        res.statusCode = 500;
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.end(JSON.stringify({ error_msg: error?.message || "tts proxy failed" }));
      }
    });

    server.middlewares.use("/__baidu_stt_api", async (req, res) => {
      try {
        const bodyPayload = await readJsonBody(req);
        const raw = await requestBaidu("https://vop.baidu.com/server_api", "POST", JSON.stringify(bodyPayload), {
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(JSON.stringify(bodyPayload)).toString(),
        });
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.end(raw);
      } catch (error: any) {
        res.statusCode = 500;
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.end(JSON.stringify({ error_msg: error?.message || "stt proxy failed" }));
      }
    });
  },
});

export default defineConfig({
  plugins: [baiduOcrDevProxy(), uni()],
});
