import { startServer } from "../server/_core/index";

let appPromise: Promise<any> | undefined;

export default async function handler(req: any, res: any) {
  appPromise ??= startServer();
  const app = await appPromise;
  return app(req, res);
}
