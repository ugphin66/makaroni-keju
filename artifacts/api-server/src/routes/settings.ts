import { Router } from "express";
import { getSettings, patchSettings } from "../lib/settings";
import { verifyBearerToken } from "./proxy";

const router = Router();

router.get("/settings", (_req: any, res: any) => {
  res.json(getSettings());
});

router.patch("/settings", (req: any, res: any) => {
  if (!verifyBearerToken(req, res)) return;
  patchSettings(req.body ?? {});
  res.json(getSettings());
});

export default router;
