import { Router, type IRouter } from "express";
import healthRouter from "./health.js";
import storyRouter from "./story.js";
import settingsRouter from "./settings.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use(storyRouter);
router.use(settingsRouter);

export default router;
