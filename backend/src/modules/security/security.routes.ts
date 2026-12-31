import { Router } from "express";
import { SecurityController } from "./security.controller";
import { asyncHandler } from "../../middlewares/asyncHandler";
import { authMiddleware } from "../../middlewares/auth";

const router = Router();

router.use(authMiddleware);

router.get("/", asyncHandler(SecurityController.getCredentials));
router.post("/", asyncHandler(SecurityController.createCredential));
router.patch("/:id", asyncHandler(SecurityController.updateCredential));
router.delete("/:id", asyncHandler(SecurityController.deleteCredential));

export default router;
